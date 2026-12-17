package id.bryan.dompet.capture;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Turns the text of one notification into a {@link Parsed} payment, or {@code null}.
 *
 * Pure Java on purpose (no Android imports) so it runs in plain JVM unit tests.
 * The real notification formats of GoPay, ShopeePay, BCA etc. are not documented, so every rule
 * here is deliberately tolerant: keyword based, Indonesian and English, case-insensitive.
 */
public final class Parser {

    private Parser() {}

    /** Result of a successful parse. */
    public static final class Parsed {
        /** Whole rupiah, always &gt; 0. */
        public long amount;
        /** "out", "in" or "topup". */
        public String dir;
        /** Merchant (out) or sender (in), original case, max 40 chars; may be null. */
        public String merchant;
        /** For topup: the e-wallet. Otherwise the source of the notifying app (bank for SMS). */
        public String source;
        /** For topup: the bank the money came from, when known. Otherwise null. */
        public String pair;

        @Override
        public String toString() {
            return "Parsed{" + amount + " " + dir + " " + source + (pair != null ? "<-" + pair : "")
                    + " merchant=" + merchant + "}";
        }
    }

    // ------------------------------------------------------------------ sources

    private static final Map<String, String> PKG_SOURCE = new LinkedHashMap<>();
    private static final Map<String, String> PKG_LABEL = new LinkedHashMap<>();

    static {
        pkg("com.gojek.app", "gopay", "Gojek");
        pkg("com.gojek.gopay", "gopay", "GoPay");
        pkg("com.shopee.id", "shopeepay", "Shopee");
        pkg("com.shopeepay.id", "shopeepay", "ShopeePay");
        pkg("com.bca.mybca.omni.android", "bca", "myBCA");
        pkg("com.bca", "bca", "BCA mobile");
        pkg("ovo.id", "ovo", "OVO");
        pkg("id.dana", "dana", "DANA");
        pkg("id.co.bri.brimo", "bri", "BRImo");
        pkg("id.bmri.livin", "mandiri", "Livin' by Mandiri");
        pkg("id.bni.wondr", "bni", "wondr by BNI");
        pkg("src.com.bni", "bni", "BNI Mobile");
        pkg("id.co.bankbkemobile.digitalbank", "seabank", "SeaBank");
        pkg("com.jago.digitalBanking", "jago", "Jago");
        pkg("com.bcadigital.blu", "blu", "blu");
        pkg("com.google.android.apps.messaging", "sms", "Messages");
        pkg("com.samsung.android.messaging", "sms", "Samsung Messages");
        pkg("com.android.mms", "sms", "Messaging");
    }

    private static void pkg(String p, String source, String label) {
        PKG_SOURCE.put(p, source);
        PKG_LABEL.put(p, label);
    }

    /** Chat / social apps whose messages often mention "Rp" and "bayar" but are never payments. */
    private static final String[] NEVER_PARSE = {
        "com.whatsapp", "com.whatsapp.w4b", "org.telegram.messenger", "org.thunderdog.challegram",
        "jp.naver.line.android", "com.instagram.android", "com.facebook.orca", "com.facebook.katana",
        "com.discord", "com.twitter.android", "com.zhiliaoapp.musically", "com.ss.android.ugc.trill",
        "com.google.android.youtube"
    };

    public static final String[] EWALLETS = {"gopay", "shopeepay", "ovo", "dana"};
    public static final String[] BANKS = {"bca", "bri", "mandiri", "bni", "seabank", "jago", "blu"};

    /** Source of a package: one of the known sources, "sms" for SMS apps, or "other". */
    public static String sourceForPackage(String pkg) {
        if (pkg == null) return "other";
        String s = PKG_SOURCE.get(pkg);
        return s != null ? s : "other";
    }

    /** A readable name for a package, or null when unknown. */
    public static String labelForPackage(String pkg) {
        return pkg == null ? null : PKG_LABEL.get(pkg);
    }

    public static boolean isEwallet(String source) {
        for (String s : EWALLETS) if (s.equals(source)) return true;
        return false;
    }

    public static boolean isBank(String source) {
        for (String s : BANKS) if (s.equals(source)) return true;
        return false;
    }

    public static boolean isNeverParse(String pkg) {
        if (pkg == null) return true;
        for (String p : NEVER_PARSE) if (p.equals(pkg)) return true;
        return false;
    }

    /** Display name of a source, e.g. "gopay" → "GoPay". */
    public static String sourceLabel(String source) {
        if (source == null) return "Lainnya";
        switch (source) {
            case "gopay": return "GoPay";
            case "shopeepay": return "ShopeePay";
            case "bca": return "BCA";
            case "ovo": return "OVO";
            case "dana": return "DANA";
            case "bri": return "BRI";
            case "mandiri": return "Mandiri";
            case "bni": return "BNI";
            case "seabank": return "SeaBank";
            case "jago": return "Jago";
            case "blu": return "blu";
            case "sms": return "SMS";
            default: return "Lainnya";
        }
    }

    private static final Pattern SMS_BLU = Pattern.compile("(?i)\\bblu\\b");
    private static final Pattern SMS_BCA = Pattern.compile("(?i)(\\bbca\\b|klikbca|m-bca|mbca)");
    private static final Pattern SMS_BRI = Pattern.compile("(?i)(\\bbri\\b|brimo|\\bbank\\s*bri)");
    private static final Pattern SMS_MANDIRI = Pattern.compile("(?i)(mandiri|livin)");
    private static final Pattern SMS_BNI = Pattern.compile("(?i)(\\bbni\\b|wondr)");
    private static final Pattern SMS_SEABANK = Pattern.compile("(?i)sea\\s*bank");
    private static final Pattern SMS_JAGO = Pattern.compile("(?i)\\b(bank\\s*)?jago\\b");

    /**
     * The bank behind an SMS. The sender (shown as the notification title) decides; when the title
     * names no bank, a bank tag at the very start of the text ("m-BCA:", "BRI:") is accepted.
     */
    public static String bankFromSms(String title, String text) {
        String b = bankIn(title);
        if (b != null) return b;
        if (text != null) {
            String head = text.length() > 24 ? text.substring(0, 24) : text;
            return bankIn(head);
        }
        return null;
    }

    private static String bankIn(String s) {
        if (s == null || s.isEmpty()) return null;
        if (SMS_BLU.matcher(s).find()) return "blu";
        if (SMS_SEABANK.matcher(s).find()) return "seabank";
        if (SMS_BCA.matcher(s).find()) return "bca";
        if (SMS_BRI.matcher(s).find()) return "bri";
        if (SMS_MANDIRI.matcher(s).find()) return "mandiri";
        if (SMS_BNI.matcher(s).find()) return "bni";
        if (SMS_JAGO.matcher(s).find()) return "jago";
        return null;
    }

    // ------------------------------------------------------------------ main entry

    /**
     * @param pkg   package that posted the notification
     * @param title notification title (sender for SMS)
     * @param text  notification text (big text if longer)
     * @return the payment, or null when this is not a completed payment (promo, OTP, pending,
     *         failed, no amount, SMS without a bank sender, chat app)
     */
    public static Parsed parse(String pkg, String title, String text) {
        if (isNeverParse(pkg)) return null;
        String t = clean(title);
        String x = clean(text);
        if (t.isEmpty() && x.isEmpty()) return null;

        String pkgSource = sourceForPackage(pkg);
        String source = pkgSource;
        if ("sms".equals(pkgSource)) {
            source = bankFromSms(t, x);
            if (source == null) return null;
        }

        String full = t.isEmpty() ? x : (x.isEmpty() ? t : t + "\n" + x);
        String lower = full.toLowerCase(Locale.ROOT).replace("terima kasih", " ").replace("makasih", " ")
                .replace("thank you", " ");

        if (isIgnored(lower)) return null;

        long amount = parseAmount(full);
        if (amount <= 0) return null;

        String dir = direction(lower, full);
        if (dir == null) return null;

        Parsed p = new Parsed();
        p.amount = amount;
        p.dir = dir;
        p.source = source;

        boolean bankSide = isBank(source);
        boolean walletSide = isEwallet(source);

        if (bankSide && ("out".equals(dir) || "topup".equals(dir))) {
            String wallet = walletTarget(full);
            if (wallet != null) {
                // Bank → e-wallet: a top-up, stored under the e-wallet with the bank as pair.
                p.dir = "topup";
                p.source = wallet;
                p.pair = source;
            } else if ("topup".equals(dir)) {
                // "Top up" seen in a bank notification but no e-wallet named: money left the bank.
                p.dir = "out";
            }
        } else if (walletSide && "topup".equals(dir)) {
            p.pair = bankOrigin(full, source);
        } else if (!bankSide && !walletSide && "topup".equals(dir)) {
            // Unknown app saying "top up": keep it as a top-up only when an e-wallet is named.
            String wallet = walletTarget(full);
            if (wallet == null) wallet = walletAnywhere(full);
            if (wallet != null) {
                p.source = wallet;
                p.pair = bankOrigin(full, wallet);
            } else {
                p.dir = "out";
            }
        }

        p.merchant = merchant(x, p.dir);
        if (p.merchant == null && !t.isEmpty()) p.merchant = merchant(t, p.dir);
        return p;
    }

    /** Normalises spaces (NBSP, narrow NBSP, tabs) and trims. */
    static String clean(String s) {
        if (s == null) return "";
        return s.replace(' ', ' ').replace(' ', ' ').replace(' ', ' ')
                .replace('\t', ' ').replace("\r", "").trim();
    }

    // ------------------------------------------------------------------ ignore rules

    private static final Pattern OTP = Pattern.compile(
            "\\botp\\b|kode verifikasi|verification code|jangan berikan|jangan bagikan|jangan memberikan"
            + "|do not share|don't share|kode rahasia|kode aktivasi|kode keamanan|one[- ]time password|\\bpin\\b.*\\bkode\\b");

    private static final Pattern REFUND = Pattern.compile(
            "refund|pengembalian dana|dana dikembalikan|dikembalikan|dana kembali|uang kembali|refunded");

    private static final Pattern FAILED = Pattern.compile(
            "gagal|dibatalkan|pembatalan|\\bbatal\\b|failed|unsuccessful|declined|tidak berhasil"
            + "|kedaluwarsa|kadaluarsa|kadaluwarsa|expired|ditolak|cancelled|canceled");

    private static final Pattern PENDING = Pattern.compile(
            "menunggu pembayaran|segera bayar|segera lakukan pembayaran|segera selesaikan|batas waktu pembayaran"
            + "|batas pembayaran|bayar sebelum|belum dibayar|belum bayar|belum melakukan pembayaran"
            + "|belum lunas|selesaikan pembayaran|lanjutkan pembayaran|(?<!me)lakukan pembayaran|sedang diproses"
            + "|dalam proses|\\bpending\\b|menunggu konfirmasi|awaiting payment|pay before|payment due"
            + "|pengingat|reminder|jangan lupa bayar");

    private static final Pattern DUE = Pattern.compile("jatuh tempo|due date");

    private static final Pattern PROMO_HARD = Pattern.compile(
            "flash sale|gratis ongkir|free ongkir|kode promo|pakai kode|gunakan kode|jangan lewatkan|buruan"
            + "|beli sekarang|cek sekarang|hanya hari ini|berlaku hingga|berlaku s\\.?d"
            + "|(hingga|s\\.d\\.?|s/d|up to|sampai dengan|sampai)\\s*(rp|idr|\\d)");

    private static final Pattern PROMO_SOFT = Pattern.compile(
            "promo|diskon|discount|voucher|vocer|cashback|hemat|gratis|klaim|dapatkan|penawaran|spesial|special"
            + "|kupon|coupon|\\d\\s?%");

    private static final Pattern COMPLETED = Pattern.compile(
            "berhasil|sukses|success|telah (di)?bayar|sudah (di)?bayar|telah dibayarkan|telah digunakan"
            + "|telah diterima|telah masuk|sudah masuk|telah dikirim|telah ditransfer|you paid|you received|completed"
            + "|dana masuk|uang masuk|transfer masuk");

    /** True for promos/ads, OTP/security, unpaid/pending reminders and failed transactions. */
    static boolean isIgnored(String lower) {
        if (OTP.matcher(lower).find()) return true;
        boolean refund = REFUND.matcher(lower).find();
        if (!refund && FAILED.matcher(lower).find()) return true;
        if (PENDING.matcher(lower).find()) return true;
        boolean completed = COMPLETED.matcher(lower).find();
        if (DUE.matcher(lower).find() && !completed) return true;
        if (PROMO_HARD.matcher(lower).find()) return true;
        if (PROMO_SOFT.matcher(lower).find() && !completed && !refund) return true;
        return false;
    }

    // ------------------------------------------------------------------ amount

    private static final Pattern AMOUNT = Pattern.compile(
            "(?i)([+\\-−]\\s?)?(?<![A-Za-z])(?:rp\\.?|idr)\\s*([0-9][0-9.,]*[0-9]|[0-9])"
            + "(?:\\s?(rb|ribu|k|jt|juta)\\b)?");

    private static final Pattern AMOUNT_RUPIAH = Pattern.compile(
            "(?i)(?<![0-9.,])([0-9][0-9.,]*[0-9]|[0-9])\\s*rupiah\\b");

    /** Words just before an amount that mean it is a balance, fee or limit, not the payment. */
    private static final Pattern SKIP_BEFORE = Pattern.compile(
            "(?i)(?:(?:saldo|balance)[a-z ]{0,20}?(?:sisa|akhir|kamu|anda|mu|sekarang|tersedia|terkini|efektif"
            + "|saat ini|menjadi|jadi|adalah|tersisa|saldo|balance)?"
            + "|sisa|biaya(?: admin)?|admin|fee|limit|minimal|min\\.|maks(?:imal)?\\.?|potongan|diskon|cashback|hemat)"
            + "\\s*[:=]?\\s*$");

    private static final Pattern BALANCE_GROWTH = Pattern.compile(
            "(?i)(bertambah|berkurang|masuk|keluar|terpotong|didebet|dikredit)\\s*[:=]?\\s*$");

    private static final Pattern TOPUP_SALDO = Pattern.compile(
            "(?i)(isi|top ?-?up|tambah|isi ulang)\\s+saldo[a-z ]{0,20}$");

    /**
     * First amount in the text that is not a balance, fee or limit.
     * Handles "Rp25.000", "Rp 25.000", "Rp25,000", "IDR 25.000", "Rp1.250.000,00", "IDR 25,000.00",
     * "Rp. 25.000,-", "Rp15rb", "Rp 15 ribu", "Rp15k", "Rp1,5jt", "25.000 rupiah".
     *
     * @return whole rupiah, or -1 when none
     */
    public static long parseAmount(String text) {
        if (text == null) return -1;
        String s = clean(text);
        Matcher m = AMOUNT.matcher(s);
        while (m.find()) {
            String before = s.substring(Math.max(0, m.start() - 30), m.start());
            if (isSkippedContext(before)) continue;
            long v = toRupiah(m.group(2), m.group(3));
            if (v > 0) return v;
        }
        Matcher r = AMOUNT_RUPIAH.matcher(s);
        while (r.find()) {
            String before = s.substring(Math.max(0, r.start() - 30), r.start());
            if (isSkippedContext(before)) continue;
            long v = toRupiah(r.group(1), null);
            if (v > 0) return v;
        }
        return -1;
    }

    private static boolean isSkippedContext(String before) {
        String b = before.trim();
        if (b.isEmpty()) return false;
        if (BALANCE_GROWTH.matcher(b).find()) return false;
        if (TOPUP_SALDO.matcher(b).find()) return false;
        return SKIP_BEFORE.matcher(b).find();
    }

    /** "1.250.000,00" → 1250000; "25,000" → 25000; "15" + "rb" → 15000; "1,5" + "jt" → 1500000. */
    static long toRupiah(String num, String suffix) {
        if (num == null || num.isEmpty()) return -1;
        String t = num;
        while (!t.isEmpty() && (t.endsWith(".") || t.endsWith(","))) t = t.substring(0, t.length() - 1);
        if (t.isEmpty()) return -1;

        int lastSep = Math.max(t.lastIndexOf('.'), t.lastIndexOf(','));
        String intPart = t;
        String frac = "";
        boolean grouped = false;
        if (lastSep >= 0) {
            String after = t.substring(lastSep + 1);
            if (after.length() == 3) {
                grouped = true; // thousands separator
            } else {
                intPart = t.substring(0, lastSep);
                frac = after;
                grouped = intPart.indexOf('.') >= 0 || intPart.indexOf(',') >= 0;
            }
        }
        String digits = intPart.replace(".", "").replace(",", "");
        if (digits.isEmpty() || digits.length() > 13) return -1;
        long whole;
        try {
            whole = Long.parseLong(digits);
        } catch (NumberFormatException e) {
            return -1;
        }

        long mult = 1;
        if (suffix != null && !grouped) {
            String sfx = suffix.toLowerCase(Locale.ROOT);
            if (sfx.equals("rb") || sfx.equals("ribu") || sfx.equals("k")) mult = 1_000L;
            else if (sfx.equals("jt") || sfx.equals("juta")) mult = 1_000_000L;
        }
        if (mult == 1) return whole;
        double f = 0;
        if (!frac.isEmpty()) {
            try {
                f = Double.parseDouble("0." + frac);
            } catch (NumberFormatException ignored) {
                f = 0;
            }
        }
        return Math.round((whole + f) * mult);
    }

    // ------------------------------------------------------------------ direction

    private static final Pattern TOPUP = Pattern.compile(
            "top ?-?up|isi saldo|isi ulang saldo|tambah saldo|reload saldo");

    private static final Pattern IN_STRONG = Pattern.compile(
            "uang masuk|dana masuk|transfer masuk|saldo masuk|kiriman masuk|menerima|kamu terima|anda terima"
            + "|terima uang|terima transfer|terima kiriman|terima dana|diterima dari|transfer dari|kiriman dari"
            + "|uang dari|dikirim dari|(?<!kartu )\\bkredit\\b|\\bcr\\b|refund|pengembalian dana|dikembalikan"
            + "|you received|received from|incoming|bertambah|ditambahkan|dikredit");

    private static final Pattern OUT_STRONG = Pattern.compile(
            "bayar|pembayaran|transfer ke|kirim uang|kirim ke|mengirim|dikirim ke|transfer keluar|\\bdebit\\b"
            + "|didebet|terdebet|\\bdb\\b|pembelian|membeli|belanja|tarik tunai|penarikan|\\bqris\\b|payment|paid"
            + "|telah digunakan|terpakai|uang keluar|dana keluar|berkurang|terpotong|dipotong|purchase|spent"
            + "|\\bsent\\b|transaksi|transfer");

    private static final Pattern IN_WEAK = Pattern.compile("diterima|\\bmasuk\\b|\\bterima\\b|received");

    private static final Pattern DONE_WORD = Pattern.compile("berhasil|sukses|success");

    private static final Pattern SIGN = Pattern.compile("(?i)([+\\-−])\\s?(?:rp|idr)");

    /** "out", "in", "topup" or null. */
    static String direction(String lower, String original) {
        if (TOPUP.matcher(lower).find()) return "topup";
        if (IN_STRONG.matcher(lower).find()) return "in";
        if (OUT_STRONG.matcher(lower).find()) return "out";
        if (IN_WEAK.matcher(lower).find()) return "in";
        Matcher sign = SIGN.matcher(original);
        if (sign.find()) return "+".equals(sign.group(1)) ? "in" : "out";
        if (DONE_WORD.matcher(lower).find()) return "out";
        return null;
    }

    // ------------------------------------------------------------------ counterparts

    private static final Pattern WALLET_TARGET = Pattern.compile(
            "(?i)(?:top ?-?up|isi saldo|isi ulang|transfer ke|kirim ke|ke|kepada|to)\\s+(?:saldo\\s+|akun\\s+|e-?wallet\\s+)?"
            + "(gopay|go-pay|shopee ?pay|spay|ovo|dana)\\b");

    private static final Pattern WALLET_ANY = Pattern.compile("(?i)\\b(gopay|go-pay|shopee ?pay|ovo)\\b|\\bDANA\\b");

    private static final Pattern BANK_ORIGIN = Pattern.compile(
            "(?i)(?:dari|via|melalui|pakai|menggunakan|from)\\s+(?:rekening\\s+|bank\\s+|m-banking\\s+|virtual account\\s+|va\\s+)?"
            + "(blu|seabank|sea bank|bca|bri|brimo|mandiri|livin|bni|wondr|jago)\\b");

    private static String walletName(String raw) {
        String r = raw.toLowerCase(Locale.ROOT).replace(" ", "").replace("-", "");
        if (r.startsWith("gopay")) return "gopay";
        if (r.startsWith("shopeepay") || r.equals("spay")) return "shopeepay";
        if (r.equals("ovo")) return "ovo";
        if (r.equals("dana")) return "dana";
        return null;
    }

    /** The e-wallet a bank notification sends money to ("Transfer ke GOPAY", "Top up OVO"), or null. */
    static String walletTarget(String text) {
        Matcher m = WALLET_TARGET.matcher(text);
        return m.find() ? walletName(m.group(1)) : null;
    }

    private static String walletAnywhere(String text) {
        Matcher m = WALLET_ANY.matcher(text);
        if (!m.find()) return null;
        return walletName(m.group(1) != null ? m.group(1) : "dana");
    }

    /** The bank an e-wallet top-up came from ("Top up dari BCA"), or null. */
    static String bankOrigin(String text, String ownSource) {
        Matcher m = BANK_ORIGIN.matcher(text);
        while (m.find()) {
            String b = m.group(1).toLowerCase(Locale.ROOT).replace(" ", "");
            String bank;
            switch (b) {
                case "brimo": bank = "bri"; break;
                case "livin": bank = "mandiri"; break;
                case "wondr": bank = "bni"; break;
                default: bank = b;
            }
            if (!bank.equals(ownSource)) return bank;
        }
        return null;
    }

    // ------------------------------------------------------------------ merchant

    private static final Pattern PREFIX = Pattern.compile(
            "(?i)(?<![A-Za-z])(kepada|ke|di|pada|dari|to|at|from|atas nama|a\\.n\\.?)\\s*(?<=\\s|\\.)");

    private static final Pattern STOP = Pattern.compile(
            "(?i)\\s+(?:sebesar|senilai|sejumlah|seharga|rp\\.?|idr|berhasil|telah|sudah|sukses|pada|via|melalui"
            + "|menggunakan|pakai|dengan|dari|ke|untuk|tanggal|tgl|jam|pukul|on|for|is|was|has|from|using|with"
            + "|sebanyak|dgn|yg|yang|a\\.n\\.?|atas nama)(?![A-Za-z])"
            + "|(?<![A-Za-z])(?:rp\\.?\\s*\\d|idr\\s*\\d)"
            + "|(?<!\\b(?:PT|CV|Jl|Tbk|Bpk|Ibu|Sdr|Sdri|No|St|Dr))\\.(?=\\s|$)"
            + "|[,;:!?\\n|()\\[\\]]");

    private static final String[] BAD_MERCHANT = {
        "kamu", "anda", "akun", "akunmu", "akun kamu", "akun anda", "rekening", "rekening anda", "rekening kamu",
        "rekeningmu", "saldo", "saldo kamu", "saldo anda", "aplikasi", "sini", "sana", "sini ya", "tanggal",
        "tgl", "hari", "jam", "pukul", "waktu", "you", "your account", "your balance", "the", "e-wallet",
        "ewallet", "merchant", "toko", "nomor", "no", "sebesar", "kami"
    };

    /**
     * Merchant (out) or sender (in): the words after "ke", "kepada", "di", "pada", "to", "at"
     * (or "dari"/"from" for income) until "sebesar", "Rp", a period, comma or line end.
     */
    static String merchant(String text, String dir) {
        if (text == null || text.isEmpty()) return null;
        boolean income = "in".equals(dir);
        String first = null;
        String fromCandidate = null;
        Matcher m = PREFIX.matcher(text);
        while (m.find()) {
            String word = m.group(1).toLowerCase(Locale.ROOT);
            boolean isFrom = word.equals("dari") || word.equals("from");
            String cand = candidate(text.substring(m.end()));
            if (cand == null) continue;
            if (isFrom) {
                if (fromCandidate == null) fromCandidate = cand;
                if (income) return cand;
            } else if (first == null) {
                first = cand;
                if (!income) return cand;
            }
        }
        if (income) return fromCandidate != null ? fromCandidate : first;
        return first;
    }

    private static String candidate(String rest) {
        Matcher s = STOP.matcher(rest);
        String c = s.find() ? rest.substring(0, s.start()) : rest;
        c = c.trim();
        // Strip a leading "merchant"/"toko" word only when something follows it.
        c = c.replaceFirst("(?i)^(merchant|rekening|akun)\\s+(?=\\S)", "");
        c = c.replaceAll("\\s{2,}", " ");
        while (!c.isEmpty() && "-–—·*'\"".indexOf(c.charAt(c.length() - 1)) >= 0) c = c.substring(0, c.length() - 1).trim();
        while (!c.isEmpty() && "-–—·*'\"".indexOf(c.charAt(0)) >= 0) c = c.substring(1).trim();
        if (c.isEmpty()) return null;
        if (Character.isDigit(c.charAt(0))) return null;
        String lc = c.toLowerCase(Locale.ROOT);
        if (lc.startsWith("rp") && lc.length() > 2 && (Character.isDigit(lc.charAt(2)) || lc.charAt(2) == ' ' || lc.charAt(2) == '.')) return null;
        for (String bad : BAD_MERCHANT) if (lc.equals(bad)) return null;
        if (lc.startsWith("kamu ") || lc.startsWith("anda ")) return null;
        if (c.length() > 40) c = c.substring(0, 40).trim();
        return c;
    }

    // ------------------------------------------------------------------ helpers shared with Android code

    /** 25000 → "Rp25.000". */
    public static String formatRupiah(long amount) {
        String digits = Long.toString(Math.abs(amount));
        StringBuilder sb = new StringBuilder();
        int n = digits.length();
        for (int i = 0; i < n; i++) {
            sb.append(digits.charAt(i));
            int left = n - 1 - i;
            if (left > 0 && left % 3 == 0) sb.append('.');
        }
        return (amount < 0 ? "-" : "") + "Rp" + sb;
    }

    /** Lower-case, collapse spaces and drop clock times, for duplicate detection. */
    public static String normalize(String s) {
        if (s == null) return "";
        return clean(s).toLowerCase(Locale.ROOT)
                .replaceAll("\\b\\d{1,2}[:.]\\d{2}(?:[:.]\\d{2})?\\b", " ")
                .replaceAll("\\s+", " ").trim();
    }
}
