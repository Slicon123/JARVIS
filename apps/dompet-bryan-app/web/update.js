/* Montra — over-the-air updates of the web layer (screens, buttons, charts), no cable needed.
   Uses @capgo/capacitor-updater in manual mode only: every Capgo server URL is blanked in capacitor.config.json,
   so it never phones home. It downloads the zip that release/manifest.json names, checks its SHA-256, switches
   to it and reloads. If the new bundle does not start (no notifyAppReady), the plugin rolls back by itself.
   Native changes (Java, permissions) still need an APK over USB: the manifest's minNative says when. */
(function () {
  'use strict';
  var MANIFEST = 'https://raw.githubusercontent.com/Slicon123/JARVIS/main/apps/dompet-bryan-app/release/manifest.json';
  var CAP = window.Capacitor, P = CAP && CAP.Plugins && CAP.Plugins.CapacitorUpdater;
  var NATIVE = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
  var current = window.MONTRA_WEB || '0';

  // this bundle started fine: without this call the plugin would roll back to the previous one
  if (NATIVE && P && P.notifyAppReady) P.notifyAppReady().catch(function () { /* old APK without the plugin */ });

  function parts(v) { return String(v || '0').split('.').map(function (x) { return parseInt(x, 10) || 0; }); }
  function newer(a, b) { // true when version a is above version b
    var x = parts(a), y = parts(b);
    for (var i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
    return false;
  }

  function check() {
    if (!NATIVE || !P) return Promise.resolve({ state: 'web-only' });
    return fetch(MANIFEST + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('manifest ' + r.status);
      return r.json();
    }).then(function (m) {
      if (!m || !m.version || !m.url || !m.sha256 || !newer(m.version, current)) return { state: 'latest', version: current };
      return P.getBuiltinVersion().then(function (b) {
        if (m.minNative && newer(m.minNative, b && b.version)) return { state: 'native', version: m.version };
        return P.download({ url: m.url, version: m.version, checksum: m.sha256 }).then(function (bundle) {
          return P.set({ id: bundle.id }).then(function () { return { state: 'applied', version: m.version }; }); // set() reloads the app
        });
      });
    });
  }

  window.MontraUpdate = { check: check, version: current, newer: newer };
})();
