package pl.gainform.water;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Działa także wtedy, gdy aplikacja jest zamknięta: przyciski, odsunięcie powiadomienia, północ, restart telefonu. */
public class WaterReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        String action = intent.getAction();
        WaterBar.Item it = WaterBar.Item.of(intent.getStringExtra(WaterBar.EXTRA_ITEM));
        if (WaterBar.ACTION_ADD.equals(action)) {
            WaterBar.add(ctx, it, intent.getIntExtra(WaterBar.EXTRA_ML, 0));
            WaterPlugin.notifyAdded();
        } else if (WaterBar.ACTION_REMIND.equals(action)) {
            WaterBar.remind(ctx, it);
        } else {
            for (WaterBar.Item x : WaterBar.Item.values()) WaterBar.refresh(ctx, x);
        }
    }
}
