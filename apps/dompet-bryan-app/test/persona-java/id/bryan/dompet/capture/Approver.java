package id.bryan.dompet.capture;

/** Stands in for the real Approver, so the pipeline runs on a laptop without posting anything. */
final class Approver {
    static void post(android.content.Context c, org.json.JSONObject capture, org.json.JSONObject cfg) {}
}
