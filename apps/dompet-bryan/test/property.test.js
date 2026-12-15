// Property tests: fast-check throws thousands of random inputs at core.js and checks rules that must always hold.
const fc = require('fast-check'); const assert = require('assert'); const C = require('../core.js');
C.setLang('id');
const run = (name, prop, runs) => { try { fc.assert(prop, { numRuns: runs || 2000 }); } catch (e) { console.error('FAILED: ' + name + '\n' + e.message); process.exit(1); } };

const ymArb = fc.tuple(fc.integer({ min: 1990, max: 2100 }), fc.integer({ min: 1, max: 12 })).map(([y, m]) => y + '-' + String(m).padStart(2, '0'));
const keyArb = fc.integer({ min: 0, max: 40000 }).map(n => C.dateKey(new Date(1990, 0, 1 + n)));

// dates
run('addMonths round trip', fc.property(ymArb, fc.integer({ min: -400, max: 400 }), (ym, n) => C.addMonths(C.addMonths(ym, n), -n) === ym));
run('addDays round trip', fc.property(keyArb, fc.integer({ min: -3000, max: 3000 }), (k, n) => C.addDays(C.addDays(k, n), -n) === k));
run('daysBetween matches addDays', fc.property(keyArb, fc.integer({ min: -3000, max: 3000 }), (k, n) => C.daysBetween(k, C.addDays(k, n)) === n));
run('daysInMonth 28..31', fc.property(ymArb, ym => { const d = C.daysInMonth(ym); return d >= 28 && d <= 31; }));

// money text
run('formatInput/parseAmount round trip', fc.property(fc.integer({ min: 0, max: 9999999999999 }), n => C.parseAmount(C.formatInput(String(n))) === n));
run('parseAmount never negative or NaN', fc.property(fc.string(), s => { const n = C.parseAmount(s); return Number.isInteger(n) && n >= 0; }));
run('rp always starts with Rp or −Rp', fc.property(fc.integer({ min: -1e12, max: 1e12 }), n => /^(−)?Rp \d{1,3}(\.\d{3})*$/.test(C.rp(n))));

// calculator: a plain number evaluates to itself, and never crashes on junk
run('evalExpr on a number', fc.property(fc.integer({ min: 0, max: 1e9 }), n => C.evalExpr(String(n)) === n));
run('evalExpr never throws', fc.property(fc.string(), s => { C.evalExpr(s); return true; }));
run('evalExpr a+b', fc.property(fc.integer({ min: 0, max: 1e7 }), fc.integer({ min: 0, max: 1e7 }), (a, b) => C.evalExpr(a + '+' + b) === a + b));
run('evalExpr multiplication binds before plus', fc.property(fc.integer({ min: 0, max: 999 }), fc.integer({ min: 0, max: 999 }), fc.integer({ min: 0, max: 999 }), (a, b, c) => C.evalExpr(a + '+' + b + '×' + c) === a + b * c));

// money model
const wIds = ['w1', 'w2', 'w3'];
const txArb = fc.record({
  type: fc.constantFrom('out', 'in', 'transfer'),
  amount: fc.integer({ min: 1, max: 5000000 }),
  fee: fc.integer({ min: 0, max: 7500 }),
  wallet: fc.constantFrom(...wIds), toWallet: fc.constantFrom(...wIds),
  category: fc.constantFrom('makan', 'kost', 'saku'),
  date: fc.constantFrom('2026-09-30', '2026-10-01', '2026-10-15', '2026-11-02'),
  adjust: fc.boolean(), debt: fc.option(fc.constant('d1'), { nil: undefined }), deleted: fc.boolean(), createdAt: fc.integer({ min: 1, max: 1e6 })
});
const walletsArb = fc.tuple(fc.integer({ min: 0, max: 1e7 }), fc.integer({ min: 0, max: 1e7 }), fc.integer({ min: 0, max: 1e7 }))
  .map(a => ({ w1: { initial: a[0] }, w2: { initial: a[1] }, w3: { initial: a[2] } }));
const monthsOf = list => { const m = {}; list.forEach((t, i) => { const ym = t.date.slice(0, 7); (m[ym] = m[ym] || { tx: {} }).tx['t' + i] = t; }); return m; };

run('deleted transactions change nothing', fc.property(walletsArb, fc.array(txArb, { maxLength: 40 }), (w, list) => {
  const live = list.filter(t => !t.deleted);
  return JSON.stringify(C.balances(w, C.flatten(monthsOf(list)))) === JSON.stringify(C.balances(w, C.flatten(monthsOf(live))));
}));
run('money is conserved: total balance = initials + in − out − fees', fc.property(walletsArb, fc.array(txArb, { maxLength: 40 }), (w, list) => {
  const live = list.filter(t => !t.deleted);
  const b = C.balances(w, C.flatten(monthsOf(list)));
  const total = Object.values(b).reduce((s, v) => s + v, 0);
  const init = Object.values(w).reduce((s, x) => s + x.initial, 0);
  const delta = live.reduce((s, t) => s + (t.type === 'in' ? t.amount : t.type === 'out' ? -t.amount : -(t.fee || 0)), 0);
  return total === init + delta;
}));
run('reports skip transfers, adjusts and debts (fees count as admin)', fc.property(fc.array(txArb, { maxLength: 40 }), list => {
  const fl = C.flows(C.flatten(monthsOf(list)));
  const s = C.summarize(fl);
  const live = list.filter(t => !t.deleted);
  const out = live.reduce((a, t) => a + ((t.type === 'out' && !t.adjust && !t.debt) ? t.amount : (t.type === 'transfer' && t.fee > 0) ? t.fee : 0), 0);
  const inn = live.reduce((a, t) => a + ((t.type === 'in' && !t.adjust && !t.debt) ? t.amount : 0), 0);
  return s.out === out && s.in === inn;
}));

// backup: what goes out must come back
run('backup round trip', fc.property(fc.array(txArb, { maxLength: 30 }), list => {
  const months = monthsOf(list);
  const r = C.readBackup(JSON.stringify(C.makeBackup({ wallets: { list: {} } }, months, new Date(2026, 11, 15))));
  return !r.error && JSON.stringify(r.data.months) === JSON.stringify(months) && r.summary.tx === list.filter(t => !t.deleted).length;
}));
run('readBackup never throws on junk', fc.property(fc.string(), s => { C.readBackup(s); return true; }));

console.log('property: all checks passed');
