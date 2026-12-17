package id.bryan.dompet.capture;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import id.bryan.dompet.MainActivity;
import id.bryan.dompet.R;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONObject;

/**
 * Posts the approval notification (Setujui / Tolak / Isi sendiri) and applies the decisions.
 * {@link #buildTx}, {@link #title} and {@link #body} are pure and unit-tested.
 */
public final class Approver {

    private static final String TAG = "DompetApprover";

    public static final String CHANNEL = "konfirmasi";
    public static final String CHANNEL_NAME = "Konfirmasi pengeluaran";

    public static final String ACTION_APPROVE = "id.bryan.dompet.capture.APPROVE";
    public static final String ACTION_REJECT = "id.bryan.dompet.capture.REJECT";
    public static final String ACTION_OPEN = "id.bryan.dompet.capture.OPEN";
    public static final String EXTRA_ID = "id.bryan.dompet.CAPTURE_ID";

    private Approver() {}

    // ------------------------------------------------------------------ notification

    public static int notificationId(String captureId) {
        return captureId == null ? 0 : (captureId.hashCode() & 0x7fffffff);
    }

    /** Unique per capture and action (0 = body, 1 = Setujui, 2 = Tolak, 3 = Isi sendiri). */
    static int requestCode(String captureId, int action) {
        return ((captureId.hashCode() & 0x0fffffff) << 2) | (action & 3);
    }

    static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, CHANNEL_NAME, NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("Minta persetujuan untuk tiap pembayaran yang tertangkap");
        nm.createNotificationChannel(ch);
    }

    /** Posts (or replaces) the approval notification of one capture. Never throws. */
    public static void post(Context ctx, JSONObject capture, JSONObject cfg) {
        try {
            if (Build.VERSION.SDK_INT >= 33
                    && ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                Log.w(TAG, "POST_NOTIFICATIONS not granted, capture stays pending in the app");
                return;
            }
            ensureChannel(ctx);
            String id = capture.getString("id");
            boolean canApprove = buildTx(cfg, capture) != null;
            String body = body(cfg, capture);
            String big = canApprove ? body : body + "\nMontra belum dihubungkan, pilih Isi sendiri.";

            PendingIntent open = openIntent(ctx, id, 0);
            NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL)
                    .setSmallIcon(R.drawable.ic_stat_dompet)
                    .setContentTitle(title(cfg, capture))
                    .setContentText(body)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(big))
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setCategory(NotificationCompat.CATEGORY_REMINDER)
                    .setWhen(capture.optLong("postedAt", System.currentTimeMillis()))
                    .setShowWhen(true)
                    .setOnlyAlertOnce(true)
                    .setAutoCancel(true)
                    .setContentIntent(open);
            if (canApprove) {
                b.addAction(0, "Setujui", broadcast(ctx, id, ACTION_APPROVE, 1));
            }
            b.addAction(0, "Tolak", broadcast(ctx, id, ACTION_REJECT, 2));
            b.addAction(0, "Isi sendiri", openIntent(ctx, id, 3));

            NotificationManagerCompat.from(ctx).notify(notificationId(id), b.build());
        } catch (SecurityException se) {
            Log.w(TAG, "notification not allowed", se);
        } catch (Throwable t) {
            Log.e(TAG, "could not post approval notification", t);
        }
    }

    public static void cancel(Context ctx, String captureId) {
        try {
            NotificationManagerCompat.from(ctx).cancel(notificationId(captureId));
        } catch (Throwable ignored) {
            // nothing to cancel
        }
    }

    private static PendingIntent broadcast(Context ctx, String id, String action, int k) {
        Intent i = new Intent(ctx, ActionReceiver.class).setAction(action).putExtra(EXTRA_ID, id);
        return PendingIntent.getBroadcast(ctx, requestCode(id, k), i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent openIntent(Context ctx, String id, int k) {
        Intent i = new Intent(ctx, MainActivity.class)
                .setAction(ACTION_OPEN)
                .putExtra(EXTRA_ID, id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, requestCode(id, k), i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    // ------------------------------------------------------------------ decisions

    /**
     * Setujui: build the tx, mark approved, cancel the notification, then push to Supabase.
     * Blocking (network); call from a background thread.
     * @return the approved capture copy, or null when it was not pending or cannot be approved
     */
    public static JSONObject approve(Context ctx, String id) {
        JSONObject cfg = ConfigStore.get(ctx);
        JSONObject done;
        JSONObject tx;
        String txId;
        synchronized (CaptureStore.class) {
            JSONObject c = CaptureStore.find(ctx, id);
            if (c == null || !"pending".equals(c.optString("status"))) {
                done = null;
                tx = null;
                txId = null;
            } else {
                tx = buildTx(cfg, c);
                if (tx == null) {
                    done = null;
                    txId = null;
                } else {
                    txId = "a" + id;
                    Pipeline.put(c, "status", "approved");
                    Pipeline.put(c, "txId", txId);
                    Pipeline.put(c, "tx", tx);
                    Pipeline.put(c, "decidedAt", System.currentTimeMillis());
                    Pipeline.put(c, "pushed", false);
                    CaptureStore.save(ctx);
                    done = CaptureStore.copy(c);
                }
            }
        }
        if (done == null) {
            JSONObject c = CaptureStore.getCopy(ctx, id);
            // Already decided elsewhere: just clear the stale notification.
            if (c != null && !"pending".equals(c.optString("status"))) cancel(ctx, id);
            return null;
        }
        cancel(ctx, id);
        Pipeline.emit(done);

        if (SupabasePush.push(cfg, txId, tx)) {
            synchronized (CaptureStore.class) {
                JSONObject c = CaptureStore.find(ctx, id);
                if (c != null && txId.equals(Pipeline.str(c, "txId"))) {
                    Pipeline.put(c, "pushed", true);
                    CaptureStore.save(ctx);
                    done = CaptureStore.copy(c);
                }
            }
            Pipeline.emit(done);
        }
        return done;
    }

    public static JSONObject reject(Context ctx, String id) {
        return decide(ctx, id, "rejected", null, null, true);
    }

    /** "Isi sendiri" tapped: the web side opens the add sheet and later calls resolve. */
    public static JSONObject markManual(Context ctx, String id) {
        return decide(ctx, id, "manual", null, null, true);
    }

    /** From the web side ({@code resolve}): any status, optional txId and tx. */
    public static JSONObject resolve(Context ctx, String id, String status, String txId, JSONObject tx) {
        return decide(ctx, id, status, txId, tx, false);
    }

    private static JSONObject decide(Context ctx, String id, String status, String txId, JSONObject tx,
                                     boolean onlyOpen) {
        JSONObject out = null;
        synchronized (CaptureStore.class) {
            JSONObject c = CaptureStore.find(ctx, id);
            if (c != null) {
                String st = c.optString("status");
                boolean open = "pending".equals(st) || "logged".equals(st) || ("manual".equals(st) && !"manual".equals(status));
                if (!onlyOpen || open) {
                    Pipeline.put(c, "status", status);
                    if (txId != null) Pipeline.put(c, "txId", txId);
                    if (tx != null) Pipeline.put(c, "tx", tx);
                    Pipeline.put(c, "decidedAt", System.currentTimeMillis());
                    CaptureStore.save(ctx);
                    out = CaptureStore.copy(c);
                }
            }
        }
        cancel(ctx, id);
        if (out != null) Pipeline.emit(out);
        return out;
    }

    // ------------------------------------------------------------------ pure builders

    /**
     * The tx for an approval, in the shape the web side stores, or null when the needed wallet(s)
     * are not mapped (then the notification offers only Isi sendiri and Tolak).
     */
    public static JSONObject buildTx(JSONObject cfg, JSONObject c) {
        String dir = c.optString("dir");
        String source = Pipeline.str(c, "source");
        String wallet;
        String toWallet = null;
        String type;
        String category;
        String note;
        if ("topup".equals(dir)) {
            String pair = Pipeline.str(c, "pair");
            wallet = ConfigStore.walletFor(cfg, pair);
            toWallet = ConfigStore.walletFor(cfg, source);
            if (wallet == null || toWallet == null || wallet.equals(toWallet)) return null;
            type = "transfer";
            category = null;
            note = "Top up " + Parser.sourceLabel(source);
        } else if ("in".equals(dir) || "out".equals(dir)) {
            wallet = ConfigStore.walletFor(cfg, source);
            if (wallet == null) return null;
            type = dir;
            category = ConfigStore.guessCategory(cfg, c);
            String m = Pipeline.str(c, "merchant");
            note = m != null ? m : c.optString("app", "");
        } else {
            return null;
        }
        long postedAt = c.optLong("postedAt", System.currentTimeMillis());
        JSONObject tx = new JSONObject();
        Pipeline.put(tx, "date", localDate(postedAt));
        Pipeline.put(tx, "type", type);
        Pipeline.put(tx, "amount", c.optLong("amount"));
        Pipeline.put(tx, "wallet", wallet);
        Pipeline.put(tx, "toWallet", toWallet != null ? toWallet : JSONObject.NULL);
        Pipeline.put(tx, "category", category != null ? category : JSONObject.NULL);
        Pipeline.put(tx, "fee", 0);
        Pipeline.put(tx, "note", note);
        Pipeline.put(tx, "debt", JSONObject.NULL);
        Pipeline.put(tx, "debtRole", JSONObject.NULL);
        Pipeline.put(tx, "recurring", JSONObject.NULL);
        Pipeline.put(tx, "adjust", false);
        Pipeline.put(tx, "createdAt", postedAt);
        Pipeline.put(tx, "deleted", false);
        Pipeline.put(tx, "auto", c.optString("id"));
        return tx;
    }

    /** Phone's local date of a timestamp, "YYYY-MM-DD". */
    public static String localDate(long ms) {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        f.setTimeZone(TimeZone.getDefault());
        return f.format(new Date(ms));
    }

    /** "−Rp25.000 · GoPay", "+Rp50.000 · BCA", "⇄Rp100.000 · BCA → GoPay". */
    public static String title(JSONObject cfg, JSONObject c) {
        String dir = c.optString("dir");
        String sign = "in".equals(dir) ? "+" : "topup".equals(dir) ? "⇄" : "−";
        String where = walletLabel(cfg, c, Pipeline.str(c, "source"));
        if ("topup".equals(dir)) {
            String pair = Pipeline.str(c, "pair");
            if (pair != null) where = walletLabel(cfg, c, pair) + " → " + where;
        }
        return sign + Parser.formatRupiah(c.optLong("amount")) + " · " + where;
    }

    /** "Kopi Kenangan → Makan & Minum"; top-ups: "Top up GoPay dari BCA". */
    public static String body(JSONObject cfg, JSONObject c) {
        String dir = c.optString("dir");
        if ("topup".equals(dir)) {
            String s = "Top up " + walletLabel(cfg, c, Pipeline.str(c, "source"));
            String pair = Pipeline.str(c, "pair");
            return pair != null ? s + " dari " + walletLabel(cfg, c, pair) : s;
        }
        String m = Pipeline.str(c, "merchant");
        String who = m != null ? m : c.optString("app", "Tanpa nama");
        return who + " → " + ConfigStore.catName(cfg, ConfigStore.guessCategory(cfg, c));
    }

    private static String walletLabel(JSONObject cfg, JSONObject c, String source) {
        String name = ConfigStore.walletName(cfg, ConfigStore.walletFor(cfg, source));
        if (name != null) return name;
        if (source == null || "other".equals(source)) return c.optString("app", "Lainnya");
        return Parser.sourceLabel(source);
    }
}
