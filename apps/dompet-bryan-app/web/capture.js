/* Dompet Bryan — bridge to the native PayCapture plugin (see NATIVE.md). In a plain browser there is no
   plugin, so a stand-in keeps the same promises and stores captures in localStorage: the page and the
   tests run the same code either way. */
(function (root) {
  'use strict';
  var cap = root.Capacitor;
  var native = !!(cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.PayCapture);

  function fake() {
    var KEY = 'dompet:fakecaptures';
    var listeners = {};
    function read() { try { return JSON.parse(root.localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
    function write(a) { try { root.localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* ignore */ } }
    function emit(ev, data) { (listeners[ev] || []).forEach(function (f) { f(data); }); }
    var config = null, launch = null;
    return {
      native: false,
      getStatus: function () { return Promise.resolve({ listenerEnabled: false, notificationsAllowed: false, batteryUnrestricted: false, sdk: 0, browser: true }); },
      openListenerSettings: function () { return Promise.resolve({}); },
      openAppDetails: function () { return Promise.resolve({}); },
      requestIgnoreBattery: function () { return Promise.resolve({}); },
      requestNotificationPermission: function () { return Promise.resolve({ granted: false }); },
      setConfig: function (o) { config = o.config; return Promise.resolve({}); },
      getConfig: function () { return config; },
      getCaptures: function () { return Promise.resolve({ captures: read() }); },
      resolve: function (o) {
        var a = read();
        a.forEach(function (c) { if (c.id === o.id) { c.status = o.status; c.txId = o.txId || c.txId || null; c.tx = o.tx || c.tx || null; c.decidedAt = Date.now(); } });
        write(a); return Promise.resolve({});
      },
      takeLaunchCapture: function () { var id = launch; launch = null; return Promise.resolve({ id: id }); },
      simulate: function (o) {
        // tests and the browser preview push a ready-made capture object instead of raw notification text
        var c = o.capture;
        if (!c) return Promise.resolve({ capture: null });
        var a = read(); a.unshift(c); write(a); emit('capture', { capture: c });
        return Promise.resolve({ capture: c });
      },
      addListener: function (ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); return Promise.resolve({ remove: function () {} }); },
      _setLaunch: function (id) { launch = id; },
      _emit: emit
    };
  }

  var api;
  if (native) {
    var P = cap.Plugins.PayCapture;
    api = {
      native: true,
      getStatus: function () { return P.getStatus(); },
      openListenerSettings: function () { return P.openListenerSettings(); },
      openAppDetails: function () { return P.openAppDetails(); },
      requestIgnoreBattery: function () { return P.requestIgnoreBattery(); },
      requestNotificationPermission: function () { return P.requestNotificationPermission(); },
      setConfig: function (o) { return P.setConfig(o); },
      getCaptures: function (o) { return P.getCaptures(o || {}); },
      resolve: function (o) { return P.resolve(o); },
      takeLaunchCapture: function () { return P.takeLaunchCapture(); },
      simulate: function (o) { return P.simulate(o); },
      addListener: function (ev, fn) { return P.addListener(ev, fn); }
    };
  } else api = fake();

  root.PayCapture = api;
})(this);
