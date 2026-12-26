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
 * Dwa powiadomienia o wodzie:
 * 1. przypięte i ciche na telefonie, znika po wypełnieniu celu dnia,
 * 2. zwykłe przypomnienie co kilka godzin. Zegarki pokazują zwykłe powiadomienia, a przypięte często pomijają.
 */
final class WaterBar {
    static final String ACTION_ADD = "pl.gainform.water.ADD";
    static final String ACTION_REMIND = "pl.gainform.water.REMIND";
    static final String ACTION_REFRESH = "pl.gainform.water.REFRESH";
    static final String EXTRA_ML = "ml";
    static final int ID_BAR = 201, ID_REMIND = 202;
    static final String CH_BAR = "water_bar", CH_REMIND = "water_remind";
    /** Bez przypomnienia, jeśli ktoś pił przed chwilą. */
    static final long QUIET_MS = 45 * 60_000L;
    private static final String PENDING = "pending:";

    private WaterBar() {}

    // ---------- stan ----------
    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("gainform_water", Context.MODE_PRIVATE);
    }

    static String day(long ms) {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(ms));
    }

    /** Wypite dziś: stan z aplikacji + to, co dopisano przyciskami i czego aplikacja jeszcze nie odebrała. */
    static int drunk(Context c) {
        SharedPreferences p = prefs(c);
        String today = day(System.currentTimeMillis());
        int base = today.equals(p.getString("date", "")) ? p.getInt("ml", 0) : 0;
        return base + p.getInt(PENDING + today, 0);
    }

    private static boolean todo(Context c) {
        SharedPreferences p = prefs(c);
        String today = day(System.currentTimeMillis());
        boolean skipped = p.getBoolean("skipped", false) && today.equals(p.getString("date", ""));
        int target = p.getInt("target", 0);
        return target > 0 && !skipped && drunk(c) < target;
    }

    static synchronized void sync(Context c, String date, int ml, int target, boolean skipped, boolean bar, boolean remind, int every, int from, int to) {
        SharedPreferences p = prefs(c);
        SharedPreferences.Editor e = p.edit();
        if (date.equals(p.getString("date", "")) && ml > p.getInt("ml", 0)) e.putLong("last", System.currentTimeMillis());
        e.putString("date", date).putInt("ml", ml).putInt("target", target).putBoolean("skipped", skipped)
            .putBoolean("bar", bar).putBoolean("remind", remind)
            .putInt("every", Math.max(30, every)).putInt("from", from).putInt("to", to).commit();
        refresh(c);
    }

    static synchronized void add(Context c, int ml) {
        if (ml <= 0) return;
        String key = PENDING + day(System.currentTimeMillis());
        SharedPreferences p = prefs(c);
        p.edit().putInt(key, p.getInt(key, 0) + ml).putLong("last", System.currentTimeMillis()).commit();
        NotificationManagerCompat.from(c).cancel(ID_REMIND);
        refresh(c);
    }

    static synchronized Map<String, Integer> take(Context c) {
        SharedPreferences p = prefs(c);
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
    static synchronized void refresh(Context c) {
        SharedPreferences p = prefs(c);
        boolean todo = todo(c);
        NotificationManagerCompat nm = NotificationManagerCompat.from(c);
        if (p.getBoolean("bar", false) && todo) post(c, ID_BAR, bar(c));
        else nm.cancel(ID_BAR);
        if (!todo || !p.getBoolean("remind", false)) nm.cancel(ID_REMIND);
        schedule(c);
    }

    static synchronized void remind(Context c) {
        SharedPreferences p = prefs(c);
        long now = System.currentTimeMillis();
        int min = minuteOfDay(now);
        // alarm może przyjść spóźniony (oszczędzanie baterii), więc godziny sprawdzamy jeszcze raz
        boolean inHours = min >= p.getInt("from", 0) && min <= p.getInt("to", 1440) + 20;
        if (p.getBoolean("remind", false) && todo(c) && inHours && now - p.getLong("last", 0) >= QUIET_MS) {
            NotificationManagerCompat.from(c).cancel(ID_REMIND); // nowe, a nie podmienione: zegarek zawibruje
            post(c, ID_REMIND, reminder(c));
        }
        refresh(c);
    }

    static synchronized boolean test(Context c) {
        if (!NotificationManagerCompat.from(c).areNotificationsEnabled()) return false;
        NotificationManagerCompat.from(c).cancel(ID_REMIND);
        return post(c, ID_REMIND, reminder(c));
    }

    private static boolean post(Context c, int id, Notification n) {
        channels(c);
        try {
            NotificationManagerCompat.from(c).notify(id, n);
            return true;
        } catch (SecurityException e) {
            return false; // brak zgody na powiadomienia
        }
    }

    private static void channels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel bar = new NotificationChannel(CH_BAR, "Woda na pasku", NotificationManager.IMPORTANCE_LOW);
        bar.setShowBadge(false);
        nm.createNotificationChannel(bar);
        // HIGH bez dźwięku: wyskakuje na telefonie, bo Zepp przekazuje na zegarek to, co wyskakuje
        NotificationChannel rem = new NotificationChannel(CH_REMIND, "Woda: przypomnienia (też na zegarek)", NotificationManager.IMPORTANCE_HIGH);
        rem.setSound(null, null);
        rem.enableVibration(true);
        nm.createNotificationChannel(rem);
    }

    static String litres(int ml) {
        String s = String.format(Locale.US, "%.2f", ml / 1000.0).replaceAll("0+$", "").replaceAll("\\.$", "");
        return s.replace('.', ',') + " l";
    }

    private static NotificationCompat.Builder base(Context c, String channel) {
        int icon = c.getResources().getIdentifier("ic_stat_setbook", "drawable", c.getPackageName());
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, channel)
            .setSmallIcon(icon != 0 ? icon : android.R.drawable.ic_dialog_info)
            .setColor(0xFFFF6A1A)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .addAction(0, "+250 ml", broadcast(c, ACTION_ADD, 250))
            .addAction(0, "+500 ml", broadcast(c, ACTION_ADD, 500));
        Intent open = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (open != null) b.setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return b;
    }

    private static Notification bar(Context c) {
        int ml = drunk(c), target = prefs(c).getInt("target", 0);
        return base(c, CH_BAR)
            .setContentTitle("💧 Woda: " + litres(ml) + " z " + litres(target))
            .setContentText("Zostało " + litres(target - ml))
            .setProgress(target, ml, false)
            .setOngoing(true)
            .setAutoCancel(false)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setLocalOnly(true) // bez dublowania na zegarku
            .setDeleteIntent(broadcast(c, ACTION_REFRESH, 0)) // Android 14+ pozwala odsunąć przypięte: wraca od razu
            .build();
    }

    private static Notification reminder(Context c) {
        int ml = drunk(c), target = prefs(c).getInt("target", 0);
        String text = litres(ml) + " z " + litres(target) + (ml < target ? ". Zostało " + litres(target - ml) : ". Cel zaliczony");
        return base(c, CH_REMIND)
            .setContentTitle("💧 Wypij wodę")
            .setContentText(text)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .build();
    }

    // ---------- alarmy ----------
    private static PendingIntent broadcast(Context c, String action, int ml) {
        Intent i = new Intent(c, WaterReceiver.class).setAction(action).putExtra(EXTRA_ML, ml);
        return PendingIntent.getBroadcast(c, ml, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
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

    private static void schedule(Context c) {
        SharedPreferences p = prefs(c);
        AlarmManager am = c.getSystemService(AlarmManager.class);
        long now = System.currentTimeMillis();
        PendingIntent midnight = broadcast(c, ACTION_REFRESH, 0), rem = broadcast(c, ACTION_REMIND, 0);
        boolean on = p.getInt("target", 0) > 0;
        // po północy zaczyna się nowy dzień i pasek wraca od zera
        if (on && p.getBoolean("bar", false)) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at(now, 1, 1), midnight);
        else am.cancel(midnight);
        if (on && p.getBoolean("remind", false)) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextReminder(now, p.getInt("from", 540), p.getInt("to", 1260), p.getInt("every", 120)), rem);
        else am.cancel(rem);
    }
}
