package id.bryan.dompet.capture;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;

public class ApproverTest {

    private static final long T0 = 1797433020000L;
    private JSONObject cfg;

    @Before
    public void setUp() throws Exception {
        cfg = ConfigStore.defaults();
        cfg.put("wallets", new JSONObject().put("gopay", "w-gopay").put("bca", "w-bca"));
        cfg.put("walletNames", new JSONObject().put("w-gopay", "GoPay").put("w-bca", "BCA"));
        cfg.put("rules", new JSONArray().put(new JSONObject().put("m", "kopi kenangan").put("c", "makan")));
        cfg.put("catNames", new JSONObject().put("makan", "Makan & Minum").put("lainnya-out", "Lainnya"));
    }

    private static JSONObject capture(String dir, String source, String merchant, String pair) throws Exception {
        return new JSONObject()
                .put("id", "cabc1234")
                .put("pkg", "com.gojek.app").put("app", "Gojek")
                .put("title", "Pembayaran berhasil").put("text", "Kamu sudah bayar")
                .put("postedAt", T0).put("amount", 25000).put("dir", dir)
                .put("merchant", merchant != null ? merchant : JSONObject.NULL)
                .put("source", source).put("pair", pair != null ? pair : JSONObject.NULL)
                .put("status", "pending");
    }

    @Test
    public void outTxUsesRuleCategory() throws Exception {
        JSONObject tx = Approver.buildTx(cfg, capture("out", "gopay", "Kopi Kenangan", null));
        assertEquals("out", tx.getString("type"));
        assertEquals(25000, tx.getLong("amount"));
        assertEquals("w-gopay", tx.getString("wallet"));
        assertTrue(tx.isNull("toWallet"));
        assertEquals("makan", tx.getString("category"));
        assertEquals("Kopi Kenangan", tx.getString("note"));
        assertEquals(0, tx.getInt("fee"));
        assertFalse(tx.getBoolean("adjust"));
        assertFalse(tx.getBoolean("deleted"));
        assertEquals(T0, tx.getLong("createdAt"));
        assertEquals("cabc1234", tx.getString("auto"));
        assertEquals(Approver.localDate(T0), tx.getString("date"));
        assertTrue(tx.has("debt") && tx.isNull("debt"));
        assertTrue(tx.has("recurring") && tx.isNull("recurring"));
    }

    @Test
    public void outWithoutRuleUsesDefault() throws Exception {
        JSONObject tx = Approver.buildTx(cfg, capture("out", "gopay", "Warung Bu Sri", null));
        assertEquals("lainnya-out", tx.getString("category"));
    }

    @Test
    public void inUsesDefaultIn() throws Exception {
        JSONObject tx = Approver.buildTx(cfg, capture("in", "bca", "Andi", null));
        assertEquals("in", tx.getString("type"));
        assertEquals("w-bca", tx.getString("wallet"));
        assertEquals("lainnya-in", tx.getString("category"));
    }

    @Test
    public void topupIsTransfer() throws Exception {
        JSONObject tx = Approver.buildTx(cfg, capture("topup", "gopay", null, "bca"));
        assertEquals("transfer", tx.getString("type"));
        assertEquals("w-bca", tx.getString("wallet"));
        assertEquals("w-gopay", tx.getString("toWallet"));
        assertTrue(tx.isNull("category"));
    }

    @Test
    public void noWalletMeansNoApproval() throws Exception {
        assertNull(Approver.buildTx(cfg, capture("out", "shopeepay", "Toko", null)));
        assertNull(Approver.buildTx(cfg, capture("topup", "gopay", null, null)));
        assertNull(Approver.buildTx(ConfigStore.defaults(), capture("out", "gopay", "Kopi Kenangan", null)));
    }

    @Test
    public void notificationText() throws Exception {
        JSONObject c = capture("out", "gopay", "Kopi Kenangan", null);
        assertRow(c, "Kopi Kenangan", "Makan & Minum", "Rp25.000", "GoPay");
        assertRow(capture("topup", "gopay", null, "bca"), "Top up GoPay", "Dari BCA", "Rp25.000", "Transfer");
        assertRow(capture("in", "bca", "Andi", null), "Andi", "lainnya-in", "+Rp25.000", "BCA");
        cfg.put("wallets", new JSONObject());
        assertRow(c, "Kopi Kenangan", "Pilih dompet lewat Ubah", "Rp25.000", "GoPay");
    }

    private void assertRow(JSONObject c, String name, String sub, String amount, String wallet) {
        Approver.Row r = Approver.row(cfg, c);
        assertEquals(name, r.name);
        assertEquals(sub, r.sub);
        assertEquals(amount, r.amount);
        assertEquals(wallet, r.wallet);
    }

    @Test
    public void knownShops() throws Exception {
        cfg.put("known", new JSONArray().put(new JSONArray().put("transport").put("krl,kai"))
                .put(new JSONArray().put("belanja").put("kopi")));
        assertEquals("transport", ConfigStore.guessCategory(cfg, capture("out", "gopay", "PT KAI-Access", null)));
        assertEquals("lainnya-out", ConfigStore.guessCategory(cfg, capture("out", "gopay", "Toko Pakaian", null)));
        // a shop he filed himself wins; income is never guessed from a shop
        assertEquals("makan", ConfigStore.guessCategory(cfg, capture("out", "gopay", "Kopi Kenangan", null)));
        assertEquals("lainnya-in", ConfigStore.guessCategory(cfg, capture("in", "gopay", "KAI", null)));
    }

    @Test
    public void categoryIcon() throws Exception {
        cfg.put("catIcons", new JSONObject().put("makan", "utensils"));
        assertEquals("utensils", ConfigStore.catIcon(cfg, "makan"));
        assertEquals("dots", ConfigStore.catIcon(cfg, "unknown"));
        assertEquals("dots", ConfigStore.catIcon(new JSONObject(), "makan"));
    }

    @Test
    public void supabaseRow() throws Exception {
        JSONObject tx = Approver.buildTx(cfg, capture("out", "gopay", "Kopi Kenangan", null));
        JSONArray rows = new JSONArray(SupabasePush.rowBody("acabc1234", tx, 42L));
        JSONObject row = rows.getJSONObject(0);
        assertEquals("acabc1234", row.getString("id"));
        assertEquals(tx.getString("date").substring(0, 7), row.getString("ym"));
        assertEquals(42L, row.getLong("updated_at"));
        assertEquals("makan", row.getJSONObject("data").getString("category"));
    }

    @Test
    public void requestCodesAreUniquePerAction() {
        int a = Approver.requestCode("cabc1234", 1);
        int b = Approver.requestCode("cabc1234", 2);
        int c = Approver.requestCode("cabc1235", 1);
        assertTrue(a != b && a != c && a >= 0);
    }
}
