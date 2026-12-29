/* One persona's private phone: headless Chrome with its own profile, driven by real touches over CDP.
   const p = await require('./phone').open({ name: 'hana', url: 'http://localhost:8091/', ready: 'Routines', w: 390, h: 844, dark: true });
   await p.tap('Start Routine'); await p.type('Notes', 'ok'); await p.shot('01-start'); console.log(await p.audit()); await p.close();
   Every tap, scroll and typed field is counted in p.count and written to p.log, so effort is measured, not guessed. */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((x) => x && fs.existsSync(x));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PAGE = fs.readFileSync(path.join(__dirname, 'page.js'), 'utf8');

async function open(o) {
  if (!/^[a-z0-9-]+$/.test(o.name)) throw new Error('name: a-z 0-9 - only');
  if (!CHROME) throw new Error('Chrome not found: set CHROME');
  const dir = path.resolve(o.out || '.', o.name), prof = path.join(dir, 'profile'), portFile = path.join(prof, 'DevToolsActivePort');
  if (!o.keep) fs.rmSync(prof, { recursive: true, force: true }); // keep: true = same person coming back later
  fs.mkdirSync(prof, { recursive: true }); fs.rmSync(portFile, { force: true });
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', '--disable-features=BackForwardCache', 'about:blank'], { stdio: 'ignore' });
  for (let i = 0; i < 300 && !fs.existsSync(portFile); i++) await sleep(100);
  await sleep(200);
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  const list = await new Promise((ok, no) => http.get('http://127.0.0.1:' + port + '/json', (r) => { let b = ''; r.on('data', (d) => (b += d)); r.on('end', () => ok(JSON.parse(b))); }).on('error', no));
  const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let n = 0; const wait = {}, errors = [], log = [], count = { taps: 0, scrolls: 0, fields: 0 };
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) { const w = wait[d.id]; delete wait[d.id]; d.error ? w[1](new Error(d.error.message)) : w[0](d.result); }
    else if (d.method === 'Runtime.exceptionThrown') { const e = d.params.exceptionDetails; errors.push((e.exception && e.exception.description) || e.text); }
    else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value || a.description).join(' '));
  };
  const cdp = (method, params = {}) => new Promise((ok, no) => { const id = ++n; wait[id] = [ok, no]; ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Network.enable');
  await cdp('Network.setBlockedURLs', { urls: o.block || [] }); // hosts a test must never reach, e.g. ['*supabase*']
  await cdp('Emulation.setDeviceMetricsOverride', { width: o.w || 390, height: o.h || 844, deviceScaleFactor: 2, mobile: true });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: o.dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: o.motion ? 'no-preference' : 'reduce' }] });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: PAGE });
  const ev = async (code) => {
    const r = await cdp('Runtime.evaluate', { expression: '(async()=>{' + (/\breturn\b/.test(code) ? code : 'return (' + code + ')') + '})()', awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
    return r.result.value;
  };
  async function load(url = o.url) {
    await cdp('Page.navigate', { url });
    for (let i = 0; i < 600; i++) { await sleep(100); if (await ev(`PT.text().includes(${JSON.stringify(o.ready || '')})&&PT.text().length>0`).catch(() => false)) return sleep(400); }
    throw new Error('never became ready: ' + url);
  }
  // The app is killed and opened again. The old page must be gone first, or its database file stays locked.
  async function reopen() { await cdp('Page.navigate', { url: 'about:blank' }); await sleep(1200); await load(); }
  // A finger on the element. If something else lies on top there, that thing gets the tap, and the log says so.
  async function tap(label, { nth = 0, pause = 600 } = {}) {
    const r = await ev(`return await PT.aim(${JSON.stringify(label)},${nth})`);
    if (r.scrolled) count.scrolls++;
    if (r.missing) { log.push('NOT FOUND ' + label); throw new Error('no "' + label + '". On screen: ' + r.missing); }
    count.taps++; log.push('tap ' + label + (r.name.toLowerCase() === label.toLowerCase() ? '' : ' = "' + r.name + '"') + (r.covered ? ' (COVERED by ' + r.covered + ')' : '') + (r.disabled ? ' (DISABLED)' : ''));
    await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }); await sleep(40);
    await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(pause);
    return r;
  }
  async function type(label, text, nth = 0) { count.fields++; log.push('type ' + label + ' = ' + text); await ev(`return await PT.fill(${JSON.stringify(label)},${JSON.stringify(text)},${nth})`); await sleep(250); }
  async function shot(file) { const r = await cdp('Page.captureScreenshot', { format: 'png' }); const f = path.join(dir, file.replace(/[^\w.-]/g, '_') + '.png'); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); return f; }
  const scroll = async (y) => { count.scrolls++; await ev(`return PT.scroll(${y})`); await sleep(350); };
  // One task: what it cost, and whether it was reached. A failed step is a finding, not a crash.
  async function task(name, steps, done) {
    const from = { ...count }, at = log.length; let error = null;
    try { await steps(); if (done && !(await ev(done))) error = 'goal not reached'; } catch (e) { error = String(e.message).slice(0, 400); }
    const r = { task: name, ok: !error, taps: count.taps - from.taps, scrolls: count.scrolls - from.scrolls, fields: count.fields - from.fields, error, steps: log.slice(at) };
    if (error) await shot('FAIL-' + name).catch(() => 0);
    return r;
  }
  async function close() { try { await cdp('Browser.close'); } catch { /* already gone */ } await sleep(300); proc.kill(); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Windows can hold the profile a moment; the next open() wipes it */ } }
  await load();
  return { ev, cdp, load, reopen, tap, type, shot, scroll, task, close, sleep, count, log, errors, dir, text: () => ev('PT.text()'), buttons: () => ev('PT.buttons()'), audit: () => ev('PT.audit()'), bigText: (k) => ev(`return PT.bigText(${k})`) };
}
module.exports = { open };
