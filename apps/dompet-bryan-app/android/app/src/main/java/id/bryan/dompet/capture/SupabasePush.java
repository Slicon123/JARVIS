package id.bryan.dompet.capture;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Upserts one approved tx to Supabase ({@code POST {url}/rest/v1/tx}). Blocking: call it from a
 * background thread. Never throws; returns false on any failure so the web side pushes it later.
 */
public final class SupabasePush {

    static final int TIMEOUT_MS = 15_000;

    private SupabasePush() {}

    public static boolean push(JSONObject cfg, String txId, JSONObject tx) {
        HttpURLConnection con = null;
        try {
            if (cfg == null || txId == null || tx == null) return false;
            JSONObject sb = cfg.optJSONObject("supabase");
            if (sb == null) return false;
            String url = sb.optString("url", "").trim();
            String anon = sb.optString("anon", "").trim();
            String key = sb.optString("key", "").trim();
            if (url.isEmpty() || anon.isEmpty()) return false;
            while (url.endsWith("/")) url = url.substring(0, url.length() - 1);

            byte[] body = rowBody(txId, tx, System.currentTimeMillis()).getBytes(StandardCharsets.UTF_8);
            con = (HttpURLConnection) new URL(url + "/rest/v1/tx").openConnection();
            con.setConnectTimeout(TIMEOUT_MS);
            con.setReadTimeout(TIMEOUT_MS);
            con.setRequestMethod("POST");
            con.setDoOutput(true);
            con.setRequestProperty("apikey", anon);
            con.setRequestProperty("Authorization", "Bearer " + anon);
            if (!key.isEmpty()) con.setRequestProperty("x-dompet-key", key);
            con.setRequestProperty("Content-Type", "application/json");
            con.setRequestProperty("Prefer", "resolution=merge-duplicates,return=minimal");
            con.setFixedLengthStreamingMode(body.length);
            try (OutputStream out = con.getOutputStream()) {
                out.write(body);
            }
            int code = con.getResponseCode();
            drain(code >= 400 ? con.getErrorStream() : con.getInputStream());
            return code >= 200 && code < 300;
        } catch (Throwable t) {
            return false;
        } finally {
            if (con != null) con.disconnect();
        }
    }

    /** {@code [{"id": txId, "ym": "YYYY-MM", "data": tx, "updated_at": ms}]} */
    static String rowBody(String txId, JSONObject tx, long now) throws Exception {
        String date = tx.optString("date", "");
        JSONObject row = new JSONObject();
        row.put("id", txId);
        row.put("ym", date.length() >= 7 ? date.substring(0, 7) : "");
        row.put("data", tx);
        row.put("updated_at", now);
        return new JSONArray().put(row).toString();
    }

    private static void drain(InputStream in) {
        if (in == null) return;
        try (InputStream s = in) {
            byte[] buf = new byte[1024];
            while (s.read(buf) > 0) {
                // discard
            }
        } catch (Throwable ignored) {
            // response body is not needed
        }
    }
}
