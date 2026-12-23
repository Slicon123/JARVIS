/* Dompet Bryan — sheets, events, auto-capture wiring and boot. Uses window.DB from app.js. */
(function () {
  'use strict';
  var D = window.DB, C = D.C, S = D.S, L = D.L, esc = D.esc, icon = D.icon, store = D.store, PC = D.PC;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ================= toast =================
  var toastTimer = null;
  function clearToast() { clearTimeout(toastTimer); document.getElementById('toast').innerHTML = ''; toast.action = null; }
  function toast(msg, action, kind) {
    var box = document.getElementById('toast');
    // the phone refused the write: never say "Tersimpan"
    if (store.state.full && kind !== 'error') { msg = L('Penyimpanan HP penuh. Perubahan ini belum tersimpan.', 'The phone’s storage is full. This change is not saved.'); action = null; kind = 'error'; }
    box.innerHTML = '<div class="toast' + (kind === 'error' ? ' err' : '') + '"><span class="grow">' + esc(msg) + '</span>' + (action ? '<button data-act="toast-act">' + esc(action.label) + '</button>' : '') + '</div>';
    toast.action = action || null;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.innerHTML = ''; toast.action = null; }, action ? 6000 : 3200);
  }

  // ================= sheet =================
  var sheet = document.getElementById('sheet'), sheetScrim = document.getElementById('sheet-scrim'), ctx = null, lastFocus = null;
  function openSheet(o) {
    lastFocus = document.activeElement;
    clearToast(); // an old toast would sit over the form and catch taps meant for it
    ctx = o.ctx || {}; ctx.submit = o.submit || null; ctx.kind = o.kind || '';
    sheet.className = o.cls || '';
    sheet.innerHTML = '<form id="sheet-form" novalidate><div class="sh-top"><button type="button" class="sh-x" data-act="sheet-close" aria-label="' + L('Tutup', 'Close') + '">' + icon('x') + '</button>' +
      '<h2 id="sheet-title">' + esc(o.title || '') + '</h2>' + (o.submit && o.ok !== false ? '<button type="submit" class="sh-ok" aria-label="' + L('Simpan', 'Save') + '">' + icon('check') + '</button>' : '<span style="width:52px"></span>') + '</div>' +
      (o.head || '') + '<div class="sh-body">' + (o.body || '') + '</div>' + (o.foot ? '<div class="sh-foot">' + o.foot + '</div>' : '') + '</form>';
    sheetScrim.classList.add('on'); document.documentElement.classList.add('sheet-open');
    requestAnimationFrame(function () { if (ctx) sheet.classList.add('on'); });
    showPicked();
    var af = sheet.querySelector('[data-autofocus]');
    setTimeout(function () { var el = ctx && ((af && sheet.contains(af) && af) || sheet.querySelector('.sh-x')); if (el) el.focus({ preventScroll: true }); }, reduceMotion ? 0 : 260);
  }
  function closeSheet() {
    if (!ctx) return; // not the 'on' class: that one arrives a frame after opening
    var left = readDraft();
    sheet.classList.remove('on'); sheetScrim.classList.remove('on'); document.documentElement.classList.remove('sheet-open');
    var c = ctx; ctx = null;
    if (c && c.onClose) c.onClose();
    if (left) offerDraft(left, L('Isian belum disimpan.', 'This entry isn’t saved.'));
    setTimeout(function () { if (!ctx) sheet.innerHTML = ''; }, 380);
    if (lastFocus && document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* gone */ } }
  }
  // the chosen chip of a sideways row is always in view, so nobody saves to a wallet they can't see
  function showPicked() {
    sheet.querySelectorAll('.chips.scroll').forEach(function (box) {
      var on = box.querySelector('input:checked'); if (!on) return;
      var b = box.getBoundingClientRect(), r = on.parentNode.getBoundingClientRect();
      if (r.left < b.left || r.right > b.right) box.scrollLeft += r.left - b.left - (b.width - r.width) / 2;
    });
  }
  // a large amount shrinks until the whole figure fits
  function fitBig() {
    var box = sheet.querySelector('.amt-big'); if (!box) return;
    box.style.fontSize = '';
    var w = box.clientWidth, need = 4; Array.prototype.forEach.call(box.children, function (c) { need += c.offsetWidth; });
    if (w && need > w) box.style.fontSize = Math.floor(parseFloat(getComputedStyle(box).fontSize) * w / need) + 'px';
  }
  function sheetOpen() { return !!ctx; }
  function setErr(form, id, msg) { var el = form.querySelector('#' + id + '-err'); if (!el) return; el.querySelector('span').textContent = msg || ''; el.classList.toggle('on', !!msg); }
  function clearErrs(form) { form.querySelectorAll('.err.on').forEach(function (e) { e.classList.remove('on'); }); }
  function firstErr(form) { var e = form.querySelector('.err.on'); if (e) e.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }); }
  function radioVal(form, name) { var el = form.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ''; }
  function moneyField(id, name, label, val, hint) {
    return '<div class="field"><label for="' + id + '">' + label + '</label><div class="money"><span>Rp</span><input id="' + id + '" name="' + name + '" inputmode="numeric" autocomplete="off" placeholder="0" value="' + (val ? C.num(val) : '') + '" data-input="money"' + (S.hide && val ? ' class="mask"' : '') + '></div>' + (hint ? '<p class="hint">' + hint + '</p>' : '') + D.errEl(id) + '</div>';
  }
  function walletChip(name, w, cur) {
    return '<label class="chip"><input type="radio" name="' + name + '" value="' + esc(w.id) + '"' + (cur === w.id ? ' checked' : '') + '><span class="noic">' + esc(w.name) + ' <span class="muted num" style="font-size:13px">' + (S.hide ? '' : D.rp(S.bal[w.id] || 0)) + '</span></span></label>';
  }
  function catChips(type, cats, cur, shown) {
    return '<div class="chips scroll" data-cats="' + type + '"' + (shown ? '' : ' hidden') + ' role="radiogroup">' + cats.map(function (c) {
      return '<label class="chip"><input type="radio" name="cat-' + type + '" value="' + esc(c.id) + '"' + (cur === c.id ? ' checked' : '') + '><span><span class="dot" style="--c:' + D.cvar(0) + '">' + D.catIcon(c.icon) + '</span>' + esc(D.catName(c.id, c)) + '</span></label>';
    }).join('') + '<button type="button" class="chip-add" data-act="cat-new" data-v="' + type + '" data-inline="1">' + icon('plus', 'sm') + L('Baru', 'New') + '</button></div>';
  }
  // the label of a sideways row, with "Semua" that shows every choice at once
  function rowLbl(text, id, n) {
    return '<div class="lbl-r"><span class="lbl"' + (id ? ' id="' + id + '"' : '') + '>' + text + '</span>' + (n > 2 ? '<button type="button" class="link" data-act="pick-all">' + L('Semua', 'All') + '<span class="sr"> ' + text + '</span></button>' : '') + '</div>';
  }
  // the list is read from the chips of that row, so both always offer the same choices
  function openPick(btn) {
    var box = btn.closest('.field').querySelector('.chips.scroll:not([hidden])'); if (!box) return;
    var ins = Array.prototype.slice.call(box.querySelectorAll('input')), cats = !!box.dataset.cats, add = box.querySelector('.chip-add');
    var tile = function (i, inner) { return '<button type="button" data-act="pick" data-v="' + esc(i.value) + '" aria-pressed="' + i.checked + '">' + inner + '</button>'; };
    var list = cats ? '<div class="pk-grid">' + ins.map(function (i) { var c = S.meta.categories[i.value] || {}; return tile(i, '<span class="tile">' + D.catIcon(c.icon) + '</span>' + esc(D.catName(i.value, c))); }).join('') +
        (add ? '<button type="button" data-act="pick-new"><span class="tile">' + icon('plus') + '</span>' + L('Baru', 'New') + '</button>' : '') + '</div>' :
      '<div class="pk-list">' + ins.map(function (i) { var w = S.meta.wallets[i.value] || {}; return tile(i, '<span class="tile">' + D.catIcon((D.WK[w.kind] || D.WK.lainnya)[1]) + '</span><span class="grow">' + esc(w.name || '') + '</span>' + (S.hide ? '' : '<span class="num muted">' + D.rp(S.bal[i.value] || 0) + '</span>') + (i.checked ? icon('check', 'sm') : '')); }).join('') + '</div>';
    closePick();
    sheet.insertAdjacentHTML('beforeend', '<div class="picker" role="dialog" aria-modal="true" aria-label="' + (cats ? L('Pilih kategori', 'Choose a category') : L('Pilih wallet', 'Choose a wallet')) + '"><div class="pk"><div class="pk-top"><button type="button" class="sh-x" data-act="pick-close" aria-label="' + L('Kembali', 'Back') + '">' + icon('x') + '</button><b>' + (cats ? L('Pilih kategori', 'Choose a category') : L('Pilih wallet', 'Choose a wallet')) + '</b></div><div class="pk-b">' + list + '</div></div></div>');
    var p = sheet.querySelector('.picker'); p.box = box; p.from = btn;
    var f = p.querySelector('[aria-pressed="true"]') || p.querySelector('.sh-x'); if (f) f.focus({ preventScroll: true });
  }
  function closePick() {
    var p = sheet.querySelector('.picker'); if (!p) return false;
    var from = p.from; p.remove(); if (from && sheet.contains(from)) from.focus({ preventScroll: true });
    return true;
  }
  // keep: the category an existing record already has, listed even when it is archived
  function catsFor(type, keep) { return D.catsList(type, true).filter(function (c) { return !c.archived || c.id === keep; }); }
  function catsByUse(type, keep) {
    var use = C.categoryUsage(S.txs, D.today());
    return catsFor(type, keep).sort(function (a, b) { return (use[b.id] || 0) - (use[a.id] || 0) || (a.order || 0) - (b.order || 0); });
  }

  // ================= transaction sheet =================
  var KEYS = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '000', '0', '⌫', '+'];
  var OPK = { '÷': '<path d="M5 12h14"/><circle cx="12" cy="6.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="17.5" r="1.6" fill="currentColor" stroke="none"/>', '×': '<path d="m6.5 6.5 11 11"/><path d="m17.5 6.5-11 11"/>', '−': '<path d="M5 12h14"/>', '+': '<path d="M5 12h14"/><path d="M12 5v14"/>' };
  function openTx(o) {
    o = o || {};
    var ws = D.walletsList();
    if (!ws.length) { toast(L('Bikin wallet dulu, baru bisa mencatat.', 'Make a wallet first.')); return; }
    var ed = o.tx || null, base = ed || o.preset || {};
    var type = ed ? ed.type : (o.type || base.type || 'out');
    var locked = !!(base.debt || base.adjust);
    var wsAll = ed ? D.walletsList(true).filter(function (w) { return !w.archived || w.id === ed.wallet || w.id === ed.toWallet; }) : ws;
    var lastW = D.LS.get('lastWallet', null);
    // a notification from an app without a wallet starts empty: guessing one books the payment in the wrong place
    var wSel = base.wallet || o.wallet || (o.cap ? '' : ws.some(function (w) { return w.id === lastW; }) ? lastW : ws[0].id);
    var date = base.date || o.date || D.today();
    var head = locked ? '' : '<div style="padding:4px 16px 0">' + D.segHtml('type', [['out', L('Keluar', 'Expense')], ['in', L('Masuk', 'Income')], ['transfer', 'Transfer']], type, L('Jenis', 'Type'), 't-type') + '</div>';
    var capNote = o.cap ? '<div class="banner" style="box-shadow:none;background:var(--card-2);margin:10px 0 0">' + icon('zap') + '<div class="grow"><p style="font-size:14px"><b>' + L('Dari notifikasi ', 'From a notification · ') + esc(o.cap.app || D.srcLabel(o.cap.source)) + '</b></p><p class="ink2" style="font-size:13px;white-space:pre-wrap">' + esc((o.cap.title ? o.cap.title + '\n' : '') + (o.cap.text || '')) + '</p></div></div>' : '';
    var body = capNote + (locked ? '<p class="banner" style="box-shadow:none;background:var(--card-2)">' + icon('info', 'sm') + '<span>' + (base.adjust ? L('Ini penyesuaian saldo.', 'This is a balance adjustment.') : L('Terhubung ke catatan utang-piutang.', 'Linked to a debt record.')) + '</span></p>' : '') +
      '<div class="amt-view" role="group" aria-label="' + L('Jumlah', 'Amount') + '"><div class="amt-expr" id="t-expr"></div><div class="amt-big"><span class="rp">Rp</span><output id="t-amt" aria-live="polite">0</output></div>' + D.errEl('t-amount') + '</div>' +
      '<div class="field" id="f-cat"' + (type === 'transfer' || locked ? ' hidden' : '') + '>' + rowLbl(L('Kategori', 'Category'), '', 9) + catChips('out', catsByUse('out', ed && ed.category), base.category, type === 'out') + catChips('in', catsByUse('in', ed && ed.category), base.category, type === 'in') + D.errEl('t-cat') + '</div>' +
      '<div class="field">' + rowLbl(type === 'in' ? L('Ke wallet', 'To wallet') : L('Dari wallet', 'From wallet'), 't-wallet-l', wsAll.length) + '<div class="chips scroll" role="radiogroup" aria-labelledby="t-wallet-l">' + wsAll.map(function (w) { return walletChip('wallet', w, wSel); }).join('') + '</div>' + D.errEl('t-wallet') + '</div>' +
      '<div class="field" id="f-to"' + (type === 'transfer' ? '' : ' hidden') + '>' + rowLbl(L('Ke wallet', 'To wallet'), '', wsAll.length) + '<div class="chips scroll" role="radiogroup">' + wsAll.map(function (w) { return walletChip('toWallet', w, base.toWallet || ''); }).join('') + '</div>' + D.errEl('t-to') + '</div>' +
      '<div id="f-fee"' + (type === 'transfer' ? '' : ' hidden') + '>' + moneyField('t-fee', 'fee', L('Biaya admin', 'Admin fee') + D.optional(), base.fee, L('Dihitung sebagai pengeluaran "Biaya Admin".', 'Counts as an "Admin Fees" expense.')) + '</div>' +
      '<details class="more-f"' + (ed || date !== D.today() || base.note ? ' open' : '') + '><summary>' + icon('calendar', 'sm') + '<span class="grow">' + L('Tanggal & catatan', 'Date & note') + '</span><span class="muted" id="t-more-v">' + D.dayHead(date) + '</span>' + icon('chevd', 'sm') + '</summary><div>' +
      '<div class="field"><label for="t-date">' + L('Tanggal', 'Date') + '</label><div class="row" style="flex-wrap:wrap;gap:8px"><button type="button" class="btn sm soft" data-act="t-date" data-v="' + D.today() + '">' + L('Hari ini', 'Today') + '</button><button type="button" class="btn sm soft" data-act="t-date" data-v="' + C.addDays(D.today(), -1) + '">' + L('Kemarin', 'Yesterday') + '</button><input type="date" id="t-date" name="date" class="input" style="flex:1;min-width:150px" max="' + D.today() + '" value="' + date + '" data-input="t-date"></div>' + D.errEl('t-date') + '</div>' +
      '<div class="field"><label for="t-note">' + L('Keterangan / merchant', 'Note / merchant') + D.optional() + '</label><input id="t-note" name="note" class="input" maxlength="120" autocomplete="off" value="' + esc(base.note || '') + '" placeholder="' + L('Misal: Kopi Kenangan', 'For example: Kopi Kenangan') + '"></div></div></details>' +
      (ed ? '<div style="margin-top:18px"><button type="button" class="btn danger full" data-act="tx-del">' + icon('trash', 'sm') + L('Hapus transaksi ini', 'Delete this transaction') + '</button></div>' : '');
    var foot = '<div class="keypad" role="group" aria-label="' + L('Papan angka', 'Number pad') + '">' + KEYS.map(function (k) {
      var lab = { '÷': L('bagi', 'divide'), '×': L('kali', 'times'), '−': L('kurang', 'minus'), '+': L('tambah', 'plus'), '⌫': L('hapus', 'delete'), '000': L('tiga nol', 'three zeros') }[k] || k;
      return '<button type="button" class="key' + (OPK[k] ? ' op' : '') + '" data-act="kp" data-v="' + k + '" aria-label="' + lab + '">' + (k === '⌫' ? icon('backspace') : OPK[k] ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + OPK[k] + '</svg>' : k) + '</button>';
    }).join('') + '</div><button class="btn primary" type="submit">' + icon('check') + '<span id="t-save">' + (ed ? L('Simpan perubahan', 'Save changes') : L('Simpan', 'Save')) + '</span></button>';
    openSheet({ title: o.title || (ed ? L('Ubah transaksi', 'Edit transaction') : L('Catat transaksi', 'New transaction')), head: head, body: body, foot: foot, cls: 'tx-sheet', submit: submitTx, ok: false, // one save button: "Simpan" under the keypad
      ctx: { ed: ed, base: base, locked: locked, after: o.after, expr: o.expr || (base.amount ? String(base.amount) : ''), cap: o.cap || null, onClose: o.onClose, title: o.title || '',
        suggested: !ed && !o.expr && !!base.amount } });
    updateAmt(); saveLabel();
  }
  // "Simpan · BCA": the wallet is named on the button, because its row can be scrolled out of sight
  function saveLabel() {
    var el = document.getElementById('t-save'), f = sheet.querySelector('form'); if (!el || !f || !ctx || ctx.ed) return;
    var a = radioVal(f, 'wallet'), type = ctx.locked ? ctx.base.type : radioVal(f, 'type'), b = type === 'transfer' ? radioVal(f, 'toWallet') : '';
    el.textContent = L('Simpan', 'Save') + (a ? ' · ' + D.wname(a) + (b ? ' → ' + D.wname(b) : '') : '');
  }

  // ---- a half-filled new entry is offered back once: when the form is closed, or at the next start if the app went away while
  // the form was open. What is stored is only ever the form that is open now, so an emptied or closed form leaves nothing behind.
  // (It used to stay for a day: one stray key, and every start, also after an update, said there was an unfinished entry.)
  function readDraft() {
    var f = sheet.querySelector('form'), c = ctx;
    if (!c || c.expr == null || c.ed || c.cap || c.done || !f || !f.elements.note) return null;
    var note = f.elements.note.value.trim(), base = c.base || {};
    if (!(c.expr && !c.suggested) && note === (base.note || '')) return null;
    var type = c.locked ? base.type : (radioVal(f, 'type') || 'out'), p = {};
    for (var k in base) p[k] = base[k];
    p.type = type; p.note = note; p.date = f.elements.date.value; p.wallet = radioVal(f, 'wallet'); p.toWallet = radioVal(f, 'toWallet');
    p.fee = C.parseAmount(f.elements.fee.value); if (type !== 'transfer' && !c.locked) p.category = radioVal(f, 'cat-' + type);
    return { at: Date.now(), expr: c.expr, title: c.title, preset: p };
  }
  function keepDraft() { D.LS.set('form', readDraft()); }
  function offerDraft(d, msg) {
    D.LS.set('form', null);
    if (!d || !d.preset || Date.now() - d.at > 864e5 || !D.walletsList().length) return;
    toast(msg, { label: L('Lanjutkan', 'Continue'), fn: function () { openTx({ preset: d.preset, expr: d.expr, title: d.title }); keepDraft(); } });
  }
  function updateAmt() {
    var out = document.getElementById('t-amt'), ex = document.getElementById('t-expr');
    if (!out || !ctx || ctx.expr == null) return;
    var e = ctx.expr, v = C.evalExpr(e);
    out.textContent = isNaN(v) ? '—' : (v < 0 ? '-' : '') + C.num(v);
    out.classList.toggle('zero', !e);
    ex.textContent = C.hasOp(e) ? C.fmtExpr(e) + ' =' : '';
    fitBig();
  }
  function kpPress(k) {
    if (!ctx || ctx.expr == null) return;
    var e = ctx.expr, isOp = /[+−×÷]/;
    if (ctx.suggested && /^[1-9]$/.test(k)) e = ''; // typing over a suggested amount replaces it
    if (k === '⌫') e = e.slice(0, -1);
    else if (OPK[k]) { if (!e) return; e = isOp.test(e.slice(-1)) ? e.slice(0, -1) + k : e + k; }
    else {
      var cur = (e.match(/(\d*)$/) || ['', ''])[1];
      if (k === '000' && (!cur || cur === '0')) return;
      if (cur === '0') { e = e.slice(0, -1); cur = ''; }
      if ((cur + k).length > 12) return;
      e += k;
    }
    ctx.expr = e; ctx.suggested = false; keepDraft();
    var form = sheet.querySelector('form'); if (form) setErr(form, 't-amount', '');
    updateAmt();
  }
  function submitTx(form) {
    var c = ctx, base = c.base;
    var type = c.locked ? base.type : (radioVal(form, 'type') || 'out');
    var amount = C.evalExpr(c.expr), wallet = radioVal(form, 'wallet');
    var toWallet = type === 'transfer' ? radioVal(form, 'toWallet') : '';
    var category = type === 'transfer' || c.locked ? null : radioVal(form, 'cat-' + type);
    var date = form.elements.date.value, fee = type === 'transfer' ? C.parseAmount(form.elements.fee.value) : 0;
    clearErrs(form);
    var bad = false;
    if (isNaN(amount)) { setErr(form, 't-amount', L('Hitungannya gak valid.', 'That sum doesn’t work.')); bad = true; }
    else if (amount < 0) { setErr(form, 't-amount', L('Hasilnya minus. Cek lagi.', 'The result is below zero.')); bad = true; }
    else if (!(amount > 0)) { setErr(form, 't-amount', L('Isi jumlahnya pakai papan angka.', 'Enter the amount with the number pad.')); bad = true; }
    else if (amount > 1e12) { setErr(form, 't-amount', L('Jumlahnya kebesaran.', 'That amount is too large.')); bad = true; }
    if (!wallet) { setErr(form, 't-wallet', L('Pilih wallet-nya.', 'Pick a wallet.')); bad = true; }
    if (type === 'transfer') {
      if (!toWallet) { setErr(form, 't-to', L('Pilih wallet tujuannya.', 'Pick where it goes.')); bad = true; }
      else if (toWallet === wallet) { setErr(form, 't-to', L('Wallet asal dan tujuan harus beda.', 'From and to must differ.')); bad = true; }
    }
    if (type !== 'transfer' && !c.locked && !category) { setErr(form, 't-cat', L('Pilih kategorinya.', 'Pick a category.')); bad = true; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { setErr(form, 't-date', L('Isi tanggalnya.', 'Enter the date.')); bad = true; }
    else if (date > D.today()) { setErr(form, 't-date', L('Tanggal gak boleh lewat dari hari ini.', 'The date can’t be in the future.')); bad = true; }
    if (bad) { firstErr(form); return; }
    var note = form.elements.note.value.trim().slice(0, 120);
    var tx = { date: date, type: type, amount: amount, wallet: wallet, toWallet: type === 'transfer' ? toWallet : null, category: category || null, fee: fee || 0, note: note,
      debt: base.debt || null, debtRole: base.debtRole || null, recurring: base.recurring || null, adjust: !!base.adjust,
      createdAt: c.ed ? (c.ed.createdAt || Date.now()) : Date.now(), deleted: false };
    if (base.period) tx.period = base.period; // which due date of a bill this payment settles
    if (base.auto || (c.cap && c.cap.id)) tx.auto = base.auto || c.cap.id;
    D.LS.set('lastWallet', wallet);
    // learn: an auto-captured merchant remembers the category he picked
    if (tx.auto && category && type !== 'transfer') learnRule(note || (c.cap && c.cap.merchant), category);
    var after = c.after, cap = c.cap;
    c.onClose = null; c.done = true; D.LS.set('form', null);
    closeSheet();
    if (c.ed) {
      // an edit can be undone like a new or deleted transaction: put the old version back
      var prev = {}; for (var k in c.ed) if (k !== 'id' && k !== 'ym') prev[k] = c.ed[k]; // id and ym are added by C.flatten, not stored
      D.saveTx(c.ed.id, tx);
      toast(L('Perubahan disimpan.', 'Changes saved.'), { label: L('Batalkan', 'Undo'), fn: function () { D.saveTx(c.ed.id, prev); } });
      return;
    }
    var id = cap ? 'a' + cap.id : C.uid();
    recordNew(id, tx, after);
    if (cap) resolveCap(cap.id, 'approved', id, tx);
  }
  function learnRule(merchant, category) {
    var m = String(merchant || '').trim().toLowerCase();
    if (m.length < 3) return;
    var rules = (D.autoCfg().rules || []).filter(function (r) { return r.m !== m; });
    rules.unshift({ m: m, c: category });
    D.saveAuto({ rules: rules.slice(0, 200) });
  }
  function recordNew(id, tx, after, label) {
    S.flashId = id;
    // the card he just used comes to the front, so Dompet shows the entry he just made
    if (tx.wallet !== S.wsel && !(tx.toWallet && tx.toWallet === S.wsel)) { S.wsel = tx.wallet; D.LS.set('wsel', S.wsel); }
    D.saveTx(id, tx);
    if (after) after(id, tx);
    toast((label || L('Tersimpan · ', 'Saved · ')) + (tx.date === D.today() ? '' : D.dayHead(tx.date) + ' · ') + D.wname(tx.wallet) + ' ' + (tx.type === 'in' ? '+' : tx.type === 'out' ? '-' : '') + D.M(tx.amount) + budgetNote(tx), { label: L('Batalkan', 'Undo'), fn: function () { D.patchTx(id, { deleted: true }); if (after && after.undo) after.undo(); } });
    return id;
  }
  function budgetNote(tx) {
    if (tx.type !== 'out' || tx.adjust || tx.debt || !tx.category) return '';
    var lim = S.meta.budgets[tx.category]; if (!(lim > 0)) return '';
    var ym = C.ymOf(tx.date);
    var spent = C.summarize(S.flows, function (f) { return f.date.slice(0, 7) === ym && f.category === tx.category && f.type === 'out'; }).out;
    var name = D.catName(tx.category);
    if (spent > lim) return L('. ' + name + ' lewat budget.', '. ' + name + ' is over budget.');
    if (spent >= lim * 0.8) return L('. ' + name + ' sudah ' + Math.round(spent / lim * 100) + '% budget.', '. ' + name + ' at ' + Math.round(spent / lim * 100) + '% of budget.');
    return '';
  }

  // ================= wallet sheet =================
  function walletFields(w, isNew) {
    var color = w.color || D.nextWalletColor();
    return (isNew ? '<div class="field"><span class="lbl">' + L('Pilihan cepat', 'Quick picks') + '</span><div class="chips">' + D.SUGGEST.map(function (s, i) { return '<button type="button" class="btn sm soft" data-act="w-suggest" data-v="' + i + '">' + esc(s[0]) + '</button>'; }).join('') + '</div></div>' : '') +
      '<div class="field"><label for="w-name">' + L('Nama wallet', 'Wallet name') + '</label><input class="input" id="w-name" name="name" maxlength="30" autocomplete="off" value="' + esc(w.name || '') + '" placeholder="Cash, BCA, GoPay">' + D.errEl('w-name') + '</div>' +
      '<div class="field"><span class="lbl">' + L('Jenis', 'Type') + '</span><div class="chips">' + Object.keys(D.WK).map(function (k) { return '<label class="chip"><input type="radio" name="kind" value="' + k + '"' + ((w.kind || 'cash') === k ? ' checked' : '') + '><span>' + D.catIcon(D.WK[k][1], 'sm') + D.kindLabel(k) + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="field"><span class="lbl">' + L('Desain kartu', 'Card design') + '</span><div class="colorpick">' + D.WC.map(function (c) { return '<label><input type="radio" name="color" value="' + c[0] + '" aria-label="' + L(c[1], c[2]) + '"' + (color === c[0] ? ' checked' : '') + '><span class="face f-' + c[0] + '" style="position:relative">' + icon('check') + '</span></label>'; }).join('') + '</div></div>' +
      moneyField('w-initial', 'initial', L('Saldo awal', 'Starting balance'), w.initial, isNew ? L('Saldo yang ada sekarang. Boleh 0.', 'What it holds now. 0 is fine.') : L('Mengubah saldo awal ikut mengubah saldo sekarang.', 'This also changes the current balance.'));
  }
  function openWallet(id, focusAdjust) {
    var w = id ? S.meta.wallets[id] : null, body = walletFields(w || {}, !w);
    if (w) {
      body += '<div class="field" id="w-adjust" style="border-top:1px solid var(--line);padding-top:16px"><span class="lbl">' + L('Sesuaikan saldo', 'Fix the balance') + '</span><p class="hint">' + L('Di aplikasi: ', 'The app shows ') + '<b class="num">' + D.M(S.bal[id] || 0) + '</b>' + L('. Kalau beda dengan saldo asli, isi saldo aslinya.', '. If the real balance differs, enter it here.') + '</p>' +
        '<div class="row"><div class="money grow"><span>Rp</span><input id="w-real" inputmode="numeric" autocomplete="off" placeholder="' + L('Saldo asli', 'Real balance') + '" data-input="money"></div><button type="button" class="btn" data-act="w-adjust">' + L('Sesuaikan', 'Fix') + '</button></div>' + D.errEl('w-real') + '</div>' +
        '<div style="margin-top:18px"><button type="button" class="btn danger full" data-act="w-archive">' + (w.archived ? L('Pulihkan wallet', 'Restore wallet') : L('Arsipkan wallet', 'Archive wallet')) + '</button><p class="hint" style="margin-top:8px">' + (w.archived ? L('Saldonya dihitung lagi di total.', 'Its balance counts in the total again.') : L('Riwayatnya tetap ada', 'Its history stays') + (S.bal[id] ? L(', tapi saldo ', ', but its balance of ') + D.M(S.bal[id]) + L(' gak dihitung lagi di total.', ' no longer counts in the total.') : '.')) + '</p></div>';
    }
    openSheet({ title: w ? L('Ubah wallet', 'Edit wallet') : L('Wallet baru', 'New wallet'), body: body, submit: submitWallet, ctx: { id: id } });
    if (focusAdjust) setTimeout(function () { var el = document.getElementById('w-real'); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); } }, 320);
  }
  function submitWallet(form) {
    var id = ctx.id, name = form.elements.name.value.trim();
    clearErrs(form);
    if (!name) { setErr(form, 'w-name', L('Kasih nama dulu.', 'Give it a name.')); return; }
    if (D.walletsList().some(function (w) { return w.id !== id && w.name.toLowerCase() === name.toLowerCase(); })) { setErr(form, 'w-name', L('Nama ini sudah dipakai.', 'That name is taken.')); return; }
    var data = { name: name, kind: radioVal(form, 'kind') || 'cash', color: radioVal(form, 'color') || 'biru', initial: C.parseAmount(form.elements.initial.value) };
    closeSheet();
    if (!id) { data.order = Date.now(); data.createdAt = Date.now(); data.archived = false; var nid = 'w' + C.uid(); D.saveMeta('wallets', nid, data, true); S.wsel = nid; D.LS.set('wsel', nid); toast(L('Wallet ' + name + ' dibuat.', 'Wallet ' + name + ' created.')); }
    else { D.saveMeta('wallets', id, data); toast(L('Wallet disimpan.', 'Wallet saved.')); }
  }

  // ================= category sheet =================
  function openCat(id, type, inline) {
    var c = id ? S.meta.categories[id] : null;
    type = c ? c.type : (type || 'out');
    var ic = c ? c.icon : 'tag';
    var prev = inline ? { expr: ctx && ctx.expr, form: sheet.querySelector('form') ? new FormData(sheet.querySelector('form')) : null } : null;
    var body = (c ? '' : D.segHtml('ctype', [['out', L('Pengeluaran', 'Expense')], ['in', L('Pemasukan', 'Income')]], type, L('Jenis', 'Type'))) +
      '<div class="field"><label for="c-name">' + L('Nama kategori', 'Category name') + '</label><input class="input" id="c-name" name="name" maxlength="30" autocomplete="off" value="' + esc(c ? D.catName(id, c) : '') + '" placeholder="' + L('Misal: Catering', 'For example: Catering') + '"' + (c ? '' : ' data-autofocus') + '>' + D.errEl('c-name') + '</div>' +
      '<div class="field"><span class="lbl">' + L('Ikon', 'Icon') + '</span><div class="iconpick">' + D.CAT_ICONS.map(function (n) { return '<label><input type="radio" name="icon" value="' + n + '" aria-label="' + n + '"' + (ic === n ? ' checked' : '') + '><span>' + D.catIcon(n) + '</span></label>'; }).join('') + '</div></div>' +
      (c ? '<div style="margin-top:18px"><button type="button" class="btn danger full" data-act="c-archive">' + (c.archived ? L('Pulihkan kategori', 'Restore category') : L('Arsipkan kategori', 'Archive category')) + '</button></div>' : '');
    openSheet({ title: c ? L('Ubah kategori', 'Edit category') : L('Kategori baru', 'New category'), body: body, submit: submitCat, ctx: { id: id, type: type, back: prev && prev.form ? prev : null } });
  }
  function submitCat(form) {
    var id = ctx.id, type = id ? ctx.type : (radioVal(form, 'ctype') || ctx.type), name = form.elements.name.value.trim();
    clearErrs(form);
    if (!name) { setErr(form, 'c-name', L('Kasih nama dulu.', 'Give it a name.')); return; }
    if (D.catsList(type).some(function (c) { return c.id !== id && D.catName(c.id, c).toLowerCase() === name.toLowerCase(); })) { setErr(form, 'c-name', L('Nama ini sudah dipakai.', 'That name is taken.')); return; }
    var data = { icon: radioVal(form, 'icon') || 'tag' };
    if (!id || name !== D.catName(id)) data.name = name;
    var nid = id;
    if (!id) { data.type = type; data.order = Date.now(); data.archived = false; nid = 'c' + C.uid(); D.saveMeta('categories', nid, data, true); }
    else D.saveMeta('categories', id, data);
    ctx.newId = nid;
    closeSheet();
    toast(L('Kategori ' + name + ' disimpan.', 'Category ' + name + ' saved.'));
  }

  // ================= bills (recurring) =================
  function openRec(id) {
    var r = id ? S.meta.recurring[id] : null, ws = D.walletsList();
    if (!ws.length) { toast(L('Bikin wallet dulu.', 'Make a wallet first.')); return; }
    var type = r ? r.type : 'out', freq = r && r.freq === 'days' ? 'days' : 'monthly', wSel = r ? r.wallet : ws[0].id;
    var day = r && r.day ? r.day : +D.today().slice(8, 10), bc = r ? Math.max(0, D.BILL_HEX.indexOf(D.billColor({ id: id, bc: r.bc }))) : D.nextBillColor();
    var dayOpts = ''; for (var d = 1; d <= 31; d++) dayOpts += '<option value="' + d + '"' + (d === day ? ' selected' : '') + '>' + L('Tanggal ' + d, 'Day ' + d) + '</option>';
    var body = D.segHtml('rtype', [['out', L('Pengeluaran', 'Expense')], ['in', L('Pemasukan', 'Income')]], type, L('Jenis', 'Type'), 'r-type') +
      '<div class="field"><label for="r-note">' + L('Nama', 'Name') + '</label><input class="input" id="r-note" name="note" maxlength="60" autocomplete="off" value="' + esc(r ? r.note : '') + '" placeholder="Kost, Catering, Spotify"' + (r ? '' : ' data-autofocus') + '>' + D.errEl('r-note') + '</div>' +
      moneyField('r-amount', 'amount', L('Jumlah tiap kali bayar', 'Amount each time'), r && r.amount) +
      '<div class="field">' + rowLbl('Wallet', '', D.walletsList().length) + '<div class="chips scroll">' + D.walletsList(true).filter(function (w) { return !w.archived || (r && w.id === r.wallet); }).map(function (w) { return walletChip('wallet', w, wSel); }).join('') + '</div>' + D.errEl('r-wallet') + '</div>' +
      '<div class="field">' + rowLbl(L('Kategori', 'Category'), '', 9) + catChips('out', catsFor('out', r && r.category), r && r.category, type === 'out') + catChips('in', catsFor('in', r && r.category), r && r.category, type === 'in') + D.errEl('r-cat') + '</div>' +
      '<div class="field"><span class="lbl">' + L('Warna kartu', 'Card colour') + '</span><div class="colorpick">' + D.BILL_HEX.map(function (h, i) { return '<label><input type="radio" name="bc" value="' + i + '"' + (bc === i ? ' checked' : '') + ' aria-label="' + h + '"><span class="f-bill" style="--bc:' + h + '">' + icon('check') + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="field"><span class="lbl">' + L('Seberapa sering', 'How often') + '</span>' + D.segHtml('rfreq', [['monthly', L('Tiap bulan', 'Monthly')], ['days', L('Tiap beberapa hari', 'Every few days')]], freq, L('Seberapa sering', 'How often'), 'r-freq') + '</div>' +
      '<div class="field" id="r-monthly"' + (freq === 'monthly' ? '' : ' hidden') + '>' + D.selectHtml('r-day', L('Tiap tanggal', 'Day of month'), dayOpts, ' name="day"') + '</div>' +
      '<div id="r-days"' + (freq === 'days' ? '' : ' hidden') + '><div class="field"><label for="r-every">' + L('Tiap berapa hari', 'Every how many days') + '</label><input class="input" id="r-every" name="every" inputmode="numeric" maxlength="3" value="' + (r && r.every ? r.every : '') + '" placeholder="28">' + D.errEl('r-every') + '</div>' +
      '<div class="field"><label for="r-next">' + L('Jatuh tempo berikutnya', 'Next due date') + '</label><input type="date" class="input" id="r-next" name="next" value="' + (r ? C.billNext(r, id, S.txs, D.today()) : D.today()) + '">' + D.errEl('r-next') + '</div></div>' +
      (r ? '<label class="check"><input type="checkbox" name="active"' + (r.active !== false ? ' checked' : '') + '>' + L('Aktif', 'Active') + '</label>' : '');
    openSheet({ title: r ? L('Ubah tagihan', 'Edit bill') : L('Tagihan baru', 'New bill'), body: body, submit: submitRec, ctx: { id: id } });
  }
  function submitRec(form) {
    var id = ctx.id, r = id ? S.meta.recurring[id] : null;
    var type = radioVal(form, 'rtype') || 'out', freq = radioVal(form, 'rfreq') || 'monthly';
    var note = form.elements.note.value.trim(), amount = C.parseAmount(form.elements.amount.value), wallet = radioVal(form, 'wallet');
    var category = radioVal(form, 'cat-' + type), day = +form.elements.day.value, every = parseInt(form.elements.every.value, 10), next = form.elements.next.value;
    clearErrs(form);
    var bad = false;
    if (!note) { setErr(form, 'r-note', L('Kasih nama.', 'Give it a name.')); bad = true; }
    if (!(amount > 0)) { setErr(form, 'r-amount', L('Isi jumlahnya.', 'Enter the amount.')); bad = true; }
    if (!wallet) { setErr(form, 'r-wallet', L('Pilih wallet.', 'Pick a wallet.')); bad = true; }
    if (!category) { setErr(form, 'r-cat', L('Pilih kategori.', 'Pick a category.')); bad = true; }
    if (freq === 'days') {
      if (!(every >= 1 && every <= 365)) { setErr(form, 'r-every', L('Isi 1 sampai 365.', 'Enter 1 to 365.')); bad = true; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(next)) { setErr(form, 'r-next', L('Isi tanggalnya.', 'Enter the date.')); bad = true; }
    }
    if (bad) { firstErr(form); return; }
    var data = { type: type, note: note, amount: amount, wallet: wallet, category: category, freq: freq, bc: +radioVal(form, 'bc') || 0 };
    var days = freq === 'days', td = D.today(), nx = r ? C.billNext(r, id, S.txs, td) : '';
    if (days) { data.every = every; data.next = next; data.day = null; } else { data.day = day; data.every = null; data.next = null; }
    if (r) data.active = form.elements.active.checked;
    // where the schedule (re)starts. New, another frequency, or switched back on: from its next due date, so the months in
    // between never show up as unpaid. A new number of days or next date starts a new row of dates from there. A new day of
    // the month on a bill with nothing paid or late yet is as good as new. Payments keep their own due date either way.
    var wasDays = !!r && r.freq === 'days', back = !!r && r.active === false && data.active;
    if (days && back && next < td) next = td;
    var restart = !r || wasDays !== days || back || (days ? every !== r.every || next !== nx : day !== r.day && nx >= td && !S.txs.some(function (t) { return t.recurring === id; }));
    if (restart) { data.start = days ? next : C.recurringFirstYM(day, td); data.old = ''; }
    closeSheet();
    if (r) D.saveBill(id, data);
    else {
      id = 'r' + C.uid(); data.skips = []; data.active = true; data.createdAt = Date.now(); data.deleted = false;
      if (!days) data.lastDone = C.addMonths(data.start, -1);
      D.saveMeta('recurring', id, data, true);
    }
    var first = restart && !days && data.start > td.slice(0, 7) ? C.billNext(S.meta.recurring[id], id, S.txs, td) : '';
    toast(L('Tagihan ' + note + ' disimpan.', 'Bill ' + note + ' saved.') + (first ? L(' Mulai ', ' Starts ') + D.dm(first) + '.' : ''));
  }
  // skip one due date, or take the skip back; saveBill first, so an old bill already has its skips list
  function setSkip(id, due, on) {
    D.saveBill(id);
    var r = S.meta.recurring[id], key = C.billKey(r, due), list = (r.skips || []).filter(function (k) { return k !== key; });
    D.saveBill(id, { skips: on ? list.concat(key) : list });
  }
  // "Mark as paid": big amount (editable when this month differs) and the wallet it comes from
  function openPay(id, dueDate) {
    var r = S.meta.recurring[id]; if (!r) return;
    var due = dueDate || C.billNext(r, id, S.txs, D.today());
    var ws = D.walletsList(true).filter(function (w) { return !w.archived || w.id === r.wallet; });
    var body = '<div class="amt-view"><div class="amt-sub">' + esc(r.note) + '</div><div class="muted" style="font-size:14px">' + C.dayLabel(due) + '</div>' +
      '<div class="amt-big" style="margin-top:12px"><span class="rp">Rp</span><input id="p-amt" name="amount" inputmode="numeric" autocomplete="off" value="' + C.num(r.amount) + '" data-input="money"' + (S.hide ? ' class="mask"' : '') + ' style="width:' + Math.max(4, C.num(r.amount).length + 1) + 'ch;border:0;background:none;font:inherit;letter-spacing:inherit;text-align:left;outline:none;color:inherit" aria-label="' + L('Jumlah', 'Amount') + '"></div>' +
      '<div class="amt-hint">' + L('Ubah kalau jumlah bulan ini beda', 'Edit if this month’s amount differs') + '</div>' + D.errEl('p-amt') + '</div>' +
      '<div class="field">' + rowLbl(L('Dibayar dari', 'Paid from'), '', D.walletsList().length) + '<div class="chips scroll">' + ws.map(function (w) { return walletChip('wallet', w, r.wallet); }).join('') + '</div>' + D.errEl('p-wallet') + '</div>' +
      '<div class="field"><label for="p-date">' + L('Tanggal bayar', 'Paid on') + '</label><input type="date" class="input" id="p-date" name="date" max="' + D.today() + '" value="' + D.today() + '"></div>';
    openSheet({ title: L('Tandai lunas', 'Mark as paid'), body: body, submit: submitPay, ctx: { id: id, due: due }, cls: 'pay' });
    fitBig();
  }
  function submitPay(form) {
    var id = ctx.id, due = ctx.due, r = S.meta.recurring[id];
    var amount = C.parseAmount(form.elements.amount.value), wallet = radioVal(form, 'wallet'), date = form.elements.date.value || D.today();
    clearErrs(form);
    if (!(amount > 0)) { setErr(form, 'p-amt', L('Isi jumlahnya.', 'Enter the amount.')); return; }
    if (!wallet) { setErr(form, 'p-wallet', L('Pilih wallet.', 'Pick a wallet.')); return; }
    var after = function () { D.saveBill(id); };
    after.undo = after;
    closeSheet();
    D.saveBill(id); // stores an old bill in the new form before the payment is added
    recordNew(C.uid(), { date: date > D.today() ? D.today() : date, type: r.type, amount: amount, wallet: wallet, toWallet: null, category: r.category, fee: 0, note: r.note, debt: null, debtRole: null, recurring: id, period: due, adjust: false, createdAt: Date.now(), deleted: false }, after, r.note + L(' lunas · ', ' paid · '));
  }

  // ================= goals, debts, budget =================
  function openGoal(id) {
    var g = id ? S.meta.goals[id] : null, ws = D.walletsList(true).filter(function (w) { return !w.archived || (g && w.id === g.wallet); });
    var body = '<div class="field"><label for="g-name">' + L('Nama target', 'Goal name') + '</label><input class="input" id="g-name" name="name" maxlength="40" autocomplete="off" value="' + esc(g ? g.name : '') + '"' + (g ? '' : ' data-autofocus') + '>' + D.errEl('g-name') + '</div>' +
      moneyField('g-target', 'target', L('Jumlah target', 'Target amount'), g && g.target) +
      '<div class="field"><label for="g-wallet">' + L('Wallet tabungannya', 'Savings wallet') + '</label>' + D.selectHtml('g-wallet', 'Wallet', (g ? '' : '<option value="__new">' + L('Bikin wallet baru dengan nama ini', 'New wallet with this name') + '</option>') + ws.map(function (w) { return '<option value="' + esc(w.id) + '"' + (g && g.wallet === w.id ? ' selected' : '') + '>' + esc(w.name) + (w.archived ? L(' (diarsipkan)', ' (archived)') : '') + '</option>'; }).join(''), ' name="wallet"') + '<p class="hint">' + L('Progres = saldo wallet ini.', 'Progress = this wallet’s balance.') + '</p></div>' +
      '<div class="field"><label for="g-deadline">' + L('Tenggat', 'Deadline') + D.optional() + '</label><input type="date" id="g-deadline" name="deadline" class="input" min="' + D.today() + '" value="' + (g && g.deadline ? g.deadline : '') + '"></div>' +
      (g ? '<div style="margin-top:18px"><button type="button" class="btn danger full" data-act="goal-del">' + L('Hapus target', 'Delete goal') + '</button></div>' : '');
    openSheet({ title: g ? L('Ubah target', 'Edit goal') : L('Target baru', 'New goal'), body: body, submit: submitGoal, ctx: { id: id } });
  }
  function submitGoal(form) {
    var id = ctx.id, name = form.elements.name.value.trim(), target = C.parseAmount(form.elements.target.value), wallet = form.elements.wallet.value, deadline = form.elements.deadline.value || null;
    clearErrs(form);
    if (!name) { setErr(form, 'g-name', L('Kasih nama.', 'Give it a name.')); return; }
    if (!(target > 0)) { setErr(form, 'g-target', L('Isi targetnya.', 'Enter the target.')); return; }
    if (wallet === '__new') { wallet = 'w' + C.uid(); D.saveMeta('wallets', wallet, { name: name, kind: 'tabungan', color: 'grafit', initial: 0, order: Date.now(), createdAt: Date.now(), archived: false }, true); }
    var data = { name: name, target: target, wallet: wallet, deadline: deadline };
    closeSheet();
    if (id) D.saveMeta('goals', id, data); else { data.createdAt = Date.now(); data.deleted = false; D.saveMeta('goals', 'g' + C.uid(), data, true); }
    toast(L('Target disimpan.', 'Goal saved.'));
  }
  function openDebt(id) {
    var d = id ? S.meta.debts[id] : null, dir = d ? d.direction : S.debtTab;
    var body = D.segHtml('ddir', [['lent', L('Dia utang ke aku', 'They owe me')], ['borrowed', L('Aku utang ke dia', 'I owe them')]], dir, L('Arah', 'Direction')) +
      '<div class="field"><label for="d-person">' + L('Nama orangnya', 'Their name') + '</label><input class="input" id="d-person" name="person" maxlength="40" autocomplete="off" value="' + esc(d ? d.person : '') + '"' + (d ? '' : ' data-autofocus') + '>' + D.errEl('d-person') + '</div>' +
      moneyField('d-amount', 'amount', L('Jumlah', 'Amount'), d && d.amount) +
      '<div class="field"><label for="d-date">' + L('Tanggal', 'Date') + '</label><input type="date" id="d-date" name="date" class="input" max="' + D.today() + '" value="' + (d ? d.date : D.today()) + '"></div>' +
      '<div class="field"><label for="d-due">' + L('Jatuh tempo', 'Due date') + D.optional() + '</label><input type="date" id="d-due" name="due" class="input" value="' + (d && d.due ? d.due : '') + '"></div>' +
      '<div class="field"><label for="d-note">' + L('Keterangan', 'Note') + D.optional() + '</label><input class="input" id="d-note" name="note" maxlength="120" value="' + esc(d ? d.note || '' : '') + '"></div>' +
      (d ? '' : '<div class="field"><label for="d-wallet">' + L('Catat uangnya di wallet', 'Record the money in') + '</label>' + D.selectHtml('d-wallet', 'Wallet', '<option value="">' + L('Jangan dicatat (utang lama)', 'Don’t record it (old debt)') + '</option>' + D.walletsList().map(function (w, i) { return '<option value="' + esc(w.id) + '"' + (i === 0 ? ' selected' : '') + '>' + esc(w.name) + '</option>'; }).join(''), ' name="wallet"') + '</div>');
    openSheet({ title: d ? L('Ubah utang-piutang', 'Edit debt') : L('Utang-piutang baru', 'New debt'), body: body, submit: submitDebt, ctx: { id: id } });
  }
  function submitDebt(form) {
    var id = ctx.id, dir = radioVal(form, 'ddir') || 'lent', person = form.elements.person.value.trim(), amount = C.parseAmount(form.elements.amount.value), date = form.elements.date.value;
    clearErrs(form);
    if (!person) { setErr(form, 'd-person', L('Isi namanya.', 'Enter their name.')); return; }
    if (!(amount > 0)) { setErr(form, 'd-amount', L('Isi jumlahnya.', 'Enter the amount.')); return; }
    var data = { person: person, direction: dir, amount: amount, date: date || D.today(), due: form.elements.due.value || null, note: form.elements.note.value.trim() };
    var wallet = form.elements.wallet ? form.elements.wallet.value : '';
    closeSheet();
    if (id) {
      // the money moved with the debt, so its transactions follow the edit: the opening one takes the new amount and
      // date, and a flipped direction turns every movement around
      var was = S.meta.debts[id], old = {}, flip = was.direction !== dir;
      S.txs.filter(function (t) { return t.debt === id; }).forEach(function (t) {
        var p = null;
        if (t.debtRole === 'start') p = { type: dir === 'lent' ? 'out' : 'in', amount: amount, date: data.date, note: data.note };
        else if (flip) p = { type: dir === 'lent' ? 'in' : 'out' };
        if (!p) return;
        old[t.id] = {}; for (var k in p) old[t.id][k] = t[k];
        D.patchTx(t.id, p);
      });
      D.saveMeta('debts', id, data); S.debtTab = dir; D.render();
      toast(L('Perubahan disimpan.', 'Changes saved.'), { label: L('Batalkan', 'Undo'), fn: function () { S.debtTab = was.direction; for (var t in old) D.patchTx(t, old[t]); D.saveMeta('debts', id, was); } });
      return;
    }
    var did = 'd' + C.uid(); data.createdAt = Date.now(); data.deleted = false;
    D.saveMeta('debts', did, data, true);
    if (wallet) D.saveTx(C.uid(), { date: data.date, type: dir === 'lent' ? 'out' : 'in', amount: amount, wallet: wallet, toWallet: null, category: null, fee: 0, note: data.note, debt: did, debtRole: 'start', recurring: null, adjust: false, createdAt: Date.now(), deleted: false });
    S.debtTab = dir;
    toast(L('Dicatat.', 'Recorded.'));
  }
  function openDebtDetail(id) {
    var d = S.meta.debts[id]; if (!d) return;
    var st = C.debtState(d, id, S.txs), lent = d.direction === 'lent', pp = Math.round(st.paid / d.amount * 100);
    var body = '<div class="amt-view"><div class="amt-sub">' + (lent ? L(esc(d.person) + ' utang ke kamu', esc(d.person) + ' owes you') : L('Kamu utang ke ' + esc(d.person), 'You owe ' + esc(d.person))) + '</div><div class="amt-big">' + (st.settled ? L('Lunas', 'Settled') : S.hide ? '<span>' + D.M(st.left) + '</span>' : '<span class="rp">Rp</span><span>' + C.num(st.left) + '</span>') + '</div><div class="amt-hint">' + L('dari ', 'of ') + D.M(d.amount) + (st.over ? L(' · lebih bayar ', ' · overpaid by ') + D.M(st.over) : ' · ' + pp + '%') + '</div></div>' +
      '<div class="bar goal"><i style="width:' + Math.min(100, pp) + '%"></i></div>' + (d.note ? '<p class="ink2">' + esc(d.note) + '</p>' : '') +
      (st.pays.length ? '<div class="rows" style="box-shadow:none;border:1px solid var(--line)">' + st.pays.map(D.txRow).join('') + '</div>' : '<p class="hint">' + L('Belum ada pembayaran.', 'No payments yet.') + '</p>') +
      '<div class="row" style="margin-top:16px"><button type="button" class="btn soft grow" data-act="debt-edit" data-id="' + esc(id) + '">' + L('Ubah', 'Edit') + '</button><button type="button" class="btn danger grow" data-act="debt-del" data-id="' + esc(id) + '">' + L('Hapus', 'Delete') + '</button></div>';
    var foot = st.settled ? '' : '<button type="button" class="btn primary" data-act="debt-pay" data-id="' + esc(id) + '">' + icon('plus') + (lent ? L('Catat pembayaran dari ' + esc(d.person), 'Record a payment from ' + esc(d.person)) : L('Catat pembayaran ke ' + esc(d.person), 'Record a payment to ' + esc(d.person))) + '</button>';
    openSheet({ title: d.person, body: body, foot: foot, ctx: { id: id } });
    fitBig();
  }
  function openBudget(id) {
    var c = D.cat(id), lim = S.meta.budgets[id];
    var body = '<div class="row"><span class="tile" style="--c:' + D.cvar(0) + '">' + D.catIcon(c.icon) + '</span><b style="font-size:19px">' + esc(D.catName(id, c)) + '</b></div>' + moneyField('b-limit', 'limit', L('Batas per bulan', 'Monthly limit'), lim, L('Kosongkan untuk menghapus budget.', 'Leave empty to remove the budget.'));
    openSheet({ title: 'Budget', body: body, submit: function (form) {
      var v = C.parseAmount(form.elements.limit.value);
      closeSheet();
      var b = JSON.parse(JSON.stringify(S.meta.budgets || {}));
      if (v > 0) b[id] = v; else delete b[id];
      store.putMeta('budgets', b);
      toast(v > 0 ? L('Budget disimpan.', 'Budget saved.') : L('Budget dihapus.', 'Budget removed.'));
    }, ctx: { id: id } });
  }

  // ================= small pickers =================
  function openPeriod(kind) {
    var first = S.txs.length ? S.txs[S.txs.length - 1].date.slice(0, 7) : D.thisYM(), cur = kind === 'bills' ? S.bills.ym : S.hist.ym, list = [];
    var end = kind === 'bills' ? C.addMonths(D.thisYM(), 3) : D.thisYM();
    for (var m = end; m >= first && list.length < 600; m = C.addMonths(m, -1)) list.push(m);
    if (list.indexOf(cur) < 0) list.push(cur);
    var body = (kind === 'hist' ? D.segHtml('pkind', [['out', L('Pengeluaran', 'Spending')], ['in', L('Pemasukan', 'Income')]], S.hist.kind, L('Jenis', 'Type'), 'pkind') : '') +
      '<div class="rows" style="margin-top:14px;box-shadow:none;border:1px solid var(--line)">' + list.map(function (m) { return '<button type="button" class="li" data-act="pick-month" data-v="' + m + '" data-k="' + kind + '"' + (m === cur ? ' aria-current="true" style="font-weight:700"' : '') + '><span class="grow">' + C.monthLabel(m) + '</span>' + (m === cur ? icon('check') : '') + '</button>'; }).join('') + '</div>';
    openSheet({ title: L('Pilih bulan', 'Pick a month'), body: body });
  }
  function openFilter() {
    var h = S.hist;
    var body = '<div class="field"><label for="f-q">' + L('Cari', 'Search') + '</label><input class="input" id="f-q" name="q" type="search" value="' + esc(h.q) + '" placeholder="' + L('Merchant, catatan…', 'Merchant, note…') + '" autocomplete="off"></div>' +
      '<div class="field"><span class="lbl">Wallet</span><div class="chips"><label class="chip"><input type="radio" name="wallet" value=""' + (!h.wallet ? ' checked' : '') + '><span class="noic">' + L('Semua', 'All') + '</span></label>' + D.walletsList(true).map(function (w) { return '<label class="chip"><input type="radio" name="wallet" value="' + esc(w.id) + '"' + (h.wallet === w.id ? ' checked' : '') + '><span class="noic">' + esc(w.name) + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="field"><label for="f-cat">' + L('Kategori', 'Category') + '</label>' + D.selectHtml('f-cat', L('Kategori', 'Category'), D.opt('', L('Semua kategori', 'All categories'), h.cat) + [['out', L('Keluar', 'Spending')], ['in', L('Masuk', 'Income')]].map(function (g) { return '<optgroup label="' + g[1] + '">' + D.catsList(g[0], true).map(function (c) { return D.opt(c.id, D.catName(c.id, c), h.cat); }).join('') + '</optgroup>'; }).join('') + D.opt('_transfer', 'Transfer', h.cat), ' name="cat"') + '</div>';
    openSheet({ title: L('Filter', 'Filter'), body: body, foot: '<button type="button" class="btn soft full" data-act="hreset">' + L('Hapus semua filter', 'Clear all filters') + '</button>', submit: function (form) {
      h.q = form.elements.q.value.trim(); h.wallet = radioVal(form, 'wallet'); h.cat = form.elements.cat.value; h.limit = 120;
      closeSheet(); D.render();
    } });
  }
  function openFavs() {
    var favs = C.favorites(S.txs, D.today(), 8).filter(function (f) { var w = S.meta.wallets[f.wallet], c = S.meta.categories[f.category]; return w && !w.archived && c && !c.archived; });
    var body = favs.length ? '<p class="hint">' + L('Tap sekali untuk mencatat hari ini.', 'One tap records it for today.') + '</p><div class="rows" style="margin-top:10px;box-shadow:none;border:1px solid var(--line)">' + favs.map(function (f, i) {
      var c = D.cat(f.category);
      return '<button type="button" class="li" data-act="fav-save" data-v="' + i + '"><span class="tile" style="--c:' + D.cvar(0) + '">' + D.catIcon(c.icon) + '</span><div class="grow"><div class="li-t">' + esc(f.note || D.catName(f.category)) + '</div><div class="li-s">' + esc(D.wname(f.wallet)) + ' · ' + L(f.count + '× dalam 90 hari', f.count + '× in 90 days') + '</div></div><span class="num ' + (f.type === 'out' ? 'out-t' : 'in-t') + '" style="font-weight:600">' + (f.type === 'out' ? '-' : '+') + D.M(f.amount) + '</span></button>';
    }).join('') + '</div>' : '<p class="hint">' + L('Belum ada. Transaksi yang kamu catat 2× atau lebih dengan jumlah sama muncul di sini.', 'Nothing yet. Anything you record twice with the same amount shows up here.') + '</p>';
    openSheet({ title: L('Sering dicatat', 'Frequent'), body: body, ctx: { favs: favs } });
  }

  // ================= deleted entries =================
  // a deleted transaction is only marked, and its row's write time (u) is when that happened
  function trashed() {
    var since = Date.now() - 30 * 864e5, out = [];
    for (var id in store.tx) { var r = store.tx[id]; if (r && r.data && r.data.deleted && r.data.amount > 0 && r.u >= since) out.push({ id: id, u: r.u, t: r.data }); }
    return out.sort(function (a, b) { return b.u - a.u; }).slice(0, 100);
  }
  function openTrash() {
    var list = trashed();
    var body = list.length ? '<p class="hint">' + L('Transaksi yang dihapus 30 hari terakhir.', 'Transactions deleted in the last 30 days.') + '</p><div class="rows" style="margin-top:10px;box-shadow:none;border:1px solid var(--line)">' + list.map(function (x) {
      var m = D.txMeta(x.t);
      return '<div class="li"><div class="grow"><div class="li-t">' + esc(m.title) + '</div><div class="li-s">' + m.amt + ' · ' + D.dayHead(x.t.date) + ' · ' + esc(m.sub) + '</div></div><button type="button" class="btn sm" data-act="untrash" data-id="' + esc(x.id) + '">' + L('Kembalikan', 'Restore') + '</button></div>';
    }).join('') + '</div>' : '<p class="hint">' + L('Gak ada transaksi yang dihapus 30 hari terakhir.', 'Nothing was deleted in the last 30 days.') + '</p>';
    openSheet({ title: L('Baru dihapus', 'Recently deleted'), body: body });
  }
  // delete / bring back one transaction together with what hangs on it: its bill's paid mark and its notification
  function dropTx(id) {
    var t = store.getTx(id); if (!t) return;
    if (t.recurring) D.saveBill(t.recurring); // match an old payment to its month while it still exists
    D.patchTx(id, { deleted: true });
    if (t.recurring) D.saveBill(t.recurring);
    if (t.auto && capById(t.auto)) resolveCap(t.auto, 'rejected');
  }
  function bringBack(id) {
    var t = store.getTx(id); if (!t) return;
    D.patchTx(id, { deleted: false });
    if (t.recurring) D.saveBill(t.recurring);
    if (t.auto && capById(t.auto)) resolveCap(t.auto, 'approved', id, store.getTx(id));
    // a transaction of a deleted debt brings the debt back, with everything that was deleted along with it
    var d = t.debt && S.meta.debts[t.debt];
    if (d && d.deleted) { D.saveMeta('debts', t.debt, { deleted: false }); (d.with || []).forEach(function (x) { if (x !== id) D.patchTx(x, { deleted: false }); }); }
  }

  // ================= files =================
  function saveFile(name, text, mime) {
    var P = D.Plugins;
    if (D.NATIVE && P.Filesystem && P.Share) {
      return P.Filesystem.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' }).then(function (r) {
        return P.Share.share({ title: name, url: r.uri, dialogTitle: L('Simpan atau kirim file', 'Save or send the file') });
      }).then(function () { return true; }, function (e) { if (e && /cancel/i.test(String(e.message || e))) return false; throw e; });
    }
    var blob = new Blob([text], { type: mime }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    return Promise.resolve(true);
  }
  function doBackup() {
    var b = store.backup(), name = 'dompet-bryan-backup-' + D.today() + '.json';
    saveFile(name, JSON.stringify(b), 'application/json').then(function (ok) {
      if (ok) { D.saveSettings({ lastBackup: D.today() }); toast(L('File backup siap.', 'Backup file ready.')); }
    }, function () { toast(L('File backup gagal dibuat.', 'Couldn’t make the backup file.'), null, 'error'); });
  }
  function doExport() {
    var rows = C.exportRows(S.txs, S.meta.wallets, S.meta.categories, S.meta.debts, function (id) { return D.catName(id); });
    if (!rows.length) { toast(L('Belum ada transaksi.', 'No transactions yet.')); return; }
    saveFile('dompet-bryan-' + D.today() + '.csv', C.toCSV(rows), 'text/csv').then(function (ok) { if (ok) toast(L('CSV siap.', 'CSV ready.')); }, function () { toast(L('Export gagal.', 'Export failed.'), null, 'error'); });
  }
  function doRestore(file) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var r = C.readBackup(String(fr.result || ''));
      if (r.error) { toast(r.error, null, 'error'); return; }
      var s = r.summary;
      openSheet({ title: L('Pulihkan data?', 'Restore data?'), body: '<p>' + L('File ini berisi <b>' + s.wallets + ' wallet</b> dan <b>' + s.tx + ' transaksi</b>', 'This file has <b>' + s.wallets + ' wallets</b> and <b>' + s.tx + ' transactions</b>') + (s.from ? ' (' + C.monthLabel(s.from) + ' – ' + C.monthLabel(s.to) + ')' : '') + '.</p><p class="ink2">' + (store.canSync() ? L('Semua data di HP ini diganti dengan isi file, lalu dikirim ke cloud.', 'Everything on this phone is replaced by the file, then sent to the cloud.') : L('Semua data di HP ini diganti dengan isi file.', 'Everything on this phone is replaced by the file.')) + '</p>',
        foot: '<button type="button" class="btn primary" data-act="restore-go">' + L('Ganti dengan isi file', 'Replace with the file') + '</button>', ctx: { data: r.data } });
    };
    // a picker that hands back a file the WebView can't open must say so, not fail silently
    fr.onerror = function () { console.error('restore: FileReader failed', fr.error && fr.error.name, file.name, file.type, file.size); toast(L('File gak bisa dibuka (' + ((fr.error && fr.error.name) || 'error') + '). Coba pilih lewat folder Download.', 'Couldn’t open the file. Try picking it from Downloads.'), null, 'error'); };
    try { fr.readAsText(file); } catch (e) { fr.onerror(); }
  }

  // ================= auto-capture wiring =================
  var cfgTimer = null;
  function pushConfig() {
    clearTimeout(cfgTimer);
    cfgTimer = setTimeout(function () {
      var apps = {}, wallets = {};
      D.SOURCES.forEach(function (s) {
        var on = D.srcOn(s[0]);
        s[2].forEach(function (p) { apps[p] = { on: on, source: s[0] }; });
        var w = D.srcWallet(s[0]); if (w) wallets[s[0]] = w;
      });
      var extra = D.autoCfg().extraApps || {};
      for (var p in extra) if (!apps[p]) apps[p] = { on: !!extra[p], source: 'other' }; // an app with its own switch keeps its own source
      var ow = D.srcWallet('other'); if (ow) wallets.other = ow;
      if (wallets.bca && !wallets.sms) wallets.sms = wallets.bca;
      var walletNames = {}; D.walletsList(true).forEach(function (w) { walletNames[w.id] = w.name; });
      var catNames = {}, catIcons = {}; Object.keys(S.meta.categories).forEach(function (id) { catNames[id] = D.catName(id); catIcons[id] = S.meta.categories[id].icon || ''; });
      var config = { enabled: true, apps: apps, wallets: wallets, rules: (D.autoCfg().rules || []).filter(function (r) { return S.meta.categories[r.c]; }), known: C.knownConfig(S.meta.categories),
        defaultOut: S.meta.categories['lainnya-out'] ? 'lainnya-out' : '', defaultIn: S.meta.categories['lainnya-in'] ? 'lainnya-in' : '', walletNames: walletNames, catNames: catNames, catIcons: catIcons, supabase: store.cfg };
      PC.setConfig({ config: config }).catch(function () { /* plugin missing in an old build */ });
    }, 300);
  }
  function refreshCaps() {
    return Promise.all([PC.getCaptures({}).catch(function () { return { captures: [] }; }), PC.getStatus().catch(function () { return {}; })]).then(function (res) {
      S.caps = (res[0] && res[0].captures) || []; S.capStatus = res[1] || {};
      // approvals made from the notification while the app was closed
      var added = 0;
      S.caps.forEach(function (c) {
        if (c.status === 'approved' && c.txId && c.tx && !store.hasTx(c.txId)) { store.putTx(c.txId, c.tx); added++; }
      });
      if (added) toast(L(added + ' transaksi otomatis masuk.', added + ' auto-captured transactions added.'));
      D.render();
    });
  }
  function resolveCap(id, status, txId, tx) {
    S.caps.forEach(function (c) { if (c.id === id) { c.status = status; c.txId = txId || null; c.tx = tx || null; } });
    return PC.resolve({ id: id, status: status, txId: txId || undefined, tx: tx || undefined }).catch(function () {}).then(function () { D.render(); });
  }
  // the list moves up after an answer, so the second tap of a double tap would land on the next payment
  var capAt = 0;
  function capTap() { var now = Date.now(); if (Math.abs(now - capAt) < 600) return false; capAt = now; return true; }
  function capById(id) { for (var i = 0; i < S.caps.length; i++) if (S.caps[i].id === id) return S.caps[i]; return null; }
  function capApprove(id) {
    var c = capById(id); if (!c) return;
    if (!D.capReady(c)) { capFill(id); return; }
    var tx = D.capTx(c), txId = 'a' + c.id;
    S.flashId = txId;
    store.putTx(txId, tx);
    resolveCap(id, 'approved', txId, tx);
    toast(L('Disetujui · ', 'Approved · ') + D.wname(tx.wallet) + ' ' + (tx.type === 'in' ? '+' : '-') + D.M(tx.amount), { label: L('Batalkan', 'Undo'), fn: function () { D.patchTx(txId, { deleted: true }); resolveCap(id, 'pending'); } });
  }
  function capFill(id) {
    var c = capById(id); if (!c) return;
    var t = D.capTx(c);
    var preset = { type: t.type, amount: c.amount, wallet: t.wallet, toWallet: t.toWallet, category: t.category, note: t.note, date: t.date };
    if (c.status === 'pending') resolveCap(id, 'manual');
    openTx({ preset: preset, cap: c, title: L('Isi sendiri', 'Fill in') });
  }
  function onLaunchCapture(id) {
    if (!id) return;
    refreshCaps().then(function () { if (capById(id)) capFill(id); });
  }

  // ================= events =================
  // a wallet's own history opens clean: an old search or category would hide its transactions
  function walletHist(id) { var h = S.hist; h.wallet = id; h.cat = ''; h.day = ''; h.q = ''; h.limit = 120; h.ym = D.thisYM(); D.go('hist'); }
  var ACT = {
    'sheet-close': closeSheet,
    'toast-act': function () { var a = toast.action; document.getElementById('toast').innerHTML = ''; if (a) a.fn(); },
    menu: function (el) { S.menu = S.menu === el.dataset.v ? null : el.dataset.v; D.renderDock(); },
    switch: function () { S.menu = 'main'; D.renderDock(); },
    back: function () { D.go('wallet'); },
    go: function (el) { D.go(el.dataset.v); },
    add: function (el) { S.menu = null; D.render(); openTx({ type: el.dataset.type, date: el.dataset.date, wallet: el.dataset.wallet }); },
    hide: function () { S.hide = !S.hide; D.LS.set('hide', S.hide); D.render(); },
    sum: function () { S.sumOpen = !S.sumOpen; D.render(); },
    streak: function () { toast(L('Hari beruntun mencatat. Catat tiap hari biar apinya gak padam.', 'Days in a row with a record. Record daily to keep it going.')); },
    favs: openFavs,
    'fav-save': function (el) {
      var f = ctx && ctx.favs && ctx.favs[+el.dataset.v]; if (!f) return;
      closeSheet();
      recordNew(C.uid(), { date: D.today(), type: f.type, amount: f.amount, wallet: f.wallet, toWallet: null, category: f.category, fee: 0, note: f.note, debt: null, debtRole: null, recurring: null, adjust: false, createdAt: Date.now(), deleted: false });
    },
    wsel: function (el) {
      if (S.flip === el.dataset.id) { if (window.Motion) window.Motion.flip(el.dataset.id); else { S.flip = ''; D.render(); } return; } // a tap turns the card back
      if (S.wsel === el.dataset.id) { walletHist(el.dataset.id); return; }
      S.flip = ''; S.wsel = el.dataset.id; D.LS.set('wsel', S.wsel); D.render();
    },
    'wallet-hist': function (el) { walletHist(el.dataset.id); },
    'wallet-edit': function (el) { openWallet(el.dataset.id); },
    'wallet-adjust': function (el) { openWallet(el.dataset.id, true); },
    'wallet-new': function () { openWallet(null); },
    'wallet-quick': function (el) {
      var name = el.dataset.v, id = 'w' + C.uid();
      D.saveMeta('wallets', id, { name: name, kind: 'ewallet', color: 'oranye', initial: 0, order: Date.now(), createdAt: Date.now(), archived: false }, true);
      var src = (D.autoCfg().sources || {}); src = JSON.parse(JSON.stringify(src)); src.shopeepay = { on: true, wallet: id }; D.saveAuto({ sources: src });
      toast(L('Wallet ' + name + ' dibuat. Atur saldo awalnya di Dompet.', 'Wallet ' + name + ' created. Set its starting balance under Wallets.'));
    },
    'wallet-unarchive': function (el) { D.saveMeta('wallets', el.dataset.id, { archived: false }); },
    'wallet-move': function (el) {
      var all = D.walletsList(true), i = all.findIndex(function (w) { return w.id === el.dataset.id; }), j = i + (+el.dataset.v);
      if (i < 0 || j < 0 || j >= all.length) return;
      var t = all[i]; all[i] = all[j]; all[j] = t;
      var ws = JSON.parse(JSON.stringify(S.meta.wallets));
      all.forEach(function (w, k) { if (ws[w.id]) ws[w.id].order = (k + 1) * 10; });
      store.putMeta('wallets', ws);
    },
    'w-suggest': function (el) {
      var s = D.SUGGEST[+el.dataset.v], f = sheet.querySelector('form'); if (!s || !f) return;
      f.elements.name.value = s[0];
      var k = f.querySelector('input[name=kind][value="' + s[1] + '"]'); if (k) k.checked = true;
      var c = f.querySelector('input[name=color][value="' + s[2] + '"]'); if (c) c.checked = true;
    },
    'w-adjust': function () {
      var id = ctx.id, f = sheet.querySelector('form'), real = C.parseAmount(f.querySelector('#w-real').value), raw = f.querySelector('#w-real').value.trim();
      if (!raw) { setErr(f, 'w-real', L('Isi saldo aslinya.', 'Enter the real balance.')); return; }
      var diff = real - (S.bal[id] || 0);
      if (!diff) { setErr(f, 'w-real', L('Sudah sama.', 'Already matches.')); return; }
      closeSheet();
      recordNew(C.uid(), { date: D.today(), type: diff > 0 ? 'in' : 'out', amount: Math.abs(diff), wallet: id, toWallet: null, category: null, fee: 0, note: L('Penyesuaian saldo', 'Balance adjustment'), debt: null, debtRole: null, recurring: null, adjust: true, createdAt: Date.now(), deleted: false }, null, L('Saldo disesuaikan · ', 'Balance fixed · '));
    },
    'w-archive': function () { var id = ctx.id, b = S.bal[id] || 0; if (S.meta.wallets[id].archived) { closeSheet(); D.saveMeta('wallets', id, { archived: false }); toast(L('Wallet dipulihkan.', 'Wallet restored.')); return; } closeSheet(); D.saveMeta('wallets', id, { archived: true }); toast(L('Wallet diarsipkan.', 'Wallet archived.') + (b ? ' ' + D.M(b) + L(' keluar dari total.', ' left the total.') : ''), { label: L('Batalkan', 'Undo'), fn: function () { D.saveMeta('wallets', id, { archived: false }); } }); },
    'tx-edit': function (el) { var t = S.txIndex[el.dataset.id]; if (!t) return; var was = sheetOpen(); closeSheet(); setTimeout(function () { openTx({ tx: t }); }, was ? 380 : 0); },
    'tx-del': function () {
      var ed = ctx.ed; closeSheet();
      dropTx(ed.id);
      toast(L('Transaksi dihapus.', 'Transaction deleted.'), { label: L('Batalkan', 'Undo'), fn: function () { bringBack(ed.id); } });
    },
    trash: openTrash,
    untrash: function (el) {
      var row = el.closest('.li'), box = row && row.parentNode;
      bringBack(el.dataset.id);
      if (row) row.remove();
      if (box && !box.children.length) closeSheet();
      toast(L('Transaksi dikembalikan.', 'Transaction restored.'));
    },
    kp: function (el) { kpPress(el.dataset.v); },
    't-date': function (el) { var i = document.getElementById('t-date'); if (i) { i.value = el.dataset.v; document.getElementById('t-more-v').textContent = D.dayHead(el.dataset.v); keepDraft(); } },
    'pick-all': openPick,
    'pick-close': closePick,
    pick: function (el) {
      var p = sheet.querySelector('.picker'), on = p && Array.prototype.filter.call(p.box.querySelectorAll('input'), function (i) { return i.value === el.dataset.v; })[0];
      closePick(); if (!on) return;
      on.checked = true; on.dispatchEvent(new Event('change', { bubbles: true })); showPicked();
    },
    'pick-new': function () { var b = sheet.querySelector('.picker').box.querySelector('.chip-add'); closePick(); ACT['cat-new'](b); },
    'cat-new': function (el) {
      if (el.dataset.inline && ctx) {
        // a category made from inside a form comes back selected in that same form
        var saved = sheet.innerHTML, savedCtx = ctx, type = el.dataset.v, expr = ctx.expr;
        var checked = Array.prototype.map.call(sheet.querySelectorAll('input:checked'), function (i) { return [i.name, i.value]; });
        var vals = Array.prototype.map.call(sheet.querySelectorAll('input:not([type=radio]):not([type=checkbox]),select'), function (i) { return [i.id, i.value]; });
        openCat(null, type, true);
        var catCtx = ctx;
        catCtx.onClose = function () { setTimeout(function () { reopen(catCtx.newId); }, 0); };
        var reopen = function (nid) {
          sheet.innerHTML = saved; ctx = savedCtx; ctx.expr = expr;
          sheet.className = 'tx-sheet on'; sheetScrim.classList.add('on'); document.documentElement.classList.add('sheet-open');
          checked.forEach(function (c) { var i = sheet.querySelector('input[name="' + c[0] + '"][value="' + c[1] + '"]'); if (i) i.checked = true; });
          vals.forEach(function (v) { var i = v[0] && document.getElementById(v[0]); if (i) i.value = v[1]; });
          var grp = sheet.querySelector('[data-cats="' + type + '"]'), cobj = S.meta.categories[nid];
          if (grp && cobj) {
            grp.querySelector('.chip-add').insertAdjacentHTML('beforebegin', '<label class="chip"><input type="radio" name="cat-' + type + '" value="' + esc(nid) + '" checked><span><span class="dot" style="--c:' + D.cvar(0) + '">' + D.catIcon(cobj.icon) + '</span>' + esc(cobj.name) + '</span></label>');
          }
          updateAmt(); showPicked(); saveLabel();
        };
        return;
      }
      openCat(null, el.dataset.v);
    },
    'cat-edit': function (el) { openCat(el.dataset.id); },
    'c-archive': function () { var id = ctx.id, c = S.meta.categories[id]; closeSheet(); D.saveMeta('categories', id, { archived: !c.archived }); },
    // history
    period: function () { openPeriod('hist'); },
    bperiod: function () { openPeriod('bills'); },
    'pick-month': function (el) { if (el.dataset.k === 'bills') { S.bills.ym = el.dataset.v; S.bills.day = ''; } else { S.hist.ym = el.dataset.v; S.hist.day = ''; S.hist.limit = 120; } closeSheet(); D.render(); },
    hfilter: openFilter,
    'app-update': function (el) {
      var U = window.MontraUpdate; if (!U || el.disabled) return;
      el.disabled = true; toast(L('Mengecek pembaruan…', 'Checking for updates…'));
      U.check().then(function (r) {
        el.disabled = false;
        if (r.state === 'latest') toast(L('Sudah versi terbaru.', 'Already up to date.'));
        else if (r.state === 'native') toast(L('Pembaruan ini perlu APK baru: colok kabel ke laptop.', 'This update needs a new APK: plug the phone into the laptop.'));
        else if (r.state === 'web-only') toast(L('Pembaruan cuma jalan di aplikasi HP.', 'Updates only work in the phone app.'));
        else if (r.state === 'applied') toast(L('Memasang versi ' + r.version + '…', 'Installing version ' + r.version + '…'));
      }, function () { el.disabled = false; toast(L('Gagal cek pembaruan. Cek sinyal lalu coba lagi.', 'Could not check for updates. Check your signal and try again.'), null, 'error'); });
    },
    'ov-month': function (el) {
      var M = window.Motion, o = M && M.ovBefore ? M.ovBefore() : null;
      S.ovYM = el.dataset.v === D.thisYM() ? '' : el.dataset.v; D.render();
      if (o) M.ovAfter(o);
    },
    hview: function () { S.hist.view = S.hist.view === 'donut' ? 'heat' : 'donut'; D.LS.set('hview', S.hist.view); D.render(); },
    hcat: function (el) { S.hist.cat = S.hist.cat === el.dataset.v ? '' : el.dataset.v; S.hist.limit = 120; D.render(); },
    hday: function (el) { S.hist.day = S.hist.day === el.dataset.v ? '' : el.dataset.v; D.render(); },
    'hcat-clear': function () { S.hist.cat = ''; D.render(); },
    'hwallet-clear': function () { S.hist.wallet = ''; D.render(); },
    'hday-clear': function () { S.hist.day = ''; D.render(); },
    'hq-clear': function () { S.hist.q = ''; D.render(); },
    hrest: function () { S.hist.rest = !S.hist.rest; D.render(); },
    hreset: function () { S.hist.cat = ''; S.hist.wallet = ''; S.hist.q = ''; S.hist.day = ''; closeSheet(); D.render(); },
    hmore: function () { S.hist.limit += 200; D.render(); },
    // bills
    bview: function (el) { S.bills.view = el.dataset.v; D.LS.set('bview', S.bills.view); D.render(); },
    bsort: function () { S.bills.sort = S.bills.sort === 'due' ? 'amount' : 'due'; D.render(); },
    bday: function (el) { S.bills.day = el.dataset.v; D.render(); },
    'bill-open': function (el) { S.bills.open = S.bills.open === el.dataset.v ? '' : el.dataset.v; D.render(); },
    'bill-pay': function (el) { openPay(el.dataset.id, el.dataset.v); },
    'rec-new': function () { openRec(null); },
    'rec-edit': function (el) { openRec(el.dataset.id); },
    'rec-del': function (el) {
      var id = el.dataset.id, r = S.meta.recurring[id];
      D.saveMeta('recurring', id, { deleted: true });
      toast(L('Tagihan ' + (r ? r.note : '') + ' dihapus.', 'Bill deleted.'), { label: L('Batalkan', 'Undo'), fn: function () { D.saveMeta('recurring', id, { deleted: false }); } });
    },
    'rec-skip': function (el) {
      var id = el.dataset.id, due = el.dataset.v, r = S.meta.recurring[id]; if (!r || !due) return;
      setSkip(id, due, true);
      toast(L('Dilewati untuk kali ini.', 'Skipped this time.'), { label: L('Batalkan', 'Undo'), fn: function () { setSkip(id, due, false); } });
    },
    'bill-unskip': function (el) { setSkip(el.dataset.id, el.dataset.v, false); },
    'gap-close': function (el) { D.LS.set('gapDismiss', el.dataset.v); D.render(); },
    // menu pages
    'budget-edit': function (el) { openBudget(el.dataset.id); },
    'goal-new': function () { openGoal(null); },
    'goal-edit': function (el) { openGoal(el.dataset.id); },
    'goal-del': function () { var id = ctx.id; closeSheet(); D.saveMeta('goals', id, { deleted: true }); toast(L('Target dihapus.', 'Goal deleted.'), { label: L('Batalkan', 'Undo'), fn: function () { D.saveMeta('goals', id, { deleted: false }); } }); },
    'goal-deposit': function (el) { var g = S.meta.goals[el.dataset.id]; if (g) openTx({ type: 'transfer', preset: { type: 'transfer', toWallet: g.wallet, note: L('Setor ', 'Saving for ') + g.name }, title: L('Setor ke ', 'Add to ') + g.name }); },
    'debt-new': function () { openDebt(null); },
    'debt-open': function (el) { openDebtDetail(el.dataset.id); },
    'debt-edit': function (el) { closeSheet(); setTimeout(function () { openDebt(el.dataset.id); }, 380); },
    'debt-del': function (el) {
      var id = el.dataset.id; closeSheet();
      var d = S.meta.debts[id], ids = S.txs.filter(function (t) { return t.debt === id; }).map(function (t) { return t.id; });
      D.saveMeta('debts', id, { deleted: true, with: ids });
      ids.forEach(function (t) { D.patchTx(t, { deleted: true }); });
      toast(L('Catatan utang ' + d.person + ' dihapus', d.person + '’s debt deleted') + (ids.length ? L(' bersama ' + ids.length + ' transaksinya.', ' with its ' + ids.length + (ids.length === 1 ? ' transaction.' : ' transactions.')) : '.'), { label: L('Batalkan', 'Undo'), fn: function () { ids.forEach(function (t) { D.patchTx(t, { deleted: false }); }); D.saveMeta('debts', id, { deleted: false }); } });
    },
    'debt-pay': function (el) {
      var id = el.dataset.id, d = S.meta.debts[id], st = C.debtState(d, id, S.txs);
      closeSheet();
      setTimeout(function () { openTx({ preset: { type: d.direction === 'lent' ? 'in' : 'out', amount: S.hide ? 0 : st.left, debt: id, debtRole: 'pay', note: '' }, title: L('Pembayaran utang', 'Debt payment') }); }, 380);
    },
    // auto-capture
    'cap-ok': function (el) { if (capTap()) capApprove(el.dataset.id); },
    'cap-no': function (el) { if (!capTap()) return; var id = el.dataset.id; resolveCap(id, 'rejected'); toast(L('Ditolak.', 'Rejected.'), { label: L('Batalkan', 'Undo'), fn: function () { resolveCap(id, 'pending'); } }); },
    'cap-fill': function (el) { if (capTap()) capFill(el.dataset.id); },
    'cap-watch': function (el) {
      var own = D.SOURCES.filter(function (s) { return s[2].indexOf(el.dataset.v) >= 0; })[0];
      if (own) {
        var src = JSON.parse(JSON.stringify(D.autoCfg().sources || {})), w = D.srcWallet(own[0]);
        src[own[0]] = { on: true, wallet: w }; D.saveAuto({ sources: src });
        toast(own[1] + L(' dinyalakan.', ' is on.') + (w ? '' : L(' Pilih wallet-nya di "Sumber & wallet".', ' Pick its wallet under "Sources & wallets".')));
        return;
      }
      var ex = JSON.parse(JSON.stringify(D.autoCfg().extraApps || {})); ex[el.dataset.v] = true; D.saveAuto({ extraApps: ex }); toast(L('App ini sekarang ikut dicatat. Pilih wallet-nya di "Aplikasi lain".', 'This app is on now.')); },
    'cap-listener': function () { PC.openListenerSettings(); },
    'cap-appinfo': function () { PC.openAppDetails(); },
    'cap-notif': function () { PC.requestNotificationPermission().then(refreshCaps); },
    'cap-battery': function () { PC.requestIgnoreBattery(); },
    'cap-test': function () {
      PC.simulate({ pkg: 'com.gojek.app', title: 'GoPay', text: L('Pembayaran Rp15.000 ke Kopi Contoh berhasil.', 'Pembayaran Rp15.000 ke Kopi Contoh berhasil.') }).then(function (r) {
        toast(r && r.capture ? L('Notifikasi contoh dikirim. Cek bilah notifikasi.', 'Test notification sent. Check your notification shade.') : L('Contoh gak tertangkap. Cek langkah 1–3.', 'The test wasn’t captured. Check steps 1–3.'));
        refreshCaps();
      }, function () { toast(L('Gagal mengirim contoh.', 'Couldn’t send the test.'), null, 'error'); });
    },
    'rule-del': function (el) { var rules = (D.autoCfg().rules || []).slice(); rules.splice(+el.dataset.v, 1); D.saveAuto({ rules: rules }); },
    // settings + data
    'sync-now': function () { if (!store.canSync()) return; store.sync().then(function (ok) { toast(ok ? L('Sync selesai.', 'Synced.') : L('Sync gagal. Cek sinyal.', 'Sync failed. Check your signal.'), null, ok ? '' : 'error'); D.render(); }); D.render(); },
    backup: doBackup,
    'export-csv': doExport,
    'restore-go': function () {
      var data = ctx.data; closeSheet();
      store.importBackup(data);
      toast(L('Data dipulihkan.', 'Data restored.'));
    },
    'fresh-start': function () {
      var cats = {}, i = 0;
      Object.keys(D.DEF_CATS).forEach(function (id) { var d = D.DEF_CATS[id]; cats[id] = { name: d[0], type: d[2], icon: d[3], order: ++i, archived: false }; });
      store.putMeta('categories', cats);
      openWallet(null);
    }
  };
  document.addEventListener('click', function (e) {
    if (e.target === document.getElementById('scrim')) { S.menu = null; D.renderDock(); return; }
    if (e.target === sheetScrim) { closeSheet(); return; }
    if (e.target.classList.contains('picker')) { closePick(); return; }
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var fn = ACT[el.dataset.act];
    if (!fn) return;
    if (el.tagName === 'BUTTON' && el.type === 'submit' && el.form) return;
    e.preventDefault();
    if (S.menu && el.dataset.act !== 'menu' && el.dataset.act !== 'go') { S.menu = null; D.renderDock(); }
    fn(el, e);
  });
  document.addEventListener('submit', function (e) {
    var f = e.target;
    e.preventDefault();
    if (f.id === 'sheet-form') { if (ctx && ctx.submit) ctx.submit(f); return; }
    if (f.dataset.submit === 'cloud') {
      var cfg = { url: f.elements.url.value.trim(), anon: f.elements.anon.value.trim(), key: f.elements.key.value.trim() };
      if (!cfg.url || !cfg.anon || !cfg.key) { D.LS.set('cloud', null); store.configure(null); toast(L('Sambungan dihapus.', 'Connection removed.')); D.render(); return; }
      D.LS.set('cloud', cfg); store.configure(cfg); pushConfig();
      toast(L('Sambungan disimpan. Sync…', 'Connection saved. Syncing…'));
    }
  });
  document.addEventListener('change', function (e) {
    var el = e.target, ch = el.dataset.change;
    if (!ch) { if (ctx && ctx.expr != null && sheet.contains(el)) { saveLabel(); keepDraft(); } return; }
    if (ch === 't-type') {
      var type = el.value, f = el.form || sheet.querySelector('form');
      sheet.querySelector('#f-cat').hidden = type === 'transfer';
      sheet.querySelectorAll('[data-cats]').forEach(function (g) { g.hidden = g.dataset.cats !== type; });
      sheet.querySelector('#f-to').hidden = type !== 'transfer'; sheet.querySelector('#f-fee').hidden = type !== 'transfer';
      var wl = sheet.querySelector('#t-wallet-l'); if (wl) wl.textContent = type === 'in' ? L('Ke wallet', 'To wallet') : L('Dari wallet', 'From wallet');
      if (f) clearErrs(f);
      showPicked(); saveLabel(); keepDraft();
    } else if (ch === 'r-type') { sheet.querySelectorAll('[data-cats]').forEach(function (g) { g.hidden = g.dataset.cats !== el.value; }); }
    else if (ch === 'r-freq') { sheet.querySelector('#r-monthly').hidden = el.value !== 'monthly'; sheet.querySelector('#r-days').hidden = el.value !== 'days'; }
    else if (ch === 'pkind') { S.hist.kind = el.value; D.render(); }
    else if (ch === 'dtab') { S.debtTab = el.value; D.render(); }
    else if (ch === 'lang') { S.lang = el.value; C.setLang(S.lang); D.LS.set('lang', S.lang); D.saveSettings({ lang: S.lang }); }
    else if (ch === 'theme') { S.theme = el.value; D.LS.set('theme', S.theme); D.applyTheme(); }
    else if (ch === 'gap-toggle') D.saveSettings({ gapReminder: el.checked });
    else if (ch === 'restore-file') { doRestore(el.files && el.files[0]); el.value = ''; }
    else if (ch === 'src-on' || ch === 'src-wallet') {
      var src = JSON.parse(JSON.stringify(D.autoCfg().sources || {})), k = el.dataset.v, cur = src[k] || {};
      if (ch === 'src-on') { cur.on = el.checked; if (cur.wallet === undefined) cur.wallet = D.srcWallet(k) || ''; } else { cur.wallet = el.value; if (cur.on === undefined) cur.on = D.srcOn(k); }
      src[k] = cur; D.saveAuto({ sources: src });
    }
  });
  document.addEventListener('input', function (e) {
    var el = e.target, k = el.dataset.input;
    if (k === 'money') { var pos = el.value.length - el.selectionStart; el.value = C.formatInput(el.value); try { el.setSelectionRange(el.value.length - pos, el.value.length - pos); } catch (x) { /* number input */ } if (el.id === 'p-amt') { el.style.width = Math.max(4, el.value.length + 1) + 'ch'; fitBig(); } }
    else if (k === 't-date') { var v = document.getElementById('t-more-v'); if (v && /^\d{4}-\d{2}-\d{2}$/.test(el.value)) v.textContent = D.dayHead(el.value); }
    else if (k === 'cat-q') { S.catQ = el.value; document.getElementById('cat-list').innerHTML = D.catBlocks(); }
    if (ctx && ctx.expr != null && sheet.contains(el)) keepDraft();
  });
  // laptop keyboard on the number pad
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (closePick()) return; if (sheetOpen()) closeSheet(); else if (S.menu) { S.menu = null; D.renderDock(); } return; }
    if (!sheetOpen() || !ctx || ctx.expr == null || sheet.querySelector('.picker')) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' && ['radio', 'checkbox'].indexOf(t.type) < 0 || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    var map = { '/': '÷', '*': '×', 'x': '×', '-': '−', '+': '+', Backspace: '⌫' };
    var k = /^[0-9]$/.test(e.key) ? e.key : map[e.key];
    if (k) { e.preventDefault(); kpPress(k); }
  });
  sheet.addEventListener('focusin', function (e) { var t = e.target; sheet.classList.toggle('kp-off', t.tagName === 'INPUT' && ['radio', 'checkbox', 'date'].indexOf(t.type) < 0); });
  sheet.addEventListener('focusout', function () { setTimeout(function () { var a = document.activeElement; if (!(a && a.tagName === 'INPUT' && ['radio', 'checkbox', 'date'].indexOf(a.type) < 0)) sheet.classList.remove('kp-off'); }, 0); });

  // ================= boot =================
  store.onChange(function (why) {
    if (why !== 'sync') { D.rebuild(); pushConfig(); }
    if (why === 'sync' && !store.state.syncing) D.rebuild();
    if (why === 'pull' || why === 'import' || why === 'sync') S.booting = false;
    D.render();
  });
  var P = D.Plugins;
  if (P.App && P.App.addListener) {
    P.App.addListener('backButton', function () {
      if (closePick()) return;
      if (sheetOpen()) closeSheet();
      else if (S.menu) { S.menu = null; D.renderDock(); }
      else if (S.page !== 'wallet') D.go('wallet');
      else if (P.App.minimizeApp) P.App.minimizeApp();
    });
    P.App.addListener('resume', function () { refreshCaps(); store.sync(); });
  }
  PC.addListener('capture', function () { refreshCaps(); });
  PC.addListener('openCapture', function (e) { onLaunchCapture(e && e.id); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { refreshCaps(); store.syncSoon(200); } });
  window.addEventListener('online', function () { store.sync(); });

  D.applyTheme();
  D.rebuild();
  D.render();
  pushConfig();
  var firstSync = store.canSync() ? store.sync() : Promise.resolve(false);
  firstSync.then(function () { S.booting = false; D.rebuild(); D.render(); });
  offerDraft(D.LS.get('form', null), L('Ada catatan yang belum selesai.', 'There is an unfinished entry.')); // the app was closed with a half-filled form
  refreshCaps().then(function () { return PC.takeLaunchCapture(); }).then(function (r) { if (r && r.id) onLaunchCapture(r.id); }).catch(function () {});

  // test hooks
  window.DBX = { openTx: openTx, closeSheet: closeSheet, toast: toast, ACT: ACT, pushConfig: pushConfig, refreshCaps: refreshCaps, capApprove: capApprove, capFill: capFill, ctx: function () { return ctx; } };
})();
