const S = require('../core.js'), assert = require('assert');
const P = { startDelay: 5, crank: 10, fire: 4, rest: 10, attempts: 3, warm: 10, transfer: 1, ret: 30, cool: 60 };
const F = { delay: 30, manualDelay: 0, discharge: 10, hold: 600, holdFrac: .85, abortFloor: 10, leakShut: .0001, leakOpen: .01 };
const ats = (o) => S.createATS({ ...P, ...o }), fss = (o) => S.createFSS({ ...F, ...o });
const said = (m, re) => m.log.some(e => re.test(e.text));
let n = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exit(1); } };

// --- ATS
test('full outage, load dark = start + fire + warm + transfer', () => {
  const m = ats(); m.setPln(false); m.tick(19.9); assert.strictEqual(m.source(), null);
  m.tick(.2); assert.strictEqual(m.source(), 'gen'); assert.ok(Math.abs(m.lastDark - 20) < 1e-6);
  m.tick(100); m.setPln(true); m.tick(29.9); assert.strictEqual(m.source(), 'gen');
  m.tick(1.2); assert.strictEqual(m.source(), 'pln'); assert.strictEqual(m.phase, 'cool'); assert.strictEqual(m.engine, 'run');
  m.tick(60); assert.strictEqual(m.phase, 'normal'); assert.strictEqual(m.engine, 'off');
});
test('a blink does not start the genset', () => { const m = ats(); m.setPln(false); m.tick(1); m.setPln(true); m.tick(500); assert.strictEqual(m.engine, 'off'); assert.strictEqual(m.attempt, 0); assert.ok(!said(m, /Starter/)); });
test('PLN flickers during the return wait: timer starts over, load stays on genset', () => {
  const m = ats(); m.setPln(false); m.tick(40); m.setPln(true); m.tick(25); m.setPln(false); m.tick(5); m.setPln(true); m.tick(25);
  assert.strictEqual(m.source(), 'gen'); assert.strictEqual(m.phase, 'returnDelay'); m.tick(7); assert.strictEqual(m.source(), 'pln');
});
test('no start: three attempts, then locked until reset', () => {
  const m = ats(); m.fault.noStart = true; m.setPln(false); m.tick(1000);
  assert.strictEqual(m.phase, 'failStart'); assert.strictEqual(m.attempt, 3); assert.strictEqual(m.t, 1000);
  assert.ok(m.reset()); m.tick(27); assert.strictEqual(m.source(), 'gen');
});
test('genset trips on load with PLN back: return wait is skipped', () => {
  const m = ats({ ret: 1800 }); m.setPln(false); m.tick(40); m.setPln(true); m.tick(10); m.trip(); m.tick(1.1);
  assert.strictEqual(m.source(), 'pln'); assert.strictEqual(m.phase, 'tripped');
});
test('genset trips with no PLN: dark until PLN returns', () => { const m = ats(); m.setPln(false); m.tick(40); m.trip(); m.tick(100); assert.strictEqual(m.source(), null); m.setPln(true); m.tick(2); assert.strictEqual(m.source(), 'pln'); });
test('outage during cooldown moves over without a new start', () => { const m = ats(); m.setPln(false); m.tick(40); m.setPln(true); m.tick(35); assert.strictEqual(m.phase, 'cool'); m.setPln(false); m.tick(1.1); assert.strictEqual(m.source(), 'gen'); });
test('interlock refuses in both positions', () => { const m = ats(); assert.strictEqual(m.forceBoth(), false); m.setPln(false); m.tick(40); assert.strictEqual(m.forceBoth(), false); assert.ok(!m.k1 && m.k2); });

test('PLN returns while a repaired genset restarts, after a trip on load: load must not stay dark', () => {
  for (const wait of [2, 7, 12]) { const m = ats(); m.setPln(false); m.tick(40); m.trip(); m.reset(); m.tick(wait); assert.ok(!m.k1); m.setPln(true); m.tick(1.1); assert.strictEqual(m.source(), 'pln'); m.tick(100); assert.strictEqual(m.phase, 'normal'); }
});

// Random operators: 4000 runs of random actions.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
test('random actions: breakers never both closed, and a healthy system always comes home', () => {
  for (let i = 0; i < 4000; i++) {
    const m = ats({ fire: rnd() * 12, warm: rnd() * 20, ret: rnd() * 60, transfer: rnd() * 3, startDelay: rnd() * 5 });
    for (let j = 0; j < 40; j++) {
      const r = rnd();
      if (r < .25) m.setPln(!m.pln); else if (r < .3) m.trip(); else if (r < .36) m.reset(); else if (r < .4) m.fault.noStart = !m.fault.noStart;
      else if (r < .5) m.forceBoth(); else m.tick(rnd() * 25);
      assert.ok(!(m.k1 && m.k2), 'both breakers closed'); assert.ok(m.left === null || m.left >= 0); assert.ok(Number.isFinite(m.t));
    }
    m.fault.noStart = false; m.setPln(true); m.reset(); m.tick(1000); m.reset(); m.tick(1000);
    assert.strictEqual(m.source(), 'pln', 'stuck in ' + m.phase); assert.strictEqual(m.phase, 'normal');
    m.setPln(false); m.tick(1000); assert.strictEqual(m.source(), 'gen');
  }
});
test('one big step equals many small ones', () => {
  const a = ats(), b = ats(); for (const m of [a, b]) m.setPln(false); a.tick(90); for (let i = 0; i < 900; i++) b.tick(.1);
  for (const m of [a, b]) m.setPln(true); a.tick(50); for (let i = 0; i < 500; i++) b.tick(.1);
  assert.deepStrictEqual(a.log.map(e => e.text), b.log.map(e => e.text)); assert.ok(a.log.every((e, i) => Math.abs(e.t - b.log[i].t) < .01));
});

// --- FSS
test('one zone alone never releases', () => { for (const z of [1, 2]) { const m = fss(); m.detect(z); m.tick(1e5); assert.strictEqual(m.phase, 'alarm1'); assert.ok(!m.released && m.hvac && m.bell && !m.siren); } });
test('two zones: 30 s countdown, 10 s discharge, 10 min hold', () => {
  const m = fss(); m.detect(1); m.tick(5); m.detect(2); assert.ok(!m.hvac && m.siren); m.tick(29.9); assert.ok(!m.released); m.tick(.2); assert.ok(m.released);
  m.tick(10); assert.strictEqual(m.phase, 'hold'); m.tick(600); assert.strictEqual(m.phase, 'done'); assert.strictEqual(m.held, true);
});
test('door left open: hold fails', () => { const m = fss(); m.setDoor(true); m.detect(1); m.detect(2); m.tick(700); assert.strictEqual(m.phase, 'done'); assert.strictEqual(m.held, false); });
test('abort held: timer stops at the floor, goes on from there when let go', () => {
  const m = fss(); m.detect(1); m.detect(2); m.tick(5); assert.ok(m.holdAbort(true)); m.tick(1000); assert.ok(!m.released); assert.strictEqual(m.phase, 'aborted');
  m.holdAbort(false); m.tick(9.9); assert.ok(!m.released); m.tick(.2); assert.ok(m.released);
});
test('abort let go before the floor: countdown was never lengthened', () => { const m = fss(); m.detect(1); m.detect(2); m.tick(5); m.holdAbort(true); m.tick(5); m.holdAbort(false); m.tick(19.9); assert.ok(!m.released); m.tick(.2); assert.ok(m.released); });
test('abort in the last seconds holds there, never adds time', () => { const m = fss(); m.detect(1); m.detect(2); m.tick(26); m.holdAbort(true); m.tick(50); m.holdAbort(false); assert.ok(Math.abs(m.left - 4) < 1e-6); });
test('manual release beats abort, and abort does nothing after release', () => { const m = fss(); m.detect(1); m.detect(2); m.tick(3); m.holdAbort(true); m.pull(); assert.ok(m.released && !m.abort && !m.hvac); assert.strictEqual(m.holdAbort(true), false); });
test('random actions: never releases without two zones or a manual pull', () => {
  for (let i = 0; i < 4000; i++) {
    const m = fss({ delay: Math.round(rnd() * 60), manualDelay: rnd() < .5 ? 0 : 10 });
    for (let j = 0; j < 30; j++) {
      const r = rnd(); if (r < .08) m.detect(1); else if (r < .16) m.detect(2); else if (r < .3) m.holdAbort(!m.abort); else if (r < .32) m.pull(); else if (r < .4) m.setDoor(!m.door); else m.tick(rnd() * 20);
      assert.ok(!m.released || m.manual || (m.z1 && m.z2)); assert.ok(!(m.released && m.hvac)); assert.ok(m.conc >= 0 && m.conc <= 100 + 1e-9);
    }
  }
});
test('text helpers', () => { assert.strictEqual(S.clock(3661), '1:01:01'); assert.strictEqual(S.sec(1800), '30 menit'); assert.strictEqual(S.sec(.7), '0,7 detik'); assert.ok(S.logText(ats(), 'x').startsWith('x\nWaktu\tKejadian\n00:00\t')); });
console.log(n + ' tests passed');
