package id.bryan.dompet;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import id.bryan.dompet.capture.Approver;
import id.bryan.dompet.capture.PayCapturePlugin;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(PayCapturePlugin.class);
        if (savedInstanceState != null && getIntent() != null) {
            // Recreated (rotation, process death): the "Isi sendiri" tap was already handled.
            getIntent().removeExtra(Approver.EXTRA_ID);
        }
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    /**
     * Called for taps while the app runs, and also by BridgeActivity.load() with the launch intent
     * during onCreate, so the cold-start case is handled here too.
     */
    @Override
    protected void onNewIntent(Intent intent) {
        handleCaptureIntent(intent);
        super.onNewIntent(intent);
    }

    private void handleCaptureIntent(Intent intent) {
        if (intent == null) return;
        final String id = intent.getStringExtra(Approver.EXTRA_ID);
        if (id == null) return;
        intent.removeExtra(Approver.EXTRA_ID);
        final android.content.Context app = getApplicationContext();
        Approver.cancel(app, id);
        new Thread(() -> {
            try {
                Approver.markManual(app, id);
            } catch (Throwable ignored) {
                // the web side still opens the capture
            }
        }, "dompet-manual").start();
        PayCapturePlugin.deliverOpen(id);
    }
}
