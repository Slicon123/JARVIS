package id.bryan.dompet.capture;

import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.util.Log;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONObject;

/**
 * Parse, de-duplicate, store, then ask. Used by {@link PayListenerService} and by the plugin's
 * {@code simulate}. The decision logic lives in {@link #evaluate} (pure, unit-tested).
 */
public final class Pipeline {

    private static final String TAG = "DompetPipeline";

    static final long DEDUPE_MS = 10 * 60_000L;
    static final long TRANSFER_MS = 5 * 60_000L;
    static final long SAME_EVENT_MS = 3 * 60_000L;

    private Pipeline() {}

    // ------------------------------------------------------------------ app-alive hook

    /** Set by the plugin while the app runs; receives a copy of every capture added or changed. */
    public interface Listener {
        void onCapture(JSONObject capture);
    }

    private static volatile Listener listener;

    public static void setListener(Listener l) {
        listener = l;
    }

    static void emit(JSONObject capture) {
        Listener l = listener;
        if (l == null || capture == null) return;
        try {
            l.onCapture(CaptureStore.copy(capture));
        } catch (Throwable t) {
            Log.w(TAG, "listener failed", t);
        }
    }

    // ------------------------------------------------------------------ Android entry

    /**
     * Runs one notification through the pipeline.
     * @return a copy of the new capture (status may be "dup"/"logged"), or null when dropped.
     */
    public static JSONObject process(Context ctx, String pkg, String title, String text, long postedAt) {
        if (pkg == null || pkg.equals(ctx.getPackageName())) return null;
        JSONObject cfg = ConfigStore.get(ctx);
        if (!ConfigStore.isEnabled(cfg)) return null;
        String app = appLabel(ctx, pkg);

        Result r;
        JSONObject captureCopy;
        List<JSONObject> notifyCopies = new ArrayList<>();
        List<JSONObject> changedCopies = new ArrayList<>();
        synchronized (CaptureStore.class) {
            List<JSONObject> store = CaptureStore.live(ctx);
            r = evaluate(cfg, store, pkg, app, title, text, postedAt);
            if (r.capture == null && r.changed.isEmpty()) return null;
            if (r.capture != null) CaptureStore.add(ctx, r.capture);
            CaptureStore.save(ctx);
            captureCopy = CaptureStore.copy(r.capture);
            for (JSONObject n : r.notify) notifyCopies.add(CaptureStore.copy(n));
            for (JSONObject c : r.changed) changedCopies.add(CaptureStore.copy(c));
        }
        for (JSONObject n : notifyCopies) Approver.post(ctx, n, cfg);
        for (JSONObject c : changedCopies) emit(c);
        if (captureCopy != null) emit(captureCopy);
        return captureCopy;
    }

    static String appLabel(Context ctx, String pkg) {
        String known = Parser.labelForPackage(pkg);
        if (known != null) return known;
        try {
            PackageManager pm = ctx.getPackageManager();
            ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
            CharSequence l = pm.getApplicationLabel(ai);
            if (l != null && l.length() > 0) return l.toString();
        } catch (Throwable ignored) {
            // package not visible (Android 11 package visibility) or uninstalled
        }
        return pkg;
    }

    // ------------------------------------------------------------------ pure decision

    /** What {@link #evaluate} decided. Objects in {@code changed}/{@code notify} are the live store objects. */
    public static final class Result {
        /** New capture to add, or null when dropped (not a payment, or a repeat of the same notification). */
        public JSONObject capture;
        /** Existing captures that were changed in place (merged top-up, enriched pair, now watched). */
        public final List<JSONObject> changed = new ArrayList<>();
        /** Captures whose approval notification must be (re)posted. */
        public final List<JSONObject> notify = new ArrayList<>();
    }

    /**
     * @param store existing captures, newest first (objects may be modified in place)
     */
    public static Result evaluate(JSONObject cfg, List<JSONObject> store, String pkg, String app,
                                  String title, String text, long postedAt) {
        Result r = new Result();
        if (!ConfigStore.isEnabled(cfg)) return r;
        Parser.Parsed p = Parser.parse(pkg, title, text);
        if (p == null) return r;

        String pkgSource = Parser.sourceForPackage(pkg);
        if ("other".equals(pkgSource) && !"topup".equals(p.dir)) {
            String cfgSource = ConfigStore.sourceFor(cfg, pkg);
            if (cfgSource != null && !"sms".equals(cfgSource) && !"other".equals(cfgSource)) p.source = cfgSource;
        }
        boolean watched = ConfigStore.isWatched(cfg, pkg);
        String norm = Parser.normalize(nz(title) + "\n" + nz(text));

        // 1. Same notification again (an update of the same notification): drop.
        for (JSONObject e : store) {
            if (Math.abs(e.optLong("postedAt") - postedAt) > DEDUPE_MS) continue;
            if (!pkg.equals(e.optString("pkg"))) continue;
            if (e.optLong("amount") != p.amount) continue;
            String en = Parser.normalize(e.optString("title", "") + "\n" + e.optString("text", ""));
            if (en.equals(norm)) return r;
        }

        JSONObject c = newCapture(pkg, app, title, text, postedAt, p, watched);

        // 2. The same money movement already seen from another app.
        for (JSONObject e : store) {
            if (pkg.equals(e.optString("pkg"))) continue;
            if (e.optLong("amount") != p.amount) continue;
            String st = e.optString("status");
            if ("dup".equals(st) || "rejected".equals(st) || "ignored".equals(st)) continue;
            long dt = Math.abs(e.optLong("postedAt") - postedAt);
            boolean same = dt <= SAME_EVENT_MS
                    && e.optString("dir").equals(p.dir)
                    && e.optString("source").equals(p.source);
            boolean transfer = !same && dt <= TRANSFER_MS && isTransferPair(e, c);
            if (!same && !transfer) continue;

            put(c, "status", "dup");
            put(c, "dupOf", e.optString("id"));

            if ("pending".equals(st) || "logged".equals(st)) {
                boolean changed = false;
                if (transfer || ("topup".equals(p.dir) && "topup".equals(e.optString("dir")))) {
                    JSONObject walletSide = transfer ? (isWalletPkg(e) ? e : c) : e;
                    JSONObject bankSide = transfer ? (walletSide == e ? c : e) : c;
                    String wallet = transfer ? Parser.sourceForPackage(walletSide.optString("pkg"))
                            : e.optString("source");
                    String bank = transfer ? bankOf(bankSide) : str(c, "pair");
                    if (!"topup".equals(e.optString("dir"))) {
                        put(e, "dir", "topup");
                        changed = true;
                    }
                    if (wallet != null && Parser.isEwallet(wallet) && !wallet.equals(e.optString("source"))) {
                        put(e, "source", wallet);
                        changed = true;
                    }
                    if (bank != null && Parser.isBank(bank) && str(e, "pair") == null) {
                        put(e, "pair", bank);
                        changed = true;
                    }
                    if (changed && transfer && "topup".equals(e.optString("dir")) && !e.isNull("merchant")) {
                        put(e, "merchant", JSONObject.NULL);
                    }
                }
                if (watched && !e.optBoolean("watched")) {
                    put(e, "watched", true);
                    if ("logged".equals(st)) put(e, "status", "pending");
                    changed = true;
                }
                if (changed) {
                    r.changed.add(e);
                    if ("pending".equals(e.optString("status")) && e.optBoolean("watched")) r.notify.add(e);
                }
            }
            break;
        }

        r.capture = c;
        if ("pending".equals(c.optString("status"))) r.notify.add(c);
        return r;
    }

    private static JSONObject newCapture(String pkg, String app, String title, String text, long postedAt,
                                         Parser.Parsed p, boolean watched) {
        JSONObject c = new JSONObject();
        int h = (pkg + "|" + nz(title) + "|" + nz(text)).hashCode() & 0xffff;
        put(c, "id", "c" + Long.toString(postedAt, 36) + String.format(Locale.ROOT, "%04x", h));
        put(c, "pkg", pkg);
        put(c, "app", app != null ? app : pkg);
        put(c, "title", nz(title));
        put(c, "text", nz(text));
        put(c, "postedAt", postedAt);
        put(c, "amount", p.amount);
        put(c, "dir", p.dir);
        put(c, "merchant", p.merchant != null ? p.merchant : JSONObject.NULL);
        put(c, "source", p.source);
        put(c, "watched", watched);
        put(c, "status", watched ? "pending" : "logged");
        put(c, "dupOf", JSONObject.NULL);
        put(c, "pair", p.pair != null ? p.pair : JSONObject.NULL);
        put(c, "txId", JSONObject.NULL);
        put(c, "tx", JSONObject.NULL);
        put(c, "decidedAt", JSONObject.NULL);
        put(c, "pushed", false);
        return c;
    }

    /** One capture from a bank app/SMS (debit or top-up) and one from an e-wallet app (top-up or income). */
    static boolean isTransferPair(JSONObject a, JSONObject b) {
        JSONObject bank;
        JSONObject wallet;
        if (isBankPkg(a) && isWalletPkg(b)) {
            bank = a;
            wallet = b;
        } else if (isBankPkg(b) && isWalletPkg(a)) {
            bank = b;
            wallet = a;
        } else {
            return false;
        }
        String bd = bank.optString("dir");
        String wd = wallet.optString("dir");
        boolean bankOk = "out".equals(bd) || "topup".equals(bd);
        boolean walletOk = "topup".equals(wd) || "in".equals(wd);
        if (!bankOk || !walletOk) return false;
        // A bank top-up already aimed at a different e-wallet is not this one.
        if ("topup".equals(bd)) {
            String target = bank.optString("source");
            String w = Parser.sourceForPackage(wallet.optString("pkg"));
            if (Parser.isEwallet(target) && !target.equals(w)) return false;
        }
        return true;
    }

    private static boolean isBankPkg(JSONObject c) {
        String s = Parser.sourceForPackage(c.optString("pkg"));
        return Parser.isBank(s) || "sms".equals(s);
    }

    private static boolean isWalletPkg(JSONObject c) {
        return Parser.isEwallet(Parser.sourceForPackage(c.optString("pkg")));
    }

    /** The bank of a bank-side capture: its pair when it is already a top-up, else its source. */
    private static String bankOf(JSONObject bankSide) {
        if ("topup".equals(bankSide.optString("dir"))) {
            String pair = str(bankSide, "pair");
            if (pair != null) return pair;
        }
        String s = bankSide.optString("source");
        return Parser.isBank(s) ? s : null;
    }

    static String str(JSONObject o, String key) {
        if (o == null || o.isNull(key)) return null;
        String s = o.optString(key, "");
        return s.isEmpty() ? null : s;
    }

    static void put(JSONObject o, String key, Object value) {
        try {
            o.put(key, value);
        } catch (Exception ignored) {
            // only fails for NaN/inf numbers or null keys, which never happen here
        }
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }
}
