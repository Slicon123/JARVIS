package id.bryan.dompet.capture;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.util.ArrayList;
import java.util.List;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;

public class PipelineTest {

    private static final long T0 = 1797433020000L;
    private JSONObject cfg;
    private List<JSONObject> store;

    @Before
    public void setUp() {
        cfg = ConfigStore.defaults();
        store = new ArrayList<>();
    }

    private Pipeline.Result run(String pkg, String title, String text, long at) {
        Pipeline.Result r = Pipeline.evaluate(cfg, store, pkg, pkg, title, text, at);
        if (r.capture != null) store.add(0, r.capture);
        return r;
    }

    @Test
    public void newWatchedCaptureIsPendingAndNotified() {
        Pipeline.Result r = run("com.gojek.app", "Pembayaran berhasil", "Kamu sudah bayar Rp25.000 ke Kopi Kenangan.", T0);
        assertNotNull(r.capture);
        assertEquals("pending", r.capture.optString("status"));
        assertTrue(r.capture.optBoolean("watched"));
        assertTrue(r.capture.optString("id").startsWith("c" + Long.toString(T0, 36)));
        assertEquals(1, r.notify.size());
        assertTrue(r.capture.isNull("txId"));
        assertFalse(r.capture.optBoolean("pushed"));
    }

    @Test
    public void unwatchedAppIsLogged() {
        Pipeline.Result r = run("ovo.id", "Pembayaran Berhasil", "Pembayaran Rp 32.000 ke Grab berhasil.", T0);
        assertEquals("logged", r.capture.optString("status"));
        assertFalse(r.capture.optBoolean("watched"));
        assertTrue(r.notify.isEmpty());
    }

    @Test
    public void sameNotificationUpdateIsDropped() {
        run("com.gojek.app", "Pembayaran berhasil", "Kamu sudah bayar Rp25.000 ke Kopi Kenangan. 10:15", T0);
        Pipeline.Result r = run("com.gojek.app", "Pembayaran berhasil", "Kamu sudah bayar  Rp25.000 ke Kopi Kenangan. 10:16", T0 + 60_000);
        assertNull(r.capture);
        assertEquals(1, store.size());
    }

    @Test
    public void sameTextAfterTenMinutesIsNew() {
        run("com.gojek.app", "Pembayaran berhasil", "Kamu sudah bayar Rp25.000 ke Kopi Kenangan.", T0);
        Pipeline.Result r = run("com.gojek.app", "Pembayaran berhasil", "Kamu sudah bayar Rp25.000 ke Kopi Kenangan.", T0 + 11 * 60_000);
        assertNotNull(r.capture);
        assertEquals("pending", r.capture.optString("status"));
    }

    @Test
    public void gojekAndGopayBothNotifySecondIsDup() {
        Pipeline.Result a = run("com.gojek.app", "Pembayaran berhasil", "Kamu sudah bayar Rp25.000 ke Kopi Kenangan.", T0);
        Pipeline.Result b = run("com.gojek.gopay", "GoPay", "Pembayaran Rp25.000 di Kopi Kenangan berhasil", T0 + 30_000);
        assertEquals("dup", b.capture.optString("status"));
        assertEquals(a.capture.optString("id"), b.capture.optString("dupOf"));
        assertTrue(b.notify.isEmpty());
    }

    @Test
    public void bankDebitThenWalletTopupMerge() {
        Pipeline.Result bank = run("com.bca.mybca.omni.android", "Transfer Berhasil",
                "Transfer ke rekening 1234 a.n. GOJEK INDONESIA sebesar Rp 100.000,00 berhasil.", T0);
        assertEquals("out", bank.capture.optString("dir"));
        Pipeline.Result wallet = run("com.gojek.gopay", "Top up berhasil", "Top up GoPay Rp100.000 berhasil.", T0 + 90_000);
        assertEquals("dup", wallet.capture.optString("status"));
        JSONObject merged = bank.capture;
        assertEquals("topup", merged.optString("dir"));
        assertEquals("gopay", merged.optString("source"));
        assertEquals("bca", merged.optString("pair"));
        assertEquals("pending", merged.optString("status"));
        assertEquals(1, wallet.changed.size());
        assertEquals(1, wallet.notify.size());
    }

    @Test
    public void walletTopupThenSmsBankMerge() {
        Pipeline.Result wallet = run("com.shopeepay.id", "Top Up Berhasil", "Top Up ShopeePay Rp50.000 berhasil.", T0);
        assertTrue(wallet.capture.isNull("pair"));
        Pipeline.Result sms = run("com.google.android.apps.messaging", "BCA",
                "m-BCA: Transaksi Rp 50.000 di AIRPAY INTERNATIONAL berhasil.", T0 + 120_000);
        assertEquals("dup", sms.capture.optString("status"));
        assertEquals("topup", wallet.capture.optString("dir"));
        assertEquals("shopeepay", wallet.capture.optString("source"));
        assertEquals("bca", wallet.capture.optString("pair"));
    }

    @Test
    public void transferMergeNeedsFiveMinutes() {
        run("com.bca.mybca.omni.android", "Transaksi Berhasil", "Transaksi QRIS sebesar Rp20.000 di WARUNG berhasil.", T0);
        Pipeline.Result w = run("com.gojek.app", "Saldo bertambah", "Kamu terima Rp20.000 dari Andi.", T0 + 6 * 60_000);
        assertEquals("pending", w.capture.optString("status"));
    }

    @Test
    public void decidedCaptureIsNotChanged() {
        Pipeline.Result a = run("com.gojek.app", "Pembayaran berhasil", "Kamu sudah bayar Rp25.000 ke Kopi Kenangan.", T0);
        Pipeline.put(a.capture, "status", "approved");
        Pipeline.Result b = run("com.gojek.gopay", "GoPay", "Pembayaran Rp25.000 di Kopi Kenangan berhasil", T0 + 30_000);
        assertEquals("dup", b.capture.optString("status"));
        assertTrue(b.changed.isEmpty());
        assertEquals("approved", a.capture.optString("status"));
    }

    @Test
    public void rejectedCaptureDoesNotSwallowNewOne() {
        Pipeline.Result a = run("com.gojek.app", "Pembayaran berhasil", "Kamu sudah bayar Rp25.000 ke Kopi Kenangan.", T0);
        Pipeline.put(a.capture, "status", "rejected");
        Pipeline.Result b = run("com.gojek.gopay", "GoPay", "Pembayaran Rp25.000 di Kopi Kenangan berhasil", T0 + 30_000);
        assertEquals("pending", b.capture.optString("status"));
    }

    @Test
    public void loggedThenWatchedDuplicateWakesTheFirst() {
        // Gojek switched off: its capture is only logged until the watched GoPay app reports the same payment.
        cfg.optJSONObject("apps").remove("com.gojek.app");
        Pipeline.Result a = run("com.gojek.app", "Pembayaran berhasil", "Kamu sudah bayar Rp25.000 ke Kopi Kenangan.", T0);
        assertEquals("logged", a.capture.optString("status"));
        Pipeline.Result b = run("com.gojek.gopay", "GoPay", "Pembayaran Rp25.000 di Kopi Kenangan berhasil", T0 + 30_000);
        assertEquals("dup", b.capture.optString("status"));
        assertEquals("pending", a.capture.optString("status"));
        assertTrue(a.capture.optBoolean("watched"));
        assertEquals(1, b.notify.size());
    }

    @Test
    public void disabledConfigDropsEverything() throws Exception {
        cfg.put("enabled", false);
        assertNull(run("com.gojek.app", "Pembayaran berhasil", "Kamu sudah bayar Rp25.000 ke Kopi Kenangan.", T0).capture);
    }

    @Test
    public void promoNotStored() {
        assertNull(run("com.shopee.id", "Flash Sale 12.12!", "Produk mulai Rp1.000 + Gratis Ongkir. Cek sekarang!", T0).capture);
    }

    @Test
    public void configSourceForUnknownApp() throws Exception {
        cfg.optJSONObject("apps").put("com.example.kantin", new JSONObject().put("on", true).put("source", "bca"));
        Pipeline.Result r = run("com.example.kantin", "Kantin", "Pembayaran Rp15.000 di Kantin berhasil", T0);
        assertEquals("bca", r.capture.optString("source"));
        assertEquals("pending", r.capture.optString("status"));
    }
}
