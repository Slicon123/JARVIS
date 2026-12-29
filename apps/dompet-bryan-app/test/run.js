/* Dompet Bryan app — web layer tests. Loads web/*.js into jsdom the way the WebView would,
   then drives the UI through clicks and form submits. Run: npm test */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { JSDOM } = require('jsdom');

const WEB = path.join(__dirname, '..', 'web');
const SCRIPTS = ['core.js', 'store.js', 'capture.js', 'app.js', 'sheets.js', 'motion.js'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function boot(opts = {}) {
  const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
  const dom = new JSDOM(html, { url: 'http://127.0.0.1/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  const errors = [];
  w.addEventListener('error', (e) => errors.push(e.error || e.message));
  w.Element.prototype.scrollIntoView = function () {};
  w.scrollTo = function () {};
  if (opts.storage) for (const k in opts.storage) w.localStorage.setItem(k, opts.storage[k]);
  if (opts.config) { w.DOMPET_CONFIG = opts.config; w.Capacitor = { isNativePlatform: function () { return true; } }; }
  if (opts.fetch) w.fetch = opts.fetch;
  if (opts.animate) w.Element.prototype.animate = function () { return { cancel() {} }; }; // jsdom has none, and without it motion.js stays off
  // a clock the test can move: t.day('2026-11-02') makes that the app's today (09.00)
  w.eval('(function(){var R=Date;window.__off=0;function D(){var a=[].slice.call(arguments);if(!(this instanceof D))return new R(R.now()+__off).toString();return a.length?new (Function.prototype.bind.apply(R,[null].concat(a)))():new R(R.now()+__off);}D.prototype=R.prototype;D.now=function(){return R.now()+__off;};D.UTC=R.UTC;D.parse=R.parse;window.Date=D;})()');
  const day = (ymd) => { w.__off = new Date(ymd + 'T09:00:00').getTime() - Date.now(); if (w.DB) { w.DB.S.hist.ym = w.DB.S.bills.ym = ymd.slice(0, 7); w.DB.rebuild(); w.DB.render(); } };
  if (opts.day) day(opts.day);
  for (const f of SCRIPTS) w.eval(fs.readFileSync(path.join(WEB, f), 'utf8') + '\n//# sourceURL=' + f);
  const $ = (s) => w.document.querySelector(s);
  const $$ = (s) => Array.from(w.document.querySelectorAll(s));
  const click = (el) => { if (typeof el === 'string') { const q = $(el); assert.ok(q, 'no element ' + el); el = q; } el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); };
  const submit = () => { const f = $('#sheet-form'); assert.ok(f, 'no sheet form'); f.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); };
  const view = () => $('#view').textContent;
  return { dom, w, $, $$, click, submit, view, errors, day, DB: w.DB, DBX: w.DBX };
}

// A tiny in-memory PostgREST: enough of /rest/v1/tx and /rest/v1/meta for the store's sync.
function fakeSupabase() {
  const tables = { tx: new Map(), meta: new Map() };
  const calls = [];
  async function fetch(url, init) {
    const u = new URL(url);
    const table = u.pathname.split('/').pop();
    calls.push({ method: init.method, table, headers: init.headers });
    const pk = table === 'tx' ? 'id' : 'key';
    if (init.headers['x-dompet-key'] !== 'secret') return { ok: false, status: 401, text: async () => 'bad key' };
    if (init.method === 'POST') {
      for (const row of JSON.parse(init.body)) tables[table].set(row[pk], row);
      return { ok: true, status: 201, headers: { get: () => '' }, text: async () => '' };
    }
    const since = +(u.searchParams.get('updated_at') || 'gt.0').slice(3);
    const rows = [...tables[table].values()].filter((r) => r.updated_at > since).sort((a, b) => a.updated_at - b.updated_at);
    return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => rows };
  }
  return { fetch, tables, calls };
}

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

// ---------------------------------------------------------------------------
test('every script parses and boots to onboarding with no data', async () => {
  const t = boot();
  assert.deepStrictEqual(t.errors, []);
  assert.ok(t.view().includes('Mulai baru'), 'onboarding shows "Mulai baru"');
});

async function freshWithWallets(t) {
  t.click('[data-act="fresh-start"]');
  await sleep(10);
  assert.ok(t.$('#w-name'), 'wallet sheet opens after fresh start');
  for (const [name, kind, initial] of [['BCA', 'bank', '1.000.000'], ['GoPay', 'ewallet', '200.000']]) {
    if (!t.$('#w-name')) { t.click('[data-act="wallet-new"]'); await sleep(5); }
    t.$('#w-name').value = name;
    const k = t.$('input[name="kind"][value="' + kind + '"]'); if (k) k.checked = true;
    t.$('#sheet-form').elements.initial.value = initial;
    t.submit();
    await sleep(420);
  }
}

test('fresh start seeds categories and creates wallets', async () => {
  const t = boot();
  await freshWithWallets(t);
  const ws = t.DB.walletsList();
  assert.strictEqual(ws.map((w) => w.name).sort().join(','), 'BCA,GoPay');
  assert.ok(t.DB.catsList('out').length >= 5, 'expense categories seeded');
  assert.strictEqual(t.DB.S.bal[ws.find((w) => w.name === 'BCA').id], 1000000);
  assert.deepStrictEqual(t.errors, []);
});

test('every page renders, and every data-act on it has a handler', async () => {
  const t = boot();
  await freshWithWallets(t);
  const pages = ['wallet', 'hist', 'bills', 'overview', 'budget', 'goals', 'debts', 'cats', 'wallets', 'auto', 'settings'];
  const missing = new Set();
  for (const p of pages) {
    t.DB.go(p);
    await sleep(5);
    assert.ok(t.$('#view').innerHTML.length > 200, 'page ' + p + ' rendered');
    for (const el of t.$$('[data-act]')) if (!t.DBX.ACT[el.dataset.act]) missing.add(p + ':' + el.dataset.act);
  }
  for (const m of ['main', 'add']) { t.DB.S.menu = m; t.DB.render(); for (const el of t.$$('[data-act]')) if (!t.DBX.ACT[el.dataset.act]) missing.add('menu-' + m + ':' + el.dataset.act); }
  assert.deepStrictEqual([...missing], []);
  assert.deepStrictEqual(t.errors, []);
});

test('the front wallet card lists its own latest transactions, transfers signed from its side', async () => {
  const t = boot();
  await freshWithWallets(t);
  const id = (n) => t.DB.walletsList().find((w) => w.name === n).id, d = t.DB.today();
  const base = { date: d, category: 'makan', toWallet: null, fee: 0, note: '', debt: null, recurring: null, adjust: false, deleted: false };
  t.DB.saveTx('x1', { ...base, type: 'out', amount: 15000, wallet: id('BCA'), note: 'Soto', createdAt: 1 });
  t.DB.saveTx('x2', { ...base, type: 'transfer', amount: 50000, wallet: id('BCA'), toWallet: id('GoPay'), category: null, createdAt: 2 });
  t.DB.S.wsel = id('GoPay'); t.DB.go('wallet');
  assert.deepStrictEqual(t.$$('.w-tx .tx').map((e) => e.dataset.id), ['x2']);
  assert.ok(t.$('.w-tx').textContent.includes('Transfer dari BCA') && t.$('.w-tx').textContent.includes('+Rp50.000'), t.$('.w-tx').textContent);
  t.DB.S.wsel = id('BCA'); t.DB.go('wallet');
  assert.deepStrictEqual(t.$$('.w-tx .tx').map((e) => e.dataset.id), ['x2', 'x1']);
  assert.ok(t.$('.w-tx').textContent.includes('-Rp50.000'));
  assert.deepStrictEqual(t.errors, []);
});

test('bill summary: left to pay, paid and total add up, and income bills stay out', async () => {
  const t = boot();
  await freshWithWallets(t);
  const w = t.DB.walletsList()[0].id, ym = t.DB.today().slice(0, 7);
  const rec = (note, amount, x) => t.DB.saveMeta('recurring', note, { type: 'out', note, amount, wallet: w, category: 'makan', freq: 'monthly', day: 1, active: true, deleted: false, lastDone: '2000-01', ...x }, true);
  rec('Kost', 1000000, { lastDone: ym }); t.DB.saveTx('k', { ...TX, category: 'kost', wallet: w, amount: 1000000, date: t.DB.today(), recurring: 'Kost' }); // paid = a payment exists; lastDone alone no longer counts
  rec('Wifi', 200000); rec('Gaji', 5000000, { type: 'in', category: 'gaji' });
  t.DB.S.sumOpen = true; t.DB.go('bills');
  const s = t.$('.sumbox').textContent;
  assert.ok(s.includes('1 dari 2 lunas') && s.includes('Rp200.000') && s.includes('Rp1.200.000') && !s.includes('5.000.000'), s);
  assert.strictEqual(t.$$('.bill').length, 3);
  assert.deepStrictEqual(t.errors, []);
});

test('keypad expression, category and wallet make a transaction', async () => {
  const t = boot();
  await freshWithWallets(t);
  t.DBX.openTx({ type: 'out' });
  await sleep(5);
  for (const k of ['2', '5', '000', '+', '5', '000']) t.click('.key[data-v="' + k + '"]');
  assert.strictEqual(t.$('#t-amt').textContent, '30.000');
  t.submit();
  assert.ok(t.$('#t-cat-err.on'), 'category required');
  t.$('input[name="cat-out"]').checked = true;
  t.$('#t-note').value = 'Kopi';
  t.submit();
  await sleep(10);
  const txs = t.DB.S.txs.filter((x) => !x.deleted);
  assert.strictEqual(txs.length, 1);
  assert.strictEqual(txs[0].amount, 30000);
  assert.strictEqual(txs[0].note, 'Kopi');
  assert.ok(t.$('#toast').textContent.includes('Tersimpan'));
  // undo from the toast
  t.click('#toast [data-act="toast-act"]');
  await sleep(10);
  assert.strictEqual(t.DB.S.txs.filter((x) => !x.deleted).length, 0);
  assert.deepStrictEqual(t.errors, []);
});

test('transfer needs two different wallets and moves the balance', async () => {
  const t = boot();
  await freshWithWallets(t);
  const [bca, gopay] = ['BCA', 'GoPay'].map((n) => t.DB.walletsList().find((w) => w.name === n).id);
  t.DBX.openTx({ type: 'transfer', wallet: bca });
  await sleep(5);
  t.$('input[name="type"][value="transfer"]').checked = true;
  for (const k of ['5', '0', '000']) t.click('.key[data-v="' + k + '"]');
  t.$('input[name="wallet"][value="' + bca + '"]').checked = true;
  t.$('input[name="toWallet"][value="' + bca + '"]').checked = true;
  t.submit();
  assert.ok(t.$('#t-to-err.on'), 'same wallet refused');
  t.$('input[name="toWallet"][value="' + gopay + '"]').checked = true;
  t.$('#sheet-form').elements.fee.value = '1.000';
  t.submit();
  await sleep(10);
  assert.strictEqual(t.DB.S.bal[bca], 1000000 - 50000 - 1000);
  assert.strictEqual(t.DB.S.bal[gopay], 200000 + 50000);
  assert.deepStrictEqual(t.errors, []);
});

test('inline new category returns to the form with it selected and the amount kept', async () => {
  const t = boot();
  await freshWithWallets(t);
  t.DBX.openTx({ type: 'out' });
  await sleep(5);
  for (const k of ['7', '000']) t.click('.key[data-v="' + k + '"]');
  t.click('[data-cats="out"] [data-act="cat-new"]');
  await sleep(5);
  t.$('#c-name').value = 'Catering';
  t.submit();
  await sleep(30);
  assert.ok(t.$('#t-amt'), 'back in the transaction sheet');
  assert.strictEqual(t.$('#t-amt').textContent, '7.000');
  const sel = t.$('input[name="cat-out"]:checked');
  assert.ok(sel, 'a category is selected');
  assert.strictEqual(t.DB.S.meta.categories[sel.value].name, 'Catering');
  t.submit();
  await sleep(10);
  assert.strictEqual(t.DB.S.txs[0].category, sel.value);
  assert.deepStrictEqual(t.errors, []);
});

function capture(over) {
  return Object.assign({ id: 'c1', pkg: 'com.gojek.app', app: 'GoPay', title: 'GoPay', text: 'Pembayaran Rp25.000 ke Kopi Senja berhasil', postedAt: Date.now(),
    amount: 25000, dir: 'out', merchant: 'Kopi Senja', source: 'gopay', watched: true, status: 'pending' }, over || {});
}

test('a pending capture can be approved once a wallet is mapped, and learns nothing without a pick', async () => {
  const t = boot();
  await freshWithWallets(t);
  const gopay = t.DB.walletsList().find((w) => w.name === 'GoPay').id;
  t.DB.saveAuto({ sources: { gopay: { on: true, wallet: gopay } } });
  await t.w.PayCapture.simulate({ capture: capture() });
  await t.DBX.refreshCaps();
  t.DB.go('auto');
  await sleep(5);
  assert.ok(t.view().includes('Kopi Senja'), 'pending capture listed');
  t.click('[data-act="cap-ok"][data-id="c1"]');
  await sleep(10);
  const tx = t.DB.S.txIndex.ac1;
  assert.ok(tx, 'tx a<captureId> created');
  assert.strictEqual(tx.amount, 25000);
  assert.strictEqual(tx.wallet, gopay);
  assert.strictEqual(tx.auto, 'c1');
  const stored = JSON.parse(t.w.localStorage.getItem('dompet:fakecaptures'));
  assert.strictEqual(stored[0].status, 'approved');
  assert.strictEqual(stored[0].txId, 'ac1');
  assert.deepStrictEqual(t.errors, []);
});

test('"Isi sendiri" opens a prefilled sheet; saving learns the merchant rule', async () => {
  const t = boot();
  await freshWithWallets(t);
  const gopay = t.DB.walletsList().find((w) => w.name === 'GoPay').id;
  t.DB.saveAuto({ sources: { gopay: { on: true, wallet: gopay } } });
  await t.w.PayCapture.simulate({ capture: capture({ id: 'c2' }) });
  await t.DBX.refreshCaps();
  t.DBX.capFill('c2');
  await sleep(10);
  assert.strictEqual(t.$('#t-amt').textContent, '25.000');
  assert.ok(t.$('#sheet').textContent.includes('Dari notifikasi'));
  const cat = t.DB.catsList('out').find((c) => c.id === 'makan') || t.DB.catsList('out')[0];
  t.$('input[name="cat-out"][value="' + cat.id + '"]').checked = true;
  t.submit();
  await sleep(10);
  assert.strictEqual(t.DB.S.txIndex.ac2.category, cat.id);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(t.DB.autoCfg().rules[0])), { m: 'kopi senja', c: cat.id });
  // the next capture from that merchant gets the category on its own
  assert.strictEqual(t.DB.capTx(capture({ id: 'c3' })).category, cat.id);
  assert.deepStrictEqual(t.errors, []);
});

test('a well-known shop gets its category without a learned rule; his own rule wins', async () => {
  const t = boot();
  await freshWithWallets(t);
  const g = (merchant, dir) => t.DB.guessCat({ merchant, dir: dir || 'out' });
  assert.strictEqual(g('KOPI KENANGAN - Salatiga'), 'makan');
  assert.strictEqual(g('GoFood by Gojek'), 'makan');
  assert.strictEqual(g('Gojek'), 'transport');
  assert.strictEqual(g('Indomaret'), 'belanja');
  assert.strictEqual(g('Pakaian Jaya'), 'lainnya-out');
  assert.strictEqual(g('Kopi Kenangan', 'in'), 'lainnya-in');
  t.DB.saveAuto({ rules: [{ m: 'kopi kenangan', c: 'hiburan' }] });
  assert.strictEqual(g('Kopi Kenangan'), 'hiburan');
  assert.deepStrictEqual(t.errors, []);
});

test('an approval made from the notification while the app was closed is imported on refresh', async () => {
  const t = boot();
  await freshWithWallets(t);
  const gopay = t.DB.walletsList().find((w) => w.name === 'GoPay').id;
  const tx = { date: t.DB.today(), type: 'out', amount: 12000, wallet: gopay, toWallet: null, category: 'lainnya-out', fee: 0, note: 'Parkir', auto: 'c9', createdAt: Date.now(), deleted: false };
  t.w.localStorage.setItem('dompet:fakecaptures', JSON.stringify([capture({ id: 'c9', status: 'approved', txId: 'ac9', tx })]));
  await t.DBX.refreshCaps();
  assert.ok(t.DB.S.txIndex.ac9, 'imported');
  await t.DBX.refreshCaps();
  assert.strictEqual(t.DB.S.txs.filter((x) => x.id === 'ac9').length, 1, 'not twice');
  assert.deepStrictEqual(t.errors, []);
});

test('pushConfig maps sources to package names and wallets for the native side', async () => {
  const t = boot();
  await freshWithWallets(t);
  const gopay = t.DB.walletsList().find((w) => w.name === 'GoPay').id;
  t.DB.saveAuto({ sources: { gopay: { on: true, wallet: gopay } } });
  t.DBX.pushConfig();
  await sleep(350);
  const cfg = t.w.PayCapture.getConfig();
  assert.ok(cfg && cfg.enabled);
  assert.strictEqual(cfg.wallets.gopay, gopay);
  assert.ok(cfg.apps['com.gojek.app'] && cfg.apps['com.gojek.app'].on);
  assert.strictEqual(cfg.walletNames[gopay], 'GoPay');
  assert.deepStrictEqual(t.errors, []);
});

test('restoring an artifact-format backup brings wallets, categories and transactions', async () => {
  const t = boot();
  const backup = {
    app: 'dompet-bryan', version: 1,
    meta: { wallets: { list: { w1: { name: 'Cash', kind: 'cash', color: 'hijau', initial: 50000, order: 1, archived: false } } },
      categories: { list: { makan: { name: 'Makan', type: 'out', icon: 'food', color: 1, order: 1, archived: false } } } },
    months: { '2026-12': { tx: { t1: { date: '2026-12-01', type: 'out', amount: 10000, wallet: 'w1', category: 'makan', fee: 0, note: '', createdAt: 1, deleted: false } } } }
  };
  t.DB.store.importBackup(backup);
  await sleep(10);
  assert.strictEqual(t.DB.walletsList()[0].name, 'Cash');
  assert.strictEqual(t.DB.S.bal.w1, 40000);
  assert.ok(!t.view().includes('Mulai baru'), 'left onboarding');
  assert.deepStrictEqual(t.errors, []);
});

test('sync pushes the outbox, pulls rows from another device, and keeps the newer edit', async () => {
  const sb = fakeSupabase();
  const config = { supabase: { url: 'https://x.supabase.co/', anon: 'anon', key: 'secret' } };
  const a = boot({ fetch: sb.fetch, config });
  await sleep(150);
  await freshWithWallets(a);
  a.DBX.openTx({ type: 'out' });
  await sleep(5);
  for (const k of ['9', '000']) a.click('.key[data-v="' + k + '"]');
  a.$('input[name="cat-out"]').checked = true;
  a.submit();
  await a.DB.store.sync();
  assert.strictEqual(a.DB.store.pendingCount(), 0, 'outbox empty');
  assert.strictEqual(sb.tables.tx.size, 1);
  assert.ok(sb.tables.meta.has('wallets') && sb.tables.meta.has('categories'));
  assert.ok(sb.calls.every((c) => c.headers['x-dompet-key'] === 'secret' && c.headers.apikey === 'anon' && !c.headers.Authorization));

  // a second phone starts empty and receives everything
  const b = boot({ fetch: sb.fetch, config });
  await b.DB.store.sync();
  await sleep(20);
  assert.strictEqual(b.DB.walletsList().length, 2);
  assert.strictEqual(b.DB.S.txs.length, 1);

  // edit on b wins over the older copy on a
  const id = b.DB.S.txs[0].id;
  b.DB.patchTx(id, { note: 'dari HP kedua' });
  await b.DB.store.sync();
  await a.DB.store.sync();
  await sleep(20);
  assert.strictEqual(a.DB.S.txIndex[id].note, 'dari HP kedua');
  assert.deepStrictEqual(a.errors.concat(b.errors), []);
});

test('saving an entry draws the page once, not again when its sync starts and ends', async () => {
  const sb = fakeSupabase(), slow = async (u, i) => { await sleep(60); return sb.fetch(u, i); };
  const t = boot({ fetch: slow, animate: true, config: { supabase: { url: 'https://x.supabase.co', anon: 'anon', key: 'secret' } } });
  await sleep(400);
  await freshWithWallets(t);
  const synced = async () => { for (let i = 0; i < 60 && (t.DB.store.pendingCount() || t.DB.store.state.syncing); i++) await sleep(50); assert.strictEqual(t.DB.store.pendingCount(), 0); };
  await synced();
  let draws = 0, pills = 0;
  new t.w.MutationObserver((l) => { draws += l.filter((m) => m.addedNodes.length).length; if (t.$('.syncp')) pills++; }).observe(t.$('#view'), { childList: true });
  for (const page of ['wallet', 'hist']) for (const type of ['out', 'in']) {
    t.DB.go(page); await sleep(5); draws = 0;
    t.DBX.openTx({ type }); await sleep(5);
    for (const k of ['9', '000']) t.click('.key[data-v="' + k + '"]');
    t.$('input[name="cat-' + type + '"]').checked = true;
    t.submit(); await sleep(20);
    assert.ok(t.DB.store.pendingCount() > 0, 'not sent yet');
    assert.ok(t.$('.tx.flash'), 'the new row lights up');
    await synced(); await sleep(20);
    assert.strictEqual(draws + ' draws, ' + pills + ' pills', '1 draws, 0 pills', page + ' ' + type);
  }
  assert.deepStrictEqual(t.errors, []);
});

test('a figure that rolled in does not roll again when the page is redrawn with the same figure', async () => {
  const t = boot({ animate: true });
  await freshWithWallets(t); t.DB.go('wallet');
  t.DB.saveTx('x1', Object.assign({}, TX, { date: t.DB.today(), amount: 9000, wallet: wid(t, 'BCA') }));
  assert.ok(t.$('.rl'), 'the balance rolls after a new entry');
  t.DB.S.sumOpen = !t.DB.S.sumOpen; t.DB.render();
  assert.strictEqual(t.$$('.rl').length, 0, 'the same figures stay still');
});

test('a wrong sync key reports an error and keeps the outbox', async () => {
  const sb = fakeSupabase();
  const t = boot({ fetch: sb.fetch, config: { supabase: { url: 'https://x.supabase.co', anon: 'anon', key: 'wrong' } } });
  await sleep(150);
  t.DB.store.putMeta('settings', { lang: 'id' });
  const ok = await t.DB.store.sync();
  assert.strictEqual(ok, false);
  assert.ok(t.DB.store.pendingCount() > 0);
  assert.ok(/401/.test(t.DB.store.state.error));
  clearTimeout(t.DB.store._timer);
});

// ---------------------------------------------------------------------------
// What six personas ran into (student, office worker, ojek driver, business owner, parent, spreadsheet checker), 22 Dec 2026
const wid = (t, n) => t.DB.walletsList(true).find((w) => w.name === n).id;
const TX = { type: 'out', category: 'makan', toWallet: null, fee: 0, note: '', debt: null, debtRole: null, recurring: null, adjust: false, deleted: false, createdAt: 1 };
async function at(day) { const t = boot({ day }); await freshWithWallets(t); return t; }
async function newBill(t, name, amount, day, extra = {}) {
  t.DB.go('bills'); t.DBX.ACT['rec-new'](); await sleep(5);
  t.$('#r-note').value = name; t.$('#r-amount').value = String(amount); t.$('#r-day').value = String(day);
  t.$('input[name="cat-out"][value="kost"]').checked = true;
  if (extra.every) { t.$('input[name="rfreq"][value="days"]').checked = true; t.$('#r-every').value = String(extra.every); t.$('#r-next').value = extra.next; }
  t.submit(); await sleep(5);
  return Object.keys(t.DB.S.meta.recurring).find((id) => t.DB.S.meta.recurring[id].note === name);
}
const bill = (t, ym, name) => [...t.DB.billsIn(ym)].filter( // copied: deepStrictEqual refuses an array made inside jsdom
  (b) => b.r.note === name);
async function pay(t, id, due, amount) { t.DBX.ACT['bill-pay']({ dataset: { id, v: due } }); await sleep(5); if (amount) t.$('#p-amt').value = String(amount); t.submit(); await sleep(5); }
const liveTx = (t) => t.DB.S.txs;

test('an unpaid bill stays on Dompet and in Tagihan after the month ends', async () => {
  const t = await at('2026-10-20'); const id = await newBill(t, 'KPR', 2100000, 30);
  t.day('2026-11-02'); t.DB.go('wallet');
  assert.ok(/Telat sejak 30 Okt/.test(t.view()), 'reminder on Dompet');
  t.DB.S.sumOpen = true; t.DB.go('bills');
  assert.ok(t.$$('.bill').some((b) => /30 Okt/.test(b.textContent) && /Telat/.test(b.textContent)), 'late card in November');
  await pay(t, id, '2026-10-30');
  assert.strictEqual(bill(t, '2026-10', 'KPR')[0].paid, true);
  assert.strictEqual(bill(t, '2026-11', 'KPR').length, 1);
  assert.strictEqual(bill(t, '2026-11', 'KPR')[0].paid, false, 'a late payment does not pay November');
  assert.strictEqual(liveTx(t)[0].date, '2026-11-02', 'paid today by default, not on the due date');
  assert.deepStrictEqual(t.errors, []);
});
test('paying December early leaves an unpaid November unpaid', async () => {
  const t = await at('2026-11-01'); const id = await newBill(t, 'Internet', 350000, 5);
  t.day('2026-11-25'); await pay(t, id, '2026-12-05');
  assert.strictEqual(bill(t, '2026-12', 'Internet')[0].paid, true);
  assert.strictEqual(bill(t, '2026-11', 'Internet')[0].paid, false);
  await pay(t, id, '2026-11-05');
  t.day('2027-01-06');
  assert.strictEqual(t.DB.C.dueRecurring(t.DB.S.meta.recurring, '2027-01-06', t.DB.S.txs).map((r) => r.dueDate).join(), '2027-01-05');
});
test('deleting a bill payment makes the bill unpaid again, and undo pays it again', async () => {
  const t = await at('2026-11-01'); const id = await newBill(t, 'Listrik', 420000, 10);
  t.day('2026-11-10'); await pay(t, id, '2026-11-10', 512000);
  assert.strictEqual(bill(t, '2026-11', 'Listrik')[0].amount, 512000, 'the paid amount, not the template');
  t.DB.S.sumOpen = true; t.DB.go('bills'); assert.ok(t.$('.sumbox').textContent.includes('512.000'), t.$('.sumbox').textContent);
  t.DBX.openTx({ tx: liveTx(t)[0] }); await sleep(5); t.click('[data-act="tx-del"]'); await sleep(5);
  assert.strictEqual(bill(t, '2026-11', 'Listrik')[0].paid, false);
  t.click('#toast [data-act="toast-act"]'); await sleep(5);
  assert.strictEqual(bill(t, '2026-11', 'Listrik')[0].paid, true);
});
test('a skipped bill is skipped, not paid, and can be brought back', async () => {
  const t = await at('2026-11-01'); const id = await newBill(t, 'Gym', 150000, 3);
  t.day('2026-11-04'); t.DB.go('wallet'); t.click('[data-act="rec-skip"]'); await sleep(5);
  let b = bill(t, '2026-11', 'Gym')[0]; assert.strictEqual(b.paid, false); assert.strictEqual(b.skip, true);
  t.DB.S.sumOpen = true; t.DB.go('bills'); assert.ok(!t.$('.sumbox') || !/1 dari 1 lunas/.test(t.$('.sumbox').textContent)); assert.ok(/Dilewati/.test(t.view()));
  t.DBX.ACT['bill-unskip']({ dataset: { id, v: b.date } }); await sleep(5);
  b = bill(t, '2026-11', 'Gym')[0]; assert.ok(!b.skip && !b.paid);
});
test('a new bill is never born paid', async () => {
  const t = await at('2026-11-10'); await newBill(t, 'Sewa', 185000000, 10); await newBill(t, 'Air', 90000, 1);
  assert.strictEqual(bill(t, '2026-11', 'Sewa')[0].paid, false, 'due today: unpaid');
  const air = bill(t, '2026-11', 'Air')[0]; assert.strictEqual(air.date, '2026-12-01', 'day already gone: starts next month'); assert.ok(!air.paid);
  assert.strictEqual(bill(t, '2026-10', 'Air').length, 0); assert.strictEqual(bill(t, '2026-12', 'Air')[0].paid, false);
  t.DB.S.sumOpen = true; t.DB.go('bills'); assert.ok(/0 dari 1 lunas/.test(t.$('.sumbox').textContent), t.$('.sumbox').textContent);
});
test('a 28-day bill paid late keeps its place, and its payment can be deleted', async () => {
  const t = await at('2026-10-01'); const id = await newBill(t, 'Catering', 300000, 1, { every: 28, next: '2026-10-02' });
  t.day('2026-10-17'); await pay(t, id, '2026-10-02');
  assert.deepStrictEqual(bill(t, '2026-10', 'Catering').map((b) => b.date + (b.paid ? ' paid' : '')), ['2026-10-02 paid', '2026-10-30']);
  t.DBX.openTx({ tx: liveTx(t)[0] }); await sleep(5); t.click('[data-act="tx-del"]'); await sleep(5);
  assert.deepStrictEqual(bill(t, '2026-10', 'Catering').map((b) => b.paid), [false, false]);
});
test('an old bill without a creation date or payments never claims months of debt', async () => {
  const t = await at('2026-12-10'); const w = wid(t, 'BCA'), C = t.DB.C;
  const due = (x) => [...C.dueRecurring({ a: { type: 'out', note: 'x', amount: 1, wallet: w, active: true, day: 5, freq: 'monthly', ...x } }, '2026-12-10', [])].map((r) => r.dueDate).join();
  assert.strictEqual(due({ lastDone: '2000-01' }), '2026-12-05'); assert.strictEqual(due({}), '2026-12-05'); assert.strictEqual(due({ lastDone: '2026-12' }), '');
  assert.strictEqual(due({ freq: 'days', every: 28, next: '2000-01-01' }).split(',').length, 1);
  const made = new Date('2026-09-20T09:00:00').getTime();
  assert.strictEqual(due({ lastDone: '2026-10', createdAt: made }), '2026-11-05,2026-12-05', 'really unpaid months do show');
  assert.strictEqual(due({ createdAt: made }), '2026-12-05', 'no lastDone: no proof of older debt');
});
test('changing a bill keeps its history and never invents late months', async () => {
  const t = await at('2026-10-01'); const id = await newBill(t, 'Catering', 300000, 1, { every: 28, next: '2026-10-02' });
  t.day('2026-10-02'); await pay(t, id, '2026-10-02');
  const edit = async (fn) => { t.DBX.ACT['rec-edit']({ dataset: { id } }); await sleep(5); fn(); t.submit(); await sleep(5); };
  const due = () => [...t.DB.dueBills()].map((r) => r.dueDate).join();
  t.day('2026-10-20'); await edit(() => { assert.strictEqual(t.$('#r-next').value, '2026-10-30'); t.$('#r-every').value = '30'; });
  assert.deepStrictEqual(bill(t, '2026-10', 'Catering').map((b) => b.date + (b.paid ? ' paid' : '')), ['2026-10-02 paid', '2026-10-30']);
  await edit(() => { t.$('[name="active"]').checked = false; }); t.day('2027-02-10'); assert.strictEqual(due(), '');
  await edit(() => { t.$('[name="active"]').checked = true; }); assert.strictEqual(due(), '2027-02-10', 'switched back on: only from now');
  await edit(() => { t.$('input[name="rfreq"][value="monthly"]').checked = true; t.$('#r-day').value = '5'; }); assert.strictEqual(due(), '');
  assert.strictEqual(bill(t, '2026-10', 'Catering')[0].paid, true, 'October stays paid');
  // a fresh bill whose day is moved: still not late
  const g = await newBill(t, 'Gym', 150000, 28); t.DBX.ACT['rec-edit']({ dataset: { id: g } }); await sleep(5); t.$('#r-day').value = '3'; t.submit(); await sleep(5);
  assert.strictEqual(due(), ''); assert.ok(/Mulai 3 Mar/.test(t.$('#toast').textContent), t.$('#toast').textContent);
});
test('a full phone never says "Tersimpan"', async () => {
  const t = await at('2026-11-10'); t.DBX.openTx({ type: 'out' }); await sleep(5);
  for (const k of ['5', '000']) t.click('.key[data-v="' + k + '"]'); t.$('input[name="cat-out"]').checked = true;
  t.w.Storage.prototype.setItem = function () { throw new Error('QuotaExceededError'); };
  t.submit(); await sleep(5); const s = t.$('#toast').textContent; assert.ok(/penuh/.test(s) && !/Tersimpan/.test(s), s);
});
test('a deleted debt comes back whole from Baru dihapus, and the filled form survives a restart', async () => {
  const t = await at('2026-11-10'); const w = wid(t, 'BCA');
  t.DB.saveMeta('debts', 'd1', { person: 'Rani', direction: 'lent', amount: 50000, date: '2026-11-01', deleted: false }, true);
  t.DB.saveTx('s', { ...TX, category: null, wallet: w, amount: 50000, date: '2026-11-01', debt: 'd1', debtRole: 'start' });
  t.DB.saveTx('p', { ...TX, type: 'in', category: null, wallet: w, amount: 20000, date: '2026-11-05', debt: 'd1', debtRole: 'pay' });
  t.DBX.ACT['debt-del']({ dataset: { id: 'd1' } }); await sleep(5); assert.strictEqual(t.DB.S.bal[w], 1000000);
  t.DBX.ACT.trash(); await sleep(5); t.click('#sheet [data-act="untrash"]'); await sleep(5);
  assert.strictEqual(t.DB.S.bal[w], 970000); assert.ok(!t.DB.S.meta.debts.d1.deleted); t.DBX.closeSheet();
  t.DBX.openTx({ type: 'out' }); await sleep(5); for (const k of ['3', '5', '000']) t.click('.key[data-v="' + k + '"]');
  const storage = {}; for (let i = 0; i < t.w.localStorage.length; i++) { const k = t.w.localStorage.key(i); storage[k] = t.w.localStorage.getItem(k); }
  const u = boot({ day: '2026-11-10', storage }); await sleep(20);
  assert.ok(/belum selesai/.test(u.$('#toast').textContent)); u.click('#toast [data-act="toast-act"]'); await sleep(5); assert.strictEqual(u.$('#t-amt').textContent, '35.000');
  assert.deepStrictEqual(t.errors.concat(u.errors), []);
});
test('a redraw while the More menu is open leaves the menu alone', async () => {
  const t = await at('2026-11-10'), menu = t.$('#menu'), more = () => t.click('#dock [data-act="menu"]');
  more(); await sleep(5); const first = menu.firstElementChild; assert.ok(first && !menu.hidden && !menu.classList.contains('still'));
  t.DB.render(); t.DB.S.sumOpen = !t.DB.S.sumOpen; t.DB.render(); t.DB.renderDock(); assert.strictEqual(menu.firstElementChild, first, 'same buttons, so no second entrance');
  t.DB.S.caps = [{ id: 'c1', status: 'pending', amount: 1000, at: Date.now() }]; t.DB.renderDock(); assert.ok(menu.querySelector('.cnt') && menu.classList.contains('still'), 'news comes in without the entrance');
  t.DB.S.caps = []; more(); assert.ok(!t.DB.S.menu); more(); assert.ok(!menu.classList.contains('still') && !menu.classList.contains('out'), 'opened again it plays its entrance');
  t.click('#menu [data-v="settings"]'); assert.strictEqual(t.DB.S.page, 'settings'); assert.deepStrictEqual(t.errors, []);
});
test('an unfinished entry is offered once, and never after he emptied or closed the form', async () => {
  const store = (t) => { const s = {}; for (let i = 0; i < t.w.localStorage.length; i++) { const k = t.w.localStorage.key(i); s[k] = t.w.localStorage.getItem(k); } return s; };
  const again = async (t) => { const u = boot({ day: '2026-11-10', storage: store(t) }); await sleep(20); return u; }, asks = (u) => /belum selesai/.test(u.$('#toast').textContent);
  const type = async (t, ...keys) => { t.DBX.openTx({ type: 'out' }); await sleep(5); for (const k of keys) t.click('.key[data-v="' + k + '"]'); };
  let t = await at('2026-11-10'); await type(t, '3', '⌫'); assert.ok(!asks(await again(t)), 'typed and erased: nothing to offer');
  t = await at('2026-11-10'); await type(t, '3'); t.DBX.closeSheet(); await sleep(5);
  assert.ok(/belum disimpan/.test(t.$('#toast').textContent), 'closing the form offers it back there and then'); assert.ok(!asks(await again(t)), 'but not at the next start');
  t.click('#toast [data-act="toast-act"]'); await sleep(5); assert.strictEqual(t.$('#t-amt').textContent, '3');
  const u = await again(t); assert.ok(asks(u), 'the app closed with the form open: offered'); assert.ok(!asks(await again(u)), 'once');
  u.click('#toast [data-act="toast-act"]'); await sleep(5); assert.ok(asks(await again(u)), 'taken up again, it is kept again');
  assert.deepStrictEqual(t.errors.concat(u.errors), []);
});
test('bills saved before this version keep their paid months', async () => {
  const t = await at('2026-12-10'); const w = wid(t, 'BCA');
  t.DB.saveMeta('recurring', 'old', { type: 'out', note: 'Kost', amount: 650000, wallet: w, category: 'kost', freq: 'monthly', day: 5, active: true, deleted: false, lastDone: '2026-12', createdAt: new Date('2026-09-20T09:00:00').getTime() }, true);
  t.DB.saveTx('p1', { ...TX, category: 'kost', wallet: w, amount: 650000, date: '2026-10-05', recurring: 'old' });
  t.DB.saveTx('p2', { ...TX, category: 'kost', wallet: w, amount: 650000, date: '2026-11-06', recurring: 'old' });
  t.DB.saveTx('p3', { ...TX, category: 'kost', wallet: w, amount: 650000, date: '2026-12-05', recurring: 'old' });
  assert.deepStrictEqual(['2026-09', '2026-10', '2026-11', '2026-12'].map((m) => bill(t, m, 'Kost').map((b) => b.paid).join()), ['', 'true', 'true', 'true']);
  assert.strictEqual(t.DB.C.dueRecurring(t.DB.S.meta.recurring, '2026-12-10', t.DB.S.txs).length, 0);
});
test('editing a debt moves the wallet with it; deleting one can be undone', async () => {
  const t = await at('2026-11-10'); const w = wid(t, 'BCA');
  t.DB.go('debts'); t.DBX.ACT['debt-new'](); await sleep(5);
  t.$('#d-person').value = 'Rani'; t.$('#d-amount').value = '185000'; t.$('#d-wallet').value = w; t.submit(); await sleep(5);
  const id = Object.keys(t.DB.S.meta.debts)[0]; assert.strictEqual(t.DB.S.bal[w], 815000);
  const edit = async (fn) => { t.DBX.ACT['debt-edit']({ dataset: { id } }); await sleep(400); fn(); t.submit(); await sleep(5); };
  await edit(() => { t.$('#d-amount').value = '158000'; }); assert.strictEqual(t.DB.S.bal[w], 842000);
  await edit(() => { t.$('input[name="ddir"][value="borrowed"]').checked = true; }); assert.strictEqual(t.DB.S.bal[w], 1158000);
  t.DBX.ACT['debt-del']({ dataset: { id } }); await sleep(5); assert.strictEqual(t.DB.S.bal[w], 1000000);
  t.click('#toast [data-act="toast-act"]'); await sleep(5); assert.strictEqual(t.DB.S.bal[w], 1158000); assert.ok(!t.DB.S.meta.debts[id].deleted);
});
test('typing over a suggested amount replaces it; the toast never sits on the number pad', async () => {
  const t = await at('2026-11-10');
  t.DBX.openTx({ preset: { type: 'out', amount: 50000 } }); await sleep(5);
  for (const k of ['2', '0', '000']) t.click('.key[data-v="' + k + '"]');
  assert.strictEqual(t.$('#t-amt').textContent, '20.000');
  t.$('input[name="cat-out"]').checked = true; t.submit(); await sleep(5);
  assert.ok(t.$('#toast').textContent.includes('Tersimpan'));
  t.DBX.openTx({}); await sleep(5); assert.strictEqual(t.$('#toast').textContent, '', 'a new form clears the old toast');
});
test('a double tap on Setujui approves one notification only', async () => {
  const t = await at('2026-11-10'); const w = wid(t, 'GoPay'); t.DB.saveAuto({ sources: { gopay: { on: true, wallet: w } } });
  for (const id of ['a', 'b']) await t.w.PayCapture.simulate({ capture: capture({ id, amount: 11000 }) });
  await t.DBX.refreshCaps(); t.DB.go('auto'); await sleep(5);
  t.click('[data-act="cap-ok"]'); t.click('[data-act="cap-ok"]'); await sleep(5);
  assert.strictEqual(liveTx(t).length, 1);
});
test('switching an app on from the log uses its own switch; a top-up from nowhere is not income', async () => {
  const t = await at('2026-11-10'); const w = wid(t, 'GoPay');
  t.DBX.ACT['cap-watch']({ dataset: { v: 'id.dana' } }); assert.strictEqual(t.DB.srcOn('dana'), true); assert.ok(!t.DB.autoCfg().extraApps);
  t.DBX.ACT['cap-watch']({ dataset: { v: 'com.unknown.pay' } }); t.DB.go('auto'); assert.ok(t.$('#srcw-other'), 'a wallet picker for other apps');
  t.DB.saveAuto({ sources: { gopay: { on: true, wallet: w } } });
  const x = t.DB.capTx(capture({ dir: 'topup', pair: null })); assert.strictEqual(x.type, 'transfer'); assert.strictEqual(x.toWallet, w);
});
test('a goal keeps its archived wallet when it is edited', async () => {
  const t = await at('2026-11-10'); const w = wid(t, 'GoPay');
  t.DB.saveMeta('goals', 'g1', { name: 'Kamera', target: 900000, wallet: w, deadline: '2026-10-01', deleted: false }, true);
  t.DB.saveMeta('wallets', w, { archived: true }); t.DB.go('goals');
  assert.ok(/diarsipkan/i.test(t.view()) && /lewat/i.test(t.view()), t.view());
  t.DBX.ACT['goal-edit']({ dataset: { id: 'g1' } }); await sleep(5); t.$('#g-name').value = 'Kamera baru'; t.submit(); await sleep(5);
  assert.strictEqual(t.DB.S.meta.goals.g1.wallet, w);
});
test('an old entry keeps its archived category, and an archived budget stays visible', async () => {
  const t = await at('2026-11-10'); t.DB.saveTx('x', { ...TX, category: 'gym', wallet: wid(t, 'BCA'), amount: 5000, date: '2026-11-02' });
  t.DB.store.putMeta('budgets', { gym: 100000 }); t.DB.saveMeta('categories', 'gym', { archived: true });
  t.DBX.openTx({ tx: t.DB.S.txIndex.x }); await sleep(5); assert.strictEqual(t.$('input[name="cat-out"]:checked').value, 'gym'); t.DBX.closeSheet();
  t.DB.go('budget'); assert.ok(t.view().includes('Gym'));
});
test('hidden amounts stay hidden in the debt detail and the wallet form', async () => {
  const t = await at('2026-11-10'); t.DB.saveMeta('debts', 'd1', { person: 'Rani', direction: 'lent', amount: 777000, date: '2026-11-01', deleted: false }, true);
  t.DB.S.hide = true; t.DB.render();
  t.DBX.ACT['debt-open']({ dataset: { id: 'd1' } }); await sleep(5); assert.ok(!t.$('#sheet').textContent.includes('777'), t.$('#sheet').textContent); t.DBX.closeSheet();
  t.DBX.ACT['wallet-edit']({ dataset: { id: wid(t, 'BCA') } }); await sleep(5); assert.ok(!t.$('#sheet').textContent.includes('1.000.000')); assert.ok(t.$('#w-initial').classList.contains('mask'));
});
test('Riwayat figures follow the filter that is on', async () => {
  const t = await at('2026-11-10'); const w = wid(t, 'BCA');
  t.DB.saveTx('a', { ...TX, wallet: w, amount: 30000, date: '2026-11-10' }); t.DB.saveTx('b', { ...TX, wallet: w, category: 'transport', amount: 70000, date: '2026-11-10' });
  t.DB.saveTx('c', { ...TX, wallet: w, type: 'transfer', toWallet: wid(t, 'GoPay'), category: null, amount: 999000, date: '2026-11-09' });
  t.DB.S.hist.cat = 'makan'; t.DB.go('hist'); assert.ok(t.$('.split3').textContent.includes('Rp30.000') && !t.$('.split3').textContent.includes('100.000'), t.$('.split3').textContent);
  t.DB.S.hist.cat = '_transfer'; t.DB.render(); assert.ok(!t.$('.donut-wrap') && t.view().includes('999.000') && !t.view().includes('70.000'), t.view());
  t.DB.S.hist.cat = ''; t.DB.S.hist.q = 'zzz'; t.DBX.ACT['wallet-hist']({ dataset: { id: w } }); assert.strictEqual(t.DB.S.hist.q, '');
});
test('CSV notes cannot run as formulas', async () => {
  const t = boot(); const rows = t.DB.C.exportRows([{ ...TX, date: '2026-11-01', amount: 1000, wallet: 'w', note: '=SUM(A1)' }], { w: { name: 'Cash' } }, {}, {});
  assert.ok(t.DB.C.toCSV(rows).includes(";'=SUM(A1)") && t.DB.C.toCSV(rows).includes(';-1000;'), t.DB.C.toCSV(rows));
});
test('a closed form can be continued, and a deleted entry can be brought back', async () => {
  const t = await at('2026-11-10'); t.click('#dock [data-act="add"]'); await sleep(5);
  for (const k of ['2', '5', '000']) t.click('.key[data-v="' + k + '"]'); t.$('#t-note').value = 'listrik'; t.DBX.closeSheet(); await sleep(5);
  t.click('#toast [data-act="toast-act"]'); await sleep(5); assert.strictEqual(t.$('#t-amt').textContent, '25.000'); assert.strictEqual(t.$('#t-note').value, 'listrik');
  t.$('input[name="cat-out"]').checked = true; t.submit(); await sleep(5); assert.strictEqual(t.$$('.err.on').map((e) => e.id + ': ' + e.textContent).join(), ''); const id = liveTx(t)[0].id;
  t.DB.patchTx(id, { deleted: true }); t.DB.go('settings'); t.click('[data-act="trash"]'); await sleep(5); t.click('#sheet [data-act="untrash"]'); await sleep(5);
  assert.ok(t.DB.S.txIndex[id]);
});
test('archiving the only wallet offers the way back, and a save shows its own wallet', async () => {
  const t = await at('2026-11-10'); const b = wid(t, 'BCA'), g = wid(t, 'GoPay');
  t.DB.S.wsel = g; t.DBX.openTx({ preset: { type: 'out', wallet: b, amount: 1000 } }); await sleep(5); t.$('input[name="cat-out"]').checked = true; t.submit(); await sleep(5);
  t.DB.go('wallet'); assert.strictEqual(t.$('.wcard[aria-current]').dataset.id, b);
  t.DB.saveMeta('wallets', b, { archived: true }); t.DB.saveMeta('wallets', g, { archived: true }); t.DB.go('wallet');
  assert.ok(t.$('#view [data-act="wallet-unarchive"]'));
});

// The six ideas Bryan approved on 22 Dec 2026
test('a bill never gets red by itself, but a red picked by hand stays', async () => {
  const t = await at('2026-11-10'), red = ['#D73E3E', '#E23B46', '#D27C5E'], seen = [];
  for (let i = 0; i < 12; i++) { const id = await newBill(t, 'Tagihan ' + i, 1000, 28); seen.push(t.DB.billColor(t.DB.S.meta.recurring[id])); }
  assert.ok(!seen.some((c) => red.includes(c)), seen.join()); assert.strictEqual(new Set(seen).size, 11, 'all 11 colours are used before one repeats');
  for (let i = 0; i < 300; i++) assert.ok(!red.includes(t.DB.billColor({ id: 'x' + i })), 'an old bill without a colour');
  assert.strictEqual(t.DB.billColor({ id: 'a', bc: 1 }), '#D73E3E');
});
test('due bills and the total stand above the cards, and both obey the eye button', async () => {
  const t = await at('2026-10-20'); await newBill(t, 'KPR', 2100000, 30); t.DB.go('wallet');
  assert.ok(!t.$('.due-row'), 'nothing due, no row');
  t.day('2026-11-02'); t.DB.go('wallet');
  assert.ok(/KPR.*Telat sejak 30 Okt.*2\.100\.000/.test(t.$('.due-row').textContent), t.$('.due-row').textContent);
  assert.strictEqual(t.$('.home-t .sum-big').textContent, 'Rp1.200.000');
  const before = (a, b) => !!(t.$(a).compareDocumentPosition(t.$(b)) & 4);
  assert.ok(before('.home-t', '.due-row') && before('.due-row', '.wstack'));
  await newBill(t, 'Internet', 350000, 2); t.DB.go('wallet');
  assert.ok(/2 tagihan1 telat, 1 hari ini/.test(t.$('.due-row').textContent), t.$('.due-row').textContent);
  t.DB.S.hide = true; t.DB.render();
  assert.ok(!/\d{3}/.test(t.$('.due-row').textContent + t.$('.home-t').textContent));
  t.click('.due-row'); assert.strictEqual(t.DB.S.page, 'bills'); assert.deepStrictEqual(t.errors, []);
});
test('"Semua" picks a category and a wallet without touching the rest of the form', async () => {
  const t = await at('2026-11-10'); t.click('#dock [data-act="add"]'); await sleep(5);
  for (const k of ['2', '5', '000']) t.click('.key[data-v="' + k + '"]');
  assert.strictEqual(t.$$('#sheet [data-act="pick-all"]').length, 1, 'two wallets fit in their row, so only the categories get the button');
  t.click('#f-cat [data-act="pick-all"]');
  assert.strictEqual(t.$$('.pk [data-act="pick"]').length, t.$$('[data-cats="out"] input').length);
  t.click('.pk [data-v="hiburan"]'); assert.ok(!t.$('.picker')); assert.strictEqual(t.$('input[name="cat-out"]:checked').value, 'hiburan');
  t.click('#f-cat [data-act="pick-all"]'); t.click('.pk [data-act="pick-close"]'); assert.ok(t.$('#sheet-form') && !t.$('.picker'), 'closing the list keeps the form');
  t.submit(); await sleep(5); assert.strictEqual(liveTx(t)[0].category, 'hiburan'); assert.strictEqual(liveTx(t)[0].amount, 25000);
  t.DB.saveMeta('wallets', 'w3', { name: 'DANA', kind: 'ewallet', color: 'biru', initial: 0, order: 9, archived: false, createdAt: 1 }); t.DBX.openTx({}); await sleep(5);
  t.$('#t-wallet-l').parentNode.querySelector('[data-act="pick-all"]').click(); t.click('.pk [data-v="w3"]');
  assert.strictEqual(t.$('input[name="wallet"]:checked').value, 'w3'); assert.ok(/DANA/.test(t.$('#t-save').textContent));
  assert.deepStrictEqual(t.errors, []);
});
test('a category made from the "Semua" list comes back selected, amount kept', async () => {
  const t = await at('2026-11-10'); t.click('#dock [data-act="add"]'); await sleep(5); t.click('.key[data-v="7"]');
  t.click('#f-cat [data-act="pick-all"]'); t.click('.pk [data-act="pick-new"]'); await sleep(5);
  t.$('#sheet input[name="name"]').value = 'Laundry'; t.submit(); await sleep(30);
  assert.ok(!t.$('.picker')); assert.strictEqual(t.$('#t-amt').textContent, '7');
  assert.strictEqual(t.DB.S.meta.categories[t.$('input[name="cat-out"]:checked').value].name, 'Laundry');
});
test('every dock button shows its name', async () => {
  const t = await at('2026-11-10');
  assert.strictEqual(t.$$('#dock .dk-t').map((e) => e.textContent).join(), 'Dompet,Riwayat,Catat,Tagihan,Lainnya');
});
test('searching Kategori filters as you type, survives a redraw and is empty on the next visit', async () => {
  const t = await at('2026-11-10'); t.DB.go('cats');
  const type = (v) => { const i = t.$('#cat-q'); i.focus(); i.value = v; i.dispatchEvent(new t.w.Event('input', { bubbles: true })); };
  const names = () => t.$$('#cat-list .li-t').map((e) => e.textContent).join();
  type('KU'); assert.strictEqual(names(), 'Kuliah,Uang Saku / Kiriman');
  t.DB.render(); assert.strictEqual(names(), 'Kuliah,Uang Saku / Kiriman'); assert.strictEqual(t.w.document.activeElement.id, 'cat-q');
  type('<b>zz'); assert.ok(/Gak ada kategori “<b>zz”/.test(t.view()));
  t.DB.go('wallet'); t.DB.go('cats'); assert.strictEqual(t.$('#cat-q').value, ''); assert.deepStrictEqual(t.errors, []);
});

test('all 24 wallet colours carry white text, look different, and a new wallet gets an unused one', async () => {
  const t = await at('2026-11-10'), css = fs.readFileSync(path.join(WEB, 'styles.css'), 'utf8'), keys = t.DB.WC.map((c) => c[0]);
  assert.strictEqual(new Set(keys).size, 24);
  const lin = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lab = (h) => { const [r, g, b] = rgb(h).map(lin), f = (x) => x > 0.008856 ? Math.cbrt(x) : 7.787 * x + 16 / 116, X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
  const top = keys.map((k) => { const m = new RegExp('\\.f-' + k + ' \\{ --f1: (#[0-9A-F]{6}); --f2: (#[0-9A-F]{6}); \\}').exec(css); assert.ok(m, 'no card colour for ' + k); return m[1]; });
  top.forEach((h, i) => { const [r, g, b] = rgb(h).map(lin), c = 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05); assert.ok(c >= 4.5, keys[i] + ' white text ' + c.toFixed(2)); });
  const near = []; top.forEach((h, i) => top.slice(0, i).forEach((o, j) => { const a = lab(h), b = lab(o), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d < 11) near.push(keys[i] + '/' + keys[j] + ' ' + d.toFixed(1)); }));
  assert.strictEqual(near.join(), '');
  for (let i = 0; i < 6; i++) { const used = t.DB.walletsList(true).map((w) => w.color), c = t.DB.nextWalletColor(); assert.ok(!used.includes(c)); t.DB.saveMeta('wallets', 'x' + i, { name: 'X' + i, kind: 'cash', color: c, initial: 0, order: i, archived: false }); }
  t.DBX.ACT['wallet-new'](); await sleep(5); assert.strictEqual(t.$$('input[name="color"]').length, 24); assert.strictEqual(t.$$('input[name="color"]:checked').length, 1);
});

test('dragging a wallet card turns it: past half way it stays on the back, a tap turns it back', async () => {
  const t = await at('2026-11-10'), front = () => t.$('.wcard[aria-current="true"]'), S = t.DB.S, back = () => front().classList.contains('flip');
  t.DB.go('wallet'); const id = S.wsel, bal = S.bal[id];
  const ev = (type, o) => { const el = front(), e = new t.w.Event(type, { bubbles: true, cancelable: true }); Object.assign(e, { pointerId: 1, button: 0, clientX: 50, clientY: 50 }, o); Object.defineProperty(e, 'timeStamp', { value: clock += step }); el.dispatchEvent(e); };
  let clock = 0, step = 100; // ms between two touch events
  const click = () => front().dispatchEvent(new t.w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const drag = async (dx, dy = 0, hold = 0) => { ev('pointerdown'); if (hold) await sleep(hold); for (let i = 1; i <= 5; i++) ev('pointermove', { clientX: 50 + dx * i / 5, clientY: 50 + dy * i / 5 }); ev('pointerup', { clientX: 50 + dx, clientY: 50 + dy }); if (!dy || hold) click(); await sleep(70); }; // a phone sends no click after a scroll
  assert.ok(/Gak ada tagihan yang menunggu/.test(front().dataset.other)); assert.ok(!t.$('.wb-foot b') && t.$('.wb-duo'), 'no bills, no bill figure');
  await drag(60); assert.ok(!back(), 'a small turn falls back'); assert.strictEqual(S.page, 'wallet', 'letting go is not a tap');
  await drag(230); assert.ok(back()); assert.strictEqual(S.page, 'wallet'); assert.ok(/menunggu/.test(front().getAttribute('aria-label')));
  t.DB.render(); assert.ok(back(), 'a sync keeps it turned');
  step = 12; await drag(-60); assert.ok(!back(), 'a short flick is enough'); await drag(60); assert.ok(back()); step = 100;
  await drag(-230); assert.ok(!back(), 'and dragged back again'); await drag(-230); assert.ok(back(), 'either way round works');
  ev('pointerdown'); ev('pointerup'); click(); await sleep(70); assert.ok(!back()); assert.strictEqual(S.page, 'wallet', 'a tap on the back shows the front'); assert.ok(/saldo/.test(front().getAttribute('aria-label')));
  await drag(20, 200); assert.ok(!back(), 'up and down is scrolling');
  await drag(130, 130); assert.ok(back(), 'slantwise'); await drag(-130, 130); assert.ok(!back(), 'the other slant');
  await drag(0, -190, 300); assert.ok(back(), 'held first, it also turns upwards'); await drag(10, 190, 300); assert.ok(!back(), 'and downwards'); assert.strictEqual(S.page, 'wallet');
  ev('pointerdown'); await sleep(500); ev('pointerup'); click(); await sleep(70); assert.ok(!back() && S.page === 'wallet', 'holding still only lifts it');
  await newBill(t, 'Kost', 200000, 25); const r = Object.keys(S.meta.recurring)[0]; t.DB.saveMeta('recurring', r, { wallet: id }); t.DB.go('wallet');
  assert.ok(t.$('.w-back').textContent.includes(t.DB.M(Math.abs(bal - 200000))) && /1 tagihan belum dibayar/.test(front().dataset.other), t.$('.w-back').textContent);
  assert.ok(t.$('.w-back').textContent.trim().length < 55, 'the back is a picture, not a report'); assert.ok(t.$('.wb-bar'));
  // the menu key (or a right click) on a card from behind
  const other = t.$('.wstack .wcard:not([aria-current])'), oid = other.dataset.id; other.dispatchEvent(new t.w.Event('contextmenu', { bubbles: true, cancelable: true }));
  assert.strictEqual(S.wsel, oid); assert.ok(back());
  S.hide = true; t.DB.render(); assert.ok(!/\d{3}/.test(t.$('.w-back').textContent), 'the eye button hides the back too');
  t.DB.go('hist'); t.DB.go('wallet'); assert.ok(!back()); click(); assert.strictEqual(S.page, 'hist', 'a plain tap still opens History'); assert.deepStrictEqual(t.errors, []);
});

// ---------------------------------------------------------------------------
// `npm test` splits the tests over 4 processes that run at the same time; `node test/run.js some words` runs only the
// tests whose name contains those words.
(async () => {
  const PARTS = 4, arg = process.argv.slice(2).join(' '), part = /^--part=(\d+)$/.exec(arg);
  if (!arg) {
    const runs = await Promise.all(Array.from({ length: PARTS }, (_, i) => new Promise((done) => {
      const p = require('child_process').spawn(process.execPath, [__filename, '--part=' + i]); let out = '';
      p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
      p.on('close', (code) => done({ out, code }));
    })));
    let ran = 0, fail = 0;
    for (const r of runs) { const m = /(\d+) passed, (\d+) failed/.exec(r.out); process.stdout.write(r.out.replace(/\n\d+ passed, \d+ failed\n/, '')); if (m) { ran += +m[1] + +m[2]; fail += +m[2]; } }
    const lost = tests.length - ran; // a part that crashed must not look like a pass
    console.log('\n' + (ran - fail) + ' passed, ' + (fail + lost) + ' failed' + (lost ? ' (' + lost + ' never ran)' : ''));
    process.exit(fail || lost || runs.some((r) => r.code) ? 1 : 0);
  }
  let pass = 0, fail = 0;
  for (const { name, fn } of tests.filter((t, i) => (part ? i % PARTS === +part[1] : t.name.includes(arg)))) {
    try { await fn(); pass++; console.log('  ok  ' + name); }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n      ') : e)); }
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail || !(pass + fail) ? 1 : 0);
})();
