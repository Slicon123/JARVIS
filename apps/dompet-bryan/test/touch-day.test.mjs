// A whole day's entries by finger in real Chrome, with the page sent to the background and back between them.
// After each entry the page must still answer a tap (a modal left open would eat every tap). Run: node test/touch-day.test.mjs
// Drives headless Chrome over DevTools with a phone screen, touch input and a fake db. Run: npm run test:touch
// - a tap while another finger rests on the screen got no click (the thumb holding the phone)
// - two thumbs on the number pad read as a pinch and both taps were cancelled
// - a tap on the toast made it stay for good, eating every tap on that band of the screen
// - a double tap on + landed its second tap on Save, and a double tap on Save on +
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
if (!fs.existsSync(CHROME)) { console.log('touch: skipped, no Chrome at ' + CHROME + ' (set CHROME)'); process.exit(0); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

// --- the page, with a fake db in place of window.claude
const FAKE = `(function () {
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var merge = function (a, b) { for (var k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else a[k] = clone(b[k]); } return a; };
  var store = {
    'meta/wallets': { list: { w1: { name: 'Cash', kind: 'cash', color: 'oranye', initial: 500000, order: 1, createdAt: 1 } } },
    'meta/categories': { list: { makan: { name: 'Makan & Minum', type: 'out', icon: 'utensils', color: 2, order: 1 } } },
    'meta/settings': { lastBackup: '2099-01-01', gapReminder: false }
  };
  for (var mo = 0; mo < 14; mo++) { var ym2 = new Date(2026, 11 - mo, 1); var key = 'months/' + ym2.getFullYear() + '-' + String(ym2.getMonth() + 1).padStart(2, '0'); var tx = {}; for (var j = 0; j < __PER__; j++) tx['s' + mo + '_' + j] = { date: key.slice(7) + '-' + String(1 + (j % 14)).padStart(2, '0'), type: j % 9 === 0 ? 'in' : 'out', amount: 5000 + j * 137, wallet: 'w1', category: 'makan', note: 'item ' + j, createdAt: 1000 + j, deleted: false }; store[key] = { tx: tx }; }
  var subs = {}, sim = window.__sim = { store: store, log: [], errors: [] };
  function snapOf(col) { var docs = Object.keys(store).filter(function (p) { return p.split('/')[0] === col; }).map(function (p) { return { id: p.split('/')[1], exists: true, data: function () { return clone(store[p]); } }; }); return { docs: docs, size: docs.length, empty: !docs.length }; }
  function notify(col) { setTimeout(function () { (subs[col] || []).forEach(function (fn) { fn(snapOf(col)); }); }, 0); }
  function docRef(p) {
    var col = p.split('/')[0];
    return {
      get: function () { return Promise.resolve({ id: p.split('/')[1], exists: !!store[p], data: function () { return store[p] && clone(store[p]); } }); },
      set: function (v) { store[p] = clone(v); notify(col); return Promise.resolve(); },
      update: function (v) { if (!store[p]) { var e = new Error('missing'); e.code = 'invalid_argument'; return Promise.reject(e); } merge(store[p], v); notify(col); return Promise.resolve(); },
      delete: function () { delete store[p]; notify(col); return Promise.resolve(); }
    };
  }
  var db = { doc: docRef, collection: function (col) { return { limit: function () { return this; }, onSnapshot: function (fn) { (subs[col] = subs[col] || []).push(fn); setTimeout(function () { fn(snapOf(col)); }, 0); return function () {}; } }; } };
  window.claude = { use: function (n) { return Promise.resolve(n === 'db' ? db : n === 'user' ? { can: function () { return Promise.resolve(true); } } : null); } };
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-act]'); sim.log.push(a ? a.dataset.act + (a.dataset.v ? ':' + a.dataset.v : '') : e.target.tagName); }, true);
  window.addEventListener('error', function (e) { sim.errors.push(e.message); });
})();`;
const PER = +process.env.PER || 0;
const page = () => '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><script>' + FAKE.replace('__PER__', PER) + '</script></head><body>' +
  fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace(/<link[^>]*>/g, '') + '</body></html>';
const srv = http.createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(page()); }
  if (p === '/app.js' || p === '/core.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(fs.readFileSync(path.join(dir, p))); }
  res.writeHead(404); res.end();
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));

// --- Chrome, one tab as a 390 px phone with touch
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'dompet-touch-'));
const chrome = spawn(CHROME, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--remote-debugging-port=0', '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });
let port = 0;
for (let i = 0; i < 100 && !port; i++) { await sleep(100); try { port = +fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* starting */ } }
const finish = async code => { srv.close(); chrome.kill(); await sleep(400); try { fs.rmSync(prof, { recursive: true, force: true }); } catch { /* still locked */ } process.exit(code); };
if (!port) { console.error('FAIL: Chrome did not start'); await finish(1); }
const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let n = 0; const waiting = {};
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && waiting[d.id]) { waiting[d.id](d); delete waiting[d.id]; } };
const cmd = (method, params = {}) => new Promise(r => { const id = ++n; waiting[id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async expr => { const d = await cmd('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (d.error || d.result.exceptionDetails) throw new Error(expr + ': ' + JSON.stringify(d.error || d.result.exceptionDetails.exception)); return d.result.result.value; };
const until = async expr => { for (let i = 0; i < 200; i++) { if (await ev('!!(' + expr + ')')) return; await sleep(25); } throw new Error('timed out waiting for ' + expr); };
const at = async sel => ev(`(function () { var r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
// touchStart lists every finger now down; touchEnd lists the fingers that lift
const touch = (type, pts) => cmd('Input.dispatchTouchEvent', { type, touchPoints: pts });
const tap = async (sel, id = 0) => { const p = await at(sel); await touch('touchStart', [{ ...p, id }]); await sleep(60); await touch('touchEnd', [{ ...p, id }]); await sleep(120); };
const clicks = async () => ev('window.__sim.log.splice(0)');
const sheetOpen = () => ev(`document.getElementById('sheet').open`);
const closeSheet = async () => { await ev(`(function () { var s = document.getElementById('sheet'); if (s.open) s.close(); })()`); await sleep(400); };

const taps = async () => ev(`(function(){ var m = document.querySelectorAll(':modal').length; var open = document.getElementById('sheet').open; return { modal: m, open: open }; })()`);
const answers = async (label) => {
  await sleep(450);
  const st = await taps();
  assert.ok(st.modal === 0 && !st.open, label + ': a modal is still up ' + JSON.stringify(st));
  await clicks();
  await tap('.tab[data-v="hist"]'); await sleep(300);
  assert.deepStrictEqual(await clicks(), ['tab:hist'], label + ': a tab tap got no click');
  assert.strictEqual(await ev(`document.querySelector('.tab[aria-current=page]').dataset.v`), 'hist', label + ': the tab did not switch');
  await tap('.tab[data-v="home"]'); await sleep(300); await clicks();
};
try {
  await cmd('Page.enable'); await cmd('Runtime.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2.75, mobile: true });
  await cmd('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cmd('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/` });
  await until(`document.querySelector('.fab') && document.querySelector('#hero-total')`);
  await sleep(500); await clicks();
  const kinds = ['fab', 'chip', 'fab', 'chip'];
  const t0 = Date.now();
  for (let i = 0; i < (process.env.PER ? 2 : 8); i++) {
    await clicks();
    await tap(kinds[i % 4] === 'fab' ? '.fab' : '.qchip[data-type="out"]'); await sleep(450);
    assert.ok(await sheetOpen(), 'entry ' + (i + 1) + ': the ' + kinds[i % 4] + ' did not open the sheet; clicks seen: ' + JSON.stringify(await clicks()) + ' page: ' + await ev(`JSON.stringify({ tab: document.querySelector('.tab[aria-current=page]').dataset.v, modal: document.querySelectorAll(':modal').length, toast: !!document.querySelector('#toast .toast-in'), top: (function(){ var q = document.querySelector('.qchip[data-type=out]'); if (!q) return 'no chip'; var r = q.getBoundingClientRect(); var e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e ? e.tagName + '.' + e.className : null; })() })`));
    for (const dg of String(1000 * (i + 1) + 500)) await tap(`[data-act="kp"][data-v="${dg}"]`);
    await tap('#sheet input[name="category"][value="makan"]');
    const sv = await at('#sheet button[type=submit]');
    await ev(`window.__gap = 0; (function f(last){ requestAnimationFrame(function(t){ window.__gap = Math.max(window.__gap, t - last); f(t); }); })(performance.now())`);
    await touch('touchStart', [{ ...sv, id: 0 }]); await sleep(60); await touch('touchEnd', [{ ...sv, id: 0 }]); await sleep(1500);
    console.log('entry', i + 1, 'longest frame gap after Save:', Math.round(await ev('window.__gap')), 'ms');
    // sometimes he locks the phone / switches app right after saving
    if (i % 2 === 0) {
      await ev(`(function(){ Object.defineProperty(document, 'visibilityState', { configurable: true, get: function(){ return 'hidden'; } }); document.dispatchEvent(new Event('visibilitychange')); })()`);
      await sleep(600);
      await ev(`(function(){ Object.defineProperty(document, 'visibilityState', { configurable: true, get: function(){ return 'visible'; } }); document.dispatchEvent(new Event('visibilitychange')); })()`);
    }
    await answers('entry ' + (i + 1));
  }
  // and the toast's Undo, then straight into another entry
  await tap('.fab'); await sleep(450);
  for (const dg of '7000') await tap(`[data-act="kp"][data-v="${dg}"]`);
  await tap('#sheet input[name="category"][value="makan"]'); await tap('#sheet button[type=submit]');
  await until(`document.getElementById('toast-act')`); await tap('#toast-act'); await sleep(200);
  await tap('.fab'); await sleep(450);
  assert.ok(await ev(`document.getElementById('sheet').open`), 'the + still opens a sheet right after Undo');
  await closeSheet();
  await answers('after undo');
  assert.deepStrictEqual(await ev('window.__sim.errors'), [], 'no page errors');
  console.log('touch-day: all checks passed');
  await finish(0);
} catch (e) {
  console.error('FAIL:', e.message);
  await finish(1);
}
