package id.bryan.dompet.capture;

import android.content.Context;
import android.util.Log;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * {@code captures.json} in filesDir: newest first, last {@link #MAX} kept.
 *
 * Thread-safety: every method is {@code synchronized} on CaptureStore.class. Callers doing a
 * read-modify-write (Pipeline, Approver) wrap the whole sequence in {@code synchronized (CaptureStore.class)}
 * and use the live list from {@link #live(Context)}, then call {@link #save(Context)}.
 */
public final class CaptureStore {

    private static final String TAG = "DompetCaptures";
    private static final String FILE = "captures.json";
    public static final int MAX = 600;

    private static List<JSONObject> cache;

    private CaptureStore() {}

    /** The live list (newest first). Only touch it while holding the CaptureStore.class lock. */
    static synchronized List<JSONObject> live(Context ctx) {
        if (cache != null) return cache;
        List<JSONObject> list = new ArrayList<>();
        try {
            String s = readFile(new File(ctx.getFilesDir(), FILE));
            if (s != null && !s.trim().isEmpty()) {
                JSONArray arr = new JSONArray(s);
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject o = arr.optJSONObject(i);
                    if (o != null) list.add(o);
                }
            }
        } catch (Throwable t) {
            Log.w(TAG, "captures.json unreadable, starting empty", t);
        }
        cache = list;
        return cache;
    }

    static synchronized void add(Context ctx, JSONObject capture) {
        List<JSONObject> l = live(ctx);
        l.add(0, capture);
        while (l.size() > MAX) l.remove(l.size() - 1);
    }

    /** Live capture by id, or null. */
    static synchronized JSONObject find(Context ctx, String id) {
        if (id == null) return null;
        for (JSONObject o : live(ctx)) if (id.equals(o.optString("id"))) return o;
        return null;
    }

    static synchronized void save(Context ctx) {
        try {
            JSONArray arr = new JSONArray();
            for (JSONObject o : live(ctx)) arr.put(o);
            writeAtomic(new File(ctx.getFilesDir(), FILE), arr.toString());
        } catch (Throwable t) {
            Log.e(TAG, "could not save captures.json", t);
        }
    }

    /** Copies of the captures posted or decided at/after {@code since} (all when since ≤ 0), newest first. */
    public static synchronized JSONArray snapshot(Context ctx, long since) {
        JSONArray out = new JSONArray();
        for (JSONObject o : live(ctx)) {
            if (since > 0) {
                long posted = o.optLong("postedAt", 0);
                long decided = o.isNull("decidedAt") ? 0 : o.optLong("decidedAt", 0);
                if (posted < since && decided < since) continue;
            }
            JSONObject c = copy(o);
            if (c != null) out.put(c);
        }
        return out;
    }

    public static synchronized JSONObject getCopy(Context ctx, String id) {
        JSONObject o = find(ctx, id);
        return o == null ? null : copy(o);
    }

    static JSONObject copy(JSONObject o) {
        if (o == null) return null;
        try {
            return new JSONObject(o.toString());
        } catch (Exception e) {
            return null;
        }
    }

    // ------------------------------------------------------------------ file helpers

    static String readFile(File f) throws IOException {
        if (!f.exists()) {
            File tmp = new File(f.getPath() + ".tmp");
            if (!tmp.exists()) return null;
            f = tmp; // a crash between write and rename leaves only the temp file
        }
        try (InputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
            return new String(bos.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    /** Write to {@code name.tmp}, fsync, then rename over the real file. */
    static void writeAtomic(File f, String content) throws IOException {
        File tmp = new File(f.getPath() + ".tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            out.write(content.getBytes(StandardCharsets.UTF_8));
            out.flush();
            out.getFD().sync();
        }
        if (!tmp.renameTo(f)) {
            // rename() replaces atomically on Android; this fallback only runs on odd filesystems
            if (f.exists() && !f.delete()) throw new IOException("cannot replace " + f);
            if (!tmp.renameTo(f)) throw new IOException("cannot rename " + tmp);
        }
    }
}
