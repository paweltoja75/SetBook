package pl.gainform.water;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.ref.WeakReference;
import java.util.Map;

@CapacitorPlugin(name = "Water")
public class WaterPlugin extends Plugin {
    private static WeakReference<WaterPlugin> live = new WeakReference<>(null);

    @Override
    public void load() {
        live = new WeakReference<>(this);
    }

    /** Dotknięto przycisku na powiadomieniu, gdy aplikacja działa: niech od razu odbierze wpis. */
    static void notifyAdded() {
        WaterPlugin p = live.get();
        if (p != null) p.notifyListeners("added", new JSObject());
    }

    private static WaterBar.Item item(PluginCall call) {
        return WaterBar.Item.of(call.getString("item", "water"));
    }

    /** Stan z aplikacji: ile wypito (albo wzięto), jaki cel i jakie ustawienia przypomnień. */
    @PluginMethod
    public void sync(PluginCall call) {
        WaterBar.sync(
            getContext(),
            item(call),
            call.getString("date", ""),
            call.getInt("ml", 0),
            call.getInt("targetMl", 0),
            Boolean.TRUE.equals(call.getBoolean("skipped", false)),
            Boolean.TRUE.equals(call.getBoolean("bar", false)),
            Boolean.TRUE.equals(call.getBoolean("remind", false)),
            call.getInt("everyMin", 120),
            call.getInt("fromMin", 9 * 60),
            call.getInt("toMin", 21 * 60),
            call.getString("dose", ""),
            call.getString("caps", "")
        );
        call.resolve();
    }

    /** Oddaje (jeden raz) to, co dopisano przyciskami na powiadomieniu: { days: { "2026-12-26": 500 } }. */
    @PluginMethod
    public void take(PluginCall call) {
        JSObject days = new JSObject();
        for (Map.Entry<String, Integer> e : WaterBar.take(getContext(), item(call)).entrySet()) days.put(e.getKey(), e.getValue());
        JSObject out = new JSObject();
        out.put("days", days);
        call.resolve(out);
    }

    /** Wysyła przypomnienie od razu, żeby sprawdzić, czy zegarek je pokazuje. */
    @PluginMethod
    public void test(PluginCall call) {
        JSObject out = new JSObject();
        out.put("sent", WaterBar.test(getContext(), item(call)));
        call.resolve(out);
    }
}
