// Differential tests: run core.js next to a slow, obviously-correct reference written separately,
// feed both the same random data, and require identical answers. Useful before any refactor or migration of core.js.
const fc = require('fast-check'); const assert = require('assert'); const C = require('../core.js');
C.setLang('id');
const run = (name, prop) => { try { fc.assert(prop, { numRuns: 1500 }); } catch (e) { console.error('FAILED: ' + name + '\n' + e.message); process.exit(1); } };

// Reference 1: wallet balance exactly as the memory file defines it (initial + in - out - transfer out - fee + transfer in)
function refBalance(id, wallets, months) {
  let b = wallets[id].initial;
  Object.keys(months).forEach(ym => Object.keys(months[ym].tx).forEach(k => {
    const t = months[ym].tx[k];
    if (t.deleted || !t.date || !(t.amount > 0)) return;
    if (t.type === 'in' && t.wallet === id) b += t.amount;
    if (t.type === 'out' && t.wallet === id) b -= t.amount;
    if (t.type === 'transfer') { if (t.wallet === id) b -= t.amount + (t.fee || 0); if (t.toWallet === id) b += t.amount; }
  }));
  return b;
}
// Reference 2: add days by stepping one day at a time with Date, no shortcut arithmetic
function refAddDays(k, n) {
  const p = k.split('-').map(Number); let d = new Date(p[0], p[1] - 1, p[2], 12);
  for (let i = 0; i < Math.abs(n); i++) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (n > 0 ? 1 : -1), 12);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
// Reference 3: calculator via a different method (Function on a sanitised string, × and ÷ mapped)
function refEval(expr) {
  const s = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  const r = Function('"use strict"; return (' + s + ')')();
  return isFinite(r) ? Math.round(r) : NaN;
}

const ids = ['a', 'b', 'c'];
const txArb = fc.record({
  type: fc.constantFrom('out', 'in', 'transfer'), amount: fc.integer({ min: 1, max: 3e6 }), fee: fc.integer({ min: 0, max: 7500 }),
  wallet: fc.constantFrom(...ids), toWallet: fc.constantFrom(...ids), category: fc.constant('makan'),
  date: fc.constantFrom('2026-08-31', '2026-10-01', '2026-10-20', '2026-12-01'), deleted: fc.boolean(), createdAt: fc.integer({ min: 1, max: 1e5 })
});
run('balances match the reference', fc.property(fc.array(fc.integer({ min: 0, max: 1e7 }), { minLength: 3, maxLength: 3 }), fc.array(txArb, { maxLength: 50 }), (init, list) => {
  const wallets = {}; ids.forEach((id, i) => wallets[id] = { initial: init[i] });
  const months = {}; list.forEach((t, i) => { const ym = t.date.slice(0, 7); (months[ym] = months[ym] || { tx: {} }).tx['t' + i] = t; });
  const got = C.balances(wallets, C.flatten(months));
  return ids.every(id => got[id] === refBalance(id, wallets, months));
}));
run('addDays matches stepping day by day (incl. month ends, leap years)', fc.property(
  fc.integer({ min: 0, max: 4700 }).map(n => C.dateKey(new Date(2020, 0, 1 + n))), fc.integer({ min: -120, max: 120 }),
  (k, n) => C.addDays(k, n) === refAddDays(k, n)));
// calculator: integer operands, + − × only, no negative intermediate surprises in either method
const term = fc.integer({ min: 0, max: 5000 }).map(String);
run('evalExpr matches the reference', fc.property(fc.array(fc.tuple(fc.constantFrom('+', '−', '×'), term), { maxLength: 6 }), term, (rest, first) => {
  const expr = first + rest.map(([o, v]) => o + v).join('');
  return C.evalExpr(expr) === refEval(expr);
}));

console.log('differential: all checks passed');
