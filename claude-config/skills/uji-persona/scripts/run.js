/* node run.js <cast.js> <out-dir> [name,name]   Runs every persona in the cast, four phones at a time.
   cast.js: module.exports = { url, ready, block: [], prepare: async (p) => {}, people: { hana: { w, h, dark, big, act: async (c) => {} } } }
   In act: c.p (phone.js), c.tap(...labels), c.type(label, text), c.task(name, steps, goal), c.sees(text), c.snap(label), c.note(key, value).
   Writes <out-dir>/<name>.json (tasks, taps, screens, measurements) and <out-dir>/<name>/NN-label.png. */
'use strict';
const fs = require('fs'), path = require('path');
const phone = require('./phone');
const cast = require(path.resolve(process.argv[2])), OUT = path.resolve(process.argv[3] || 'persona-out');
const queue = process.argv[4] ? process.argv[4].split(',') : Object.keys(cast.people);
const LIMIT = cast.limit || 90000;

async function one(name) {
  const { act, ...who } = cast.people[name];
  const out = { name, ...who, tasks: [], notes: {}, screens: {} };
  fs.rmSync(path.join(OUT, name), { recursive: true, force: true });
  const p = await phone.open({ url: cast.url, ready: cast.ready, block: cast.block, name, out: OUT, ...who });
  let n = 0;
  const c = {
    p, who,
    tap: async (...labels) => { for (const l of labels) await p.tap(l); },
    type: p.type,
    sees: (t) => `PT.text().includes(${JSON.stringify(t)})`,
    note: (k, v) => { out.notes[k] = v; },
    task: async (label, steps, goal) => { const r = await p.task(label, steps, goal); out.tasks.push(r); return r.ok; },
    snap: async (label) => {
      if (cast.settle) await cast.settle(p);
      if (who.big) await p.bigText(who.big);
      await p.sleep(250); const id = String(++n).padStart(2, '0') + '-' + label; await p.shot(id);
      const a = await p.audit(); for (const k of Object.keys(a)) if (k !== 'sizes' && !a[k].length) delete a[k];
      out.screens[id] = { text: (await p.text()).slice(0, 1500), ...a };
    },
  };
  let timer; const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error('time limit')), LIMIT); });
  try { await Promise.race([(async () => { if (cast.prepare) await cast.prepare(p, who); await act(c); })(), late]); }
  catch (e) { out.crash = String(e.stack).slice(0, 600); await p.shot('CRASH').catch(() => 0); }
  clearTimeout(timer);
  Object.assign(out, { count: p.count, errors: p.errors.slice(0, 6) });
  fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(out, null, 1));
  console.log(`${name}: ${out.crash ? 'STOPPED ' + out.crash.split('\n')[0] : 'done'} · ${p.count.taps} taps, ${p.count.scrolls} scrolls, ${p.count.fields} fields${p.errors.length ? ' · ' + p.errors.length + ' console errors' : ''}`);
  for (const t of out.tasks) console.log(`  ${t.ok ? 'ok ' : 'NO '} ${t.task}: ${t.taps} taps, ${t.fields} fields, ${t.scrolls} scrolls${t.error ? ' -> ' + t.error.slice(0, 220) : ''}`);
  await p.close();
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) { const w = queue.shift(); await one(w).catch((e) => console.log(w + ': FAILED ' + e.message)); } }));
  process.exit(0);
})();
