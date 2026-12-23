package id.bryan.dompet.capture;

import android.content.Context;
import android.util.Log;
import java.io.File;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * {@code config.json} in filesDir, written by the web side through {@code setConfig}.
 * The pure helpers (isWatched, walletFor, guessCategory …) take the config object and are unit-tested.
 */
public final class ConfigStore {

    private static final String TAG = "DompetConfig";
    private static final String FILE = "config.json";
    private static JSONObject cache;

    private ConfigStore() {}

    /** The current config (defaults when none was ever set). Treat as read-only. */
    public static synchronized JSONObject get(Context ctx) {
        if (cache != null) return cache;
        JSONObject cfg = null;
        try {
            String s = CaptureStore.readFile(new File(ctx.getFilesDir(), FILE));
            if (s != null && !s.trim().isEmpty()) cfg = new JSONObject(s);
        } catch (Throwable t) {
            Log.w(TAG, "config.json unreadable, using defaults", t);
        }
        cache = cfg != null ? cfg : defaults();
        return cache;
    }

    public static synchronized void set(Context ctx, JSONObject cfg) throws Exception {
        CaptureStore.writeAtomic(new File(ctx.getFilesDir(), FILE), cfg.toString());
        cache = cfg;
    }

    /**
     * Used until the web side calls setConfig: watch GoPay, ShopeePay and BCA apps plus SMS from a bank,
     * no wallets mapped (so the notification offers only Ubah and Abaikan).
     */
    public static JSONObject defaults() {
        JSONObject c = new JSONObject();
        try {
            c.put("enabled", true);
            JSONObject apps = new JSONObject();
            String[][] on = {
                {"com.gojek.app", "gopay"}, {"com.gojek.gopay", "gopay"},
                {"com.shopee.id", "shopeepay"}, {"com.shopeepay.id", "shopeepay"},
                {"com.bca.mybca.omni.android", "bca"}, {"com.bca", "bca"},
                {"com.google.android.apps.messaging", "sms"}, {"com.samsung.android.messaging", "sms"},
                {"com.android.mms", "sms"}
            };
            for (String[] a : on) apps.put(a[0], new JSONObject().put("on", true).put("source", a[1]));
            c.put("apps", apps);
            c.put("wallets", new JSONObject());
            c.put("rules", new JSONArray());
            c.put("defaultOut", "lainnya-out");
            c.put("defaultIn", "lainnya-in");
            c.put("walletNames", new JSONObject());
            c.put("catNames", new JSONObject());
            c.put("catIcons", new JSONObject());
        } catch (Exception ignored) {
            // put() on fresh objects with non-null keys cannot fail
        }
        return c;
    }

    // ------------------------------------------------------------------ pure helpers

    public static boolean isEnabled(JSONObject cfg) {
        return cfg == null || cfg.optBoolean("enabled", true);
    }

    /** The app is switched on in config.apps. */
    public static boolean isWatched(JSONObject cfg, String pkg) {
        if (cfg == null || pkg == null) return false;
        JSONObject apps = cfg.optJSONObject("apps");
        if (apps == null) return false;
        JSONObject a = apps.optJSONObject(pkg);
        return a != null && a.optBoolean("on", false);
    }

    /** config.apps[pkg].source, or null. */
    public static String sourceFor(JSONObject cfg, String pkg) {
        if (cfg == null || pkg == null) return null;
        JSONObject apps = cfg.optJSONObject("apps");
        JSONObject a = apps == null ? null : apps.optJSONObject(pkg);
        String s = a == null ? null : a.optString("source", "");
        return s == null || s.isEmpty() ? null : s;
    }

    /** Wallet id mapped to a source, or null. */
    public static String walletFor(JSONObject cfg, String source) {
        if (cfg == null || source == null) return null;
        JSONObject w = cfg.optJSONObject("wallets");
        if (w == null) return null;
        String id = w.optString(source, "");
        return id.isEmpty() ? null : id;
    }

    public static String walletName(JSONObject cfg, String walletId) {
        if (cfg == null || walletId == null) return null;
        JSONObject n = cfg.optJSONObject("walletNames");
        String s = n == null ? "" : n.optString(walletId, "");
        return s.isEmpty() ? null : s;
    }

    /** Category name for display, falling back to the id. */
    public static String catName(JSONObject cfg, String catId) {
        if (catId == null) return null;
        JSONObject n = cfg == null ? null : cfg.optJSONObject("catNames");
        String s = n == null ? "" : n.optString(catId, "");
        return s.isEmpty() ? catId : s;
    }

    /** Well-known shops ({@code config.known}, from KNOWN_SHOPS in web/core.js), whole words only. */
    private static String known(JSONObject cfg, String hay) {
        JSONArray known = cfg == null ? null : cfg.optJSONArray("known");
        if (known == null) return null;
        String words = " " + hay.replaceAll("[^a-z0-9]+", " ") + " ";
        for (int i = 0; i < known.length(); i++) {
            JSONArray k = known.optJSONArray(i); // ["makan", "gofood,go food,…"]
            if (k == null) continue;
            for (String m : k.optString(1, "").split(",")) {
                if (!m.isEmpty() && words.contains(" " + m + " ")) return k.optString(0, null);
            }
        }
        return null;
    }

    /** Icon name of a category (as stored on the web side), "dots" when unknown. */
    public static String catIcon(JSONObject cfg, String catId) {
        JSONObject n = cfg == null || catId == null ? null : cfg.optJSONObject("catIcons");
        String s = n == null ? "" : n.optString(catId, "");
        return s.isEmpty() ? "dots" : s;
    }

    /**
     * Category guess: first rule whose {@code m} is contained in the lower-cased merchant
     * (or, without a merchant, the text); then, for spending, the well-known shops; otherwise defaultOut / defaultIn. Null for top-ups.
     */
    public static String guessCategory(JSONObject cfg, JSONObject capture) {
        String dir = capture.optString("dir", "out");
        if ("topup".equals(dir)) return null;
        String hay = capture.isNull("merchant") ? null : capture.optString("merchant", null);
        if (hay == null || hay.isEmpty()) {
            hay = capture.optString("title", "") + " " + capture.optString("text", "");
        }
        hay = hay.toLowerCase(Locale.ROOT);
        JSONArray rules = cfg == null ? null : cfg.optJSONArray("rules");
        if (rules != null) {
            for (int i = 0; i < rules.length(); i++) {
                JSONObject r = rules.optJSONObject(i);
                if (r == null) continue;
                String m = r.optString("m", "").toLowerCase(Locale.ROOT).trim();
                String c = r.optString("c", "");
                if (!m.isEmpty() && !c.isEmpty() && hay.contains(m)) return c;
            }
        }
        if ("out".equals(dir)) {
            String k = known(cfg, hay);
            if (k != null) return k;
        }
        if ("in".equals(dir)) return cfg == null ? "lainnya-in" : cfg.optString("defaultIn", "lainnya-in");
        return cfg == null ? "lainnya-out" : cfg.optString("defaultOut", "lainnya-out");
    }
}
