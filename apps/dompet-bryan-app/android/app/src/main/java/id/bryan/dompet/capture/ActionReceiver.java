package id.bryan.dompet.capture;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

/** Handles the Setujui and Tolak buttons of the approval notification. */
public class ActionReceiver extends BroadcastReceiver {

    private static final String TAG = "DompetAction";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        final String action = intent.getAction();
        final String id = intent.getStringExtra(Approver.EXTRA_ID);
        if (id == null || action == null) return;
        final Context app = context.getApplicationContext();
        final PendingResult pending = goAsync();
        new Thread(() -> {
            try {
                if (Approver.ACTION_APPROVE.equals(action)) {
                    Approver.approve(app, id);
                } else if (Approver.ACTION_REJECT.equals(action)) {
                    Approver.reject(app, id);
                }
            } catch (Throwable t) {
                Log.e(TAG, "action failed", t);
            } finally {
                pending.finish();
            }
        }, "dompet-action").start();
    }
}
