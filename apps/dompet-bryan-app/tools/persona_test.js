// Ten made-up people pay for things; does Montra read every notification and file it right?
//   node tools/persona_test.js          tune + exam lines, exits 1 below the floor
//   node tools/persona_test.js tune     only the lines used to improve the list
// It runs the app's own Java (Pipeline, Parser, ConfigStore) on the laptop, then checks that the web side guesses the same.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const app = path.join(__dirname, '..'), Core = require('../web/core.js');
const JDK = process.env.JAVA_HOME || 'C:/Users/p/Android/jdk21', SDK = process.env.ANDROID_HOME || 'C:/Users/p/Android/sdk';
const only = process.argv.slice(2).filter((a) => a[0] !== '-')[0];
const PKG = { gopay: 'com.gojek.app', shopeepay: 'com.shopee.id', dana: 'id.dana', bca: 'com.bca.mybca.omni.android', bri: 'id.co.bri.brimo', mandiri: 'id.bmri.livin', bni: 'id.bni.wondr', seabank: 'id.co.bankbkemobile.digitalbank', jago: 'com.jago.digitalBanking' };
const rp = (n) => 'Rp' + String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const TPL = [
  (m, a) => ['Pembayaran berhasil', `Pembayaran ${rp(a)} ke ${m} berhasil`],
  (m, a) => ['Transaksi QRIS', `Pembayaran QRIS ke ${m} sebesar ${rp(a)} berhasil. Saldo kamu ${rp(a * 7)}`],
  (m, a) => ['Yay, transaksi sukses', `Kamu sudah bayar ${rp(a)} di ${m}`],
  (m, a) => ['Payment successful', `You paid IDR ${rp(a).slice(2)} to ${m}`]
];
const cats = {}; ['makan', 'transport', 'pulsa', 'kost', 'kesehatan', 'hiburan', 'gym', 'kuliah', 'belanja', 'lainnya-out', 'lainnya-in'].forEach((c) => { cats[c] = {}; });
const known = Core.knownConfig(cats);
const list = []; let who, src, set, at = Date.UTC(2026, 11, 1, 1);
const add = (pkg, title, text, want) => { at += 11 * 60000; list.push(Object.assign({ pkg, title, text, at, who, set }, want)); };
for (const raw of fs.readFileSync(path.join(app, 'test/personas.txt'), 'utf8').split(/\r?\n/)) {
  const l = raw.trim();
  if (!l || /^#[^#]/.test(l)) continue;
  if (l.startsWith('##')) {
    [who, src] = l.slice(2).split('|').map((s) => s.trim()); set = 'other';
    // around the spending: income, an offer, an unpaid order and a code. Only the first may be stored
    add(PKG[src], 'Uang masuk', 'Kamu menerima Rp500.000 dari Kopi Budi', { dir: 'in', cat: 'lainnya-in', amount: 500000 });
    add(PKG[src], 'Promo Kopi Kenangan', 'Diskon 50% di Kopi Kenangan, cuma Rp10.000', { drop: true });
    add(PKG[src], 'Menunggu pembayaran', 'Segera bayar Rp75.000 ke Tokopedia', { drop: true });
    add(PKG[src], 'Kode OTP', 'OTP kamu 123456 untuk bayar Rp90.000 di Shopee', { drop: true });
    continue;
  }
  if (/^(tune|exam|final|names)$/.test(l)) { set = l; continue; }
  const [c, m, a] = l.split('|').map((s) => s.trim()), [t, x] = TPL[list.length % 4](m, +a);
  add(PKG[src], t, x, { shop: m, dir: 'out', cat: c === '?' ? 'lainnya-out' : c, amount: +a });
}
const use = list.filter((x) => !only || x.set === only || x.set === 'other');
const apps = {}, wallets = {}; for (const s in PKG) { apps[PKG[s]] = { on: true, source: s }; wallets[s] = 'w-' + s; }
const cfg = { enabled: true, apps, wallets, rules: [], known: process.env.NO_KNOWN ? [] : known, defaultOut: 'lainnya-out', defaultIn: 'lainnya-in' };

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'persona-')), J = path.join(app, 'android/app/src/main/java/id/bryan/dompet/capture');
const find = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((r, e) => r || (e.isDirectory() ? find(path.join(d, e.name)) : e.name === 'json-20240303.jar' ? path.join(d, e.name) : null), null);
const json = find(path.join(os.homedir(), '.gradle/caches/modules-2/files-2.1/org.json'));
const droid = path.join(SDK, 'platforms', fs.readdirSync(path.join(SDK, 'platforms')).sort().pop(), 'android.jar');
const P = path.join(app, 'test/persona-java/id/bryan/dompet/capture');
execFileSync(path.join(JDK, 'bin/javac'), ['-nowarn', '-encoding', 'UTF-8', '-cp', json + path.delimiter + droid, '-d', tmp, ...['Pipeline', 'Parser', 'ConfigStore', 'CaptureStore'].map((f) => path.join(J, f + '.java')), path.join(P, 'Approver.java'), path.join(P, 'PersonaRun.java')], { stdio: ['ignore', 'ignore', 'inherit'] });
fs.writeFileSync(path.join(tmp, 'in.json'), JSON.stringify({ cfg, n: use }));
execFileSync(path.join(JDK, 'bin/java'), ['-cp', [tmp, json, droid].join(path.delimiter), 'id.bryan.dompet.capture.PersonaRun', path.join(tmp, 'in.json'), path.join(tmp, 'out.json')], { stdio: 'inherit' });
const res = JSON.parse(fs.readFileSync(path.join(tmp, 'out.json'), 'utf8')); fs.rmSync(tmp, { recursive: true });

const by = {}, score = {}, bad = []; let readErr = 0, webDiff = 0;
use.forEach((x, i) => {
  const r = res.out[i];
  if (x.drop) { if (r) { readErr++; bad.push(`${x.who}: should be ignored: ${x.text}`); } return; }
  if (!r || r.dir !== x.dir || r.amount !== x.amount || r.status !== 'pending') { readErr++; bad.push(`${x.who}: misread "${x.text}" -> ${JSON.stringify(r)}`); return; }
  const web = r.dir === 'in' ? 'lainnya-in' : Core.knownCat(r.merchant || r.text, cats) || 'lainnya-out';
  if (web !== r.cat) { webDiff++; bad.push(`web says ${web}, Android ${r.cat}: ${x.text}`); }
  if (!x.shop) { if (r.cat !== x.cat) { readErr++; bad.push('income got ' + r.cat); } return; }
  const ok = r.cat === x.cat;
  for (const [o, k] of [[by, x.who], [score, x.set]]) { o[k] = o[k] || [0, 0, 0]; o[k][ok ? 0 : r.cat === 'lainnya-out' ? 1 : 2]++; }
  if (!ok) bad.push(`[${x.set}] ${x.shop} (read as "${r.merchant}"): ${r.cat}, should be ${x.cat}`);
});
const line = (k, v) => console.log(`${k.padEnd(40)} right ${String(v[0]).padStart(3)}   unknown ${String(v[1]).padStart(3)}   wrong ${String(v[2]).padStart(3)}`);
for (const k in by) line(k, by[k]);
console.log(''); for (const k in score) line(k, score[k]);
console.log(`\n${use.length} notifications, ${readErr} misread, ${webDiff} web/Android differences, ${known.reduce((a, k) => a + k[1].split(',').length, 0)} known words (${(JSON.stringify(known).length / 1024).toFixed(1)} KB), ${res.us.toFixed(0)} microseconds each`);
if (!process.argv.includes('--quiet')) bad.forEach((b) => console.log('  ' + b));
const s = Object.values(score).reduce((a, v) => a.map((n, i) => n + v[i]), [0, 0, 0]), n = s[0] + s[1] + s[2];
if (readErr || webDiff || s[0] / n < 0.95) process.exitCode = 1;
