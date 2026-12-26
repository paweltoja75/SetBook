package pl.gainform.water;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Dwa powiadomienia o rzeczy do odhaczenia w ciągu dnia (woda, kreatyna):
 * 1. przypięte i ciche na telefonie, znika po wypełnieniu celu dnia,
 * 2. zwykłe przypomnienie co kilka godzin. Zegarki pokazują zwykłe powiadomienia, a przypięte często pomijają.
 */
final class WaterBar {
    static final String ACTION_ADD = "pl.gainform.water.ADD";
    static final String ACTION_REMIND = "pl.gainform.water.REMIND";
    static final String ACTION_REFRESH = "pl.gainform.water.REFRESH";
    static final String EXTRA_ML = "ml", EXTRA_ITEM = "item";

    /** Ilości są całkowite: woda w ml, kreatyna w tysięcznych dziennej porcji (1000 = całość). */
    enum Item {
        WATER("water", "gainform_water", 201, 202, "Woda na pasku", "Woda: przypomnienia (też na zegarek)"),
        CREATINE("creatine", "gainform_creatine", 203, 204, "Kreatyna na pasku", "Kreatyna: przypomnienia (też na zegarek)");

        final String id, prefs, chBar, chRemind, barName, remindName;
        final int bar, remind;

        Item(String id, String prefs, int bar, int remind, String barName, String remindName) {
            this.id = id;
            this.prefs = prefs;
            this.bar = bar;
            this.remind = remind;
            this.chBar = id + "_bar";
            this.chRemind = id + "_remind";
            this.barName = barName;
            this.remindName = remindName;
        }

        /** Nieznane i puste (powiadomienia sprzed 3.15.0) to woda. */
        static Item of(String id) {
            return CREATINE.id.equals(id) ? CREATINE : WATER;
        }
    }

    /** Bez przypomnienia, jeśli coś odhaczono przed chwilą. */
    static final long QUIET_MS = 45 * 60_000L;
    private static final String PENDING = "pending:";

    private WaterBar() {}

    // ---------- stan ----------
    private static SharedPreferences prefs(Context c, Item it) {
        return c.getSharedPreferences(it.prefs, Context.MODE_PRIVATE);
    }

    static String day(long ms) {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(ms));
    }

    /** Wypite dziś: stan z aplikacji + to, co dopisano przyciskami i czego aplikacja jeszcze nie odebrała. */
    static int drunk(Context c, Item it) {
        SharedPreferences p = prefs(c, it);
        String today = day(System.currentTimeMillis());
        int base = today.equals(p.getString("date", "")) ? p.getInt("ml", 0) : 0;
        return base + p.getInt(PENDING + today, 0);
    }

    private static boolean todo(Context c, Item it) {
        SharedPreferences p = prefs(c, it);
        String today = day(System.currentTimeMillis());
        boolean skipped = p.getBoolean("skipped", false) && today.equals(p.getString("date", ""));
        int target = p.getInt("target", 0);
        return target > 0 && !skipped && drunk(c, it) < target;
    }

    static synchronized void sync(Context c, Item it, String date, int ml, int target, boolean skipped, boolean bar, boolean remind, int every, int from, int to, String dose, String caps) {
        SharedPreferences p = prefs(c, it);
        SharedPreferences.Editor e = p.edit();
        if (date.equals(p.getString("date", "")) && ml > p.getInt("ml", 0)) e.putLong("last", System.currentTimeMillis());
        e.putString("date", date).putInt("ml", ml).putInt("target", target).putBoolean("skipped", skipped)
            .putBoolean("bar", bar).putBoolean("remind", remind)
            .putInt("every", Math.max(30, every)).putInt("from", from).putInt("to", Math.max(from, to))
            .putString("dose", dose).putString("caps", caps).commit();
        refresh(c, it);
    }

    static synchronized void add(Context c, Item it, int ml) {
        if (ml <= 0) return;
        String key = PENDING + day(System.currentTimeMillis());
        SharedPreferences p = prefs(c, it);
        p.edit().putInt(key, p.getInt(key, 0) + ml).putLong("last", System.currentTimeMillis()).commit();
        NotificationManagerCompat.from(c).cancel(it.remind);
        refresh(c, it);
    }

    static synchronized Map<String, Integer> take(Context c, Item it) {
        SharedPreferences p = prefs(c, it);
        SharedPreferences.Editor e = p.edit();
        Map<String, Integer> out = new HashMap<>();
        for (Map.Entry<String, ?> x : p.getAll().entrySet()) {
            if (!x.getKey().startsWith(PENDING)) continue;
            String date = x.getKey().substring(PENDING.length());
            int ml = (Integer) x.getValue();
            out.put(date, ml);
            e.remove(x.getKey());
            // do czasu odpowiedzi z aplikacji pasek dalej pokazuje pełną sumę
            if (date.equals(day(System.currentTimeMillis()))) {
                int base = date.equals(p.getString("date", "")) ? p.getInt("ml", 0) : 0;
                e.putString("date", date).putInt("ml", base + ml);
                if (base == 0 && !date.equals(p.getString("date", ""))) e.putBoolean("skipped", false);
            }
        }
        e.commit();
        return out;
    }

    // ---------- powiadomienia ----------
    static synchronized void refresh(Context c, Item it) {
        SharedPreferences p = prefs(c, it);
        boolean todo = todo(c, it);
        NotificationManagerCompat nm = NotificationManagerCompat.from(c);
        if (p.getBoolean("bar", false) && todo) post(c, it, it.bar, bar(c, it));
        else nm.cancel(it.bar);
        if (!todo || !p.getBoolean("remind", false)) nm.cancel(it.remind);
        schedule(c, it);
    }

    static synchronized void remind(Context c, Item it) {
        SharedPreferences p = prefs(c, it);
        long now = System.currentTimeMillis();
        int min = minuteOfDay(now);
        // alarm może przyjść spóźniony (oszczędzanie baterii), więc godziny sprawdzamy jeszcze raz
        boolean inHours = min >= p.getInt("from", 0) && min <= p.getInt("to", 1440) + 20;
        if (p.getBoolean("remind", false) && todo(c, it) && inHours && now - p.getLong("last", 0) >= QUIET_MS) {
            NotificationManagerCompat.from(c).cancel(it.remind); // nowe, a nie podmienione: zegarek zawibruje
            post(c, it, it.remind, reminder(c, it));
        }
        refresh(c, it);
    }

    static synchronized boolean test(Context c, Item it) {
        if (!NotificationManagerCompat.from(c).areNotificationsEnabled()) return false;
        NotificationManagerCompat.from(c).cancel(it.remind);
        return post(c, it, it.remind, reminder(c, it));
    }

    private static boolean post(Context c, Item it, int id, Notification n) {
        channels(c, it);
        try {
            NotificationManagerCompat.from(c).notify(id, n);
            return true;
        } catch (SecurityException e) {
            return false; // brak zgody na powiadomienia
        }
    }

    private static void channels(Context c, Item it) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel bar = new NotificationChannel(it.chBar, it.barName, NotificationManager.IMPORTANCE_LOW);
        bar.setShowBadge(false);
        nm.createNotificationChannel(bar);
        // HIGH bez dźwięku: wyskakuje na telefonie, bo Zepp przekazuje na zegarek to, co wyskakuje
        NotificationChannel rem = new NotificationChannel(it.chRemind, it.remindName, NotificationManager.IMPORTANCE_HIGH);
        rem.setSound(null, null);
        rem.enableVibration(true);
        nm.createNotificationChannel(rem);
    }

    static String litres(int ml) {
        String s = String.format(Locale.US, "%.2f", ml / 1000.0).replaceAll("0+$", "").replaceAll("\\.$", "");
        return s.replace('.', ',') + " l";
    }

    /** Kreatyna w gramach, np. ": 5 g" (gramy przychodzą z aplikacji). */
    private static String dose(Context c) {
        String g = prefs(c, Item.CREATINE).getString("dose", "");
        return g.isEmpty() ? "" : ": " + g;
    }

    private static String creatineText(Context c, boolean done) {
        String caps = prefs(c, Item.CREATINE).getString("caps", "");
        return (caps.isEmpty() ? "" : caps + ", ") + (done ? "dziś już wzięta" : "dzisiejsza porcja czeka");
    }

    private static NotificationCompat.Builder base(Context c, Item it, String channel) {
        int icon = c.getResources().getIdentifier("ic_stat_setbook", "drawable", c.getPackageName());
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, channel)
            .setSmallIcon(icon != 0 ? icon : android.R.drawable.ic_dialog_info)
            .setColor(0xFFFF6A1A)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_REMINDER);
        if (it == Item.WATER) {
            b.addAction(0, "+250 ml", broadcast(c, it, ACTION_ADD, 250));
            b.addAction(0, "+500 ml", broadcast(c, it, ACTION_ADD, 500));
        } else {
            b.addAction(0, "✓ Wzięta", broadcast(c, it, ACTION_ADD, Math.max(1000, prefs(c, it).getInt("target", 0))));
        }
        Intent open = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (open != null) b.setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return b;
    }

    private static Notification bar(Context c, Item it) {
        int ml = drunk(c, it), target = prefs(c, it).getInt("target", 0);
        return base(c, it, it.chBar)
            .setContentTitle(it == Item.WATER ? "💧 Woda: " + litres(ml) + " z " + litres(target) : "💊 Kreatyna" + dose(c))
            .setContentText(it == Item.WATER ? "Zostało " + litres(target - ml) : creatineText(c, false))
            .setProgress(it == Item.WATER ? target : 0, ml, false)
            .setOngoing(true)
            .setAutoCancel(false)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setLocalOnly(true) // bez dublowania na zegarku
            .setDeleteIntent(broadcast(c, it, ACTION_REFRESH, 0)) // Android 14+ pozwala odsunąć przypięte: wraca od razu
            .build();
    }

    private static Notification reminder(Context c, Item it) {
        int ml = drunk(c, it), target = prefs(c, it).getInt("target", 0);
        String text = it == Item.CREATINE ? creatineText(c, ml >= target) : litres(ml) + " z " + litres(target) + (ml < target ? ". Zostało " + litres(target - ml) : ". Cel zaliczony");
        return base(c, it, it.chRemind)
            .setContentTitle(it == Item.WATER ? "💧 Wypij wodę" : "💊 Weź kreatynę" + dose(c))
            .setContentText(text)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .build();
    }

    // ---------- alarmy ----------
    private static PendingIntent broadcast(Context c, Item it, String action, int ml) {
        Intent i = new Intent(c, WaterReceiver.class).setAction(action).putExtra(EXTRA_ML, ml).putExtra(EXTRA_ITEM, it.id);
        // numer rozróżnia wodę i kreatynę, bo Android nie porównuje dodatków intencji
        return PendingIntent.getBroadcast(c, it.ordinal() * 100_000 + ml, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static int minuteOfDay(long ms) {
        Calendar k = Calendar.getInstance();
        k.setTimeInMillis(ms);
        return k.get(Calendar.HOUR_OF_DAY) * 60 + k.get(Calendar.MINUTE);
    }

    private static long at(long now, int addDays, int minute) {
        Calendar k = Calendar.getInstance();
        k.setTimeInMillis(now);
        k.add(Calendar.DAY_OF_YEAR, addDays);
        k.set(Calendar.HOUR_OF_DAY, minute / 60);
        k.set(Calendar.MINUTE, minute % 60);
        k.set(Calendar.SECOND, 0);
        k.set(Calendar.MILLISECOND, 0);
        return k.getTimeInMillis();
    }

    static long nextReminder(long now, int from, int to, int every) {
        for (int m = from; m <= to; m += every) {
            long t = at(now, 0, m);
            if (t > now) return t;
        }
        return at(now, 1, from);
    }

    private static void schedule(Context c, Item it) {
        SharedPreferences p = prefs(c, it);
        AlarmManager am = c.getSystemService(AlarmManager.class);
        long now = System.currentTimeMillis();
        PendingIntent midnight = broadcast(c, it, ACTION_REFRESH, 0), rem = broadcast(c, it, ACTION_REMIND, 0);
        boolean on = p.getInt("target", 0) > 0;
        // po północy zaczyna się nowy dzień i pasek wraca od zera
        if (on && p.getBoolean("bar", false)) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at(now, 1, 1), midnight);
        else am.cancel(midnight);
        if (on && p.getBoolean("remind", false)) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextReminder(now, p.getInt("from", 540), p.getInt("to", 1260), p.getInt("every", 120)), rem);
        else am.cancel(rem);
    }
}
