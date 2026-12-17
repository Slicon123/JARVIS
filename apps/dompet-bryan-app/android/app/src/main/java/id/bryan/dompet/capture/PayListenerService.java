package id.bryan.dompet.capture;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.util.Log;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Hands every posted notification to {@link Pipeline}. Never lets an exception escape. */
public class PayListenerService extends NotificationListenerService {

    private static final String TAG = "DompetListener";
    private static final ExecutorService WORKER = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "dompet-capture");
        t.setDaemon(true);
        return t;
    });

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            if (sbn == null) return;
            final String pkg = sbn.getPackageName();
            if (pkg == null || pkg.equals(getPackageName())) return;
            Notification n = sbn.getNotification();
            if (n == null) return;
            if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
            if ((n.flags & Notification.FLAG_ONGOING_EVENT) != 0) return;
            if ((n.flags & Notification.FLAG_FOREGROUND_SERVICE) != 0) return;
            if (sbn.isOngoing()) return;

            Bundle ex = n.extras;
            if (ex == null) return;
            final String title = str(ex.getCharSequence(Notification.EXTRA_TITLE));
            String text = str(ex.getCharSequence(Notification.EXTRA_TEXT));
            String big = str(ex.getCharSequence(Notification.EXTRA_BIG_TEXT));
            if (big != null && (text == null || big.length() > text.length())) text = big;
            if (text == null) {
                CharSequence[] lines = ex.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);
                if (lines != null && lines.length > 0) {
                    StringBuilder sb = new StringBuilder();
                    for (CharSequence l : lines) {
                        if (l == null) continue;
                        if (sb.length() > 0) sb.append('\n');
                        sb.append(l);
                    }
                    text = sb.toString();
                }
            }
            if (title == null && text == null) return;
            final String body = text;
            final long postedAt = sbn.getPostTime() > 0 ? sbn.getPostTime() : System.currentTimeMillis();
            WORKER.execute(() -> {
                try {
                    Pipeline.process(getApplicationContext(), pkg, title, body, postedAt);
                } catch (Throwable t) {
                    Log.e(TAG, "pipeline failed for " + pkg, t);
                }
            });
        } catch (Throwable t) {
            Log.e(TAG, "listener failed", t);
        }
    }

    private static String str(CharSequence cs) {
        if (cs == null) return null;
        String s = cs.toString().trim();
        return s.isEmpty() ? null : s;
    }
}
