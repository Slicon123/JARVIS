/* Simulator ATS & FSS: screen. The logic lives in core.js. */
{
  const $ = id => document.getElementById(id), S = window.Sim;
  const DEF = {
    ats: { startDelay: 1, fire: 3, crank: 15, rest: 15, attempts: 3, warm: 4, transfer: 1, ret: 1800, cool: 300 },
    fss: { delay: 60, manualDelay: 30, abortFloor: 10, discharge: 10, hold: 600, holdFrac: .85, leakShut: .0001, leakOpen: .01 }
  };
  // status: s = seen in a search summary, not checked against the document; x = example, no source
  const LEAD = 's', EX = 'x';
  const FIELDS = {
    ats: [
      ['startDelay', 'Tunda start', 0, 30, LEAD, 'Supaya genset tidak start hanya karena PLN berkedip. Rujukan: NFPA 110 klausul 6.2.5 edisi 2005, sekitar 1 detik.', 'https://www.achrnews.com/articles/158160-standby-power-behind-the-10-second-start'],
      ['fire', 'Waktu sampai mesin menyala', 1, 15, EX, 'Tergantung mesin, suhu, dan kondisi aki.'],
      ['crank', 'Starter memutar paling lama', 3, 60, LEAD, 'NFPA 110 klausul 5.6.4.2.1: sekitar 15 detik putar, lalu sekitar 15 detik istirahat.', 'https://csemag.com/articles/nfpa-110-standard-for-emergency-and-standby-power-systems-extended-qa'],
      ['rest', 'Istirahat starter', 1, 60, LEAD, 'Pasangan dari angka di atas. Aki dan starter perlu jeda.', 'https://csemag.com/articles/nfpa-110-standard-for-emergency-and-standby-power-systems-extended-qa'],
      ['attempts', 'Jumlah percobaan start', 1, 6, LEAD, 'Tiga kali, dari tanya jawab tentang NFPA 110 edisi 2010 dan 2013. Ini jumlah, bukan detik.', 'https://csemag.com/articles/nfpa-110-standard-for-emergency-and-standby-power-systems-extended-qa'],
      ['warm', 'Tunggu tegangan stabil', 0, 120, EX, 'Angka asli ada di setelan controller genset.'],
      ['transfer', 'Jeda pindah breaker', 0, 30, EX, 'Angka asli ada di setelan ATS. Ringkasan tabel setelan pabrik DSE 7320 menyebut 0,7 detik, tapi asal dokumennya belum pasti.'],
      ['ret', 'Tunggu PLN stabil', 0, 3600, LEAD, 'NFPA 110 menyarankan 30 menit di bagian lampiran. Itu saran, bukan batas minimum. Ringkasan tabel setelan pabrik DSE 7320 menyebut 30 detik, jadi setelan di lapangan bisa jauh berbeda. Tunggu ini dilewati kalau genset gagal.', 'https://atapars.com/wp-content/uploads/2021/01/atapars.com-NFPA-110-2005.pdf'],
      ['cool', 'Pendinginan tanpa beban', 0, 1800, LEAD, 'NFPA 110 klausul 6.2.10 edisi 2005 dan 2010: minimum 5 menit. Pengecualian untuk mesin kecil berpendingin udara, 15 kW ke bawah.', 'https://atapars.com/wp-content/uploads/2021/01/atapars.com-NFPA-110-2005.pdf']
    ],
    fss: [
      ['delay', 'Hitung mundur sebelum gas', 0, 60, LEAD, 'Setelan bawaan panel Potter PFC-4410RC, rentang 0 sampai 60 detik. NFPA 2001 meminta waktu yang cukup untuk evakuasi, dan aku tidak menemukan angka tetapnya.', 'https://www.pottersignal.com/product/manual/5403550_pfc4410.pdf'],
      ['manualDelay', 'Tunda manual release', 0, 30, LEAD, 'Setelan bawaan panel Potter PFC-4410RC, rentang 0 sampai 30 detik.', 'https://www.pottersignal.com/product/manual/5403550_pfc4410.pdf'],
      ['abortFloor', 'Titik henti abort', 0, 30, LEAD, 'Mode ULI di panel Potter: hitungan turun ke 10 detik lalu berhenti selama tombol ditahan. Merek dan mode lain berbeda. Kalau tombol ditekan saat sisa waktu di bawah titik ini, simulator menahannya di sisa itu. Cek ke manual panel.', 'https://www.pottersignal.com/product/manual/5403550_pfc4410.pdf'],
      ['discharge', 'Lama semburan gas', 5, 30, LEAD, 'NFPA 2001 edisi 2004: paling lama 10 detik untuk gas golongan halocarbon, atau sesuai permintaan otoritas setempat.', 'https://ia800503.us.archive.org/18/items/gov.law.nfpa.2001.2004/gov.law.nfpa.2001.2004.pdf'],
      ['hold', 'Waktu tahan', 60, 1800, LEAD, 'Sumber sekunder yang mengutip NFPA 2001 edisi 2018: 85% dari konsentrasi desain minimum, selama 10 menit.', 'https://www.orrprotection.com/hubfs/OP_PowerGen_Enclosure%20Integrity%20Testing_081220SM-1.pdf']
    ]
  };
  const EXTRA = {
    ats: [
      ['Batas gelap 10 detik (Type 10)', LEAD, 'NFPA 110: beban darurat boleh tanpa listrik paling lama 10 detik. Tunda start ikut dihitung.', 'https://www.csemag.com/epss-classifications/'],
      ['Interlock dan pindah dengan jeda', LEAD, 'Breaker lama dibuka dulu, baru yang baru ditutup (open transition, break-before-make).', 'https://se.com/us/en/faqs/FAQ000219583']
    ],
    fss: [
      ['Letak dan cara kerja tombol abort', LEAD, 'NFPA 2001 edisi 2018 klausul 4.3.5.3: kalau dipasang, letaknya di dalam ruangan dekat jalan keluar, harus ditekan terus, dan kalah oleh manual release.', 'https://fire-gas.com/storage/2024/06/NFPA2001-Clean-Agent.pdf'],
      ['Satu zona hanya alarm, dua zona melepas gas', EX, 'Logika cross-zone yang umum. Kutipan langsung dari manual panel belum ditemukan.'],
      ['Kurva kebocoran gas', EX, 'Hanya ilustrasi. Hasil asli didapat dari uji kebocoran ruangan (door fan test).'],
      ['Novec 1230', LEAD, '3M mengumumkan berhenti membuat bahan PFAS pada akhir 2025. Nama umum gasnya FK-5-1-12, dan pemasok lain masih menjualnya. Cek merek yang ditulis di dokumen baru.', 'https://www.fike.com/knowledge-center/3m-novec-1230-discontinued-what-now/']
    ]
  };
  // phase groups shown as the step list: [phases, name, parameter, why]
  const STEPS = {
    ats: [
      [['normal'], 'PLN melayani beban', null, 'K1 tertutup, K2 terbuka. Genset diam tapi siaga di mode AUTO, artinya boleh start sendiri.'],
      [['startDelay'], 'Tunda start', 'startDelay', 'Controller memastikan PLN benar-benar padam. Tanpa jeda ini, setiap kedip listrik akan menyalakan genset.'],
      [['crank', 'rest'], 'Starter memutar mesin', 'fire', 'Motor starter memakai tenaga aki. Kalau mesin belum menyala, starter diistirahatkan dulu supaya tidak terlalu panas.'],
      [['warm'], 'Tunggu tegangan stabil', 'warm', 'Mesin baru menyala belum memutar di kecepatan tetap. Beban baru boleh masuk setelah tegangan dan frekuensinya benar.'],
      [['toGen'], 'Pindah ke genset', 'transfer', 'K1 dibuka dulu, baru K2 ditutup. Kalau keduanya tertutup, genset dan PLN bertabrakan, dan listrik genset bisa mengalir ke jaringan yang sedang diperbaiki orang.'],
      [['onGen'], 'Genset melayani beban', null, 'Beban menyala dari genset selama PLN belum kembali.'],
      [['returnDelay'], 'Tunggu PLN stabil', 'ret', 'PLN sering padam lagi sesaat setelah kembali. Beban tetap di genset sampai PLN terbukti stabil. Kalau PLN padam lagi, hitungan diulang.'],
      [['toPln'], 'Pindah balik ke PLN', 'transfer', 'Urutannya dibalik: K2 dibuka dulu, baru K1 ditutup. Beban gelap sebentar.'],
      [['cool'], 'Pendinginan', 'cool', 'Genset jalan tanpa beban supaya panasnya terbuang rata sebelum mesin mati.']
    ],
    fss: [
      [['normal'], 'Panel normal', null, 'Semua detektor bersih. AC jalan dan pintu tertutup.'],
      [['alarm1'], 'Alarm satu zona', null, 'Satu detektor bisa salah, misalnya karena debu. Jadi panel hanya membunyikan bel dan petugas memeriksa. Gas belum dilepas.'],
      [['countdown', 'aborted'], 'Hitung mundur', 'delay', 'Dua zona setuju ada asap, jadi panel menganggapnya api sungguhan. Waktu ini untuk orang keluar. AC dimatikan supaya gas nanti tidak terbawa keluar.'],
      [['discharge'], 'Gas menyembur', 'discharge', 'Gas harus memenuhi ruangan dengan cepat supaya api tidak sempat membesar.'],
      [['hold'], 'Waktu tahan', 'hold', 'Api sudah padam, tapi benda di dalam rak masih panas. Gas harus tetap di ruangan supaya api tidak menyala lagi. Karena itu pintu tidak boleh dibuka.'],
      [['done'], 'Selesai', null, 'Petugas memeriksa, membuang gas lewat ventilasi, lalu mengisi ulang tabung.']
    ]
  };
  const SPECIAL = {
    rest: ['Starter istirahat', 'Mesin belum menyala. Jeda ini memberi aki waktu pulih sebelum percobaan berikutnya.'],
    failStart: ['Genset gagal start', 'Percobaan sudah habis, jadi controller mengunci genset. Terus memaksa hanya akan menghabiskan aki. Harus ada orang yang datang memeriksa.'],
    tripped: ['Genset trip', 'Genset mati sendiri untuk melindungi diri, misalnya karena tekanan oli rendah atau terlalu panas. Ia terkunci sampai direset.'],
    aborted: ['Abort ditahan', 'Hitungan berhenti hanya selama tombol ditekan. Begitu dilepas, hitungan berjalan lagi. Ini memaksa ada orang yang benar-benar menjaga keputusan itu.']
  };
  const QS = {
    ats: [
      ['PLN kembali saat beban sedang di genset. Apa yang terjadi?', ['Beban langsung pindah ke PLN', 'Beban menunggu di genset sampai PLN terbukti stabil', 'Genset langsung mati'], 1, 'PLN yang baru kembali sering padam lagi. Menunggu mencegah beban gelap dua kali.'],
      ['Kenapa K1 dan K2 tidak boleh tertutup bersamaan?', ['Supaya hemat solar', 'Karena PLN dan genset akan tersambung langsung tanpa disamakan dulu', 'Karena kabelnya terlalu pendek'], 1, 'Dua sumber yang tidak selaras akan saling hantam. Selain itu, listrik genset bisa masuk ke jaringan PLN yang sedang dikerjakan orang.'],
      ['Genset trip saat menunggu PLN stabil, dan PLN sudah ada. Berapa lama beban menunggu?', ['30 menit penuh', '5 menit', 'Hanya selama jeda pindah breaker'], 2, 'Waktu tunggu dilewati kalau genset gagal. Tidak ada gunanya menunggu dalam gelap.'],
      ['Kenapa genset masih jalan setelah beban kembali ke PLN?', ['Untuk mengisi solar', 'Untuk membuang panas mesin pelan-pelan', 'Karena ATS lupa mematikannya'], 1, 'Itu pendinginan. Kalau PLN padam lagi di tahap ini, beban bisa langsung pindah tanpa start ulang.']
    ],
    fss: [
      ['Hanya zona 1 yang mendeteksi asap. Apakah gas dilepas?', ['Ya, setelah hitung mundur', 'Tidak, hanya bel yang berbunyi', 'Ya, saat itu juga'], 1, 'Satu detektor bisa salah. Panel menunggu zona kedua supaya gas mahal tidak terbuang karena alarm palsu.'],
      ['Tombol abort dilepas. Apa yang terjadi?', ['Sistem kembali normal', 'Hitungan berjalan lagi dan gas akan dilepas', 'Gas tidak bisa dilepas lagi'], 1, 'Abort hanya menahan. Untuk benar-benar membatalkan, penyebab alarm harus dibereskan dan panel direset.'],
      ['Kenapa AC dimatikan sebelum gas dilepas?', ['Supaya hemat listrik', 'Supaya gas tidak terbawa keluar ruangan', 'Supaya ruangan panas'], 1, 'Gas bekerja kalau konsentrasinya bertahan. AC dan damper yang terbuka membuatnya bocor.'],
      ['Ada yang menarik manual release sementara orang lain menahan abort. Siapa yang menang?', ['Abort', 'Manual release', 'Yang ditekan lebih dulu'], 1, 'Orang yang menarik manual release sudah melihat apinya, jadi perintahnya didahulukan.']
    ]
  };

  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const KEY = 'simats:params';
  const P = { ats: { ...DEF.ats }, fss: { ...DEF.fss } };
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const v of ['ats', 'fss']) for (const f of FIELDS[v]) if (o[v] && ok(f, o[v][f[0]])) P[v][f[0]] = o[v][f[0]]; } catch (e) { /* no storage: start from the defaults */ }
  function ok(f, n) { return typeof n === 'number' && n >= f[2] && n <= f[3] && (f[0] !== 'attempts' || Number.isInteger(n)); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* not kept, still works */ } }

  const make = v => v === 'ats' ? S.createATS(P.ats) : S.createFSS(P.fss);
  const M = { ats: make('ats'), fss: make('fss') };
  let view = location.hash === '#fss' ? 'fss' : 'ats', playing = true, speed = 1, drawn = '';

  const rack = (x, y, w, h) => `<g class="rack"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#15191d" stroke="#fff" stroke-width="3"/>${[0, 1, 2, 3, 4].map(i => `<path d="M${x + 10} ${y + 18 + i * (h - 30) / 4.4}h${w - 34}" stroke="#7d878f" stroke-width="5"/><circle class="led" cx="${x + w - 13}" cy="${y + 18 + i * (h - 30) / 4.4}" r="5"/>`).join('')}</g>`;
  $('racks').innerHTML = rack(545, 120, 66, 164) + rack(622, 120, 66, 164);
  $('racks2').innerHTML = [190, 270, 350, 430, 510].map(x => rack(x, 192, 66, 150)).join('');

  const text = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
  function phaseInfo(m) {
    if (SPECIAL[m.phase]) return SPECIAL[m.phase];
    const s = STEPS[view].find(x => x[0].includes(m.phase)); return [s[1], s[3]];
  }

  function drawATS(m) {
    const src = m.source(), run = m.engine === 'run';
    const w = (id, c) => $(id).setAttribute('class', 'wire ' + c);
    w('w-pln', m.pln ? 'pln' : ''); w('w-gen', run ? 'gen' : '');
    w('w-k1', m.k1 && m.pln ? 'pln' : ''); w('w-k2', m.k2 && run ? 'gen' : ''); w('w-load', src || '');
    $('b1').style.transform = m.k1 ? '' : 'rotate(-32deg)'; $('b2').style.transform = m.k2 ? '' : 'rotate(-32deg)';
    text('s-pln', m.pln ? 'Ada' : 'Padam'); text('s-k1', m.k1 ? 'Tertutup' : 'Terbuka'); text('s-k2', m.k2 ? 'Tertutup' : 'Terbuka');
    text('s-gen', m.phase === 'failStart' || m.tripped ? 'Terkunci' : run ? 'Jalan' : m.engine === 'crank' ? 'Distarter' : 'Siaga');
    text('s-load', src === 'pln' ? 'Dari PLN' : src === 'gen' ? 'Dari genset' : 'Gelap');
    document.querySelectorAll('#racks .led').forEach(l => l.setAttribute('fill', src === 'pln' ? '#ffd90f' : src === 'gen' ? '#ff9d73' : '#4a5157'));
    text('pln', m.pln ? 'Padamkan PLN' : 'Nyalakan PLN lagi');
    $('nostart').setAttribute('aria-pressed', m.fault.noStart); $('nostart').disabled = m.engine === 'run' || m.phase === 'failStart' || m.tripped;
    $('trip').disabled = !run; $('reset').hidden = !(m.phase === 'failStart' || m.phase === 'tripped');
    const lim = v => v <= 10 ? 'Masih dalam batas 10 detik (Type 10).' : 'Lewat dari batas 10 detik (Type 10).';
    text('fact', !src ? 'Beban gelap ' + S.sec(Math.floor(m.dark)) + '. ' + lim(m.dark) : m.lastDark !== null ? 'Gelap terakhir ' + S.sec(m.lastDark) + '. ' + lim(m.lastDark) : 'Tekan "Padamkan PLN" untuk mulai.');
  }
  function drawFSS(m) {
    const f = (id, on, c) => $(id).setAttribute('fill', on ? c : '#fff');
    f('d1', m.z1, '#e3202f'); f('d2', m.z2, '#e3202f');
    $('smoke').setAttribute('opacity', m.z1 && !m.released ? .75 : 0); $('smoke2').setAttribute('opacity', m.z2 && !m.released ? .75 : 0);
    $('gas').setAttribute('opacity', (m.conc / 100 * .5).toFixed(3)); $('spray').setAttribute('opacity', m.phase === 'discharge' ? 1 : 0);
    document.querySelectorAll('#racks2 .led').forEach(l => l.setAttribute('fill', '#ffd90f'));
    $('door').style.transform = m.door ? 'rotate(-62deg)' : ''; text('s-door', m.door ? 'Terbuka' : 'Tertutup');
    $('ac').setAttribute('opacity', m.hvac ? 1 : .45); text('s-ac', m.hvac ? 'Jalan' : 'Mati');
    text('s-room', m.siren && !m.released ? 'Sirene: semua keluar' : m.released ? 'Gas ' + Math.round(m.conc) + '% dari target' : m.bell ? 'Bel berbunyi' : 'Ruang server');
    $('z1').disabled = m.z1 || m.phase === 'done'; $('z2').disabled = m.z2 || m.phase === 'done'; $('pull').disabled = m.released || m.manual;
    $('abort').disabled = !m.abort && (m.phase !== 'countdown' || m.manual); text('abort', m.abort ? 'Abort ditahan' : 'Tahan abort');
    $('doorb').setAttribute('aria-pressed', m.door); text('doorb', m.door ? 'Tutup pintu' : 'Buka pintu');
    text('fact', m.released ? (m.held === false ? 'Waktu tahan gagal: gas bocor terlalu cepat.' : m.phase === 'done' ? 'Waktu tahan tercapai.' : 'Gas harus tetap di atas ' + Math.round(m.p.holdFrac * 100) + '% dari target.')
      : m.phase === 'normal' ? 'Tekan "Asap di zona 1" untuk mulai.' : m.phase === 'alarm1' ? 'Sekarang picu zona yang satunya, dan lihat bedanya.' : m.manual ? 'Abort tidak berlaku lagi.' : m.abort ? 'Lepas tombolnya dan lihat hitungan berjalan lagi.' : 'Coba tahan tombol abort.');
    const hint = { normal: 'z1', alarm1: m.z1 ? 'z2' : 'z1', countdown: m.manual ? '' : 'abort', aborted: 'abort' }[m.phase];
    for (const id of ['z1', 'z2', 'abort']) $(id).classList.toggle('hi', id === hint);
  }
  const IDLE = { normal: 'Siaga', onGen: 'Menunggu PLN kembali', failStart: 'Menunggu perbaikan', tripped: 'Menunggu perbaikan', alarm1: 'Menunggu pemeriksaan petugas', done: 'Menunggu panel direset' };
  function draw() {
    const m = M[view], [name, why] = phaseInfo(m);
    (view === 'ats' ? drawATS : drawFSS)(m);
    text('state', name); text('why', why);
    text('time', m.phase === 'crank' ? 'Percobaan ' + m.attempt + ' dari ' + m.p.attempts : m.left === null ? (m.phase === 'aborted' ? 'Berhenti di ' + S.sec(Math.ceil(m.abortLeft)) : IDLE[m.phase]) : 'Sisa ' + S.clock(Math.ceil(m.left)));
    $('fill').parentNode.style.visibility = m.total ? '' : 'hidden'; $('fill').style.width = (m.total ? 100 * (1 - m.left / m.total) : 0) + '%';
    text('t', 'Waktu ' + S.clock(Math.floor(m.t)));
    $('skip').disabled = !m.next(); text('play', playing ? 'Jeda' : 'Jalankan'); $('pic').className = playing ? 'play' : '';
    const key = view + m.phase + m.log.length + JSON.stringify(m.p) + m.manual;
    if (key === drawn) return; drawn = key;
    $('steps').innerHTML = STEPS[view].map(s => { const on = s[0].includes(m.phase), v = s[2] === 'delay' && m.manual ? 'manualDelay' : s[2];
      return `<li${on ? ' class="on" aria-current="step"' : ''}><b>${esc(s[1])}</b><span>${v ? S.sec(m.p[v]) : ''}</span><p>${esc(s[3])}</p></li>`; }).join('');
    text('news', m.log[m.log.length - 1].text);
    $('log').innerHTML = m.log.map(e => `<li><time>${S.clock(e.t)}</time><span class="${e.kind}">${esc(e.text)}</span></li>`).reverse().join('');
  }

  const STATUS = { s: 'Dari ringkasan pencarian, belum dicek ke dokumen asli.', x: 'Contoh, tidak ada sumber.' };
  function drawPanels() {
    $('params').innerHTML = FIELDS[view].map(f => `<div><label for="p-${f[0]}">${esc(f[1])}</label><input id="p-${f[0]}" type="number" inputmode="decimal" min="${f[2]}" max="${f[3]}" step="${f[0] === 'attempts' ? 1 : 'any'}" value="${P[view][f[0]]}" aria-describedby="h-${f[0]}"><small id="h-${f[0]}">${f[2]} sampai ${f[3]}${f[0] === 'attempts' ? ' kali' : ''}</small></div>`).join('');
    const row = (name, val, st, note, url) => `<li><b>${esc(name)}${val ? ': ' + val : ''}</b>${esc(note)} <span class="note">${STATUS[st]}</span>${url ? ` <a href="${url}">Buka sumber</a>` : ''}</li>`;
    $('sources').innerHTML = FIELDS[view].map(f => row(f[1], f[0] === 'attempts' ? DEF[view][f[0]] + ' kali' : S.sec(DEF[view][f[0]]), f[4], f[5], f[6])).join('') + EXTRA[view].map(e => row(e[0], '', e[1], e[2], e[3])).join('');
    $('qs').innerHTML = QS[view].map((q, i) => `<div class="q"><p>${esc(q[0])}</p><div>${q[1].map((a, j) => `<button data-q="${i}" data-a="${j}">${esc(a)}</button>`).join('')}</div><p class="why" id="w${i}" aria-live="polite"></p></div>`).join('');
  }
  function show(v) {
    view = v; document.body.dataset.view = v; M.fss.holdAbort(false);
    for (const x of ['ats', 'fss']) { $('tab-' + x).setAttribute('aria-selected', x === v); $('svg-' + x).toggleAttribute('hidden', x !== v); $('acts-' + x).hidden = x !== v; }
    drawPanels(); draw();
  }

  const act = fn => () => { fn(M[view]); draw(); };
  const on = (id, fn) => $(id).addEventListener('click', act(fn));
  on('pln', m => m.setPln(!m.pln)); on('nostart', m => { m.fault.noStart = !m.fault.noStart; }); on('trip', m => m.trip()); on('both', m => m.forceBoth()); on('reset', m => m.reset());
  on('z1', m => m.detect(1)); on('z2', m => m.detect(2)); on('pull', m => m.pull()); on('doorb', m => m.setDoor(!m.door));
  on('skip', m => m.tick(m.next() || 0)); on('again', () => { M[view] = make(view); });
  $('play').addEventListener('click', () => { playing = !playing; draw(); });
  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => { speed = +b.dataset.x; seg(); }));
  const seg = () => document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.x === speed));
  for (const v of ['ats', 'fss']) $('tab-' + v).addEventListener('click', () => { location.hash = v; if (view !== v) show(v); });
  addEventListener('hashchange', () => { const v = location.hash === '#fss' ? 'fss' : 'ats'; if (v !== view) show(v); });

  const ab = $('abort'), press = v => { if (M.fss.holdAbort(v)) draw(); };
  ab.addEventListener('pointerdown', e => { try { ab.setPointerCapture(e.pointerId); } catch (x) { /* pointer already gone */ } press(true); });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) ab.addEventListener(e, () => press(false));
  ab.addEventListener('contextmenu', e => e.preventDefault());
  ab.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(true); } });
  ab.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') press(false); });

  $('params').addEventListener('change', e => {
    const f = FIELDS[view].find(x => 'p-' + x[0] === e.target.id); if (!f) return;
    const n = parseFloat(e.target.value), good = ok(f, n), h = $('h-' + f[0]);
    e.target.setAttribute('aria-invalid', !good);
    h.textContent = good ? 'Disimpan.' : 'Isi angka ' + f[2] + ' sampai ' + f[3] + (f[0] === 'attempts' ? ', tanpa koma.' : '.');
    if (good) { P[view][f[0]] = n; save(); draw(); }
  });
  $('defaults').addEventListener('click', () => { Object.assign(P[view], DEF[view]); save(); drawPanels(); draw(); });
  $('qs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const q = QS[view][b.dataset.q], right = +b.dataset.a === q[2];
    b.parentNode.querySelectorAll('button').forEach((x, j) => { x.disabled = true; if (j === q[2]) x.classList.add('yes'); });
    if (!right) b.classList.add('no'); $('w' + b.dataset.q).textContent = (right ? 'Benar. ' : 'Belum tepat. ') + q[3];
  });
  $('copy').addEventListener('click', async () => {
    const t = S.logText(M[view], (view === 'ats' ? 'Simulasi ATS dan genset' : 'Simulasi FSS') + ' (angka contoh, belum dicek ke dokumen asli)');
    try { await navigator.clipboard.writeText(t); text('copied', 'Tersalin. Tempel di Excel, nanti jadi dua kolom.'); } catch (e) { text('copied', 'Gagal menyalin. Blok catatan di bawah lalu salin manual.'); }
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(.25, (now - last) / 1000); last = now;   // a tab that was asleep does not jump ahead
    if (playing && dt > 0) { M[view].tick(dt * speed); draw(); }
    requestAnimationFrame(frame);
  }
  seg(); show(view); requestAnimationFrame(frame);
}
