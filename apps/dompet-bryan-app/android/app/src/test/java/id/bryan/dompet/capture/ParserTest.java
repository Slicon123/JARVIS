package id.bryan.dompet.capture;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;

import org.junit.Test;

/**
 * The texts below are realistic guesses: the real notification formats of these apps are not
 * published, so they mirror the wording Indonesian apps commonly use.
 */
public class ParserTest {

    private static final String GOJEK = "com.gojek.app";
    private static final String GOPAY = "com.gojek.gopay";
    private static final String SHOPEE = "com.shopee.id";
    private static final String SHOPEEPAY = "com.shopeepay.id";
    private static final String MYBCA = "com.bca.mybca.omni.android";
    private static final String BCA_MOBILE = "com.bca";
    private static final String GMSG = "com.google.android.apps.messaging";
    private static final String SAMSUNG_SMS = "com.samsung.android.messaging";

    private static Parser.Parsed ok(String pkg, String title, String text) {
        Parser.Parsed p = Parser.parse(pkg, title, text);
        assertNotNull("expected a payment: " + title + " / " + text, p);
        return p;
    }

    private static void none(String pkg, String title, String text) {
        assertNull("expected ignore: " + title + " / " + text, Parser.parse(pkg, title, text));
    }

    // ------------------------------------------------------------------ amounts

    @Test
    public void amountFormats() {
        assertEquals(25000, Parser.parseAmount("Rp25.000"));
        assertEquals(25000, Parser.parseAmount("Rp 25.000"));
        assertEquals(25000, Parser.parseAmount("Rp25,000"));
        assertEquals(25000, Parser.parseAmount("IDR 25.000"));
        assertEquals(25000, Parser.parseAmount("IDR 25,000.00"));
        assertEquals(1250000, Parser.parseAmount("Rp1.250.000,00"));
        assertEquals(25000, Parser.parseAmount("Rp. 25.000,-"));
        assertEquals(15000, Parser.parseAmount("Rp15rb"));
        assertEquals(15000, Parser.parseAmount("Rp 15 ribu"));
        assertEquals(15000, Parser.parseAmount("Rp15k"));
        assertEquals(1500000, Parser.parseAmount("Rp1,5jt"));
        assertEquals(500, Parser.parseAmount("Rp500"));
        assertEquals(25000, Parser.parseAmount("Rp 25.000"));
        assertEquals(75000, Parser.parseAmount("sebesar 75.000 rupiah"));
        assertEquals(-1, Parser.parseAmount("Pembayaran berhasil"));
    }

    @Test
    public void amountSkipsBalanceAndFee() {
        assertEquals(25000, Parser.parseAmount("Saldo: Rp100.000. Pembayaran Rp25.000 berhasil"));
        assertEquals(25000, Parser.parseAmount("Kamu bayar Rp25.000. Sisa saldo Rp75.000"));
        assertEquals(50000, Parser.parseAmount("Biaya admin Rp1.000, transfer Rp50.000"));
        assertEquals(50000, Parser.parseAmount("Top up saldo Rp50.000 berhasil"));
        assertEquals(-1, Parser.parseAmount("Saldo GoPay kamu Rp120.000"));
    }

    @Test
    public void amountKeDoesNotBecomeThousands() {
        assertEquals(25000, Parser.parseAmount("Bayar Rp25.000 ke Kopi Kenangan"));
    }

    // ------------------------------------------------------------------ GoPay / Gojek

    @Test
    public void gopayPaymentMerchant() {
        Parser.Parsed p = ok(GOJEK, "Pembayaran berhasil",
                "Kamu sudah bayar Rp25.000 ke Kopi Kenangan - Ruko Sudirman pakai GoPay.");
        assertEquals(25000, p.amount);
        assertEquals("out", p.dir);
        assertEquals("gopay", p.source);
        assertEquals("Kopi Kenangan - Ruko Sudirman", p.merchant);
    }

    @Test
    public void gopayQris() {
        Parser.Parsed p = ok(GOPAY, "Pembayaran QRIS berhasil",
                "Pembayaran QRIS Rp18.500 di WARUNG BU SRI berhasil. Saldo GoPay kamu: Rp81.500");
        assertEquals(18500, p.amount);
        assertEquals("out", p.dir);
        assertEquals("WARUNG BU SRI", p.merchant);
    }

    @Test
    public void gopayTransferOut() {
        Parser.Parsed p = ok(GOJEK, "Transfer berhasil", "Transfer ke Budi Santoso sebesar Rp100.000 berhasil.");
        assertEquals(100000, p.amount);
        assertEquals("out", p.dir);
        assertEquals("Budi Santoso", p.merchant);
    }

    @Test
    public void gopayReceived() {
        Parser.Parsed p = ok(GOJEK, "Kamu terima uang", "Kamu terima Rp50.000 dari Andi Wijaya. Cek saldo GoPay kamu.");
        assertEquals(50000, p.amount);
        assertEquals("in", p.dir);
        assertEquals("Andi Wijaya", p.merchant);
    }

    @Test
    public void gopayTopupFromBca() {
        Parser.Parsed p = ok(GOPAY, "Top up berhasil", "Top up GoPay Rp100.000 dari BCA berhasil.");
        assertEquals(100000, p.amount);
        assertEquals("topup", p.dir);
        assertEquals("gopay", p.source);
        assertEquals("bca", p.pair);
    }

    @Test
    public void gopayTopupNoBank() {
        Parser.Parsed p = ok(GOJEK, "Saldo GoPay bertambah", "Isi saldo Rp20.000 sukses. Selamat bertransaksi!");
        assertEquals("topup", p.dir);
        assertEquals("gopay", p.source);
        assertNull(p.pair);
    }

    @Test
    public void gojekRideHemat() {
        // A completed GoRide payment that also mentions a saving: still a payment.
        Parser.Parsed p = ok(GOJEK, "Perjalanan selesai",
                "Pembayaran GoRide Rp12.000 pakai GoPay berhasil. Kamu hemat Rp3.000!");
        assertEquals(12000, p.amount);
        assertEquals("out", p.dir);
    }

    @Test
    public void gojekPromoIgnored() {
        none(GOJEK, "Diskon s.d. 50% buat GoFood!", "Pakai kode MAKANENAK, hemat hingga Rp25.000. Buruan!");
    }

    @Test
    public void gopayCashbackPromoIgnored() {
        none(GOPAY, "Cashback hingga Rp10.000", "Bayar pakai GoPay di merchant favoritmu dan dapatkan cashback.");
    }

    @Test
    public void gopayPinOtpIgnored() {
        none(GOJEK, "Kode verifikasi", "Kode OTP kamu 123456. Jangan berikan kode ini ke siapa pun termasuk pihak Gojek.");
    }

    @Test
    public void gopayFailedIgnored() {
        none(GOPAY, "Pembayaran gagal", "Pembayaran Rp25.000 ke Kopi Kenangan gagal. Saldo kamu tidak terpotong.");
    }

    // ------------------------------------------------------------------ ShopeePay / Shopee

    @Test
    public void shopeepayPayment() {
        Parser.Parsed p = ok(SHOPEEPAY, "Pembayaran Berhasil",
                "Pembayaran ShopeePay sebesar Rp35.000 ke Toko Sinar Jaya berhasil.");
        assertEquals(35000, p.amount);
        assertEquals("out", p.dir);
        assertEquals("shopeepay", p.source);
        assertEquals("Toko Sinar Jaya", p.merchant);
    }

    @Test
    public void shopeeOrderPaid() {
        Parser.Parsed p = ok(SHOPEE, "Pembayaran Dikonfirmasi",
                "Pembayaran untuk pesanan 2412160ABCDE sebesar Rp89.900 telah dibayar dengan ShopeePay.");
        assertEquals(89900, p.amount);
        assertEquals("out", p.dir);
        assertEquals("shopeepay", p.source);
    }

    @Test
    public void shopeeWaitingPaymentIgnored() {
        none(SHOPEE, "Menunggu Pembayaran",
                "Segera bayar pesanan 2412160ABCDE sebesar Rp89.900 sebelum 17-12-2026 10:00.");
    }

    @Test
    public void shopeeFlashSaleIgnored() {
        none(SHOPEE, "Flash Sale 12.12!", "Produk mulai Rp1.000 + Gratis Ongkir. Cek sekarang!");
    }

    @Test
    public void shopeeRefund() {
        Parser.Parsed p = ok(SHOPEE, "Pengembalian Dana Berhasil",
                "Pesanan dibatalkan. Dana Rp45.000 telah dikembalikan ke ShopeePay kamu.");
        assertEquals(45000, p.amount);
        assertEquals("in", p.dir);
    }

    @Test
    public void shopeepayTopup() {
        Parser.Parsed p = ok(SHOPEEPAY, "Top Up Berhasil", "Top Up ShopeePay Rp50.000 via BRI berhasil.");
        assertEquals("topup", p.dir);
        assertEquals("shopeepay", p.source);
        assertEquals("bri", p.pair);
    }

    @Test
    public void shopeepayReceived() {
        Parser.Parsed p = ok(SHOPEEPAY, "Dana Masuk", "Kamu menerima Rp20.000 dari Siti Aminah.");
        assertEquals("in", p.dir);
        assertEquals("Siti Aminah", p.merchant);
    }

    // ------------------------------------------------------------------ BCA

    @Test
    public void mybcaQris() {
        Parser.Parsed p = ok(MYBCA, "Transaksi Berhasil",
                "Anda telah melakukan transaksi QRIS sebesar Rp25.000,00 di KOPI KENANGAN pada 16/12/2026 10:15:21.");
        assertEquals(25000, p.amount);
        assertEquals("out", p.dir);
        assertEquals("bca", p.source);
        assertEquals("KOPI KENANGAN", p.merchant);
    }

    @Test
    public void mybcaTransferOut() {
        Parser.Parsed p = ok(MYBCA, "Transfer Berhasil",
                "Transfer ke rekening 1234567890 a.n. BUDI SANTOSO sebesar Rp 150.000,00 berhasil.");
        assertEquals(150000, p.amount);
        assertEquals("out", p.dir);
        assertEquals("BUDI SANTOSO", p.merchant);
    }

    @Test
    public void mybcaIncoming() {
        Parser.Parsed p = ok(MYBCA, "Dana Masuk",
                "Dana masuk Rp 1.250.000,00 dari PT MAJU JAYA ke rekening Anda.");
        assertEquals(1250000, p.amount);
        assertEquals("in", p.dir);
        assertEquals("PT MAJU JAYA", p.merchant);
    }

    @Test
    public void bcaTopupGopayBecomesTopup() {
        Parser.Parsed p = ok(BCA_MOBILE, "m-BCA", "Transfer ke GOPAY 0812xxxx789 Rp 50.000,00 berhasil.");
        assertEquals("topup", p.dir);
        assertEquals("gopay", p.source);
        assertEquals("bca", p.pair);
        assertEquals(50000, p.amount);
    }

    @Test
    public void bcaDebitCard() {
        Parser.Parsed p = ok(MYBCA, "Notifikasi Transaksi",
                "Transaksi Kartu Debit BCA Rp 230.500 di INDOMARET JL. SUDIRMAN berhasil.");
        assertEquals(230500, p.amount);
        assertEquals("out", p.dir);
        assertEquals("INDOMARET JL. SUDIRMAN", p.merchant);
    }

    @Test
    public void bcaOtpIgnored() {
        none(MYBCA, "myBCA", "Kode OTP untuk transaksi Rp 150.000 adalah 839201. JANGAN BAGIKAN kode ini.");
    }

    @Test
    public void bcaCreditCardBillDueIgnored() {
        none(MYBCA, "Tagihan Kartu Kredit", "Tagihan kartu kredit Anda Rp 2.500.000 jatuh tempo pada 20/12/2026.");
    }

    // ------------------------------------------------------------------ SMS

    @Test
    public void smsBcaDebit() {
        Parser.Parsed p = ok(GMSG, "BCA", "m-BCA: Transaksi Rp 75.000 di TOKOPEDIA berhasil. Saldo Rp 1.234.567.");
        assertEquals(75000, p.amount);
        assertEquals("out", p.dir);
        assertEquals("bca", p.source);
        assertEquals("TOKOPEDIA", p.merchant);
    }

    @Test
    public void smsBriIncoming() {
        Parser.Parsed p = ok(SAMSUNG_SMS, "BANK BRI",
                "Rek 1234 menerima transfer Rp 200.000 dari ANDI pada 16/12/26 09:12.");
        assertEquals("bri", p.source);
        assertEquals("in", p.dir);
        assertEquals(200000, p.amount);
        assertEquals("ANDI", p.merchant);
    }

    @Test
    public void smsMandiriFromTextPrefix() {
        Parser.Parsed p = ok(GMSG, "3355", "Livin by Mandiri: Pembayaran Rp45.000 ke PLN PREPAID berhasil.");
        assertEquals("mandiri", p.source);
        assertEquals("out", p.dir);
    }

    @Test
    public void smsWithoutBankIgnored() {
        none(GMSG, "Mama", "Nanti transfer Rp50.000 ke rekening adik ya");
        none(GMSG, "TELKOMSEL", "Pembelian paket Rp25.000 berhasil.");
    }

    // ------------------------------------------------------------------ others

    @Test
    public void ovoPayment() {
        Parser.Parsed p = ok("ovo.id", "Pembayaran Berhasil", "Pembayaran Rp 32.000 ke Grab berhasil.");
        assertEquals("ovo", p.source);
        assertEquals("out", p.dir);
        assertEquals("Grab", p.merchant);
    }

    @Test
    public void danaReceived() {
        Parser.Parsed p = ok("id.dana", "Uang masuk!", "Kamu terima Rp10.000 dari RINA.");
        assertEquals("dana", p.source);
        assertEquals("in", p.dir);
    }

    @Test
    public void englishPayment() {
        Parser.Parsed p = ok("com.jago.digitalBanking", "Payment successful", "You paid IDR 45,000.00 to Starbucks.");
        assertEquals("jago", p.source);
        assertEquals("out", p.dir);
        assertEquals(45000, p.amount);
        assertEquals("Starbucks", p.merchant);
    }

    @Test
    public void unknownAppStillParsed() {
        Parser.Parsed p = ok("com.example.bank", "Notifikasi", "Pembayaran Rp15.000 di Kantin berhasil");
        assertEquals("other", p.source);
        assertEquals("out", p.dir);
    }

    @Test
    public void chatAppsNeverParsed() {
        none("com.whatsapp", "Budi", "Udah aku bayar Rp50.000 ke kamu ya");
    }

    @Test
    public void noAmountIgnored() {
        none(GOJEK, "Pembayaran berhasil", "Pesananmu sedang disiapkan.");
    }

    @Test
    public void thankYouIsNotIncome() {
        Parser.Parsed p = ok(SHOPEEPAY, "Terima kasih!", "Terima kasih, pembayaran Rp12.000 di Alfamart berhasil.");
        assertEquals("out", p.dir);
        assertEquals("Alfamart", p.merchant);
    }

    @Test
    public void minusSignMeansOut() {
        Parser.Parsed p = ok("id.co.bankbkemobile.digitalbank", "SeaBank", "-Rp 20.000 · Shopee");
        assertEquals("out", p.dir);
        assertEquals("seabank", p.source);
    }

    @Test
    public void formatRupiah() {
        assertEquals("Rp25.000", Parser.formatRupiah(25000));
        assertEquals("Rp1.250.000", Parser.formatRupiah(1250000));
        assertEquals("Rp500", Parser.formatRupiah(500));
    }

    @Test
    public void normalizeDropsClockTimes() {
        assertEquals(Parser.normalize("Bayar Rp25.000 pukul 10:15"), Parser.normalize("bayar  Rp25.000 pukul 10:16"));
    }

    @Test
    public void telahMelakukanPembayaranIsNotPending() {
        Parser.Parsed p = ok(MYBCA, "myBCA", "Terima kasih telah melakukan pembayaran Rp 99.000 ke TELKOMSEL.");
        assertEquals("out", p.dir);
        assertEquals("TELKOMSEL", p.merchant);
    }

    @Test
    public void paidBillIsNotAReminder() {
        Parser.Parsed p = ok(GOJEK, "Bayar tagihan berhasil", "Pembayaran tagihan PLN Rp150.000 berhasil.");
        assertEquals(150000, p.amount);
        assertEquals("out", p.dir);
    }

    @Test
    public void creditCardPaymentIsOut() {
        Parser.Parsed p = ok(MYBCA, "Pembayaran Berhasil", "Pembayaran kartu kredit Rp 500.000 berhasil.");
        assertEquals("out", p.dir);
    }

    @Test
    public void bcaKreditIsIn() {
        Parser.Parsed p = ok(GMSG, "BCA", "m-BCA: TRSF E-BANKING CR Rp 300.000 dari SITI.");
        assertEquals("in", p.dir);
        assertEquals("SITI", p.merchant);
    }

    @Test
    public void ptMerchantKeepsDot() {
        Parser.Parsed p = ok(MYBCA, "Transaksi Berhasil", "Pembayaran Rp 60.000 ke PT. KAI COMMUTER berhasil.");
        assertEquals("PT. KAI COMMUTER", p.merchant);
    }

    @Test
    public void pendingTransferIgnored() {
        none(MYBCA, "Transfer", "Transfer Rp 100.000 ke BUDI sedang diproses.");
    }
}
