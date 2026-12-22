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
  for (const f of SCRIPTS) w.eval(fs.readFileSync(path.join(WEB, f), 'utf8') + '\n//# sourceURL=' + f);
  const $ = (s) => w.document.querySelector(s);
  const $$ = (s) => Array.from(w.document.querySelectorAll(s));
  const click = (el) => { if (typeof el === 'string') { const q = $(el); assert.ok(q, 'no element ' + el); el = q; } el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); };
  const submit = () => { const f = $('#sheet-form'); assert.ok(f, 'no sheet form'); f.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); };
  const view = () => $('#view').textContent;
  return { dom, w, $, $$, click, submit, view, errors, DB: w.DB, DBX: w.DBX };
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
  rec('Kost', 1000000, { lastDone: ym }); rec('Wifi', 200000); rec('Gaji', 5000000, { type: 'in', category: 'gaji' });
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
(async () => {
  let pass = 0, fail = 0;
  for (const { name, fn } of tests) {
    try { await fn(); pass++; console.log('  ok  ' + name); }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n      ') : e)); }
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
