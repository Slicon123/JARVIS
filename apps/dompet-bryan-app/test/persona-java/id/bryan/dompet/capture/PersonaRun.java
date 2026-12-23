package id.bryan.dompet.capture;

import java.nio.file.*;
import java.util.*;
import org.json.*;

/** Feeds a list of notifications through the app's own Pipeline.evaluate and prints what came out as JSON. */
public final class PersonaRun {
    public static void main(String[] a) throws Exception {
        JSONObject in = new JSONObject(new String(Files.readAllBytes(Paths.get(a[0])), "UTF-8"));
        JSONObject cfg = in.getJSONObject("cfg");
        JSONArray n = in.getJSONArray("n");
        run(cfg, n); // warm up
        long t = System.nanoTime();
        JSONArray out = run(cfg, n);
        double us = (System.nanoTime() - t) / 1000.0 / n.length();
        Files.write(Paths.get(a[1]), new JSONObject().put("out", out).put("us", us).toString().getBytes("UTF-8"));
    }

    private static JSONArray run(JSONObject cfg, JSONArray n) throws Exception {
        List<JSONObject> store = new ArrayList<>();
        JSONArray out = new JSONArray();
        for (int i = 0; i < n.length(); i++) {
            JSONObject x = n.getJSONObject(i);
            Pipeline.Result r = Pipeline.evaluate(cfg, store, x.getString("pkg"), "App", x.getString("title"), x.getString("text"), x.getLong("at"));
            JSONObject c = r.capture;
            if (c == null) { out.put(JSONObject.NULL); continue; }
            store.add(0, c);
            out.put(new JSONObject().put("dir", c.getString("dir")).put("amount", c.getLong("amount")).put("status", c.getString("status"))
                    .put("merchant", c.opt("merchant")).put("text", c.getString("text")).put("cat", String.valueOf(ConfigStore.guessCategory(cfg, c))));
        }
        return out;
    }
}
