/* Dompet Bryan — UI. Pages: Dompet (card stack), Riwayat, Tagihan, plus the menu pages.
   Data: store.js (phone first, Supabase copy). Auto-capture: capture.js → native PayCapture. */
(function () {
  'use strict';
  var C = window.Core, PC = window.PayCapture, CAP = window.Capacitor;
  var NATIVE = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
  var Plugins = (CAP && CAP.Plugins) || {};

  // ================= icons (lucide, ISC) =================
  var ICONS = {
    nfc: '<path d="M6 8.32a7.43 7.43 0 0 1 0 7.36"/><path d="M9.46 6.21a11.76 11.76 0 0 1 0 11.58"/><path d="M12.91 4.1a15.91 15.91 0 0 1 .01 15.8"/><path d="M16.37 2a20.16 20.16 0 0 1 0 20"/>',
    house: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    pie: '<path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"/><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/>',
    grid: '<rect width="7.5" height="7.5" x="3" y="3" rx="2"/><rect width="7.5" height="7.5" x="13.5" y="3" rx="2"/><rect width="7.5" height="7.5" x="13.5" y="13.5" rx="2"/><rect width="7.5" height="7.5" x="3" y="13.5" rx="2"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    landmark: '<path d="M10 18v-7"/><path d="M11.12 2.198a2 2 0 0 1 1.76.006l7.866 3.847c.476.233.31.949-.22.949H3.474c-.53 0-.695-.716-.22-.949z"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M3 22h18"/><path d="M6 18v-7"/>',
    smartphone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
    piggy: '<path d="M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z"/><path d="M16 10h.01"/><path d="M2 8v1a2 2 0 0 0 2 2h1"/>',
    banknote: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    chevl: '<path d="m15 18-6-6 6-6"/>', chevr: '<path d="m9 18 6-6-6-6"/>', chevd: '<path d="m6 9 6 6 6-6"/>', chevu: '<path d="m18 15-6-6-6 6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    arrowne: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
    up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    down: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    swap: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    sheet: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1"/>',
    utensils: '<path d="M5 3v5a3 3 0 0 0 6 0V3"/><path d="M8 3v18"/><path d="M19 21V3c-2.2 0-4 2.4-4 6.5V14h4"/>',
    coffee: '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/>',
    bus: '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
    car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    wifi: '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>',
    book: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    shirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    dumbbell: '<rect x="5" y="6" width="3.5" height="12" rx="1.5"/><rect x="15.5" y="6" width="3.5" height="12" rx="1.5"/><path d="M2.5 10v4"/><path d="M21.5 10v4"/><path d="M8.5 12h7"/>',
    film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
    plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
    briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
    laptop: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    dots: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    sliders: '<path d="M21 4h-7"/><path d="M10 4H3"/><path d="M21 12h-9"/><path d="M8 12H3"/><path d="M21 20h-5"/><path d="M12 20H3"/><path d="M14 2v4"/><path d="M8 10v4"/><path d="M16 18v4"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    backspace: '<path d="M10 5a2 2 0 0 0-1.344.519l-6.328 5.74a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z"/><path d="m12 9 6 6"/><path d="m18 9-6 6"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    star: '<circle cx="12" cy="12" r="10"/><path d="m12 7 1.5 3.1 3.4.5-2.45 2.4.58 3.4L12 14.8l-3.03 1.6.58-3.4L7.1 10.6l3.4-.5z"/>',
    card: '<rect width="20" height="14" x="2" y="5" rx="2.5"/><path d="M2 10h20"/>',
    cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    lines: '<path d="M3 6h18"/><path d="M6 12h12"/><path d="M9 18h6"/>',
    calclock: '<path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h5"/><path d="M17.5 17.5 16 16.3V14"/><circle cx="16" cy="16" r="6"/>',
    sort: '<path d="m3 16 4 4 4-4"/><path d="M7 20V4"/><path d="m21 8-4-4-4 4"/><path d="M17 4v16"/>',
    stackv: '<rect x="4" y="8" width="16" height="13" rx="3"/><path d="M6 5h12"/><path d="M8 2h8"/>',
    calgrid: '<rect width="18" height="17" x="3" y="4" rx="2.5"/><path d="M3 9h18"/><path d="M7.5 13h.01M12 13h.01M16.5 13h.01M7.5 17h.01M12 17h.01M16.5 17h.01"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    layout: '<rect width="7" height="9" x="3" y="3" rx="1.5"/><rect width="7" height="5" x="14" y="3" rx="1.5"/><rect width="7" height="9" x="14" y="12" rx="1.5"/><rect width="7" height="5" x="3" y="16" rx="1.5"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>'
  };
  ICONS.home = ICONS.house;
  function icon(n, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || ICONS.dots) + '</svg>'; }

  // ================= category glyphs (Montra's own, duotone) =================
  // .f = soft tinted body, .k = solid detail, plain paths = 2px rounded stroke. Keys match the stored icon names.
  var CAT_GLYPH = {
    utensils: '<path class="f" d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="m14.5 8.5 5.5-6"/><path d="m11 8.5 4.5-6.5"/>',
    coffee: '<path class="f" d="M4 8h12v6.5A5.5 5.5 0 0 1 10.5 20h-1A5.5 5.5 0 0 1 4 14.5Z"/><path d="M4 8h12v6.5A5.5 5.5 0 0 1 10.5 20h-1A5.5 5.5 0 0 1 4 14.5Z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 2.5v2.5M12 2.5v2.5"/>',
    bus: '<path class="f" d="M3.5 11.5H11l1.5 4.5H5.5a2 2 0 0 1-2-2Z"/><path d="M3.5 11.5H11l1.5 4.5H5.5a2 2 0 0 1-2-2Z"/><path d="M12.5 16H15l2.5-9H15"/><path d="M17.5 7l1.5 10"/><circle class="k" cx="6" cy="18.5" r="2.5"/><circle class="k" cx="19" cy="18.5" r="2.5"/>',
    car: '<path class="f" d="M2.5 16.5V13a2 2 0 0 1 1.5-1.9l2.6-.7 2.2-3.1a2 2 0 0 1 1.6-.8h4.5a2 2 0 0 1 1.5.7l2.7 3.2 1.4.4A2 2 0 0 1 21.5 13v3.5Z"/><path d="M2.5 16.5V13a2 2 0 0 1 1.5-1.9l2.6-.7 2.2-3.1a2 2 0 0 1 1.6-.8h4.5a2 2 0 0 1 1.5.7l2.7 3.2 1.4.4A2 2 0 0 1 21.5 13v3.5Z"/><path d="M6.6 10.4h12"/><path d="M12.5 7v3.4"/><circle class="k" cx="7" cy="17" r="2.4"/><circle class="k" cx="17" cy="17" r="2.4"/>',
    home: '<path class="f" d="M4 10.5 12 4l8 6.5V20H4Z"/><path d="M4 10.5 12 4l8 6.5V20H4Z"/><rect class="k" x="10" y="14" width="4" height="6" rx="1"/>',
    zap: '<path class="f" d="M13.5 2 4.5 13.5h7l-1 8.5 9-11.5h-7Z"/><path d="M13.5 2 4.5 13.5h7l-1 8.5 9-11.5h-7Z"/>',
    wifi: '<rect class="k" x="3" y="14" width="4.5" height="6.5" rx="1.4"/><rect class="k" x="9.75" y="9" width="4.5" height="11.5" rx="1.4"/><rect class="f" x="16.5" y="3.5" width="4.5" height="17" rx="1.4"/><rect x="16.5" y="3.5" width="4.5" height="17" rx="1.4"/>',
    book: '<path class="f" d="M12 4 22 9l-10 5L2 9Z"/><path d="M12 4 22 9l-10 5L2 9Z"/><path d="M6 11v4.5c0 1.6 2.7 3 6 3s6-1.4 6-3V11"/><path d="M22 9v5.5"/>',
    bag: '<path class="f" d="M4.5 8h15l-1 12.5h-13Z"/><path d="M4.5 8h15l-1 12.5h-13Z"/><path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5"/>',
    shirt: '<path class="f" d="M8.5 3.5 3 6.5l2 4.5 2-1V20h10V10l2 1 2-4.5-5.5-3a3.5 3.5 0 0 1-7 0Z"/><path d="M8.5 3.5 3 6.5l2 4.5 2-1V20h10V10l2 1 2-4.5-5.5-3a3.5 3.5 0 0 1-7 0Z"/>',
    heart: '<path class="f" d="M12 20.5S3 15 3 9a4.5 4.5 0 0 1 9-1.6A4.5 4.5 0 0 1 21 9c0 6-9 11.5-9 11.5Z"/><path d="M12 20.5S3 15 3 9a4.5 4.5 0 0 1 9-1.6A4.5 4.5 0 0 1 21 9c0 6-9 11.5-9 11.5Z"/><path d="M12 10v5M9.5 12.5h5"/>',
    dumbbell: '<rect class="k" x="3.5" y="6.5" width="4.5" height="11" rx="1.6"/><rect class="k" x="16" y="6.5" width="4.5" height="11" rx="1.6"/><path d="M8 12h8"/><path d="M1.75 10v4M22.25 10v4"/>',
    film: '<path class="f" d="M3 7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v3a2 2 0 0 0 0 4v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a2 2 0 0 0 0-4Z"/><path d="M3 7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v3a2 2 0 0 0 0 4v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a2 2 0 0 0 0-4Z"/><path d="M15.5 8v1M15.5 11.5v1M15.5 15v1"/><path class="k" d="M7.5 9.5v5l4.5-2.5Z"/>',
    receipt: '<path class="f" d="M5 2.5h14V21l-2.3-1.5-2.4 1.5-2.3-1.5-2.3 1.5-2.4-1.5L5 21Z"/><path d="M5 2.5h14V21l-2.3-1.5-2.4 1.5-2.3-1.5-2.3 1.5-2.4-1.5L5 21Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    gift: '<rect class="f" x="4" y="10.5" width="16" height="10" rx="1.5"/><rect x="4" y="10.5" width="16" height="10" rx="1.5"/><rect x="3" y="7" width="18" height="3.5" rx="1"/><path d="M12 7v13.5"/><path d="M12 7C11 4 7 3.5 7 5.5S10 7 12 7c2 0 5 .5 5-1.5S13 4 12 7Z"/>',
    plane: '<path class="f" d="M2.5 11 21 3l-6 18-3.5-7.5Z"/><path d="M2.5 11 21 3l-6 18-3.5-7.5Z"/><path d="m11.5 13.5 9.5-10.5"/>',
    coins: '<ellipse class="f" cx="12" cy="6" rx="7" ry="3"/><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v4.5c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 10.5V15c0 1.7 3.1 3 7 3s7-1.3 7-3v-4.5"/>',
    briefcase: '<rect class="f" x="3" y="7" width="18" height="13" rx="2.5"/><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M3 12.5h18"/><rect class="k" x="10.25" y="11" width="3.5" height="3" rx=".8"/>',
    laptop: '<rect class="f" x="4.5" y="4.5" width="15" height="11" rx="1.5"/><rect x="4.5" y="4.5" width="15" height="11" rx="1.5"/><path d="M2.5 19.5h19l-2-4h-15Z"/>',
    piggy: '<ellipse class="f" cx="11.5" cy="13" rx="8" ry="6"/><ellipse cx="11.5" cy="13" rx="8" ry="6"/><path d="M7.5 18.5V21M15.5 18.5V21"/><path d="M19.5 11.5h1.5v3h-1.5"/><circle class="k" cx="11.5" cy="4" r="2"/><circle class="k" cx="15" cy="11.5" r="1"/>',
    smartphone: '<rect class="f" x="6" y="2.5" width="12" height="19" rx="3"/><rect x="6" y="2.5" width="12" height="19" rx="3"/><rect class="k" x="10" y="17" width="4" height="1.8" rx=".9"/>',
    wallet: '<rect class="f" x="3" y="6" width="18" height="14" rx="3"/><rect x="3" y="6" width="18" height="14" rx="3"/><path d="M5 6l9-3 1.5 3"/><path d="M21 10.5h-4a2.5 2.5 0 0 0 0 5h4"/><circle class="k" cx="17" cy="13" r="1.2"/>',
    tag: '<path class="f" d="M3 4a1 1 0 0 1 1-1h7.5L21 12.5 12.5 21 3 11.5Z"/><path d="M3 4a1 1 0 0 1 1-1h7.5L21 12.5 12.5 21 3 11.5Z"/><circle class="k" cx="7.5" cy="7.5" r="1.8"/>',
    dots: '<rect class="k" x="3.5" y="3.5" width="7" height="7" rx="2.2"/><rect class="k" x="13.5" y="3.5" width="7" height="7" rx="2.2"/><rect class="k" x="3.5" y="13.5" width="7" height="7" rx="2.2"/><rect class="f" x="13.5" y="13.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2.2"/>'
  };
  function catIcon(n, cls) { return CAT_GLYPH[n] ? '<svg class="ic cg ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + CAT_GLYPH[n] + '</svg>' : icon(n, cls); }

  // ================= language + constants =================
  function L(id, en) { return S.lang === 'en' ? en : id; }
  var WK = { cash: [['Cash', 'Cash'], 'banknote'], bank: [['Bank', 'Bank'], 'landmark'], ewallet: [['E-wallet', 'E-wallet'], 'smartphone'], tabungan: [['Tabungan', 'Savings'], 'piggy'], lainnya: [['Lainnya', 'Other'], 'wallet'] };
  var WC = [['merah', 'Hitam api', 'Ember black'], ['biru', 'Biru malam', 'Night blue'], ['oranye', 'Kuning', 'Yellow'], ['grafit', 'Platinum', 'Platinum'], ['hijau', 'Hijau', 'Green'], ['teal', 'Tosca', 'Teal'], ['ungu', 'Pelangi', 'Prism'], ['pink', 'Pink', 'Pink']];
  var SLOT_HEX = ['#8E8E96', '#3D74D4', '#E07043', '#3AA58F', '#E2A232', '#DB7EA2', '#3A8A2C', '#5A47C8', '#D2504C'];
  var BILL_HEX = ['#3FA27A', '#D73E3E', '#4CB463', '#2F5FC7', '#1C2A8C', '#E23B46', '#3B6EA8', '#4AA3DE', '#2D4B9A', '#D27C5E', '#3349C8', '#8E5BD0', '#E08A2E', '#2E2E33'];
  var CAT_ICONS = ['utensils', 'coffee', 'bus', 'car', 'home', 'zap', 'wifi', 'book', 'bag', 'shirt', 'heart', 'dumbbell', 'film', 'receipt', 'gift', 'plane', 'coins', 'briefcase', 'laptop', 'piggy', 'smartphone', 'wallet', 'tag', 'dots'];
  var SUGGEST = [['Cash', 'cash', 'hijau'], ['BCA', 'bank', 'biru'], ['GoPay', 'ewallet', 'teal'], ['ShopeePay', 'ewallet', 'oranye'], ['OVO', 'ewallet', 'ungu'], ['DANA', 'ewallet', 'biru'], ['BRI', 'bank', 'biru'], ['Mandiri', 'bank', 'oranye'], ['Tabungan', 'tabungan', 'grafit']];
  var DEF_CATS = {
    makan: ['Makan & Minum', 'Food & Drinks', 'out', 'utensils', 2], transport: ['Transportasi', 'Transport', 'out', 'bus', 1], kost: ['Kost & Tagihan', 'Rent & Bills', 'out', 'home', 7],
    pulsa: ['Pulsa & Internet', 'Phone & Internet', 'out', 'wifi', 6], kuliah: ['Kuliah', 'College', 'out', 'book', 4], belanja: ['Belanja', 'Shopping', 'out', 'bag', 5],
    kesehatan: ['Kesehatan & Perawatan', 'Health & Care', 'out', 'heart', 3], gym: ['Gym & Olahraga', 'Gym & Sports', 'out', 'dumbbell', 8], hiburan: ['Hiburan', 'Entertainment', 'out', 'film', 3],
    admin: ['Biaya Admin', 'Admin Fees', 'out', 'receipt', 4], 'lainnya-out': ['Lainnya', 'Other', 'out', 'dots', 1], saku: ['Uang Saku / Kiriman', 'Allowance', 'in', 'coins', 1],
    gaji: ['Gaji', 'Salary', 'in', 'briefcase', 3], freelance: ['Freelance & Proyek', 'Freelance & Projects', 'in', 'laptop', 7], hadiah: ['Hadiah & Bonus', 'Gifts & Bonus', 'in', 'gift', 5], 'lainnya-in': ['Lainnya', 'Other', 'in', 'dots', 4]
  };
  // payment sources the phone listens to (packages per NATIVE.md); label, packages, wallet name hint
  var SOURCES = [
    ['gopay', 'GoPay', ['com.gojek.app', 'com.gojek.gopay'], true],
    ['shopeepay', 'ShopeePay', ['com.shopee.id', 'com.shopeepay.id'], true],
    ['bca', 'BCA', ['com.bca.mybca.omni.android', 'com.bca'], true],
    ['sms', L0('SMS bank', 'Bank SMS'), ['com.google.android.apps.messaging', 'com.samsung.android.messaging', 'com.android.mms'], true],
    ['ovo', 'OVO', ['ovo.id'], false], ['dana', 'DANA', ['id.dana'], false], ['bri', 'BRImo', ['id.co.bri.brimo'], false],
    ['mandiri', "Livin' Mandiri", ['id.bmri.livin'], false], ['bni', 'BNI wondr', ['id.bni.wondr', 'src.com.bni'], false],
    ['seabank', 'SeaBank', ['id.co.bankbkemobile.digitalbank'], false], ['jago', 'Jago', ['com.jago.digitalBanking'], false], ['blu', 'blu', ['com.bcadigital.blu'], false]
  ];
  function L0(id) { return id; }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ================= utils =================
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('dompet:ui:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('dompet:ui:' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
  function today() { return C.todayKey(); }
  function thisYM() { return C.ymOf(today()); }
  function cvar(slot) { return 'var(--s' + (slot || 0) + ')'; }
  // categories have no colour of their own: charts colour them by rank (biggest first), grey for the rest
  function rankHex(i) { return SLOT_HEX[1 + (i % 8)]; }
  function errEl(id) { return '<p class="err" id="' + id + '-err" role="alert">' + icon('alert', 'sm') + '<span></span></p>'; }
  function opt(v, label, cur) { return '<option value="' + esc(v) + '"' + (cur === v ? ' selected' : '') + '>' + esc(label) + '</option>'; }
  function selectHtml(id, label, options, attrs) { return '<div class="select"><label class="sr" for="' + id + '">' + esc(label) + '</label><select id="' + id + '" class="input"' + (attrs || '') + '>' + options + '</select>' + icon('chevd') + '</div>'; }
  function segHtml(name, opts, cur, label, change) {
    return '<div class="seg" role="radiogroup" aria-label="' + esc(label) + '">' + opts.map(function (o) {
      return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (cur === o[0] ? ' checked' : '') + (change ? ' data-change="' + change + '"' : '') + '><span>' + o[1] + '</span></label>';
    }).join('') + '</div>';
  }
  function optional() { return ' <span class="muted">' + L('(boleh kosong)', '(optional)') + '</span>'; }
  function pctTxt(v, total) { if (!total) return '0%'; var p = v / total * 100; return C.decimal(p >= 10 || p === 0 ? Math.round(p) : Math.round(p * 10) / 10) + '%'; }

  // money in the Worthful style: no space after Rp, minus before it
  function rp(n) { n = Math.round(n || 0); return (n < 0 ? '-' : '') + 'Rp' + C.num(n); }
  function rpS(n) { n = Math.round(n || 0); return (n > 0 ? '+' : n < 0 ? '-' : '') + 'Rp' + C.num(n); }
  function M(n) { return S.hide ? 'Rp•••••' : rp(n); }
  function MS(n) { return S.hide ? (n < 0 ? '-' : n > 0 ? '+' : '') + 'Rp••••' : rpS(n); }
  function MC(n) { return S.hide ? 'Rp•••' : 'Rp' + C.compact(n); }

  // ================= state =================
  function emptyMeta() { return { wallets: {}, categories: {}, budgets: {}, recurring: {}, goals: {}, debts: {}, settings: {} }; }
  var PAGES = ['wallet', 'hist', 'bills', 'overview', 'budget', 'goals', 'debts', 'cats', 'wallets', 'auto', 'settings'];
  var S = {
    page: LS.get('page', 'wallet'), hide: LS.get('hide', false), lang: LS.get('lang', 'id') === 'en' ? 'en' : 'id', theme: LS.get('theme', 'auto'),
    meta: emptyMeta(), months: {}, txs: [], flows: [], bal: {}, txIndex: {},
    hist: { ym: thisYM(), kind: 'out', view: LS.get('hview', 'donut'), cat: '', wallet: '', q: '', day: '', limit: 120 },
    bills: { ym: thisYM(), view: LS.get('bview', 'list'), open: '', day: '', sort: 'due' },
    wsel: LS.get('wsel', ''), sumOpen: false, ovYM: '', menu: null, debtTab: 'lent',
    caps: [], capStatus: null, flashId: null, enter: true, booting: true
  };
  if (PAGES.indexOf(S.page) < 0) S.page = 'wallet';
  C.setLang(S.lang);

  var store = new window.Store().load();
  // the built-in key (config.local.js) only syncs from the real Android app: a browser preview full of
  // demo data once pushed that demo data over the real cloud copy (16 Dec 2026)
  var IS_APP = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  var BUILT = IS_APP && window.DOMPET_CONFIG && window.DOMPET_CONFIG.supabase;
  // keep the APK's built-in key on the phone: an over-the-air web update (update.js) never carries config.local.js
  if (BUILT && BUILT.url && BUILT.anon && BUILT.key) LS.set('cloud', BUILT);
  var CLOUD = BUILT || LS.get('cloud', null);
  store.configure(CLOUD);

  function rebuild() {
    S.meta = store.metaDocs();
    S.months = store.months();
    S.txs = C.flatten(S.months);
    S.flows = C.flows(S.txs);
    S.bal = C.balances(S.meta.wallets, S.txs);
    S.txIndex = {};
    for (var i = 0; i < S.txs.length; i++) S.txIndex[S.txs[i].id] = S.txs[i];
    var dl = S.meta.settings.lang;
    if ((dl === 'en' || dl === 'id') && dl !== S.lang) { S.lang = dl; C.setLang(dl); LS.set('lang', dl); }
  }
  function byOrder(a, b) { return (a.order || 0) - (b.order || 0) || (a.createdAt || 0) - (b.createdAt || 0) || String(a.name).localeCompare(String(b.name)); }
  function listOf(obj, keep) { return Object.keys(obj || {}).map(function (id) { var o = { id: id }; for (var k in obj[id]) o[k] = obj[id][k]; return o; }).filter(keep).sort(byOrder); }
  function walletsList(all) { return listOf(S.meta.wallets, function (w) { return w.name && (all || !w.archived); }); }
  function catsList(type, all) { return listOf(S.meta.categories, function (c) { return c.name && c.type === type && (all || !c.archived); }); }
  function liveList(obj) { return listOf(obj, function (x) { return !x.deleted; }); }
  function cat(id) {
    var c = S.meta.categories[id];
    if (c) return c;
    if (id === 'admin') return { name: 'Biaya Admin', icon: 'receipt', type: 'out' };
    return { name: L('Tanpa kategori', 'No category'), icon: 'tag' };
  }
  function catName(id, c) { c = c || cat(id); var d = DEF_CATS[id]; if (d && S.lang === 'en' && c.name === d[0]) return d[1]; return c.name; }
  function wname(id) { var w = S.meta.wallets[id]; return w ? w.name : L('Wallet terhapus', 'Deleted wallet'); }
  var CHIP = '<span class="chip-m" aria-hidden="true"><svg viewBox="0 0 46 35"><path d="M0 11.5h15M0 23.5h15M31 11.5h15M31 23.5h15M23 0v8M23 27v8M15 8h16v19H15z"/></svg></span>';
  function cardType(k) { return k === 'bank' ? 'Debit' : kindLabel(k); }
  function kindLabel(k) { var n = (WK[k] || WK.lainnya)[0]; return L(n[0], n[1]); }
  function settings() { return S.meta.settings || {}; }
  function autoCfg() { var a = settings().auto; return a && typeof a === 'object' ? a : {}; }

  // ================= theme =================
  function applyTheme() {
    var root = document.documentElement;
    var dark = S.theme === 'dark' || (S.theme === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
    var meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', dark ? '#000000' : '#F2F2F7');
    if (Plugins.SystemBars && Plugins.SystemBars.setStyle) { try { Plugins.SystemBars.setStyle({ style: dark ? 'DARK' : 'LIGHT' }); } catch (e) { /* older shell */ } }
  }
  if (window.matchMedia) { try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (S.theme === 'auto') applyTheme(); }); } catch (e) { /* old webview */ } }

  // ================= writes =================
  function saveTx(id, tx) { store.putTx(id, tx); }
  function patchTx(id, p) { store.patchTx(id, p); }
  function saveMeta(doc, key, val, replace) { store.patchMeta(doc, key, val, replace); }
  function saveSettings(p) { store.patchSettings(p); }
  function saveAuto(p) { var a = JSON.parse(JSON.stringify(autoCfg())); for (var k in p) a[k] = p[k]; saveSettings({ auto: a }); }

  // ================= render shell =================
  var view = document.getElementById('view');
  var lastPage = null;
  function render() {
    document.documentElement.lang = S.lang;
    var html;
    if (!hasData()) html = viewOnboard();
    else if (S.page === 'hist') html = viewHist();
    else if (S.page === 'bills') html = viewBills();
    else if (S.page === 'overview') html = viewOverview();
    else if (S.page === 'budget') html = viewBudget();
    else if (S.page === 'goals') html = viewGoals();
    else if (S.page === 'debts') html = viewDebts();
    else if (S.page === 'cats') html = viewCats();
    else if (S.page === 'wallets') html = viewWallets();
    else if (S.page === 'auto') html = viewAuto();
    else if (S.page === 'settings') html = viewSettings();
    else html = viewWallet();
    var entering = lastPage !== S.page || S.enter;
    var mo = window.Motion ? window.Motion.before(view, lastPage !== S.page && lastPage !== null) : null;
    view.className = entering && !reduceMotion ? 'enter' : '';
    lastPage = S.page; S.enter = false;
    view.innerHTML = syncPill() + html;
    renderDock();
    if (mo) window.Motion.after(mo);
    S.flashId = null;
  }
  function hasData() { return walletsList(true).length > 0; }
  function go(page, opts) {
    S.page = page; LS.set('page', page); S.enter = true; S.menu = null;
    if (opts) for (var k in opts) S[k] = opts[k];
    render(); window.scrollTo(0, 0);
  }
  function header(title, opts) {
    opts = opts || {};
    if (!opts.back) opts.plain = true; // the dock reaches every main page in one tap, so the title is no longer a page menu
    return '<header class="ph"><button class="ph-title' + (opts.plain ? ' plain' : '') + '" data-act="' + (opts.back ? 'back' : 'switch') + '"' + (opts.back ? ' aria-label="' + L('Kembali', 'Back') + '"' : ' aria-haspopup="menu"') + '>' +
      (opts.back ? icon('chevl') : '') + '<span>' + esc(title) + '</span>' + (opts.back || opts.plain ? '' : icon('chevd')) + '</button><span class="ph-sp"></span>' + (opts.right || '') + '</header>';
  }
  function capsule(inner) { return '<div class="capsule">' + inner + '</div>'; }
  function eyeBtn() { return '<button class="round" data-act="hide" aria-pressed="' + S.hide + '" aria-label="' + (S.hide ? L('Tampilkan angka', 'Show amounts') : L('Sembunyikan angka', 'Hide amounts')) + '">' + icon(S.hide ? 'eyeoff' : 'eye') + '</button>'; }
  function syncPill() {
    if (!store.canSync()) return '';
    var n = store.pendingCount();
    if (store.state.syncing && n) return '<div class="syncp"><span><i class="spin"></i>' + L('Menyimpan ke cloud…', 'Saving to the cloud…') + '</span></div>';
    if (n && store.state.offline) return '<div class="syncp"><span>' + icon('cloud', 'sm') + L(n + ' perubahan menunggu sinyal', n + ' changes waiting for signal') + '</span></div>';
    if (store.state.error) return '<div class="syncp"><span class="out-t">' + icon('alert', 'sm') + L('Sync gagal. Cek Pengaturan.', 'Sync failed. Check Settings.') + '</span></div>';
    return '';
  }

  // ================= dock + menu =================
  var MAIN = [['wallet', 'card', ['Dompet', 'Wallets']], ['hist', 'clock', ['Riwayat', 'History']], ['bills', 'calclock', ['Tagihan', 'Bills']]];
  var MORE = [['overview', 'layout', ['Ringkasan', 'Overview']], ['budget', 'gauge', ['Budget', 'Budgets']], ['goals', 'target', ['Target tabungan', 'Savings goals']], ['debts', 'users', ['Utang-piutang', 'Debts']],
    ['cats', 'tag', ['Kategori', 'Categories']], ['auto', 'zap', ['Auto-catat', 'Auto-capture']], ['settings', 'gear', ['Pengaturan', 'Settings']]];
  function pageMeta(p) { var all = MAIN.concat(MORE); for (var i = 0; i < all.length; i++) if (all[i][0] === p) return all[i]; return all[0]; }
  function pendingCaps() { return S.caps.filter(function (c) { return c.status === 'pending' || c.status === 'manual'; }); }
  function dockGo(m) { return '<button class="dock-b' + (S.page === m[0] ? ' cur' : '') + '" data-act="go" data-v="' + m[0] + '" aria-label="' + L(m[2][0], m[2][1]) + '"' + (S.page === m[0] ? ' aria-current="page"' : '') + '>' + icon(m[1]) + '</button>'; }
  function renderDock() {
    var dock = document.getElementById('dock');
    if (!hasData()) { dock.innerHTML = ''; return; }
    var np = pendingCaps().length;
    // one tap to each main page; the icons never change, the current page is marked instead
    dock.innerHTML = MAIN.slice(0, 2).map(dockGo).join('') +
      '<button class="dock-b main" data-act="add" aria-label="' + L('Catat transaksi baru', 'Add a transaction') + '">' + icon('plus') + '</button>' + dockGo(MAIN[2]) +
      '<button class="dock-b" data-act="menu" data-v="more" aria-label="' + L('Menu lainnya', 'More') + '" aria-expanded="' + (S.menu === 'more') + '">' + icon(S.menu === 'more' ? 'x' : 'grid') + (np && S.menu !== 'more' ? '<span class="cnt">' + np + '</span>' : '') + '</button>';
    var menu = document.getElementById('menu'), scrim = document.getElementById('scrim');
    clearTimeout(renderDock.t);
    if (!S.menu) {
      scrim.classList.remove('on');
      // let the pills shrink back into the dock before hiding them
      if (!menu.hidden && !reduceMotion) { menu.classList.add('out'); renderDock.t = setTimeout(function () { menu.hidden = true; menu.classList.remove('out'); }, 170); }
      else menu.hidden = true;
      return;
    }
    menu.classList.remove('out'); menu.className = S.menu === 'main' ? 'm-main' : 'm-more';
    var items = S.menu === 'main' ? MAIN : MORE;
    menu.style.right = ''; menu.style.left = '';
    if (S.menu === 'main') { menu.style.left = 'max(16px, calc(50vw - 125px))'; menu.style.right = 'auto'; menu.style.alignItems = 'flex-start'; }
    else menu.style.alignItems = 'flex-end';
    menu.innerHTML = items.slice().reverse().map(function (m, i) {
      var badge = m[0] === 'auto' && np ? ' <span class="cnt" style="position:static;min-width:22px;height:22px;border-radius:11px;background:var(--blue);color:#fff;font-size:12px;display:inline-flex;align-items:center;justify-content:center;padding:0 6px">' + np + '</span>' : '';
      var inner = S.menu === 'main' ? '<span class="mi-ic">' + icon(m[1]) + '</span>' + L(m[2][0], m[2][1]) + badge : L(m[2][0], m[2][1]) + badge + '<span class="mi-ic">' + icon(m[1]) + '</span>';
      return '<button class="menu-i' + (S.page === m[0] ? ' cur' : '') + '" role="menuitem" data-act="go" data-v="' + m[0] + '" style="animation-delay:' + ((items.length - 1 - i) * 0.035) + 's' + (S.menu === 'main' ? ';padding:0 20px 0 8px' : '') + '">' + inner + '</button>';
    }).join('');
    menu.hidden = false; scrim.classList.add('on');
  }

  // ================= transaction rows =================
  // o.wallet: drawn on that wallet's own card, so the row says when instead of which wallet
  function txMeta(t, o) {
    var m = { slot: 0, ic: 'tag', tag: '' };
    var own = (o && o.wallet) || '', wf = own || (S.page === 'hist' ? S.hist.wallet : '');
    if (t.type === 'transfer') {
      m.title = L('Transfer ke ', 'Transfer to ') + wname(t.toWallet); m.ic = 'arrowne'; m.slot = 1;
      if (own && t.toWallet === own) m.title = L('Transfer dari ', 'Transfer from ') + wname(t.wallet);
      m.sub = own ? dayHead(t.date) + (t.note ? ' · ' + t.note : '') : wname(t.wallet) + (t.note ? ' · ' + t.note : '');
      if (wf && t.toWallet === wf) { m.amt = MS(t.amount); m.cls = 'in-t'; } else { m.amt = MS(-t.amount); m.cls = wf ? 'out-t' : ''; }
      return m;
    }
    var c = null;
    if (t.adjust) { m.title = L('Penyesuaian saldo', 'Balance adjustment'); m.ic = 'sliders'; }
    else if (t.debt) {
      var d = S.meta.debts[t.debt], p = d ? d.person : L('seseorang', 'someone'), lent = d ? d.direction === 'lent' : t.type === 'out';
      m.title = t.debtRole === 'pay' ? (lent ? L(p + ' bayar utang', p + ' paid back') : L('Bayar utang ke ' + p, 'Paid back ' + p)) : (lent ? L('Pinjamkan ke ' + p, 'Lent to ' + p) : L('Pinjam dari ' + p, 'Borrowed from ' + p));
      m.ic = 'users'; m.slot = 7; m.tag = L('Utang', 'Debt');
    } else {
      c = cat(t.category); m.ic = c.icon; m.cg = true;
      m.title = t.note || catName(t.category, c);
      if (t.recurring) m.tag = L('Rutin', 'Bill');
    }
    m.sub = own ? dayHead(t.date) : (c && t.note ? catName(t.category, c) + ' · ' : '') + wname(t.wallet);
    m.amt = MS(t.type === 'out' ? -t.amount : t.amount);
    m.cls = t.type === 'out' ? 'out-t' : 'in-t';
    return m;
  }
  function txRow(t, o) {
    var m = txMeta(t, o);
    return '<button class="tx' + (S.flashId === t.id ? ' flash' : '') + '" data-act="tx-edit" data-id="' + esc(t.id) + '">' +
      '<span class="tile" style="--c:' + cvar(m.slot) + '">' + (m.cg ? catIcon : icon)(m.ic) + (t.auto ? '<span class="auto" title="' + L('Dicatat otomatis', 'Auto-captured') + '">' + icon('zap') + '</span>' : '') + '</span>' +
      '<span class="tx-main"><span class="tx-t"><span style="overflow:hidden;text-overflow:ellipsis">' + esc(m.title) + '</span>' + (m.tag ? '<span class="tag">' + m.tag + '</span>' : '') + '</span><span class="tx-s">' + esc(m.sub) + '</span></span>' +
      '<span class="tx-a ' + m.cls + '">' + m.amt + (t.fee > 0 ? '<small>+ admin ' + M(t.fee) + '</small>' : '') + '</span></button>';
  }
  function dayTotal(list) {
    var n = 0;
    list.forEach(function (t) {
      if (t.adjust || t.debt) return;
      if (t.type === 'out') n -= t.amount; else if (t.type === 'in') n += t.amount; else if (t.type === 'transfer' && t.fee) n -= t.fee;
    });
    return n;
  }
  function dayHead(d) {
    var td = today();
    if (d === td) return L('Hari ini', 'Today');
    if (d === C.addDays(td, -1)) return L('Kemarin', 'Yesterday');
    return shortDay(d);
  }
  function shortDay(d) {
    var td = today();
    var dt = C.parseKey(d), N = C.NAMES[S.lang];
    var dn = N.days[dt.getDay()].slice(0, 3);
    return S.lang === 'en' ? dn + ', ' + N.short[dt.getMonth()] + ' ' + dt.getDate() + (d.slice(0, 4) !== td.slice(0, 4) ? ' ' + d.slice(0, 4) : '') : dn + ', ' + dt.getDate() + ' ' + N.short[dt.getMonth()] + (d.slice(0, 4) !== td.slice(0, 4) ? ' ' + d.slice(0, 4) : '');
  }
  function dm(d) { var n = +d.slice(8, 10), m = C.monthName(d.slice(0, 7), true); return L(n + ' ' + m, m + ' ' + n); } // 22 Des / Dec 22
  function groupedByDay(list) {
    var html = '', i = 0;
    while (i < list.length) {
      var d = list[i].date, grp = [];
      while (i < list.length && list[i].date === d) grp.push(list[i++]);
      var tot = dayTotal(grp);
      html += '<div class="day-h"><span>' + dayHead(d) + '</span><span class="num">' + (tot ? MS(tot) : '') + '</span></div><div class="rows">' + grp.map(txRow).join('') + '</div>';
    }
    return html;
  }
  function emptyCard(title, text, action) { return '<div class="card empty"><h3>' + esc(title) + '</h3>' + (text ? '<p>' + text + '</p>' : '') + (action || '') + '</div>'; }

  // ================= onboarding =================
  function viewOnboard() {
    var syncing = store.canSync() && (store.state.syncing || S.booting);
    var body = '<div class="card stack" style="padding:24px">' +
      '<h2 style="margin:0;font-size:26px;letter-spacing:-.02em">' + L('Selamat datang di Dompet Bryan', 'Welcome to Dompet Bryan') + '</h2>';
    if (syncing) body += '<p class="ink2" style="margin:0"><span class="spin" style="vertical-align:-3px;margin-right:8px"></span>' + L('Mengambil datamu dari cloud…', 'Fetching your data from the cloud…') + '</p></div>';
    else {
      body += '<p class="ink2" style="margin:0">' + (store.canSync() ? L('Di cloud belum ada data. Pilih cara mulai:', 'There is no data in the cloud yet. Pick how to start:') : L('Pilih cara mulai:', 'Pick how to start:')) + '</p>' +
        (store.canSync() ? '<button class="btn soft full" data-act="sync-now">' + icon('cloud') + L('Coba ambil dari cloud lagi', 'Try the cloud again') + '</button>' : '') +
        '<label class="btn soft full" style="cursor:pointer">' + icon('upload') + L('Pulihkan dari file backup', 'Restore from a backup file') + '<input type="file" accept=".json,application/json" data-change="restore-file" class="sr"></label>' +
        '<button class="btn primary" data-act="fresh-start">' + icon('plus') + L('Mulai baru', 'Start fresh') + '</button></div>' +
        '<p class="hint" style="margin:14px 8px">' + L('File backup dari Dompet Bryan versi artifact juga bisa dipakai (Lainnya → Backup & pindah data → Download backup).', 'A backup file from the artifact version of Dompet Bryan works too.') + '</p>';
    }
    return header('Dompet', { plain: true }) + body;
  }

  // ================= Dompet (wallet stack) =================
  function streak() {
    var days = {}; S.txs.forEach(function (t) { days[t.date] = 1; });
    var d = today(), n = 0;
    if (!days[d]) d = C.addDays(d, -1);
    while (days[d]) { n++; d = C.addDays(d, -1); }
    return n;
  }
  function budgetRows(ms) {
    var rows = [];
    catsList('out', true).forEach(function (c) {
      var lim = S.meta.budgets[c.id];
      if (lim > 0 && (!c.archived || ms.byCat.out[c.id])) rows.push({ id: c.id, c: c, st: C.budgetStatus(ms.byCat.out[c.id] || 0, lim) });
    });
    return rows;
  }
  // one summary card for Dompet and Tagihan: the header opens it, the figures sit on their own lines inside
  function sumBox(note, body) {
    return '<section class="sumbox card' + (S.sumOpen ? ' open' : '') + '"><button class="sum-h" data-act="sum" aria-expanded="' + S.sumOpen + '">' + icon('pie') + '<span>' + L('Ringkasan', 'Summary') + '</span><span class="sum-n">' + note + '</span>' + icon('chevd') + '</button>' +
      (S.sumOpen ? '<div class="sum-b">' + body() + '</div>' : '') + '</section>';
  }
  function sumBig(label, value) { return '<div class="sum-l">' + label + '</div><div class="sum-big num">' + value + '</div>'; }
  function sumRow(label, value, sub, cls) { return '<div class="sum-r"><span>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span><b class="num ' + (cls || '') + '">' + value + '</b></div>'; }
  function viewWallet() {
    var ws = walletsList(), td = today(), ym = C.ymOf(td);
    if (!ws.some(function (w) { return w.id === S.wsel; })) S.wsel = ws.length ? ws[ws.length - 1].id : '';
    var right = capsule('<button class="cap-btn" data-act="streak" aria-label="' + L('Hari beruntun mencatat', 'Days in a row') + '">' + icon('flame') + '<span>' + streak() + '</span></button><button class="cap-btn" data-act="favs" aria-label="' + L('Sering dicatat', 'Frequent') + '">' + icon('star') + '</button>') + eyeBtn();
    var html = header(L('Dompet', 'Wallets'), { right: right });

    var total = ws.reduce(function (s, w) { return s + (S.bal[w.id] || 0); }, 0);
    var ms = C.summarize(S.flows, function (f) { return f.date.slice(0, 7) === ym; });
    // the wallet cards come first; the summary and Transfer rows sit under the selected wallet
    var tools = sumBox(C.monthName(ym), function () {
      var bRows = budgetRows(ms), dLeft = C.daysInMonth(ym) - (+td.slice(8, 10)) + 1, bl = 0, bs = 0;
      bRows.forEach(function (x) { bl += x.st.limit; bs += x.st.spent; });
      return sumBig(L('Total saldo semua wallet', 'Total across wallets'), M(total)) + '<div class="sum-rs">' +
        sumRow(L('Keluar', 'Spent'), M(ms.out)) + sumRow(L('Masuk', 'Income'), MS(ms.in), '', 'in-t') +
        (bRows.length ? sumRow(L('Sisa budget', 'Budget left'), M(bl - bs), '', bl - bs < 0 ? 'out-t' : '') + sumRow(L('Boleh per hari', 'Per day'), M(Math.max(0, Math.floor((bl - bs) / dLeft))), L('sisa ' + dLeft + ' hari', dLeft + ' days left')) : '') + '</div>';
    });
    tools += '<button class="pill-row" data-act="add" data-type="transfer">' + icon('swap') + '<span>Transfer</span>' + icon('chevr') + '</button>';
    var np = pendingCaps().length;
    if (np) html += '<button class="pill-row" data-act="go" data-v="auto" style="color:var(--ink)">' + icon('zap') + '<span>' + L('Perlu dicek', 'To review') + '</span><span class="cnt">' + np + '</span></button>';

    // card stack: the selected wallet sits in front, the rest peek out above it
    var order = ws.filter(function (w) { return w.id !== S.wsel; }).concat(ws.filter(function (w) { return w.id === S.wsel; }));
    var cards = order.map(function (w, i) {
      var b = S.bal[w.id] || 0, front = i === order.length - 1, last = front ? walletTx(w.id)[0] : null;
      return '<button class="wcard f-' + esc(w.color || 'biru') + '" data-act="wsel" data-id="' + esc(w.id) + '" style="--i:' + i + ';z-index:' + (i + 1) + '" aria-label="' + esc(w.name) + ', ' + L('saldo ', 'balance ') + (S.hide ? L('disembunyikan', 'hidden') : rp(b)) + '"' + (front ? ' aria-current="true"' : '') + '>' +
        '<span class="face"></span>' +
        '<span class="w-top"><span class="c-tile">' + icon((WK[w.kind] || WK.lainnya)[1]) + '</span><span class="w-name">' + esc(w.name) + '</span>' + (front ? '' : '<span class="w-val num">' + M(b) + '</span>') + '</span>' +
        (front ? '<span class="w-mid">' + CHIP + icon('nfc') + (b < 0 ? '<span class="w-neg">' + icon('alert', 'sm') + L('Minus', 'Below 0') + '</span>' : '') + '</span><span class="w-bal num">' + M(b) + '</span>' +
          '<span class="w-bot"><span class="w-last">' + (last ? '<small>' + L('Terakhir dipakai', 'Last used') + '</small>' + dayHead(last.date) : '') + '</span><span class="w-type">' + cardType(w.kind) + '</span></span>' : '') + '</button>';
    }).join('');
    html += '<div class="wstack" style="--n:' + Math.max(0, order.length - 1) + '">' + cards + '</div>';
    var w = S.meta.wallets[S.wsel];
    if (w) {
      var wm = C.summarize(S.flows, function (f) { return f.date.slice(0, 7) === ym && f.wallet === S.wsel; });
      html += '<div class="card wdetail"><div class="split" style="padding:4px 0 0"><div><div class="cell-l">' + icon('up') + L('Keluar', 'Out') + '</div><div class="cell-v md">' + M(wm.out) + '</div><div class="cell-s">' + C.monthName(ym) + '</div></div><i></i><div><div class="cell-l">' + icon('down') + L('Masuk', 'In') + '</div><div class="cell-v md in-t">' + MS(wm.in) + '</div><div class="cell-s">' + C.monthName(ym) + '</div></div></div>' +
        '<div class="wd-acts"><button data-act="wallet-hist" data-id="' + esc(S.wsel) + '">' + icon('clock') + L('Riwayat', 'History') + '</button><button data-act="wallet-edit" data-id="' + esc(S.wsel) + '">' + icon('pencil') + L('Ubah', 'Edit') + '</button><button data-act="wallet-adjust" data-id="' + esc(S.wsel) + '">' + icon('sliders') + L('Sesuaikan', 'Adjust') + '</button></div></div>';
      // like a card in Apple Wallet: the latest transactions sit right under the card they belong to
      var lt = walletTx(S.wsel).slice(0, 3);
      html += '<div class="sec-h"><b>' + L('Transaksi terakhir', 'Latest transactions') + '</b></div><div class="rows w-tx">' + (lt.length ? lt.map(function (t) { return txRow(t, { wallet: S.wsel }); }).join('') : '<p class="w-none">' + L('Belum ada transaksi di wallet ini.', 'No transactions in this wallet yet.') + '</p>') + '</div>';
    }
    html += tools;
    // reminders sit under the cards: the stack is what this page is for
    html += reminders();
    html += '<button class="wcard add" data-act="wallet-new">' + icon('plus') + L('Tambah wallet', 'Add wallet') + '</button>';
    if (walletsList(true).length > ws.length || ws.length > 1) html += '<div style="text-align:center;margin-top:6px"><button class="link" data-act="go" data-v="wallets">' + L('Kelola & urutkan wallet', 'Manage & reorder wallets') + '</button></div>';
    return html;
  }
  function walletTx(id) {
    return S.txs.filter(function (t) { return t.wallet === id || t.toWallet === id; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0); });
  }
  function reminders() {
    var td = today(), out = [];
    C.dueRecurring(S.meta.recurring, td).slice(0, 2).forEach(function (r) {
      out.push('<div class="banner">' + icon('calclock') + '<div class="grow"><p><b>' + esc(r.note || L('Tagihan', 'Bill')) + '</b> · <span class="num">' + M(r.amount) + '</span></p><p class="ink2" style="font-size:14px">' + (r.dueDate < td ? L('Telat sejak ', 'Overdue since ') : L('Jatuh tempo ', 'Due ')) + C.dayLabel(r.dueDate) + ' · ' + esc(wname(r.wallet)) + '</p>' +
        '<div class="acts"><button class="btn sm" data-act="bill-pay" data-id="' + esc(r.id) + '">' + icon('check', 'sm') + L('Tandai lunas', 'Mark as paid') + '</button><button class="btn sm soft" data-act="rec-skip" data-id="' + esc(r.id) + '">' + L('Lewati', 'Skip') + '</button></div></div></div>');
    });
    walletsList().filter(function (w) { return (S.bal[w.id] || 0) < 0; }).forEach(function (w) {
      out.push('<div class="banner warn">' + icon('alert') + '<div class="grow"><p><b>' + L('Saldo ' + esc(w.name) + ' minus', esc(w.name) + ' is below zero') + '</b></p><p class="ink2" style="font-size:14px">' + L('Biasanya ada pemasukan yang lupa dicatat.', 'Usually some income was never recorded.') + '</p><div class="acts"><button class="btn sm" data-act="add" data-type="in" data-wallet="' + esc(w.id) + '">' + L('Catat pemasukan', 'Add income') + '</button><button class="btn sm soft" data-act="wallet-adjust" data-id="' + esc(w.id) + '">' + L('Sesuaikan saldo', 'Fix balance') + '</button></div></div></div>');
    });
    var yd = C.addDays(td, -1);
    var hasY = S.txs.some(function (t) { return t.date === yd; });
    var recent = S.txs.some(function (t) { return t.date >= C.addDays(td, -8) && t.date < yd; });
    if (settings().gapReminder !== false && !hasY && recent && LS.get('gapDismiss', '') !== yd) {
      out.push('<div class="banner">' + icon('calendar') + '<div class="grow"><p><b>' + L('Kemarin belum ada catatan.', 'Nothing recorded yesterday.') + '</b></p><div class="acts"><button class="btn sm" data-act="add" data-date="' + yd + '">' + L('Catat untuk kemarin', 'Add for yesterday') + '</button><button class="btn sm soft" data-act="gap-close" data-v="' + yd + '">' + L('Tutup', 'Close') + '</button></div></div></div>');
    }
    return out.slice(0, 2).join('');
  }

  // ================= Riwayat =================
  function txOk(t) {
    var h = S.hist;
    if (h.wallet && t.wallet !== h.wallet && t.toWallet !== h.wallet) return false;
    if (h.cat) {
      if (h.cat === '_transfer') { if (t.type !== 'transfer') return false; }
      else if (t.category !== h.cat && !(h.cat === 'admin' && t.fee > 0)) return false;
    }
    if (h.day && t.date !== h.day) return false;
    if (h.q) {
      var m = txMeta(t), hay = (t.note + ' ' + m.title + ' ' + m.sub).toLowerCase();
      if (hay.indexOf(h.q.toLowerCase()) < 0) return false;
    }
    return true;
  }
  function flowOk(f) {
    var h = S.hist;
    if (h.wallet && f.wallet !== h.wallet) return false;
    if (h.q) { var t = S.txIndex[f.id]; return t ? txOk(t) : false; }
    return true;
  }
  function viewHist() {
    var h = S.hist, td = today(), ym = h.ym, kind = h.kind;
    var right = capsule('<button class="cap-period" data-act="period" aria-label="' + L('Pilih bulan', 'Pick a month') + '"><b>' + C.monthLabel(ym, true) + '</b><span>' + (kind === 'out' ? L('Keluar', 'Spending') : L('Masuk', 'Income')) + icon('chevd') + '</span></button><span class="cap-sep"></span>' +
      '<button class="cap-btn' + (h.wallet || h.q ? ' on' : '') + '" data-act="hfilter" aria-label="' + L('Filter', 'Filter') + '">' + icon('lines') + '</button>' +
      '<button class="cap-btn" data-act="hview" aria-label="' + (h.view === 'donut' ? L('Tampilkan peta hari', 'Show day map') : L('Tampilkan diagram', 'Show chart')) + '">' + icon(h.view === 'donut' ? 'calgrid' : 'pie') + '</button>');
    var html = header(L('Riwayat', 'History'), { right: right });

    var fl = S.flows.filter(function (f) { return f.date.slice(0, 7) === ym && flowOk(f); });
    var sm = C.summarize(fl);
    // a filter that matches nothing shows only "Gak ada yang cocok" below, not an empty chart and a row of zeros
    var none = !!(h.cat || h.wallet || h.day || h.q) && !S.txs.some(function (t) { return t.date.slice(0, 7) === ym && txOk(t); });
    if (h.view === 'heat') html += heatmap(ym);
    else if (!none) html += donut(sm.byCat[kind], sm[kind]);

    var catId = h.cat && h.cat.charAt(0) !== '_' ? h.cat : topCat(sm.byCat[kind]);
    if (catId) {
      var c = cat(catId);
      html += '<button class="catline mt" data-act="hcat" data-v="' + esc(catId) + '" aria-pressed="' + (h.cat === catId) + '"><span style="color:' + cvar(0) + '">' + catIcon(c.icon) + '</span><span>' + esc(catName(catId, c)) + '</span><span class="amt num">' + M(sm.byCat[kind][catId] || 0) + '</span></button>';
    }
    var todayFl = S.flows.filter(function (f) { return f.date === td && f.type === kind && flowOk(f); });
    var tSum = todayFl.reduce(function (s, f) { return s + f.amount; }, 0);
    var days = C.periodDays('month', ym, td), avg = days ? Math.round(sm[kind] / days) : 0;
    var prev = C.addMonths(ym, -1);
    var pSum = C.summarize(S.flows.filter(function (f) { return f.date.slice(0, 7) === prev && flowOk(f); }))[kind];
    // compare like with like: this month so far against the same days of last month
    if (ym === thisYM()) { var dnum = +td.slice(8, 10); pSum = C.summarize(S.flows.filter(function (f) { return f.date.slice(0, 7) === prev && +f.date.slice(8, 10) <= dnum && flowOk(f); }))[kind]; }
    var delta = pSum ? (sm[kind] - pSum) / pSum : null;
    var dcls = delta == null || Math.abs(delta) < 0.005 ? 'flat' : (delta > 0) === (kind === 'out') ? 'up' : 'down';
    if (!none) html += '<div class="card split split3 mt"><div><div class="cell-l">' + L('Hari ini', 'Today') + '</div><div class="cell-v md">' + M(tSum) + '</div><div class="cell-s">' + L(todayFl.length + ' transaksi', todayFl.length + ' transactions') + '</div></div><i></i>' +
      '<div><div class="cell-l">' + L('Rata-rata/hari', 'Daily average') + '</div><div class="cell-v md">' + M(avg) + '</div><div class="cell-s">' + L('dari ' + days + ' hari', 'over ' + days + ' days') + '</div></div><i></i>' +
      '<div><div class="cell-l">vs ' + C.monthName(prev, true) + '</div>' + (delta == null ? '<div class="cell-v md muted">—</div>' : '<span class="delta ' + dcls + '">' + (dcls !== 'flat' ? icon(delta > 0 ? 'up' : 'down') : '') + C.decimal(Math.abs(Math.round(delta * 1000) / 10)) + '%</span>') + '</div></div>';

    var chips = [];
    if (h.cat) chips.push(['hcat-clear', h.cat === '_transfer' ? 'Transfer' : catName(h.cat)]);
    if (h.wallet) chips.push(['hwallet-clear', wname(h.wallet)]);
    if (h.day) chips.push(['hday-clear', C.dayLabel(h.day)]);
    if (h.q) chips.push(['hq-clear', '“' + h.q + '”']);
    if (chips.length) html += '<div class="chips-f">' + chips.map(function (c) { return '<button class="chip-f" data-act="' + c[0] + '">' + icon('lines') + esc(c[1]) + icon('x') + '</button>'; }).join('') + '</div>';

    var txs = S.txs.filter(function (t) { return t.date.slice(0, 7) === ym && txOk(t); });
    if (!txs.length) html += '<div class="mt">' + emptyCard(chips.length ? L('Gak ada yang cocok', 'Nothing matches') : L('Belum ada catatan di bulan ini', 'Nothing recorded this month'), '', chips.length ? '<button class="btn sm soft" data-act="hreset">' + L('Hapus filter', 'Clear filters') + '</button>' : '<button class="btn sm" data-act="add">' + icon('plus', 'sm') + L('Catat transaksi', 'Add a transaction') + '</button>') + '</div>';
    else {
      html += groupedByDay(txs.slice(0, h.limit));
      if (txs.length > h.limit) html += '<div style="text-align:center;margin-top:14px"><button class="btn soft" data-act="hmore">' + L('Tampilkan lebih banyak', 'Show more') + '</button></div>';
    }
    return html;
  }
  function topCat(byCat) { var best = null; for (var k in byCat) if (!best || byCat[k] > byCat[best]) best = k; return best; }
  function donut(byCat, total) {
    var ids = Object.keys(byCat).filter(function (k) { return byCat[k] > 0; }).sort(function (a, b) { return byCat[b] - byCat[a]; });
    if (!ids.length) return '<div class="card empty" style="margin-top:4px"><h3>' + L('Belum ada angka', 'No figures yet') + '</h3><p>' + C.monthLabel(S.hist.ym) + '</p></div>';
    var W = 400, H = 320, cx = 200, cy = 160, R = 112, SW = 30, sel = S.hist.cat;
    // own piece: the biggest categories at 5% or more (at most 6); everything smaller shares one grey piece,
    // so the ring stays true to the numbers instead of turning into slivers
    var items = [], restV = 0, restN = 0;
    ids.forEach(function (id) {
      if (items.length < 6 && (byCat[id] / total >= 0.05 || ids.length === 1)) items.push({ id: id, v: byCat[id], c: cat(id) });
      else { restV += byCat[id]; restN++; }
    });
    if (restN === 1 && items.length < 7) { var lone = ids[items.length]; items.push({ id: lone, v: byCat[lone], c: cat(lone) }); restN = 0; }
    if (restN) items.push({ id: '_rest', v: restV, n: restN });
    var n = items.length, gap = n > 1 ? 0.07 : 0, full = Math.PI * 2 - gap * n, minSw = SW / R + 0.05;
    items.forEach(function (it, i) { it.col = it.id === '_rest' ? SLOT_HEX[0] : rankHex(i); });
    var small = items.filter(function (it) { return full * it.v / total < minSw; });
    var spare = full - small.length * minSw, bigV = 0;
    items.forEach(function (it) { if (small.indexOf(it) < 0) bigV += it.v; });
    var segs = '', pills = '', a = -Math.PI / 2;
    items.forEach(function (it, i) {
      var sw = small.indexOf(it) >= 0 ? minSw : spare * it.v / bigV;
      var on = sel === it.id, act = it.id === '_rest' ? 'tabindex="-1"' : 'data-act="hcat" data-v="' + esc(it.id) + '"';
      if (n === 1) {
        segs += '<circle pathLength="1" style="--i:0" class="donut-seg' + (on ? ' on' : '') + '" ' + act + ' cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + it.col + '" stroke-width="' + SW + '"/>';
      } else {
        var cap = (SW / 2) / R, a0 = a + cap, a1 = a + sw - cap, large = a1 - a0 > Math.PI ? 1 : 0;
        segs += '<path pathLength="1" style="--i:' + i + '" class="donut-seg' + (on ? ' on' : '') + '" ' + act + ' d="M' + (cx + R * Math.cos(a0)).toFixed(1) + ' ' + (cy + R * Math.sin(a0)).toFixed(1) + ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + (cx + R * Math.cos(a1)).toFixed(1) + ' ' + (cy + R * Math.sin(a1)).toFixed(1) + '" fill="none" stroke="' + it.col + '" stroke-width="' + SW + '" stroke-linecap="round"/>';
      }
      var pct = Math.round(it.v / total * 100), name = it.id === '_rest' ? L(it.n + ' lainnya', it.n + ' more') : catName(it.id, it.c);
      pills += '<button class="dlabel' + (on ? ' on' : '') + '" style="--i:' + i + ';--c:' + it.col + '" ' + act + '><i></i><span>' + esc(name) + '</span><b>' + (pct < 1 ? '<1' : pct) + '%</b></button>';
      a += sw + gap;
    });
    return '<div class="donut-wrap' + (sel && sel.charAt(0) !== '_' ? ' has-sel' : '') + '"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + L('Diagram per kategori', 'Chart by category') + '">' + segs + '</svg>' +
      '<div class="donut-mid"><span>Total</span><b>' + MC(total) + '</b></div></div>' +
      '<div class="dlegend' + (sel && sel.charAt(0) !== '_' ? ' has-sel' : '') + '">' + pills + '</div>';
  }
  function heatmap(ym) {
    var td = today(), months = [C.addMonths(ym, -2), C.addMonths(ym, -1), ym], kind = S.hist.kind;
    var byDay = {}, max = 0;
    S.flows.forEach(function (f) {
      if (f.type !== kind || !flowOk(f)) return;
      var m = f.date.slice(0, 7);
      if (months.indexOf(m) < 0) return;
      byDay[f.date] = (byDay[f.date] || 0) + f.amount;
      if (byDay[f.date] > max) max = byDay[f.date];
    });
    // cell size follows the screen: all week-columns of the three months plus the day labels must fit the card
    var cols = 0;
    months.forEach(function (m) { cols += Math.ceil((C.weekdayMon(m + '-01') + C.daysInMonth(m)) / 7); });
    var hc = 'clamp(9px, calc((min(100vw, 560px) - 32px - 28px - 30px - 30px - ' + ((cols - 3) * 3) + 'px) / ' + cols + '), 22px)';
    var blocks = months.map(function (m) {
      var n = C.daysInMonth(m), first = C.weekdayMon(m + '-01'), cells = '';
      for (var b = 0; b < first; b++) cells += '<span class="heat-cell" style="visibility:hidden"></span>';
      for (var d = 1; d <= n; d++) {
        var k = m + '-' + C.pad(d), v = byDay[k] || 0, lv = 0;
        if (v > 0) { var r = v / max; lv = r < 0.25 ? 1 : r < 0.5 ? 2 : r < 0.8 ? 3 : 4; }
        cells += '<button class="heat-cell' + (lv ? ' lv' + lv : '') + (k > td ? ' fut' : '') + (k === td ? ' today' : '') + (S.hist.day === k ? ' sel' : '') + '" data-act="hday" data-v="' + k + '" aria-label="' + C.dayLabel(k) + ': ' + (S.hide ? '' : rp(v)) + '"' + (k > td ? ' disabled' : '') + '></button>';
      }
      // month name sits above its own grid so no day cell can slip into the header row
      return '<div class="heat-col"><span class="mh">' + C.monthName(m, true) + '</span><div class="heat-m">' + cells + '</div></div>';
    }).join('');
    var wk = C.weekHeads();
    return '<div class="card heat" style="--hc:' + hc + '"><div class="heat-grid"><div class="heat-col"><span class="mh">&nbsp;</span><div class="heat-days">' + wk.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div></div>' + blocks + '</div></div>';
  }

  // ================= Tagihan =================
  function billColor(r) { if (r.bc != null && BILL_HEX[r.bc]) return BILL_HEX[r.bc]; var h = 0, id = String(r.id || r.note || ''); for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return BILL_HEX[h % BILL_HEX.length]; } // no card colour picked: a steady one from the bill's id, not its category
  function monogram(s) { var w = String(s || '?').trim().split(/\s+/); return (w.length > 1 ? w[0].charAt(0) + w[1].charAt(0) : String(s || '?').slice(0, 2)).toUpperCase(); }
  // every bill's due date(s) inside month ym, and whether each was paid
  function billsIn(ym) {
    var td = today(), out = [];
    liveList(S.meta.recurring).forEach(function (r) {
      if (r.active === false) return;
      var dates = [];
      if (r.freq === 'days') {
        var every = r.every || 30, nx = r.next || td, d = nx;
        while (d.slice(0, 7) > ym) d = C.addDays(d, -every);
        while (d.slice(0, 7) < ym) d = C.addDays(d, every);
        while (d.slice(0, 7) === ym) { dates.push(d); d = C.addDays(d, every); }
      } else dates.push(ym + '-' + C.pad(Math.min(r.day || 1, C.daysInMonth(ym))));
      dates.forEach(function (d) {
        var paidTx = null;
        S.txs.forEach(function (t) { if (t.recurring === r.id && t.date.slice(0, 7) === ym && (!paidTx || Math.abs(C.daysBetween(t.date, d)) < Math.abs(C.daysBetween(paidTx.date, d)))) paidTx = t; });
        var paid;
        if (r.freq === 'days') paid = (r.next || td) > d || !!(paidTx && Math.abs(C.daysBetween(paidTx.date, d)) <= Math.ceil((r.every || 30) / 2));
        else paid = (r.lastDone || '') >= ym || !!paidTx;
        out.push({ r: r, date: d, paid: paid, tx: paidTx, left: C.daysBetween(td, d) });
      });
    });
    return out;
  }
  function billStatus(b) {
    if (b.paid) return [L('Lunas', 'Paid'), 'paid', 'check'];
    if (b.left < 0) return [L('Telat', 'Overdue'), 'late', 'alert'];
    if (b.left === 0) return [L('Hari ini', 'Due today'), 'now', ''];
    if (b.left === 1) return [L('Besok', 'Tomorrow'), '', ''];
    return [L(b.left + ' hari lagi', b.left + ' days left'), '', ''];
  }
  // one solid colour, no card artwork (that belongs to the wallets); every closed bill is one fixed height
  function billCard(b) {
    var r = b.r, st = billStatus(b), key = r.id + '|' + b.date, open = S.bills.open === key, c = cat(r.category);
    var paidOn = b.paid && b.tx, inc = r.type === 'in';
    function f(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }
    return '<div class="bill f-bill' + (open ? ' open' : '') + (b.paid ? ' is-paid' : '') + '" style="--bc:' + billColor(r) + '"><button class="bill-h" data-act="bill-open" data-v="' + esc(key) + '" aria-expanded="' + open + '"><span class="bill-t">' + catIcon(c.icon) + '<b>' + esc(r.note || L('Tagihan', 'Bill')) + '</b><span class="status-p ' + st[1] + '">' + (st[2] ? icon(st[2], 'sm') : '') + st[0] + '</span></span>' +
      '<span class="bill-b"><span class="bill-n">' + dm(paidOn ? b.tx.date : b.date) + ' · ' + esc(wname(r.wallet)) + '</span><b class="num">' + (inc ? MS(r.amount) : M(r.amount)) + '</b></span></button>' +
      '<div class="bill-x"><dl>' + f(paidOn ? L('Dibayar', 'Paid on') : L('Jatuh tempo', 'Due'), C.dayLabel(paidOn ? b.tx.date : b.date)) + f(L('Berulang', 'Repeats'), r.freq === 'days' ? L('Tiap ' + r.every + ' hari', 'Every ' + r.every + ' days') : L('Tiap tanggal ' + r.day, 'Monthly, day ' + r.day)) +
      f('Wallet', esc(wname(r.wallet))) + f(L('Kategori', 'Category'), esc(catName(r.category, c))) + '</dl>' +
      '<div class="bill-acts">' + (b.paid ? (b.tx ? '<button class="b-main" data-act="tx-edit" data-id="' + esc(b.tx.id) + '">' + L('Lihat transaksi', 'View transaction') + '</button>' : '<button class="b-main" disabled>' + L('Sudah lunas', 'Already paid') + '</button>') : '<button class="b-main" data-act="bill-pay" data-id="' + esc(r.id) + '" data-v="' + b.date + '">' + L('Tandai lunas', 'Mark as paid') + '</button>') +
      '<button class="b-edit" data-act="rec-edit" data-id="' + esc(r.id) + '">' + L('Ubah', 'Edit') + '</button><button class="b-del" data-act="rec-del" data-id="' + esc(r.id) + '" aria-label="' + L('Hapus tagihan', 'Delete bill') + '">' + icon('trash') + '</button></div></div></div>';
  }
  function billSummary(ym, list) {
    var outs = list.filter(function (b) { return b.r.type !== 'in'; }).sort(function (a, b) { return (b.paid - a.paid) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0); });
    var paid = outs.filter(function (b) { return b.paid; }), left = outs.filter(function (b) { return !b.paid; }), late = left.filter(function (b) { return b.left < 0; }), next = left.filter(function (b) { return b.left >= 0; })[0];
    function sum(l) { return l.reduce(function (s, b) { return s + b.r.amount; }, 0); }
    function n(l) { return L(l.length + ' tagihan', l.length + (l.length === 1 ? ' bill' : ' bills')); }
    return sumBox(L(paid.length + ' dari ' + outs.length + ' lunas', paid.length + ' of ' + outs.length + ' paid'), function () {
      return sumBig(L('Sisa yang harus dibayar', 'Left to pay'), M(sum(left))) +
        '<div class="units" aria-hidden="true">' + outs.map(function (b) { return '<i class="' + (b.paid ? 'on' : b.left < 0 ? 'late' : '') + '"></i>'; }).join('') + '</div><div class="sum-rs">' +
        (late.length ? sumRow(L('Telat', 'Overdue'), M(sum(late)), n(late), 'out-t') : '') +
        (next ? sumRow(L('Berikutnya', 'Next up'), M(next.r.amount), esc(next.r.note || L('Tagihan', 'Bill')) + ' · ' + billStatus(next)[0]) : '') +
        sumRow(L('Sudah lunas', 'Paid'), M(sum(paid)), n(paid)) + sumRow(L('Total ', 'Total ') + C.monthName(ym), M(sum(outs)), n(outs)) + '</div>';
    });
  }
  function viewBills() {
    var bs = S.bills, ym = bs.ym;
    var right = capsule('<button class="cap-period" data-act="bperiod" aria-label="' + L('Pilih bulan', 'Pick a month') + '"><b>' + C.monthName(ym, true) + '</b><span>' + ym.slice(0, 4) + icon('chevd') + '</span></button><span class="cap-sep"></span>' +
      '<button class="cap-btn" data-act="bsort" aria-label="' + (bs.sort === 'due' ? L('Urutkan dari jumlah', 'Sort by amount') : L('Urutkan dari tanggal', 'Sort by date')) + '" style="position:relative">' + icon('sort') + (bs.sort === 'amount' ? '<span class="badge-dot"></span>' : '') + '</button>' +
      // one button that switches to the other view: two of them pushed the capsule off a 360 px screen
      (bs.view === 'cal' ? '<button class="cap-btn" data-act="bview" data-v="list" aria-label="' + L('Lihat daftar', 'Show list') + '">' + icon('stackv') : '<button class="cap-btn" data-act="bview" data-v="cal" aria-label="' + L('Lihat kalender', 'Show calendar') + '">' + icon('calgrid')) + '</button>');
    var html = header(L('Tagihan', 'Bills'), { right: right });
    var list = billsIn(ym);
    if (!liveList(S.meta.recurring).length) return html + emptyCard(L('Belum ada tagihan', 'No bills yet'), L('Tagihan rutin seperti kost, catering, Spotify atau pulsa muncul di sini dengan pengingatnya.', 'Recurring bills like rent, catering, Spotify or phone credit show up here with reminders.'), '<button class="btn" data-act="rec-new">' + icon('plus', 'sm') + L('Tambah tagihan', 'Add a bill') + '</button>');
    if (list.length) html += billSummary(ym, list);
    if (bs.sort === 'amount') list.sort(function (a, b) { return b.r.amount - a.r.amount; });
    else list.sort(function (a, b) { return (a.paid - b.paid) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0); });
    if (bs.view === 'cal') {
      html += billCalendar(ym, list);
      var day = bs.day || (ym === thisYM() ? today() : '');
      var dayList = list.filter(function (b) { return b.date === day; });
      if (day) html += '<div class="day-h"><span>' + C.dayLabel(day) + '</span><span class="num">' + (dayList.length ? M(dayList.reduce(function (s, b) { return s + b.r.amount; }, 0)) : '') + '</span></div>' +
        (dayList.length ? '<div class="bills">' + dayList.map(billCard).join('') + '</div>' : '<p class="hint" style="padding:0 8px">' + L('Gak ada tagihan di tanggal ini.', 'No bills on this date.') + '</p>');
    } else html += '<div class="bills">' + list.map(billCard).join('') + '</div>';
    html += '<div style="text-align:center;margin-top:16px"><button class="btn soft" data-act="rec-new">' + icon('plus', 'sm') + L('Tambah tagihan', 'Add a bill') + '</button></div>';
    return html;
  }
  function billCalendar(ym, list) {
    var td = today(), n = C.daysInMonth(ym), first = C.weekdayMon(ym + '-01'), by = {};
    list.forEach(function (b) { (by[b.date] = by[b.date] || []).push(b); });
    var cells = '', prevN = C.daysInMonth(C.addMonths(ym, -1));
    for (var i = first - 1; i >= 0; i--) cells += '<span class="cal-d out">' + (prevN - i) + '</span>';
    for (var d = 1; d <= n; d++) {
      var k = ym + '-' + C.pad(d), items = by[k] || [], b0 = items[0];
      cells += '<button class="cal-d' + (k === td ? ' today' : '') + (S.bills.day === k ? ' sel' : '') + '" data-act="bday" data-v="' + k + '">' + d +
        (b0 ? '<span class="mini f-bill' + (b0.paid ? ' paid' : '') + '" style="--bc:' + billColor(b0.r) + '">' + esc(monogram(b0.r.note)) + '</span>' : '') + (items.length > 1 ? '<span class="plus">+' + (items.length - 1) + '</span>' : '') + '</button>';
    }
    var tail = (7 - ((first + n) % 7)) % 7;
    for (var t = 1; t <= tail; t++) cells += '<span class="cal-d out">' + t + '</span>';
    return '<div class="card cal"><h3>' + C.monthLabel(ym) + '</h3><div class="cal-g">' + cells + '</div></div>';
  }

  // ================= menu pages =================
  function viewOverview() {
    var td = today(), ym = thisYM(), html = header(L('Ringkasan', 'Overview'), { back: true });
    // a tapped bar picks the month the rest of the page shows; this month by default
    var months = []; for (var i = 5; i >= 0; i--) months.push(C.addMonths(ym, -i));
    var sel = months.indexOf(S.ovYM) >= 0 ? S.ovYM : ym, isNow = sel === ym;
    var sums = months.map(function (m) { return C.summarize(S.flows, function (f) { return f.date.slice(0, 7) === m; }); });
    var max = C.niceMax(Math.max.apply(null, sums.map(function (s) { return s.out; }).concat([1])));
    // the average counts only earlier months that have spending; with none yet it is left out instead of "Rp0"
    var past = sums.slice(0, 5).filter(function (x) { return x.out > 0; });
    var avgTxt = past.length ? '<span class="muted num">' + L('rata-rata ', 'avg ') + M(Math.round(past.reduce(function (s, x) { return s + x.out; }, 0) / past.length)) + '</span>' : '';
    html += '<div class="card"><div class="row" style="justify-content:space-between"><b style="font-size:18px">' + L('Pengeluaran 6 bulan', 'Spending, 6 months') + '</b>' + avgTxt + '</div>' +
      '<div class="bars" role="group" aria-label="' + L('Pilih bulan', 'Pick a month') + '">' + months.map(function (m, j) { return '<button type="button" class="b' + (m === sel ? ' cur' : '') + '" data-act="ov-month" data-v="' + m + '" aria-pressed="' + (m === sel) + '" aria-label="' + C.monthLabel(m) + (S.hide ? '' : ', ' + rp(sums[j].out)) + '">' + (m === sel ? '<em class="num" style="--h:' + Math.max(2, sums[j].out / max * 100) + '%">' + MC(sums[j].out) + '</em>' : '') + '<i style="height:' + Math.max(2, sums[j].out / max * 100) + '%"></i><span>' + C.monthName(m, true) + '</span></button>'; }).join('') + '</div></div>';
    var cur = sums[months.indexOf(sel)], prevYM = C.addMonths(sel, -1);
    // the month's spending is the number this page is for: it leads, income and net sit under it
    html += '<div class="card mt" style="text-align:center;padding:20px 20px 8px"><div class="cell-l">' + (isNow ? L('Keluar bulan ini', 'Spent this month') : L('Keluar ', 'Spent in ') + C.monthName(sel, true)) + '</div><div class="cell-v" style="font-size:34px">' + M(cur.out) + '</div>' +
      '<div class="split" style="padding:14px 0 10px;margin-top:12px;border-top:1px solid var(--line)"><div><div class="cell-l">' + L('Masuk', 'In') + '</div><div class="cell-v md in-t">' + MS(cur.in) + '</div></div><i></i><div><div class="cell-l">' + L('Selisih', 'Net') + '</div><div class="cell-v md">' + MS(cur.in - cur.out) + '</div></div></div></div>';
    var top = Object.keys(cur.byCat.out).sort(function (a, b) { return cur.byCat.out[b] - cur.byCat.out[a]; }).slice(0, 6);
    if (top.length) html += '<div class="sec-h"><b>' + L('Kategori terbesar', 'Top categories') + '</b><span>' + C.monthLabel(sel) + '</span></div><div class="rows">' + top.map(function (id, i) {
      var c = cat(id), v = cur.byCat.out[id];
      return '<div class="li"><span class="tile" style="--c:' + cvar(0) + '">' + catIcon(c.icon) + '</span><div class="grow"><div class="li-t">' + esc(catName(id, c)) + '</div><div class="bar" style="margin:8px 0 0"><i style="width:' + (v / cur.out * 100).toFixed(1) + '%;background:' + rankHex(i) + '"></i></div></div><div style="text-align:right"><div class="num" style="font-weight:600">' + M(v) + '</div><div class="li-s">' + pctTxt(v, cur.out) + '</div></div></div>';
    }).join('') + '</div>';
    // this month compares days 1..today with the same days last month; a past month compares whole months
    var cut = isNow ? +td.slice(8, 10) : 31;
    var ch = C.categoryChanges(S.flows, function (f) { return f.date.slice(0, 7) === sel && +f.date.slice(8, 10) <= cut; }, function (f) { return f.date.slice(0, 7) === prevYM && +f.date.slice(8, 10) <= cut; }, 'out').slice(0, 5);
    // with nothing spent last month every row would just repeat "Kategori terbesar"
    if (ch.some(function (r) { return r.prev > 0; })) html += '<div class="sec-h"><b>' + L('Berubah dari ', 'Change vs ') + C.monthName(prevYM, true) + '</b><span>' + (isNow ? L('tgl 1–' + cut, 'days 1–' + cut) : L('sebulan penuh', 'whole month')) + '</span></div><div class="rows">' + ch.map(function (r) {
      var c = cat(r.id);
      return '<div class="li"><span class="tile" style="--c:' + cvar(0) + '">' + catIcon(c.icon) + '</span><div class="grow"><div class="li-t">' + esc(catName(r.id, c)) + '</div><div class="li-s num">' + M(r.prev) + ' → ' + M(r.now) + '</div></div><span class="delta ' + (r.diff > 0 ? 'up' : 'down') + '" style="margin:0">' + icon(r.diff > 0 ? 'up' : 'down') + (S.hide ? '••' : C.compact(Math.abs(r.diff))) + '</span></div>';
    }).join('') + '</div>';
    html += '<div class="sec-h"><b>' + L('Export', 'Export') + '</b></div><div class="rows"><button class="li" data-act="export-csv">' + icon('sheet') + '<div class="grow"><div class="li-t">' + L('Semua transaksi (CSV)', 'All transactions (CSV)') + '</div><div class="li-s">' + L('Bisa dibuka di Excel / Google Sheets', 'Opens in Excel / Google Sheets') + '</div></div>' + icon('chevr') + '</button></div>';
    return html;
  }
  function viewBudget() {
    var ym = thisYM(), ms = C.summarize(S.flows, function (f) { return f.date.slice(0, 7) === ym; });
    var html = header(L('Budget', 'Budgets'), { back: true });
    var rows = catsList('out').map(function (c) {
      var lim = S.meta.budgets[c.id], st = lim > 0 ? C.budgetStatus(ms.byCat.out[c.id] || 0, lim) : null;
      return '<button class="meter" style="display:block;width:100%" data-act="budget-edit" data-id="' + esc(c.id) + '"><div class="row"><span class="tile" style="--c:' + cvar(0) + ';width:40px;height:40px;border-radius:12px">' + catIcon(c.icon, 'sm') + '</span><b class="grow" style="font-size:17px">' + esc(catName(c.id, c)) + '</b><span class="num ink2">' + (st ? M(st.spent) + ' / ' + M(st.limit) : L('Atur', 'Set')) + '</span></div>' +
        (st ? '<div class="bar ' + st.level + '"><i style="width:' + Math.min(100, Math.round(st.pct * 100)) + '%"></i></div><div class="li-s">' + (st.level === 'over' ? L('Lewat ', 'Over by ') + M(-st.left) : L('Sisa ', '') + M(st.left) + L('', ' left')) + ' · ' + Math.round(st.pct * 100) + '%</div>' : '') + '</button>';
    }).join('');
    return html + '<p class="hint" style="margin:0 6px 12px">' + L('Batas per kategori untuk ' + C.monthLabel(ym) + '. Tap kategori untuk mengatur.', 'Limits per category for ' + C.monthLabel(ym) + '. Tap a category to set one.') + '</p><div class="rows">' + rows + '</div>';
  }
  function goalCard(g) {
    var w = S.meta.wallets[g.wallet], st = C.goalState(g, w ? S.bal[g.wallet] : 0, today()), p = Math.floor(st.pct * 100);
    var line = !w ? L('Wallet-nya sudah gak ada.', 'Its wallet is gone.') : st.done ? L('Tercapai.', 'Reached.') : st.perMonth ? L('Sisa ', '') + M(st.left) + L(' · sekitar ', ' to go · about ') + M(st.perMonth) + L('/bulan', '/month') : L('Sisa ', '') + M(st.left) + L('', ' to go');
    return '<div class="card stack"><div class="row"><span class="tile" style="--c:var(--s1)">' + icon('target') + '</span><div class="grow"><div class="li-t">' + esc(g.name) + '</div><div class="li-s">' + esc(w ? w.name : '—') + (g.deadline ? ' · ' + C.monthLabel(g.deadline.slice(0, 7)) : '') + '</div></div><button class="cap-btn" data-act="goal-edit" data-id="' + esc(g.id) + '" aria-label="' + L('Ubah', 'Edit') + '">' + icon('pencil', 'sm') + '</button></div>' +
      '<div class="bar goal" style="margin:0"><i style="width:' + p + '%"></i></div><div class="row"><span class="grow num"><b>' + M(st.have) + '</b> <span class="muted">' + L('dari ', 'of ') + M(g.target) + '</span></span><b class="num">' + p + '%</b></div><p class="hint">' + line + '</p>' +
      (w && !st.done ? '<button class="btn sm soft" data-act="goal-deposit" data-id="' + esc(g.id) + '" style="align-self:flex-start">' + icon('plus', 'sm') + L('Setor', 'Add money') + '</button>' : '') + '</div>';
  }
  function viewGoals() {
    var gs = liveList(S.meta.goals);
    return header(L('Target', 'Goals'), { back: true }) + (gs.length ? '<div class="stack">' + gs.map(goalCard).join('') + '</div>' : emptyCard(L('Belum ada target', 'No goals yet'), L('Misalnya laptop baru atau dana darurat.', 'For example a new laptop or an emergency fund.'))) +
      '<div style="text-align:center;margin-top:16px"><button class="btn soft" data-act="goal-new">' + icon('plus', 'sm') + L('Target baru', 'New goal') + '</button></div>';
  }
  function viewDebts() {
    var html = header(L('Utang-piutang', 'Debts'), { back: true }) + segHtml('dtab', [['lent', L('Orang utang ke aku', 'Owed to me')], ['borrowed', L('Aku utang', 'I owe')]], S.debtTab, L('Arah', 'Direction'), 'dtab');
    var list = liveList(S.meta.debts).filter(function (d) { return d.direction === S.debtTab; });
    if (!list.length) html += '<div class="mt">' + emptyCard(L('Belum ada', 'Nothing here'), '') + '</div>';
    else html += '<div class="rows mt">' + list.map(function (d) {
      var st = C.debtState(d, d.id, S.txs);
      return '<button class="li" data-act="debt-open" data-id="' + esc(d.id) + '"><span class="tile" style="--c:var(--s7)">' + icon('users') + '</span><div class="grow"><div class="li-t">' + esc(d.person) + '</div><div class="li-s">' + C.dayLabel(d.date, true) + (d.due ? L(' · tempo ', ' · due ') + C.dayLabel(d.due) : '') + '</div></div><div style="text-align:right"><div class="num" style="font-weight:700">' + (st.settled ? L('Lunas', 'Settled') : M(st.left)) + '</div><div class="li-s">' + L('dari ', 'of ') + M(d.amount) + '</div></div></button>';
    }).join('') + '</div>';
    return html + '<div style="text-align:center;margin-top:16px"><button class="btn soft" data-act="debt-new">' + icon('plus', 'sm') + L('Catat utang-piutang', 'Add a debt') + '</button></div>';
  }
  function viewCats() {
    function block(type, title) {
      var all = catsList(type, true);
      return '<div class="sec-h"><b>' + title + '</b><button class="link" data-act="cat-new" data-v="' + type + '">' + L('+ Tambah', '+ Add') + '</button></div><div class="rows">' + all.map(function (c) {
        return '<button class="li" data-act="cat-edit" data-id="' + esc(c.id) + '"' + (c.archived ? ' style="opacity:.5"' : '') + '><span class="tile" style="--c:' + cvar(0) + '">' + catIcon(c.icon) + '</span><div class="grow"><div class="li-t">' + esc(catName(c.id, c)) + '</div>' + (c.archived ? '<div class="li-s">' + L('Diarsipkan', 'Archived') + '</div>' : '') + '</div>' + icon('chevr') + '</button>';
      }).join('') + '</div>';
    }
    return header(L('Kategori', 'Categories'), { back: true }) + block('out', L('Pengeluaran', 'Expenses')) + block('in', L('Pemasukan', 'Income'));
  }
  function viewWallets() {
    var all = walletsList(true);
    return header(L('Kelola wallet', 'Wallets'), { back: true }) + '<div class="rows">' + all.map(function (w, i) {
      return '<div class="li"' + (w.archived ? ' style="opacity:.55"' : '') + '><span class="tile" style="--c:var(--s1)">' + icon((WK[w.kind] || WK.lainnya)[1]) + '</span><button class="grow" style="text-align:left" data-act="wallet-edit" data-id="' + esc(w.id) + '"><div class="li-t">' + esc(w.name) + '</div><div class="li-s num">' + (w.archived ? L('Diarsipkan · ', 'Archived · ') : '') + M(S.bal[w.id] || 0) + '</div></button>' +
        (w.archived ? '<button class="btn sm soft" data-act="wallet-unarchive" data-id="' + esc(w.id) + '">' + L('Pulihkan', 'Restore') + '</button>' : '<button class="cap-btn" data-act="wallet-move" data-id="' + esc(w.id) + '" data-v="-1" aria-label="' + L('Naikkan', 'Move up') + '"' + (i === 0 ? ' disabled' : '') + '>' + icon('chevu') + '</button><button class="cap-btn" data-act="wallet-move" data-id="' + esc(w.id) + '" data-v="1" aria-label="' + L('Turunkan', 'Move down') + '">' + icon('chevd') + '</button>') + '</div>';
    }).join('') + '</div><p class="hint" style="margin:12px 6px">' + L('Wallet paling bawah tampil paling depan di tumpukan kartu.', 'The last wallet sits in front of the card stack.') + '</p>';
  }

  // ================= Auto-catat =================
  function srcWallet(key) { var s = (autoCfg().sources || {})[key]; return s && s.wallet && S.meta.wallets[s.wallet] && !S.meta.wallets[s.wallet].archived ? s.wallet : ''; }
  function srcOn(key) { var s = (autoCfg().sources || {})[key]; if (s && typeof s.on === 'boolean') return s.on; var d = SOURCES.filter(function (x) { return x[0] === key; })[0]; return !!(d && d[3]); }
  function srcLabel(key) { var d = SOURCES.filter(function (x) { return x[0] === key; })[0]; return d ? d[1] : key === 'other' ? L('Aplikasi lain', 'Other app') : key; }
  function guessCat(c) {
    var rules = autoCfg().rules || [], hay = String(c.merchant || c.text || '').toLowerCase();
    for (var i = 0; i < rules.length; i++) if (rules[i].m && hay.indexOf(rules[i].m) >= 0 && S.meta.categories[rules[i].c]) return rules[i].c;
    return c.dir === 'in' ? 'lainnya-in' : 'lainnya-out';
  }
  function capTx(c) {
    var date = C.dateKey(new Date(c.postedAt || Date.now()));
    if (date > today()) date = today();
    if (c.dir === 'topup') {
      var to = srcWallet(c.source), from = c.pair ? srcWallet(c.pair) : '';
      return { date: date, type: from ? 'transfer' : 'in', amount: c.amount, wallet: from || to, toWallet: from ? to : null, category: from ? null : 'lainnya-in', fee: 0, note: L('Top up ', 'Top up ') + srcLabel(c.source), debt: null, debtRole: null, recurring: null, adjust: false, createdAt: c.postedAt || Date.now(), deleted: false, auto: c.id };
    }
    return { date: date, type: c.dir === 'in' ? 'in' : 'out', amount: c.amount, wallet: srcWallet(c.source), toWallet: null, category: guessCat(c), fee: 0, note: c.merchant || '', debt: null, debtRole: null, recurring: null, adjust: false, createdAt: c.postedAt || Date.now(), deleted: false, auto: c.id };
  }
  function capReady(c) { var t = capTx(c); return !!t.wallet && (t.type !== 'transfer' || !!t.toWallet); }
  function viewAuto() {
    var html = header(L('Auto-catat', 'Auto-capture'), { back: true });
    var st = S.capStatus || {};
    var steps = [
      [st.listenerEnabled, L('Izinkan akses notifikasi', 'Allow notification access'), L('Supaya Montra bisa membaca notifikasi pembayaran dari GoPay, ShopeePay dan BCA. Isinya gak dikirim ke mana-mana selain jadi transaksi kamu.', 'So Montra can read payment notifications from GoPay, ShopeePay and BCA. They go nowhere except into your records.'),
        '<button class="btn sm" data-act="cap-listener">' + L('Buka pengaturan', 'Open settings') + '</button>' + (st.listenerEnabled ? '' : '<p class="hint" style="margin-top:8px">' + L('Kalau Montra abu-abu dan gak bisa dinyalakan: buka App info → ⋮ (kanan atas) → <b>Izinkan setelan terbatas</b>, lalu coba lagi.', 'If Montra is greyed out: open App info → ⋮ (top right) → <b>Allow restricted settings</b>, then try again.') + '</p><button class="btn sm soft" data-act="cap-appinfo" style="margin-top:8px">' + L('Buka App info', 'Open App info') + '</button>')],
      [st.notificationsAllowed, L('Izinkan notifikasi Montra', 'Allow Montra notifications'), L('Untuk tombol Setujui / Tolak / Isi sendiri di notifikasi.', 'For the Approve / Reject / Fill in buttons.'), '<button class="btn sm" data-act="cap-notif">' + L('Izinkan', 'Allow') + '</button>'],
      [st.batteryUnrestricted, L('Jangan dibatasi baterai', 'No battery limits'), L('HP sering mematikan aplikasi di latar belakang. Ini menjaga Montra tetap mendengar.', 'Phones often stop apps in the background. This keeps Montra listening.'), '<button class="btn sm" data-act="cap-battery">' + L('Buka', 'Open') + '</button>']
    ];
    if (!PC.native) html += '<div class="banner">' + icon('info') + '<div class="grow"><p>' + L('Auto-catat cuma jalan di aplikasi Android. Di browser ini kamu bisa lihat tampilannya saja.', 'Auto-capture only runs in the Android app. In this browser you only see the screens.') + '</p></div></div>';
    html += '<div class="rows">' + steps.map(function (s, i) {
      return '<div class="step"><span class="step-n' + (s[0] ? ' done' : '') + '">' + (s[0] ? icon('check', 'sm') : i + 1) + '</span><div class="grow"><div class="li-t">' + s[1] + (s[0] ? ' <span class="status-l ok">' + L('aktif', 'on') + '</span>' : '') + '</div><p class="li-s">' + s[2] + '</p>' + (s[0] ? '' : '<div style="margin-top:10px">' + s[3] + '</div>') + '</div></div>';
    }).join('') + '</div>';

    var pend = pendingCaps();
    html += '<div class="sec-h"><b>' + L('Perlu dicek', 'To review') + '</b><span>' + pend.length + '</span></div>';
    html += pend.length ? '<div class="rows">' + pend.map(capCard).join('') + '</div>' : '<p class="hint" style="margin:0 8px">' + L('Kosong. Begitu ada pembayaran, notifikasinya muncul di HP dan di sini.', 'Empty. When you pay, a notification shows on your phone and here.') + '</p>';

    html += '<div class="sec-h"><b>' + L('Sumber & wallet', 'Sources & wallets') + '</b></div><div class="rows">' + SOURCES.map(function (s) {
      var on = srcOn(s[0]), w = srcWallet(s[0]);
      return '<div class="li" style="flex-wrap:wrap"><div class="grow"><div class="li-t">' + esc(s[0] === 'sms' ? L('SMS bank', 'Bank SMS') : s[1]) + '</div><div class="li-s">' + (on ? (w ? L('Masuk ke wallet ', 'Goes to ') + esc(wname(w)) : L('Pilih wallet-nya, biar bisa langsung disetujui', 'Pick its wallet so it can be approved in one tap')) : L('Mati', 'Off')) + '</div></div>' +
        '<label class="sw"><input type="checkbox" data-change="src-on" data-v="' + s[0] + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(s[1]) + '"><span></span></label>' +
        (on ? '<div style="flex-basis:100%">' + selectHtml('srcw-' + s[0], L('Wallet untuk ', 'Wallet for ') + s[1], opt('', L('— pilih wallet —', '— pick a wallet —'), w) + walletsList().map(function (x) { return opt(x.id, x.name, w); }).join(''), ' data-change="src-wallet" data-v="' + s[0] + '"') + '</div>' : '') + '</div>';
    }).join('') + '</div>';
    var shopee = SOURCES[1];
    if (srcOn('shopeepay') && !srcWallet('shopeepay') && !walletsList().some(function (w) { return /shopee/i.test(w.name); })) html += '<div style="margin-top:10px"><button class="btn sm soft" data-act="wallet-quick" data-v="ShopeePay">' + icon('plus', 'sm') + L('Bikin wallet ' + shopee[1], 'Make a ' + shopee[1] + ' wallet') + '</button></div>';

    var rules = autoCfg().rules || [];
    html += '<div class="sec-h"><b>' + L('Kategori yang diingat', 'Remembered categories') + '</b><span>' + rules.length + '</span></div>';
    html += rules.length ? '<div class="rows">' + rules.map(function (r, i) { var c = cat(r.c); return '<div class="li"><span class="tile" style="--c:' + cvar(0) + ';width:40px;height:40px">' + catIcon(c.icon, 'sm') + '</span><div class="grow"><div class="li-t">' + esc(r.m) + '</div><div class="li-s">→ ' + esc(catName(r.c, c)) + '</div></div><button class="cap-btn" data-act="rule-del" data-v="' + i + '" aria-label="' + L('Lupakan', 'Forget') + '">' + icon('trash', 'sm') + '</button></div>'; }).join('') + '</div>'
      : '<p class="hint" style="margin:0 8px">' + L('Waktu kamu ganti kategori transaksi otomatis, merchant-nya diingat di sini.', 'When you change the category of an auto-captured transaction, the merchant is remembered here.') + '</p>';

    var log = S.caps.filter(function (c) { return c.status !== 'pending' && c.status !== 'manual'; }).slice(0, 25);
    html += '<div class="sec-h"><b>' + L('Log notifikasi', 'Notification log') + '</b></div>';
    html += log.length ? '<div class="rows">' + log.map(capCard).join('') + '</div>' : '<p class="hint" style="margin:0 8px">' + L('Belum ada notifikasi pembayaran yang tertangkap.', 'No payment notifications captured yet.') + '</p>';
    html += '<div style="text-align:center;margin-top:16px"><button class="btn soft" data-act="cap-test">' + icon('bell', 'sm') + L('Coba notifikasi contoh', 'Send a test notification') + '</button></div>';
    return html;
  }
  function capCard(c) {
    var t = capTx(c), when = new Date(c.postedAt || 0);
    var hm = C.pad(when.getHours()) + (S.lang === 'en' ? ':' : '.') + C.pad(when.getMinutes());
    var stl = { approved: [L('Disetujui', 'Approved'), 'ok'], rejected: [L('Ditolak', 'Rejected'), 'no'], dup: [L('Dobel, dilewati', 'Duplicate, skipped'), ''], logged: [L('App ini belum dinyalakan', 'App not switched on'), ''], ignored: [L('Diabaikan', 'Ignored'), ''] }[c.status];
    var title = c.dir === 'topup' ? L('Top up ', 'Top up ') + srcLabel(c.source) : (c.merchant || c.app || srcLabel(c.source));
    var amt = c.dir === 'in' ? '<span class="in-t">' + MS(c.amount) + '</span>' : c.dir === 'topup' ? M(c.amount) : '<span class="out-t">' + MS(-c.amount) + '</span>';
    var html = '<div class="cap-card"><div class="row"><div class="grow"><div class="li-t">' + esc(title) + '</div><div class="li-s">' + esc(c.app || srcLabel(c.source)) + ' · ' + C.dayLabel(C.dateKey(when)) + ' ' + hm + (t.category && c.status !== 'logged' ? ' · ' + esc(catName(t.category)) : '') + '</div></div><div class="num" style="font-weight:700;font-size:18px">' + amt + '</div></div>' +
      '<p class="raw">' + esc((c.title ? c.title + '\n' : '') + (c.text || '')) + '</p>';
    if (c.status === 'pending' || c.status === 'manual') {
      html += '<div class="acts"><button class="btn blue" data-act="cap-ok" data-id="' + esc(c.id) + '"' + (capReady(c) ? '' : ' disabled title="' + L('Pilih wallet sumbernya dulu', 'Pick its wallet first') + '"') + '>' + L('Setujui', 'Approve') + '</button><button class="btn danger" data-act="cap-no" data-id="' + esc(c.id) + '">' + L('Tolak', 'Reject') + '</button><button class="btn soft" data-act="cap-fill" data-id="' + esc(c.id) + '">' + L('Isi sendiri', 'Fill in') + '</button></div>';
    } else if (stl) {
      html += '<div style="margin-top:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="status-l ' + stl[1] + '">' + stl[0] + '</span>' + (c.status === 'logged' && c.pkg ? '<button class="btn sm soft" data-act="cap-watch" data-v="' + esc(c.pkg) + '">' + L('Nyalakan app ini', 'Switch this app on') + '</button>' : '') +
        (c.status === 'rejected' || c.status === 'dup' || c.status === 'logged' ? '<button class="btn sm soft" data-act="cap-fill" data-id="' + esc(c.id) + '">' + L('Catat juga', 'Record anyway') + '</button>' : '') + '</div>';
    }
    return html + '</div>';
  }

  // ================= Pengaturan =================
  function viewSettings() {
    var html = header(L('Pengaturan', 'Settings'), { back: true });
    var s = store.state, cfg = store.cfg;
    html += '<div class="sec-h"><b>Cloud</b></div><div class="card stack">';
    if (cfg) {
      html += '<div class="row"><span class="status-l ' + (s.error ? 'no' : 'ok') + '">' + (s.error ? L('Gagal', 'Failed') : L('Tersambung', 'Connected')) + '</span><span class="grow muted" style="font-size:14px">' + (s.lastSync ? L('Terakhir sync ', 'Last sync ') + whenLabel(s.lastSync) : L('Belum pernah sync', 'Never synced')) + '</span></div>' +
        (store.pendingCount() ? '<p class="hint">' + L(store.pendingCount() + ' perubahan menunggu dikirim.', store.pendingCount() + ' changes waiting to be sent.') + '</p>' : '') + (s.error ? '<p class="hint out-t">' + esc(s.error) + '</p>' : '') +
        '<p class="hint">' + L('Datamu tersimpan di HP dan disalin ke database Supabase kamu sendiri. Di situ JARVIS bisa membacanya waktu kamu tanya pengeluaran.', 'Your data lives on the phone and is copied to your own Supabase database, where JARVIS can read it when you ask about spending.') + '</p>' +
        '<button class="btn soft" data-act="sync-now">' + icon('cloud') + L('Sync sekarang', 'Sync now') + '</button>';
    } else html += '<p class="hint">' + L('Belum tersambung ke cloud. Data hanya ada di HP ini.', 'Not connected to the cloud. Data lives only on this phone.') + '</p>';
    html += '<details class="more-f"><summary>' + icon('sliders', 'sm') + '<span class="grow">' + L('Sambungan manual', 'Manual connection') + '</span>' + icon('chevd', 'sm') + '</summary><div><form class="stack" data-submit="cloud" novalidate>' +
      '<div class="field"><label for="cl-url">Supabase URL</label><input class="input" id="cl-url" name="url" autocomplete="off" value="' + esc(cfg ? cfg.url : '') + '"></div>' +
      '<div class="field"><label for="cl-anon">Anon key</label><input class="input" id="cl-anon" name="anon" autocomplete="off" value="' + esc(cfg ? cfg.anon : '') + '"></div>' +
      '<div class="field"><label for="cl-key">' + L('Kunci sync', 'Sync key') + '</label><input class="input" id="cl-key" name="key" type="password" autocomplete="off" value="' + esc(cfg ? cfg.key : '') + '"></div>' +
      '<button class="btn" type="submit">' + L('Simpan sambungan', 'Save connection') + '</button></form></div></details></div>';
    html += '<div class="sec-h"><b>' + L('Tampilan', 'Appearance') + '</b></div><div class="card stack"><span class="lbl">Bahasa · Language</span>' + segHtml('lang', [['id', 'Indonesia'], ['en', 'English']], S.lang, 'Language', 'lang') +
      '<span class="lbl">' + L('Tema', 'Theme') + '</span>' + segHtml('theme', [['auto', L('Otomatis', 'Auto')], ['light', L('Terang', 'Light')], ['dark', L('Gelap', 'Dark')]], S.theme, L('Tema', 'Theme'), 'theme') +
      '<label class="check"><input type="checkbox" data-change="gap-toggle"' + (settings().gapReminder !== false ? ' checked' : '') + '>' + L('Ingatkan kalau kemarin belum ada catatan', 'Remind me when yesterday has no records') + '</label></div>';
    html += '<div class="sec-h"><b>' + L('Backup', 'Backup') + '</b></div><div class="rows"><button class="li" data-act="backup">' + icon('download') + '<div class="grow"><div class="li-t">' + L('Simpan file backup', 'Save a backup file') + '</div><div class="li-s">' + (settings().lastBackup ? L('Terakhir ', 'Last ') + C.dayLabel(settings().lastBackup, true) : L('Belum pernah', 'Never')) + '</div></div>' + icon('chevr') + '</button>' +
      '<label class="li" style="cursor:pointer">' + icon('upload') + '<div class="grow"><div class="li-t">' + L('Pulihkan dari file', 'Restore from a file') + '</div><div class="li-s">' + L('Mengganti semua data di HP ini', 'Replaces all data on this phone') + '</div></div>' + icon('chevr') + '<input type="file" accept=".json,application/json" data-change="restore-file" class="sr"></label>' +
      '<button class="li" data-act="export-csv">' + icon('sheet') + '<div class="grow"><div class="li-t">' + L('Export transaksi (CSV)', 'Export transactions (CSV)') + '</div></div>' + icon('chevr') + '</button></div>';
    html += '<div class="sec-h"><b>' + L('Aplikasi', 'App') + '</b></div><div class="rows"><button class="li" data-act="app-update">' + icon('download') + '<div class="grow"><div class="li-t">' + L('Cek pembaruan', 'Check for updates') + '</div><div class="li-s">' + L('Versi tampilan ', 'Screens version ') + esc(window.MONTRA_WEB || '—') + '</div></div>' + icon('chevr') + '</button></div>';
    html += '<p class="hint" style="margin:18px 8px;text-align:center">Dompet Bryan · ' + (NATIVE ? 'Android' : 'web') + ' · ' + L(S.txs.length + ' transaksi', S.txs.length + ' transactions') + '</p>';
    return html;
  }
  function whenLabel(ts) {
    var d = new Date(ts), k = C.dateKey(d), hm = C.pad(d.getHours()) + (S.lang === 'en' ? ':' : '.') + C.pad(d.getMinutes());
    if (k === today()) return L('jam ', 'at ') + hm;
    if (k === C.addDays(today(), -1)) return L('kemarin ', 'yesterday ') + hm;
    return C.dayLabel(k) + ' ' + hm;
  }

  // expose for sheets.js
  window.DB = {
    C: C, PC: PC, S: S, LS: LS, store: store, NATIVE: NATIVE, Plugins: Plugins,
    icon: icon, catIcon: catIcon, L: L, esc: esc, today: today, thisYM: thisYM, cvar: cvar, errEl: errEl, opt: opt, selectHtml: selectHtml, segHtml: segHtml, optional: optional,
    rp: rp, rpS: rpS, M: M, MS: MS, WK: WK, WC: WC, SLOT_HEX: SLOT_HEX, BILL_HEX: BILL_HEX, CAT_ICONS: CAT_ICONS, SUGGEST: SUGGEST, DEF_CATS: DEF_CATS, SOURCES: SOURCES,
    rebuild: rebuild, render: render, renderDock: renderDock, go: go, applyTheme: applyTheme, walletsList: walletsList, catsList: catsList, liveList: liveList, cat: cat, catName: catName, wname: wname, kindLabel: kindLabel,
    settings: settings, autoCfg: autoCfg, saveTx: saveTx, patchTx: patchTx, saveMeta: saveMeta, saveSettings: saveSettings, saveAuto: saveAuto,
    txRow: txRow, srcWallet: srcWallet, srcOn: srcOn, srcLabel: srcLabel, capTx: capTx, capReady: capReady, guessCat: guessCat, pendingCaps: pendingCaps, billsIn: billsIn, billColor: billColor, monogram: monogram, budgetRows: budgetRows
  };
})();
