/* Dompet Bryan — pure logic. No DOM, no db: testable in node. */
(function (root) {
  'use strict';

  var NAMES = {
    id: {
      months: ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
      short: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
      days: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
      wk: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
    },
    en: {
      months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      short: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      wk: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    }
  };
  var LANG = 'id';
  function setLang(l) { LANG = l === 'en' ? 'en' : 'id'; }
  function lang() { return LANG; }
  function N() { return NAMES[LANG]; }
  function T(id, en) { return LANG === 'en' ? en : id; }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // ---- dates: always local calendar dates as 'YYYY-MM-DD', never toISOString (UTC shifts WIB by 7h)
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey(now) { return dateKey(now || new Date()); }
  function parseKey(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +(p[2] || 1)); }
  function ymOf(k) { return k.slice(0, 7); }
  function addMonths(ym, n) {
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    return y + '-' + pad(m + 1);
  }
  function daysInMonth(ym) { return new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(); }
  function addDays(k, n) { var d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); }
  function daysBetween(a, b) { return Math.round((parseKey(b) - parseKey(a)) / 864e5); }
  function monthLabel(ym, short) { return N()[short ? 'short' : 'months'][+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4); }
  function monthName(ym, short) { return N()[short ? 'short' : 'months'][+ym.slice(5, 7) - 1]; }
  function dayName(k) { return N().days[parseKey(k).getDay()]; }
  function weekHeads() { return N().wk.slice(); }
  function dayLabel(k, withYear) {
    var d = parseKey(k);
    return N().days[d.getDay()] + ', ' + d.getDate() + ' ' + N().short[d.getMonth()] + (withYear ? ' ' + d.getFullYear() : '');
  }
  function dayLong(k) { var d = parseKey(k); return N().days[d.getDay()] + (LANG === 'en' ? ', ' : ' ') + d.getDate() + ' ' + N().months[d.getMonth()] + ' ' + d.getFullYear(); }
  function weekdayMon(k) { return (parseKey(k).getDay() + 6) % 7; } // 0 = Senin

  // ---- money: whole rupiah integers
  var nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  function num(n) { return nf.format(Math.abs(Math.round(n || 0))); }
  function rp(n) { n = Math.round(n || 0); return (n < 0 ? '−' : '') + 'Rp ' + num(n); }
  function rpSigned(n) { n = Math.round(n || 0); return (n > 0 ? '+' : n < 0 ? '−' : '') + 'Rp ' + num(n); }
  function trim1(x) { var r = x >= 100 ? Math.round(x) : Math.round(x * 10) / 10; return LANG === 'en' ? String(r) : String(r).replace('.', ','); }
  function compact(n) {
    var a = Math.abs(Math.round(n || 0));
    if (a >= 1e9) return trim1(a / 1e9) + T('M', 'B');
    if (a >= 1e6) return trim1(a / 1e6) + T('jt', 'M');
    if (a >= 1e3) return trim1(a / 1e3) + T('rb', 'k');
    return String(a);
  }
  function decimal(x) { return LANG === 'en' ? String(x) : String(x).replace('.', ','); }
  function parseAmount(s) {
    var d = String(s == null ? '' : s).replace(/[^\d]/g, '').slice(0, 13);
    return d ? parseInt(d, 10) : 0;
  }
  function formatInput(s) { var n = parseAmount(s); return n ? nf.format(n) : ''; }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  // ---- transactions
  // months: { 'YYYY-MM': { tx: { id: {...} } } }  ->  live tx list, newest first
  function flatten(months) {
    var out = [];
    for (var ym in months) {
      var tx = (months[ym] && months[ym].tx) || {};
      for (var id in tx) {
        var t = tx[id];
        if (!t || t.deleted || !t.date || !(t.amount > 0)) continue;
        var o = { id: id, ym: ym };
        for (var k in t) o[k] = t[k];
        out.push(o);
      }
    }
    out.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
    return out;
  }

  function balances(wallets, txs) {
    var b = {};
    for (var id in wallets) if (wallets[id]) b[id] = Math.round(wallets[id].initial || 0);
    function add(w, v) { if (w == null) return; b[w] = (b[w] || 0) + v; }
    for (var i = 0; i < txs.length; i++) {
      var t = txs[i];
      if (t.type === 'out') add(t.wallet, -t.amount);
      else if (t.type === 'in') add(t.wallet, t.amount);
      else if (t.type === 'transfer') { add(t.wallet, -t.amount - (t.fee || 0)); add(t.toWallet, t.amount); }
    }
    return b;
  }

  // What counts as spending/income in reports: plain in/out plus transfer fees.
  // Transfers, balance adjustments and debt movements change balances but are not income or spending.
  function flows(txs) {
    var f = [];
    for (var i = 0; i < txs.length; i++) {
      var t = txs[i];
      if ((t.type === 'out' || t.type === 'in') && !t.adjust && !t.debt) {
        f.push({ id: t.id, type: t.type, amount: t.amount, category: t.category || '_none', wallet: t.wallet, date: t.date, note: t.note || '' });
      } else if (t.type === 'transfer' && t.fee > 0) {
        f.push({ id: t.id, type: 'out', amount: t.fee, category: 'admin', wallet: t.wallet, date: t.date, note: 'Biaya admin transfer', fee: true });
      }
    }
    return f;
  }

  function summarize(fl, pred) {
    var s = { out: 0, in: 0, count: 0, byCat: { out: {}, in: {} }, byDay: {}, byWallet: {}, maxOut: null };
    for (var i = 0; i < fl.length; i++) {
      var f = fl[i];
      if (pred && !pred(f)) continue;
      s[f.type] += f.amount; s.count++;
      var bc = s.byCat[f.type]; bc[f.category] = (bc[f.category] || 0) + f.amount;
      var d = s.byDay[f.date] || (s.byDay[f.date] = { out: 0, in: 0 }); d[f.type] += f.amount;
      var w = s.byWallet[f.wallet] || (s.byWallet[f.wallet] = { out: 0, in: 0 }); w[f.type] += f.amount;
      if (f.type === 'out' && (!s.maxOut || f.amount > s.maxOut.amount)) s.maxOut = f;
    }
    return s;
  }

  function topDay(byDay) {
    var best = null;
    for (var k in byDay) if (byDay[k].out > 0 && (!best || byDay[k].out > best.out)) best = { date: k, out: byDay[k].out };
    return best;
  }

  // Days to divide by for "rata-rata per hari".
  function periodDays(mode, key, today, firstDate) {
    var tYM = ymOf(today), tY = today.slice(0, 4);
    if (mode === 'month') {
      if (key === tYM) return +today.slice(8, 10);
      return key < tYM ? daysInMonth(key) : 0;
    }
    if (mode === 'year') {
      if (key === tY) return daysBetween(key + '-01-01', today) + 1;
      if (key > tY) return 0;
      return daysBetween(key + '-01-01', (+key + 1) + '-01-01');
    }
    return firstDate ? daysBetween(firstDate, today) + 1 : 0;
  }

  function niceMax(v) {
    if (!(v > 0)) return 1;
    var e = Math.pow(10, Math.floor(Math.log10(v))), f = v / e;
    var n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    return n * e;
  }

  // ---- budgets, debts, recurring, goals
  function budgetStatus(spent, limit) {
    if (!(limit > 0)) return null;
    var pct = spent / limit;
    return { spent: spent, limit: limit, pct: pct, level: pct > 1 ? 'over' : pct >= 0.8 ? 'near' : 'ok', left: limit - spent };
  }

  function debtState(debt, debtId, txs) {
    var paid = 0, pays = [];
    for (var i = 0; i < txs.length; i++) {
      var t = txs[i];
      if (t.debt === debtId && t.debtRole === 'pay') { paid += t.amount; pays.push(t); }
    }
    var left = Math.max(0, (debt.amount || 0) - paid);
    return { paid: paid, left: left, over: Math.max(0, paid - (debt.amount || 0)), settled: left <= 0, pays: pays };
  }

  // ---- recurring bills
  // One occurrence = one due date. A payment stores the due date it settles (tx.period), a skip is listed in
  // r.skips (monthly: 'YYYY-MM', every N days: the date), and r.start is the first due date. So paying one month
  // can never mark another as paid, a deleted payment makes its month unpaid again, and an unpaid month stays
  // unpaid after the month ends. Bills saved before 22 Dec 2026 have no `start`, only lastDone/next: "everything
  // up to here is handled". They are read through billStart/old below and frozen into the new form on the first write.
  function recurringFirstYM(day, today) {
    // due today still counts; a day that has already gone starts next month
    var ym = ymOf(today), due = Math.min(day, daysInMonth(ym));
    return +today.slice(8, 10) > due ? addMonths(ym, 1) : ym;
  }
  function isDays(r) { return r.freq === 'days'; }
  function billKey(r, date) { return isDays(r) ? date : date.slice(0, 7); }
  function billDate(r, ym) { return ym + '-' + pad(Math.min(r.day || 1, daysInMonth(ym))); }
  function billLinked(id, txs) {
    return txs.filter(function (t) { return t.recurring === id && !t.deleted; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }
  function billStart(r, linked, today) {
    if (r.start) return r.start;
    var made = r.createdAt ? dateKey(new Date(r.createdAt)) : '', first = linked.length ? linked[0].date : '';
    if (isDays(r)) {
      var every = r.every || 30, d = r.next || today, from = made || first || d;
      if (first && first < from) from = first;
      while (addDays(d, -every) >= from) d = addDays(d, -every);
      if (!made && !first) while (addDays(d, every) <= today) d = addDays(d, every);
      return d;
    }
    // months are only called unpaid when something proves the bill existed then: its creation date or a payment.
    // lastDone alone proves nothing (an old import can say 2000-01), so without proof the bill starts this month.
    var now = ymOf(today), s = r.lastDone ? addMonths(r.lastDone, 1) : now;
    if (s < now) s = now;
    if (made && r.lastDone) {
      // the old rule: made on or after its due day -> first due next month
      var ym = ymOf(made);
      s = +made.slice(8, 10) >= Math.min(r.day || 1, daysInMonth(ym)) ? addMonths(ym, 1) : ym;
    }
    if (first && ymOf(first) < s) s = ymOf(first);
    return s;
  }
  // every occurrence from the first one to `to`: { key, date, state: 'open' | 'paid' | 'skip', tx }
  function billOccs(r, id, txs, today, to) {
    var linked = billLinked(id, txs), days = isDays(r), every = r.every || 30, start = billStart(r, linked, today), list = [], by = {};
    var old = r.start ? r.old || '' : (days ? r.next : r.lastDone) || '';
    var end = to > today ? to : today;
    linked.forEach(function (t) { var p = t.period || t.date; if (p > end) end = p; });
    if (old && !days && old + '-31' > end) end = old + '-31';
    function put(key, date, x) { var o = { key: key, date: date, state: 'open', tx: null }; for (var k in x) o[k] = x[k]; list.push(o); by[key] = o; return o; }
    if (days) for (var d = start; d <= end && list.length < 5000; d = addDays(d, every)) put(d, d);
    else for (var m = start; m <= end.slice(0, 7) && list.length < 1200; m = addMonths(m, 1)) put(m, billDate(r, m));
    linked.forEach(function (t) {
      if (!t.period) return;
      var o = by[billKey(r, t.period)];
      if (!o) put(billKey(r, t.period), t.period, { state: 'paid', tx: t });
      else if (o.state !== 'paid') { o.state = 'paid'; o.tx = t; }
    });
    // payments from before `period` existed: the nearest due date that was already handled back then
    function wasDone(o) { return !!old && (days ? o.date < old : o.key <= old); }
    linked.forEach(function (t) {
      if (t.period) return;
      var best = null, gap = 0;
      list.forEach(function (o) { var g = Math.abs(daysBetween(o.date, t.date)); if (o.state !== 'paid' && wasDone(o) && g <= (days ? every : 31) && (!best || g < gap)) { best = o; gap = g; } });
      if (best) { best.state = 'paid'; best.tx = t; } else put('t' + t.id, t.date, { state: 'paid', tx: t });
    });
    list.forEach(function (o) { if (o.state === 'open' && ((r.skips || []).indexOf(o.key) >= 0 || (!r.start && wasDone(o)))) o.state = 'skip'; });
    return list.filter(function (o) { return o.date <= to; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }
  // the next due date that is neither paid nor skipped
  function billNext(r, id, txs, today) {
    var last = today;
    billLinked(id, txs).forEach(function (t) { var p = t.period || t.date; if (p > last) last = p; });
    (r.skips || []).forEach(function (k) { var p = k.length === 7 ? k + '-28' : k; if (p > last) last = p; });
    if (r.start && r.start > last) last = isDays(r) ? r.start : r.start + '-28';
    if (!r.start && isDays(r) && r.next > last) last = r.next;
    if (!r.start && !isDays(r) && r.lastDone && r.lastDone + '-28' > last) last = r.lastDone + '-28';
    var open = billOccs(r, id, txs, today, addDays(last, isDays(r) ? 2 * (r.every || 30) : 62)).filter(function (o) { return o.state === 'open'; });
    return open.length ? open[0].date : today;
  }
  // what to store on a bill so it no longer depends on lastDone/next
  function billFreeze(r, id, txs, today) {
    if (r.start) return {};
    var old = (isDays(r) ? r.next : r.lastDone) || '';
    return { start: billStart(r, billLinked(id, txs), today), old: old,
      skips: billOccs(r, id, txs, today, old ? (isDays(r) ? old : old + '-31') : today).filter(function (o) { return o.state === 'skip'; }).map(function (o) { return o.key; }) };
  }

  // every unpaid due date up to today, oldest first; one bill can be in here for several months
  function dueRecurring(recurring, today, txs) {
    var out = [];
    for (var id in recurring) {
      var r = recurring[id];
      if (!r || r.deleted || r.active === false) continue;
      billOccs(r, id, txs || [], today, today).forEach(function (o) {
        if (o.state !== 'open') return;
        var x = { id: id, dueDate: o.date };
        for (var k in r) x[k] = r[k];
        out.push(x);
      });
    }
    return out.sort(function (a, b) { return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0; });
  }

  function goalState(goal, bal, today) {
    var have = Math.max(0, bal || 0), target = goal.target || 0;
    var pct = target > 0 ? Math.min(1, have / target) : 0;
    var res = { have: have, pct: pct, left: Math.max(0, target - have), done: target > 0 && have >= target, perMonth: null, monthsLeft: null, late: !!goal.deadline && goal.deadline < today };
    if (goal.deadline && !res.done && goal.deadline >= today) {
      var months = (+goal.deadline.slice(0, 4) - +today.slice(0, 4)) * 12 + (+goal.deadline.slice(5, 7) - +today.slice(5, 7));
      months = Math.max(1, months);
      res.monthsLeft = months;
      res.perMonth = Math.ceil(res.left / months);
    }
    return res;
  }

  // ---- calculator: digits and + − × ÷; × ÷ before + −; result in whole rupiah
  var OPS = { '+': 1, '−': 1, '×': 2, '÷': 2 };
  function tokenize(expr) {
    var t = [], n = '';
    for (var i = 0; i < expr.length; i++) {
      var ch = expr.charAt(i);
      if (ch >= '0' && ch <= '9') n += ch;
      else if (OPS[ch]) { if (n) { t.push(+n); n = ''; } t.push(ch); }
    }
    if (n) t.push(+n);
    return t;
  }
  function evalExpr(expr) {
    var t = tokenize(String(expr || ''));
    while (t.length && typeof t[t.length - 1] === 'string') t.pop();
    while (t.length && typeof t[0] === 'string') t.shift();
    if (!t.length) return 0;
    var s = [t[0]];
    for (var i = 1; i + 1 < t.length; i += 2) {
      var op = t[i], v = t[i + 1];
      if (op === '×') s[s.length - 1] *= v;
      else if (op === '÷') s[s.length - 1] = v ? s[s.length - 1] / v : NaN;
      else s.push(op, v);
    }
    var r = s[0];
    for (var j = 1; j + 1 < s.length; j += 2) r = s[j] === '+' ? r + s[j + 1] : r - s[j + 1];
    return isFinite(r) ? Math.round(r) : NaN;
  }
  function fmtExpr(expr) {
    return tokenize(String(expr || '')).map(function (x) { return typeof x === 'number' ? nf.format(x) : ' ' + x + ' '; }).join('').trim();
  }
  function hasOp(expr) { return /[+−×÷]/.test(String(expr || '')); }

  // ---- habits: what he records again and again (last 90 days)
  function favorites(txs, today, limit) {
    var since = addDays(today, -90), by = {}, out = [];
    for (var i = 0; i < txs.length; i++) {
      var t = txs[i];
      if (t.date < since || (t.type !== 'out' && t.type !== 'in') || t.debt || t.adjust) continue;
      var note = (t.note || '').trim();
      var k = [t.type, t.category, t.wallet, t.amount, note.toLowerCase()].join('|');
      var f = by[k] || (by[k] = { type: t.type, category: t.category, wallet: t.wallet, amount: t.amount, note: note, count: 0, last: '' });
      f.count++;
      if (t.date > f.last) f.last = t.date;
    }
    for (var key in by) if (by[key].count >= 2) out.push(by[key]);
    out.sort(function (a, b) { return b.count - a.count || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0); });
    return out.slice(0, limit || 6);
  }
  function categoryUsage(txs, today) {
    var since = addDays(today, -90), c = {};
    for (var i = 0; i < txs.length; i++) {
      var t = txs[i];
      if (t.date >= since && t.category) c[t.category] = (c[t.category] || 0) + 1;
    }
    return c;
  }
  // per-category change between two periods, biggest move first
  function categoryChanges(fl, curPred, prevPred, type) {
    var a = summarize(fl, curPred).byCat[type], b = summarize(fl, prevPred).byCat[type], keys = {}, rows = [];
    for (var k in a) keys[k] = 1;
    for (var k2 in b) keys[k2] = 1;
    for (var id in keys) {
      var now = a[id] || 0, prev = b[id] || 0;
      if (now !== prev) rows.push({ id: id, now: now, prev: prev, diff: now - prev, pct: prev ? (now - prev) / prev : null });
    }
    return rows.sort(function (x, y) { return Math.abs(y.diff) - Math.abs(x.diff); });
  }
  // end-of-month balance for each month in `months` (ascending), counting only wallets inc(id) accepts
  function balanceSeries(wallets, txs, months, inc) {
    var run = 0, deltas = {};
    for (var id in wallets) if (wallets[id] && inc(id)) run += Math.round(wallets[id].initial || 0);
    for (var i = 0; i < txs.length; i++) {
      var t = txs[i], d = 0;
      if (t.type === 'out') { if (inc(t.wallet)) d = -t.amount; }
      else if (t.type === 'in') { if (inc(t.wallet)) d = t.amount; }
      else if (t.type === 'transfer') { if (inc(t.wallet)) d -= t.amount + (t.fee || 0); if (inc(t.toWallet)) d += t.amount; }
      if (d) { var ym = t.date.slice(0, 7); deltas[ym] = (deltas[ym] || 0) + d; }
    }
    var keys = Object.keys(deltas).sort(), ki = 0, out = [];
    for (var m = 0; m < months.length; m++) {
      while (ki < keys.length && keys[ki] <= months[m]) run += deltas[keys[ki++]];
      out.push({ ym: months[m], bal: run });
    }
    return out;
  }

  // ---- export
  function exportRows(txs, wallets, categories, debts, catName) {
    function wn(id) { return id && wallets[id] ? wallets[id].name : ''; }
    function cn(id) { if (catName) return id ? catName(id) : ''; return id && categories[id] ? categories[id].name : (id === 'admin' ? T('Biaya Admin', 'Admin Fees') : ''); }
    var K = LANG === 'en'
      ? ['Date', 'Day', 'Type', 'Wallet', 'To wallet', 'Category', 'Amount', 'Admin fee', 'Note', 'Flag']
      : ['Tanggal', 'Hari', 'Jenis', 'Wallet', 'Ke wallet', 'Kategori', 'Jumlah', 'Biaya admin', 'Keterangan', 'Tanda'];
    var rows = [];
    var sorted = txs.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.createdAt || 0) - (b.createdAt || 0); });
    for (var i = 0; i < sorted.length; i++) {
      var t = sorted[i];
      var jenis = t.type === 'out' ? T('Pengeluaran', 'Expense') : t.type === 'in' ? T('Pemasukan', 'Income') : 'Transfer';
      var tanda = t.adjust ? T('Penyesuaian saldo', 'Balance adjustment') : t.debt ? (T('Utang-piutang', 'Debt') + (debts && debts[t.debt] ? ': ' + debts[t.debt].person : '')) : t.recurring ? T('Rutin', 'Recurring') : '';
      var vals = [t.date, dayName(t.date), jenis, wn(t.wallet), t.type === 'transfer' ? wn(t.toWallet) : '', t.type === 'transfer' ? '' : cn(t.category),
        t.type === 'out' ? -t.amount : t.amount, t.fee || 0, t.note || '', tanda];
      var row = {};
      for (var j = 0; j < K.length; j++) row[K[j]] = vals[j];
      rows.push(row);
    }
    return rows;
  }

  function monthlyRows(fl) {
    var by = {};
    for (var i = 0; i < fl.length; i++) {
      var f = fl[i], ym = ymOf(f.date);
      var r = by[ym] || (by[ym] = { out: 0, in: 0 });
      r[f.type] += f.amount;
    }
    var K = LANG === 'en' ? ['Month', 'Income', 'Expense', 'Net'] : ['Bulan', 'Pemasukan', 'Pengeluaran', 'Selisih'];
    return Object.keys(by).sort().map(function (ym) {
      var r = {};
      r[K[0]] = monthLabel(ym); r[K[1]] = by[ym].in; r[K[2]] = by[ym].out; r[K[3]] = by[ym].in - by[ym].out;
      return r;
    });
  }

  function toCSV(rows) {
    if (!rows.length) return '';
    var cols = Object.keys(rows[0]);
    function cell(v) {
      var s = String(v == null ? '' : v);
      if (typeof v === 'string' && /^[=+\-@\t]/.test(s)) s = "'" + s; // Excel would run a note like =SUM(A1) as a formula
      return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }
    var lines = [cols.join(';')];
    for (var i = 0; i < rows.length; i++) lines.push(cols.map(function (c) { return cell(rows[i][c]); }).join(';'));
    return '﻿' + lines.join('\r\n');
  }

  // ---- backup
  var META_DOCS = ['wallets', 'categories', 'budgets', 'recurring', 'goals', 'debts', 'settings'];
  function makeBackup(meta, months, now) {
    return { app: 'dompet-bryan', version: 1, exportedAt: (now || new Date()).toISOString(), meta: meta, months: months };
  }
  function readBackup(text) {
    var b;
    try { b = JSON.parse(text); } catch (e) { return { error: T('File ini bukan file backup Dompet Bryan (isinya gak bisa dibaca).', 'This isn’t a Dompet Bryan backup file (it can’t be read).') }; }
    if (!b || b.app !== 'dompet-bryan' || !b.meta || !b.months) return { error: T('File ini bukan file backup Dompet Bryan.', 'This isn’t a Dompet Bryan backup file.') };
    var ymRe = /^\d{4}-\d{2}$/, nTx = 0, yms = [];
    for (var ym in b.months) {
      if (!ymRe.test(ym) || !b.months[ym] || typeof b.months[ym].tx !== 'object') return { error: T('Isi file backup rusak di bulan ', 'The backup file is damaged at month ') + ym + '.' };
      yms.push(ym);
      for (var id in b.months[ym].tx) { var t = b.months[ym].tx[id]; if (t && !t.deleted) nTx++; }
    }
    yms.sort();
    var count = function (o, all) { var n = 0; for (var k in (o || {})) if (o[k] && (all || !o[k].archived) && !o[k].deleted) n++; return n; };
    return {
      data: b,
      summary: { wallets: count(b.meta.wallets, true), categories: count(b.meta.categories), tx: nTx, from: yms[0] || null, to: yms[yms.length - 1] || null, exportedAt: b.exportedAt || null }
    };
  }

  // ---------- shops everyone knows ----------
  // First guess for a payment from a shop Bryan has not filed yet; the shops he filed himself always win.
  // Whole words only ("kai" is not in "pakaian"), first match wins, so gofood sits above gojek. Keys are category ids.
  // Leave out words that are also people's names (tri). Check every change with: node tools/persona_test.js
  var KNOWN_SHOPS = [
    ['makan', 'gofood,lotteria,baso,go food,grabfood,grab food,shopeefood,shopee food,kopi,coffee,kafe,cafe,starbucks,kenangan,janji jiwa,fore,tomoro,point coffee,excelso,mixue,chatime,haus,teguk,es teh,teh,boba,jus,mcdonald,mcdonalds,mcdonald s,mcd,kfc,burger,burger king,pizza,hokben,hoka hoka bento,solaria,yoshinoya,richeese,wingstop,subway,marugame,sushi,ramen,gacoan,mie,bakmi,bakso,soto,sate,ayam,bebek,geprek,nasi,padang,penyet,seafood,martabak,roti,bakery,breadtalk,j co,jco,dunkin,donat,holland bakery,resto,restoran,restaurant,rumah makan,warung makan,warteg,warmindo,angkringan,kantin,kuliner,food,dapur,chicken,burjo,rawon,gudeg,pecel,lalapan,penyetan,salad,saladstop,greenly,upnormal,sarapan,catering,steak,grill,bbq,seblak,dimsum,siomay,batagor,cireng,gorengan,ketoprak,gado gado,lontong,bubur,rendang,sop,sup,tahu,tempe,ikan bakar,es krim,ice cream,gelato,kue,cake,cakes,snack,minuman,juice,milk tea,matcha,lunch,dinner,es kelapa,kelapa muda,xiboba,gulu gulu,lumpia,tea,jajan,jajanan'],
    ['transport', 'gojek,goride,gocar,grab,grabbike,grabcar,maxim,indrive,bluebird,blue bird,taksi,taxi,transjakarta,trans jateng,mrt,lrt,krl,kai,kereta,damri,bus,travel,tiket com,traveloka,pertamina,spbu,shell,bensin,parkir,parking,tol,e toll,bengkel,motor,mobil,ahass,honda,yamaha,tambal ban,ban,oli,sparepart,garuda,garuda indonesia,lion air,sriwijaya air,batik air,citilink,airasia,super air jet,pelita air,hotel,homestay,guest house,villa,penginapan,agoda,airbnb,booking com,reddoorz,oyo,ferry,asdp,pelni,pelabuhan,bandara,airport,stasiun,terminal,shuttle,rental mobil,rental motor,ojek,becak,angkot,bp akr,po,whoosh,kcic,kereta cepat'],
    ['pulsa', 'pulsa,paket data,telkomsel,indosat,im3,xl,axis,smartfren,by u,indihome,biznet,first media,internet,telkom,myrepublic,wifi,kuota,iconnet'],
    ['kost', 'pln,token listrik,listrik,pdam,kost,kos,pgn,pbb,pam,air minum,iuran,laundry,kontrakan,sewa rumah,sewa kamar,ipl'],
    ['kesehatan', 'apotek,apotik,apotek k 24,kimia farma,century,guardian,watsons,klinik,rumah sakit,rs,dokter,halodoc,alodokter,optik,barbershop,barber,bpjs,prodia,lab,laboratorium,puskesmas,hospital,hospitals,rsud,rsia,bidan,gigi,vitamin,sociolla,skincare,skintific,wardah,kosmetik,kecantikan,beauty,clinic,salon,spa,pijat,massage,cukur,pangkas rambut,fisioterapi,alat kesehatan,kesehatan,nail,nails'],
    ['hiburan', 'netflix,prime video,roblox,spotify,disney,vidio,wetv,viu,youtube,steam,riot,garena,playstation,nintendo,cgv,xxi,cinepolis,bioskop,karaoke,timezone,mobile legends,free fire,codashop,unipin,google play,app store,warnet,tiket masuk,konser,museum,wisata,kebun binatang,game,games,voucher game,billiard,bowling,genshin,genshin impact,rental ps,taman safari,taman mini,taman hiburan'],
    ['gym', 'gym,fit club,fitness,futsal,badminton,kolam renang,yoga,pilates,soccer,mini soccer,padel,tenis,basket,lapangan,gor,renang,zumba'],
    ['kuliah', 'uksw,universitas,fotokopi,fotocopy,photocopy,gramedia,percetakan,spp,sekolah,kampus,kursus,bimbel,buku,print,alat tulis,atk'],
    ['belanja', 'indomaret,alfamart,alfamidi,superindo,super indo,hypermart,transmart,lotte mart,lawson,familymart,family mart,circle k,minimarket,supermarket,swalayan,toserba,tokopedia,shopee,lazada,blibli,bukalapak,tiktok shop,zalora,uniqlo,matahari dept,matahari department,alfa express,miniso,mr diy,ace hardware,ikea,toko,pasar,sayur,buah,sembako,daging,mothercare,baby shop,decathlon,notebook,komputer,erafone,ibox,elektronik,electronic,jne,j t,jnt,sicepat,anteraja,ninja xpress,pos indonesia,oleh oleh,souvenir,h m,sepatu,sandal,tas,butik,distro,fashion,batik,baju,kaos,hijab,thrift,eiger,erigo,zara,pull bear,cotton on,mart,store,plaza elektronik,bangunan,mebel,furniture,tanaman,wholesale,grosir'],
    ['makan', 'warung,depot,kedai'] // last: only when nothing more telling is in the name
  ];
  // word -> its places in the list, so a guess looks up the few words of a name instead of walking all of them
  var KNOWN_AT = {};
  KNOWN_SHOPS.forEach(function (k, i) { k[1].split(',').forEach(function (w) { (KNOWN_AT['$' + w] = KNOWN_AT['$' + w] || []).push(i); }); });
  // ['makan', 'gofood,lotteria,baso,go food,...'] for the categories that exist; this is also what the Android side gets
  function knownConfig(cats) { return KNOWN_SHOPS.filter(function (k) { return cats[k[0]] && !cats[k[0]].archived; }); }
  // same rule as ConfigStore.known on the Android side: anything but a letter or digit separates words
  function knownCat(text, cats) {
    var w = String(text || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), best = KNOWN_SHOPS.length;
    for (var i = 0; i < w.length; i++) for (var n = 1; n <= 3 && i + n <= w.length; n++) {
      (KNOWN_AT['$' + w.slice(i, i + n).join(' ')] || []).forEach(function (at) { var c = cats[KNOWN_SHOPS[at][0]]; if (at < best && c && !c.archived) best = at; });
    }
    return best < KNOWN_SHOPS.length ? KNOWN_SHOPS[best][0] : '';
  }

  var api = {
    knownConfig: knownConfig, knownCat: knownCat,
    NAMES: NAMES, setLang: setLang, lang: lang, T: T, pad: pad, dayName: dayName, weekHeads: weekHeads, decimal: decimal,
    dateKey: dateKey, todayKey: todayKey, parseKey: parseKey, ymOf: ymOf, addMonths: addMonths, daysInMonth: daysInMonth,
    addDays: addDays, daysBetween: daysBetween, monthLabel: monthLabel, monthName: monthName, dayLabel: dayLabel, dayLong: dayLong, weekdayMon: weekdayMon,
    num: num, rp: rp, rpSigned: rpSigned, compact: compact, parseAmount: parseAmount, formatInput: formatInput, uid: uid,
    flatten: flatten, balances: balances, flows: flows, summarize: summarize, topDay: topDay, periodDays: periodDays, niceMax: niceMax,
    budgetStatus: budgetStatus, debtState: debtState, recurringFirstYM: recurringFirstYM, dueRecurring: dueRecurring, billOccs: billOccs, billNext: billNext, billFreeze: billFreeze, billKey: billKey, goalState: goalState,
    evalExpr: evalExpr, fmtExpr: fmtExpr, hasOp: hasOp, favorites: favorites, categoryUsage: categoryUsage, categoryChanges: categoryChanges, balanceSeries: balanceSeries,
    exportRows: exportRows, monthlyRows: monthlyRows, toCSV: toCSV, META_DOCS: META_DOCS, makeBackup: makeBackup, readBackup: readBackup
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Core = api;
})(this);
