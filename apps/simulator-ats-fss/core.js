/* Simulator ATS & FSS: pure logic. No DOM and no clock: call tick(seconds). Testable in node. */
(function (root) {
  'use strict';

  // Runs a machine forward by dt, stopping exactly on every timer edge so big steps give the same result as small ones.
  function advance(m, dt) {
    var guard = 0;
    while (dt > 1e-9 && guard++ < 10000) {
      var step = Math.min(dt, m.left === null ? dt : m.left);
      m.t += step; dt -= step;
      if (m.flow) m.flow(step);
      if (m.left !== null) { m.left -= step; if (m.left <= 1e-9) { m.left = 0; m.expire(); } }
    }
  }
  function clock(s) {
    s = Math.max(0, Math.floor(s + 1e-6)); var h = Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = s % 60;
    return (h ? h + ':' + String(mm).padStart(2, '0') : String(mm).padStart(2, '0')) + ':' + String(ss).padStart(2, '0');
  }
  function base(p) {
    return {
      p: p, t: 0, phase: 'normal', left: null, total: null, log: [],
      say: function (kind, text) { this.log.push({ t: this.t, kind: kind, text: text }); },
      to: function (phase, secs) { this.phase = phase; this.left = this.total = secs === undefined ? null : secs; }
    };
  }

  /* ---------- ATS + genset ----------
     k1 = PLN breaker, k2 = genset breaker. One rule may never break: k1 && k2. */
  function createATS(p) {
    var m = base(p);
    m.pln = true; m.k1 = true; m.k2 = false; m.engine = 'off'; m.attempt = 0;
    m.fault = { noStart: false }; m.tripped = false; m.outageAt = null; m.dark = 0; m.lastDark = null;

    m.genReady = function () { return m.engine === 'run' && !m.tripped; };
    m.source = function () { return m.k1 && m.pln ? 'pln' : m.k2 && m.genReady() ? 'gen' : null; };
    m.flow = function (dt) { if (!m.source()) m.dark += dt; };

    function close(which) {
      if (which === 1 ? m.k2 : m.k1) return false;           // interlock: the other one must be open first
      if (which === 1) m.k1 = true; else m.k2 = true;
      return true;
    }
    function lit(name) {
      m.lastDark = m.dark;
      m.say('ok', 'Beban menyala lagi dari ' + name + '. Total gelap ' + sec(m.dark) + '.');
      m.dark = 0;
    }
    function crank() {
      m.attempt++; m.engine = 'crank'; m.to('crank', m.fault.noStart ? p.crank : Math.min(p.fire, p.crank));
      m.say('info', 'Starter memutar mesin, percobaan ' + m.attempt + ' dari ' + p.attempts + '.');
    }
    function toGen() {
      m.k1 = false; m.to('toGen', p.transfer);
      m.say('info', 'Breaker PLN (K1) dibuka. Jeda pindah ' + sec(p.transfer) + ' sebelum K2 ditutup.');
    }
    function toPln(why) {
      m.k2 = false; m.to('toPln', p.transfer);
      m.say('info', why + ' Breaker genset (K2) dibuka, lalu jeda ' + sec(p.transfer) + '.');
    }
    function stopEngine() { m.engine = 'off'; m.attempt = 0; m.to('normal'); }

    m.expire = function () {
      switch (m.phase) {
        case 'startDelay': m.say('info', 'PLN tetap padam selama ' + sec(p.startDelay) + ', jadi ini bukan kedip.'); crank(); break;
        case 'crank':
          if (!m.fault.noStart) {
            m.engine = 'run'; m.to('warm', p.warm);
            m.say('ok', 'Mesin menyala dan starter berhenti. Tunggu tegangan dan frekuensi stabil.'); break;
          }
          m.engine = 'off';
          if (m.attempt >= p.attempts) {
            m.to('failStart');
            m.say('bad', 'Gagal start ' + p.attempts + ' kali. Controller mengunci genset supaya aki dan starter tidak rusak. Perlu orang untuk memeriksa dan reset.');
          } else { m.to('rest', p.rest); m.say('warn', 'Mesin belum menyala. Starter istirahat ' + sec(p.rest) + '.'); }
          break;
        case 'rest': crank(); break;
        case 'warm':
          if (m.pln) { m.to('cool', p.cool); m.say('info', 'PLN sudah kembali sebelum beban pindah. Genset langsung pendinginan.'); }
          else toGen();
          break;
        case 'toGen':
          if (close(2)) { m.to('onGen'); m.say('info', 'K2 ditutup.'); lit('genset'); if (m.pln) plnBack(); }
          break;
        case 'returnDelay': toPln('PLN stabil selama ' + sec(p.ret) + '.'); break;
        case 'toPln':
          close(1); m.say('info', 'K1 ditutup.');
          if (m.pln) lit('PLN');
          if (m.engine === 'run' && !m.tripped) {
            m.to('cool', p.cool); if (m.pln) m.say('info', 'Genset jalan tanpa beban ' + sec(p.cool) + ' untuk membuang panas.');
            if (!m.pln) plnLost();
          } else { m.to(m.tripped ? 'tripped' : 'normal'); }
          break;
        case 'cool': stopEngine(); m.say('ok', 'Genset berhenti dan siap untuk padam berikutnya.'); break;
      }
    };

    function plnLost() {
      switch (m.phase) {
        case 'normal': m.to('startDelay', p.startDelay); break;
        case 'returnDelay': m.to('onGen'); m.say('warn', 'PLN padam lagi saat menunggu. Hitungan diulang dari nol, beban tetap di genset.'); break;
        case 'cool': m.say('info', 'Mesin masih jalan, jadi beban bisa langsung pindah tanpa start ulang.'); toGen(); break;
        case 'failStart': case 'tripped': m.say('bad', 'Genset masih terkunci, jadi tidak ada cadangan. Beban gelap.'); break;
      }
    }
    function plnBack() {
      switch (m.phase) {
        case 'startDelay': case 'crank': case 'rest':
          m.say('info', m.phase === 'startDelay' ? 'Hanya kedip. Genset tidak perlu start.' : 'Start genset dibatalkan.');
          stopEngine(); if (m.k1) lit('PLN'); else toPln('PLN tersedia.'); break;
        case 'warm': if (m.k1) lit('PLN'); else toPln('PLN tersedia.'); break;
        case 'onGen': m.to('returnDelay', p.ret); m.say('info', 'PLN kembali. Tunggu ' + sec(p.ret) + ' untuk memastikan PLN stabil.'); break;
        case 'failStart': case 'tripped':
          if (!m.k1) { toPln('PLN kembali.'); } else lit('PLN');
          break;
      }
    }

    m.setPln = function (on) {
      if (on === m.pln) return; m.pln = on;
      if (!on) { m.say('bad', 'PLN padam.'); plnLost(); } else { m.say('ok', 'Tegangan PLN terdeteksi lagi.'); plnBack(); }
    };
    // A running genset stops by itself (low oil pressure, overheat, and so on).
    m.trip = function () {
      if (m.engine !== 'run' || m.tripped) return false;
      m.tripped = true; m.engine = 'off';
      m.say('bad', 'Genset trip dan mati mendadak.');
      if (m.k2 && m.pln) toPln('PLN tersedia, jadi waktu tunggu dilewati.');
      else if (m.phase === 'toPln') { /* already on the way back to PLN */ }
      else { m.to('tripped'); if (m.k2) { m.k2 = false; } if (!m.pln) m.say('bad', 'PLN dan genset sama-sama tidak ada. Beban gelap sampai salah satunya kembali.'); else if (!m.k1) toPln('PLN tersedia.'); }
      return true;
    };
    m.reset = function () {
      if (m.phase !== 'failStart' && m.phase !== 'tripped') return false;
      m.tripped = false; m.fault.noStart = false; m.attempt = 0; m.engine = 'off';
      m.say('info', 'Gangguan diperbaiki dan controller direset.');
      if (m.pln) { if (m.k1) m.to('normal'); else toPln('PLN tersedia.'); }
      else m.to('startDelay', p.startDelay);
      return true;
    };
    // The operator tries to force the second breaker closed.
    m.forceBoth = function () {
      var other = m.k1 ? 2 : 1, open = !m.k1 && !m.k2;
      if (open) { m.say('info', 'Kedua breaker sedang terbuka karena beban sedang pindah.'); return false; }
      var ok = close(other);
      m.say('warn', 'K' + other + ' dicoba ditutup saat K' + (m.k1 ? 1 : 2) + ' masih tertutup. Interlock menolak.');
      return ok;
    };
    m.tick = function (dt) { advance(m, dt); };
    m.next = function () { return m.left; };
    m.say('ok', 'Beban dilayani PLN. Genset siaga di mode AUTO.');
    return m;
  }

  /* ---------- Clean agent releasing panel, cross-zone ----------
     A single detector only raises the alarm. Two zones start the countdown. */
  function createFSS(p) {
    var m = base(p);
    m.z1 = m.z2 = false; m.abort = false; m.door = false; m.hvac = true; m.bell = false; m.siren = false;
    m.conc = 0 /* % of the design concentration */; m.manual = false; m.released = false; m.held = null; m.fire = 0;

    m.flow = function (dt) {
      // Illustration only: the filling is linear, the loss is a plain exponential. Not a room integrity calculation.
      if (m.phase === 'discharge') m.conc = Math.min(100, m.conc + 100 * dt / p.discharge);
      else if (m.released) {
        m.conc *= Math.exp(-dt * (m.door ? p.leakOpen : p.leakShut));
        if (m.phase === 'hold' && m.held !== false && m.conc < 100 * p.holdFrac) {
          m.held = false; m.say('bad', 'Konsentrasi turun di bawah ' + Math.round(p.holdFrac * 100) + '% dari desain sebelum ' + sec(p.hold) + ' habis. Api bisa menyala lagi.');
        }
      }
    };
    function predischarge(secs, text) {
      m.siren = true; m.bell = true; m.hvac = false; m.to('countdown', secs);
      m.say('bad', text); m.say('info', 'AC dimatikan dan damper ditutup supaya gas tidak keluar dari ruangan.');
    }
    function release() {
      m.released = true; m.held = null; m.to('discharge', p.discharge);
      m.say('bad', 'Katup tabung dibuka. Gas menyembur lewat nozzle, paling lama ' + sec(p.discharge) + '.');
    }
    m.expire = function () {
      if (m.phase === 'countdown') {
        release();
      } else if (m.phase === 'discharge') {
        m.conc = 100; m.to('hold', p.hold); m.held = true;
        m.say('ok', 'Semburan selesai. Konsentrasi harus bertahan ' + sec(p.hold) + '. Jangan buka pintu.');
      } else if (m.phase === 'hold') {
        m.to('done');
        m.say(m.held ? 'ok' : 'bad', m.held ? 'Waktu tahan tercapai. Ruangan boleh diventilasi oleh petugas.' : 'Waktu tahan gagal tercapai. Penyebab kebocoran harus dicari.');
      }
    };
    function react() {
      if (m.released || m.phase === 'countdown' || m.phase === 'aborted') return;
      if (m.z1 && m.z2) predischarge(p.delay, 'Zona 1 dan zona 2 sama-sama mendeteksi asap. Hitung mundur ' + sec(p.delay) + ' dimulai, semua orang keluar.');
      else if ((m.z1 || m.z2) && m.phase === 'normal') {
        m.bell = true; m.to('alarm1');
        m.say('warn', 'Zona ' + (m.z1 ? 1 : 2) + ' mendeteksi asap. Bel berbunyi, tapi gas belum dilepas. Petugas memeriksa ruangan.');
      }
    }
    m.detect = function (z) { if (m['z' + z] || m.phase === 'done') return false; m['z' + z] = true; react(); return true; };
    m.pull = function () {
      if (m.released) return false;
      m.manual = true; m.abort = false; m.siren = m.bell = true;
      m.say('bad', 'Manual release ditarik. Tombol abort tidak berlaku lagi.');
      if (m.hvac) { m.hvac = false; m.say('info', 'AC dimatikan dan damper ditutup supaya gas tidak keluar dari ruangan.'); }
      if (p.manualDelay > 0) m.to('countdown', p.manualDelay); else release();
      return true;
    };
    // Abort must be held down. This is the ULI mode; other modes and makers behave differently.
    m.holdAbort = function (on) {
      if (on === m.abort) return false;
      if (on) {
        if (m.manual || m.released || (m.phase !== 'countdown')) return false;
        m.abort = true; m.abortLeft = m.left; m.say('warn', 'Tombol abort ditekan dan ditahan.');
        if (m.left <= p.abortFloor) m.to('aborted');
      } else {
        m.abort = false;
        if (m.phase === 'aborted') {
          var back = Math.min(m.abortLeft, p.abortFloor);
          m.to('countdown', back); m.say('bad', 'Tombol abort dilepas. Hitungan berjalan lagi dari ' + sec(back) + '.');
        } else m.say('bad', 'Tombol abort dilepas. Hitungan jalan terus.');
      }
      return true;
    };
    m.setDoor = function (open) {
      if (open === m.door) return; m.door = open;
      if (m.released && m.phase !== 'done') m.say(open ? 'warn' : 'info', open ? 'Pintu dibuka saat gas masih harus bertahan. Gas mengalir keluar.' : 'Pintu ditutup lagi.');
    };
    m.tick = function (dt) {
      // ULI-style abort: the timer still runs down to the floor while the button is held, then waits there.
      while (m.phase === 'countdown' && m.abort && dt > 1e-9) {
        var room = m.left - p.abortFloor, s = Math.min(dt, Math.max(0, room));
        if (s > 0) { m.t += s; m.left -= s; dt -= s; }
        if (m.left <= p.abortFloor + 1e-9) { m.abortLeft = p.abortFloor; m.to('aborted'); m.say('info', 'Hitungan berhenti di ' + sec(p.abortFloor) + ' selama tombol ditahan.'); }
      }
      advance(m, dt);
    };
    m.next = function () { return m.phase === 'countdown' && m.abort ? Math.max(0, m.left - p.abortFloor) : m.left; };
    m.say('ok', 'Panel normal. Semua detektor bersih.');
    return m;
  }

  function sec(s) {
    if (s >= 60 && s % 60 === 0) return s / 60 + ' menit';
    if (s > 90) return Math.floor(s / 60) + ' menit ' + Math.round(s % 60) + ' detik';
    return String(Math.round(s * 10) / 10).replace('.', ',') + ' detik';
  }
  // Tab-separated, so it lands in Excel or a Word table as columns.
  function logText(m, title) {
    return title + '\nWaktu\tKejadian\n' + m.log.map(function (e) { return clock(e.t) + '\t' + e.text; }).join('\n');
  }

  var api = { createATS: createATS, createFSS: createFSS, clock: clock, sec: sec, logText: logText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sim = api;
})(this);
