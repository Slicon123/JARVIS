// Fuzz: random taps, Enters, saves and undo with random gaps; after each burst the page must still answer.
// The sheet as Chrome runs it: close() hands focus back to the button that opened the sheet, and the close event
// comes a frame later. A new sheet opened in that gap used to be emptied by the late event, leaving an invisible
// modal that blocked the whole page (the phone keyboard's Go key, then a second Enter, did it).
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const assert = require('assert');
const dir = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace(/<script src="[^"]+"><\/script>/g, '').replace(/<link[^>]*>/g, '');
const dom = new JSDOM('<!doctype html><html><head></head><body>' + html + '</body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://claude.ai/' });
const w = dom.window, d = w.document;
const errors = []; w.addEventListener('error', e => errors.push(e.message));
w.HTMLDialogElement.prototype.showModal = function () { if (this.hasAttribute('open')) return; this._prev = d.activeElement; this.setAttribute('open', ''); };
w.HTMLDialogElement.prototype.close = function () {
  if (!this.hasAttribute('open')) return;
  this.removeAttribute('open');
  if (this._prev && this._prev.isConnected) this._prev.focus();
  setTimeout(() => this.dispatchEvent(new w.Event('close')), 16);
};
Object.defineProperty(w.HTMLDialogElement.prototype, 'open', { get() { return this.hasAttribute('open'); } });
w.CSS = { escape: s => String(s).replace(/[^a-zA-Z0-9_-]/g, c => '\\' + c) };
w.scrollTo = () => {};
w.Element.prototype.scrollIntoView = function () {};
// --- fake db
const clone = o => JSON.parse(JSON.stringify(o));
function merge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else a[k] = clone(b[k]); } return a; }
const store = {}, subs = {};
const snapOf = col => { const docs = Object.keys(store).filter(p => p.split('/')[0] === col).map(p => ({ id: p.split('/')[1], exists: true, data: () => clone(store[p]) })); return { docs, size: docs.length, empty: !docs.length }; };
const notify = col => setTimeout(() => (subs[col] || []).forEach(fn => fn(snapOf(col))), 0);
const docRef = p => {
  const col = p.split('/')[0];
  return {
    get: async () => ({ id: p.split('/')[1], exists: !!store[p], data: () => store[p] && clone(store[p]) }),
    set: async v => { store[p] = clone(v); notify(col); },
    update: async v => { if (!store[p]) { const e = new Error('missing'); e.code = 'invalid_argument'; throw e; } merge(store[p], v); notify(col); },
    delete: async () => { delete store[p]; notify(col); }
  };
};
const db = { doc: docRef, collection: col => ({ limit() { return this; }, onSnapshot(fn) { (subs[col] = subs[col] || []).push(fn); setTimeout(() => fn(snapOf(col)), 5); return () => {}; } }) };
store['meta/wallets'] = { list: { w1: { name: 'Cash', kind: 'cash', color: 'oranye', initial: 500000, order: 1, createdAt: 1 } } };
store['meta/categories'] = { list: {
  makan: { name: 'Makan & Minum', type: 'out', icon: 'utensils', color: 2, order: 1 },
  kost: { name: 'Kost & Tagihan', type: 'out', icon: 'home', color: 3, order: 2, archived: true }
} };
store['meta/settings'] = { lastBackup: '2099-01-01' };
store['meta/recurring'] = { list: { r1: { type: 'out', note: 'Kost', amount: 900000, wallet: 'w1', category: 'kost', freq: 'monthly', day: 1, lastDone: '2000-01', active: true } } };
w.claude = { use: async n => n === 'db' ? db : n === 'user' ? { can: async () => true } : null };
w.eval(fs.readFileSync(path.join(dir, 'core.js'), 'utf8'));
w.eval(fs.readFileSync(path.join(dir, 'app.js'), 'utf8'));
const tick = (ms = 30) => new Promise(r => setTimeout(r, ms));
const $ = s => d.querySelector(s);
const sheet = $('#sheet');
// a finger: pointerdown, focus (Chrome focuses a tapped button or field), click
const tap = el => { assert.ok(el, 'missing element to tap'); el.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); el.focus(); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
// Enter as the browser handles it: the page's keydown handlers, then the default action
// (in a text field: submit the form; on a button: press it)
const enter = () => {
  const t = d.activeElement;
  if (!t.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))) return;
  if (t.tagName === 'INPUT' && t.form) t.form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  else if (t.tagName === 'BUTTON') t.click();
};
const kp = s => { for (const ch of s) tap($('[data-act="kp"][data-v="' + ch + '"]')); };

const stuck = () => sheet.open && !sheet.querySelector('form');
const seed0 = +process.env.SEED || Date.now() % 1e9; let seed = seed0;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const q = s => d.querySelector(s);
const fullEntry = async () => {
  if (!sheet.open) tap(q('.fab'));
  for (const ch of '' + (1 + Math.floor(rnd() * 90000))) { const k = q('[data-act="kp"][data-v="' + ch + '"]'); if (k) tap(k); }
  const c = q('#sheet input[name="category"][value="makan"]'); if (c) tap(c);
  const b = q('#sheet [type=submit]'); if (b) { if (rnd() < .5) tap(b); else enter(); }
};
const acts = [
  fullEntry, fullEntry, fullEntry, fullEntry,
  () => tap(q('.fab')), () => tap(q('.qchip[data-type="out"]')), () => tap(q('.qchip[data-type="in"]')),
  () => { const k = q('[data-act="kp"][data-v="' + pick('0123456789') + '"]'); if (k) tap(k); },
  () => { const c = d.querySelectorAll('#sheet input[name="category"]'); if (c.length) tap(c[Math.floor(rnd() * c.length)]); },
  () => { const b = q('#sheet [type=submit]'); if (b) tap(b); },
  () => { const b = q('#sheet [type=submit]'); if (b) { tap(b); tap(b); } },
  () => enter(), () => { enter(); enter(); },
  () => { const b = q('[data-act="sheet-close"]'); if (b) tap(b); },
  () => { if (sheet.open) sheet.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); },
  () => { const b = q('#toast-act'); if (b) tap(b); },
  () => { const t = d.querySelectorAll('.tab'); if (t.length) tap(t[Math.floor(rnd() * t.length)]); },
  () => { const t = q('.tx[data-act="tx-edit"]'); if (t) tap(t); },
  () => { const n = q('#t-note'); if (n) { tap(n); n.value = 'x'; } },
  () => { const b = q('[data-act="add"]'); if (b) tap(b); }
];
(async () => {
  await tick(60);
  for (let round = 0; round < 60; round++) {
    const log = [];
    for (let i = 0, n = 3 + Math.floor(rnd() * 8); i < n; i++) {
      const ix = Math.floor(rnd() * acts.length); log.push(ix);
      try { acts[ix](); } catch (e) { if (!/missing element/.test(e.message)) throw e; }
      await tick(pick([0, 0, 3, 10, 20, 60]));
    }
    await tick(120);
    const why = 'seed ' + seed0 + ' round ' + round + ' actions ' + log.join(',');
    assert.ok(!stuck(), 'invisible empty modal left open (' + why + ')');
    // the page must answer: close any sheet, then a tab tap must take
    if (sheet.open) { tap(q('[data-act="sheet-close"]')); await tick(120); }
    assert.ok(!sheet.open, 'sheet would not close (' + why + ')');
    const other = [...d.querySelectorAll('.tab')].find(t => t.getAttribute('aria-current') !== 'page' && t.dataset.v !== 'more');
    await tick(320); // past the ghost-tap window
    tap(other); await tick(40);
    assert.ok(d.querySelector('.tab[data-v="' + other.dataset.v + '"]').getAttribute('aria-current') === 'page', 'a tab tap did nothing after the burst (' + why + ')');
  }
  assert.deepStrictEqual(errors, [], 'no page errors');
  console.log('fuzz: all checks passed (seed ' + seed0 + '), ' + Object.keys(store).filter(k => k.startsWith('months/')).reduce((n, k) => n + Object.keys(store[k].tx).length, 0) + ' transactions saved along the way');
  process.exit(0);
})().catch(e => { console.error('FAIL:', e.message, errors); process.exit(1); });
