/* Dompet Bryan — data layer. The phone is the source of truth; Supabase is the copy Claude reads
   and the backup. One row per transaction (`tx`) and one row per meta list (`meta`), each with an
   `updated_at` in ms. Last write wins per row. Nothing here touches the DOM. */
(function (root) {
  'use strict';

  var META_KEYS = ['wallets', 'categories', 'budgets', 'recurring', 'goals', 'debts', 'settings'];
  var KEY_DB = 'dompet:db:v1', KEY_OB = 'dompet:outbox:v1', KEY_PULL = 'dompet:pulled:v1', KEY_SYNC = 'dompet:sync:v1';

  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
  function ymOf(date) { return String(date || '').slice(0, 7); }

  function Store(opts) {
    opts = opts || {};
    this.ls = opts.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    this.fetch = opts.fetch || (typeof fetch !== 'undefined' ? fetch.bind(root) : null);
    this.now = opts.now || function () { return Date.now(); };
    this.tx = {};      // id -> { ym, data, u }
    this.meta = {};    // key -> { data, u }
    this.outbox = { tx: {}, meta: {} };
    this.pulled = { tx: 0, meta: 0 };
    this.cfg = null;   // { url, anon, key }
    this.state = { syncing: false, lastSync: null, error: null, offline: false, full: false };
    this.listeners = [];
    this._syncP = null;
    this._timer = null;
  }

  Store.prototype._get = function (k, d) {
    if (!this.ls) return d;
    try { var v = this.ls.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
  };
  Store.prototype._set = function (k, v) {
    if (!this.ls) return true;
    try { this.ls.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  };

  Store.prototype.load = function () {
    var db = this._get(KEY_DB, null);
    if (db && isObj(db.tx) && isObj(db.meta)) { this.tx = db.tx; this.meta = db.meta; }
    var ob = this._get(KEY_OB, null);
    if (ob && isObj(ob.tx) && isObj(ob.meta)) this.outbox = ob;
    var p = this._get(KEY_PULL, null);
    if (p) this.pulled = { tx: +p.tx || 0, meta: +p.meta || 0 };
    var s = this._get(KEY_SYNC, null);
    if (s) this.state.lastSync = s.lastSync || null;
    return this;
  };
  Store.prototype._save = function () {
    // full: the phone refused the write, so what is on screen is not stored yet (the page says so)
    var ok = this._set(KEY_DB, { tx: this.tx, meta: this.meta });
    ok = this._set(KEY_OB, this.outbox) && ok;
    this.state.full = !(this._set(KEY_PULL, this.pulled) && ok);
  };
  Store.prototype.onChange = function (fn) { this.listeners.push(fn); };
  Store.prototype._emit = function (why) { for (var i = 0; i < this.listeners.length; i++) { try { this.listeners[i](why); } catch (e) { /* a broken listener must not stop the rest */ } } };

  // ---- reads, in the shape core.js and the old artifact use
  Store.prototype.months = function () {
    var m = {};
    for (var id in this.tx) {
      var r = this.tx[id];
      if (!r || !r.data) continue;
      var bucket = m[r.ym] || (m[r.ym] = { tx: {} });
      bucket.tx[id] = r.data;
    }
    return m;
  };
  Store.prototype.metaDocs = function () {
    var out = { wallets: {}, categories: {}, budgets: {}, recurring: {}, goals: {}, debts: {}, settings: {} };
    for (var i = 0; i < META_KEYS.length; i++) {
      var k = META_KEYS[i];
      if (this.meta[k] && isObj(this.meta[k].data)) out[k] = this.meta[k].data;
    }
    return out;
  };
  Store.prototype.getTx = function (id) { return this.tx[id] ? this.tx[id].data : null; };
  Store.prototype.hasTx = function (id) { return !!this.tx[id]; };
  Store.prototype.pendingCount = function () { return Object.keys(this.outbox.tx).length + Object.keys(this.outbox.meta).length; };

  // ---- writes: local first, then queued for Supabase
  Store.prototype.putTx = function (id, data) {
    var u = this.now();
    this.tx[id] = { ym: ymOf(data.date), data: clone(data), u: u };
    this.outbox.tx[id] = true;
    this._save(); this._emit('tx'); this.syncSoon();
    return id;
  };
  Store.prototype.patchTx = function (id, patch) {
    var cur = this.getTx(id);
    if (!cur) return null;
    var n = clone(cur);
    for (var k in patch) n[k] = patch[k];
    return this.putTx(id, n);
  };
  Store.prototype.putMeta = function (key, data) {
    if (META_KEYS.indexOf(key) < 0) throw new Error('unknown meta key ' + key);
    this.meta[key] = { data: clone(data), u: this.now() };
    this.outbox.meta[key] = true;
    this._save(); this._emit('meta'); this.syncSoon();
  };
  // one entry of a list (wallets/categories/...): merge into it, or replace it, or (val === null) remove it
  Store.prototype.patchMeta = function (key, id, val, replace) {
    var cur = clone((this.meta[key] && this.meta[key].data) || {});
    if (val === null) delete cur[id];
    else if (replace || !isObj(cur[id]) || !isObj(val)) cur[id] = clone(val);
    else { var o = cur[id]; for (var k in val) o[k] = val[k]; }
    this.putMeta(key, cur);
  };
  Store.prototype.patchSettings = function (p) {
    var cur = clone((this.meta.settings && this.meta.settings.data) || {});
    for (var k in p) cur[k] = p[k];
    this.putMeta('settings', cur);
  };

  // ---- whole-db import (backup file or the old artifact). Every row is queued for upload.
  Store.prototype.importBackup = function (b) {
    var u = this.now();
    this.tx = {}; this.meta = {};
    this.outbox = { tx: {}, meta: {} };
    var meta = b.meta || {};
    for (var i = 0; i < META_KEYS.length; i++) {
      var k = META_KEYS[i];
      var v = meta[k];
      if (k !== 'settings' && isObj(v) && isObj(v.list)) v = v.list; // old artifact docs wrap lists in { list }
      this.meta[k] = { data: isObj(v) ? clone(v) : {}, u: u };
      this.outbox.meta[k] = true;
    }
    for (var ym in (b.months || {})) {
      var txs = (b.months[ym] && b.months[ym].tx) || {};
      for (var id in txs) {
        var t = txs[id];
        if (!t) continue;
        this.tx[id] = { ym: ymOf(t.date) || ym, data: clone(t), u: u };
        this.outbox.tx[id] = true;
      }
    }
    this._save(); this._emit('import'); this.syncSoon();
  };
  Store.prototype.backup = function (now) {
    var meta = this.metaDocs();
    return { app: 'dompet-bryan', version: 1, exportedAt: (now || new Date()).toISOString(), meta: meta, months: this.months() };
  };

  // ---- sync
  Store.prototype.configure = function (cfg) {
    this.cfg = cfg && cfg.url && cfg.anon && cfg.key ? { url: String(cfg.url).replace(/\/+$/, ''), anon: cfg.anon, key: cfg.key } : null;
    this.syncSoon(50);
  };
  Store.prototype.canSync = function () { return !!(this.cfg && this.fetch); };
  Store.prototype.syncSoon = function (ms) {
    if (!this.canSync()) return;
    var self = this;
    clearTimeout(this._timer);
    this._timer = setTimeout(function () { self.sync(); }, ms == null ? 800 : ms);
  };
  Store.prototype._headers = function (extra) {
    var h = { apikey: this.cfg.anon, 'x-dompet-key': this.cfg.key, 'Content-Type': 'application/json' };
    // a legacy anon key is a JWT and also goes in Authorization; a new sb_publishable_ key only goes in apikey
    if (/^eyJ/.test(this.cfg.anon)) h.Authorization = 'Bearer ' + this.cfg.anon;
    for (var k in (extra || {})) h[k] = extra[k];
    return h;
  };
  Store.prototype._req = function (path, init) {
    var self = this;
    return this.fetch(this.cfg.url + '/rest/v1/' + path, init).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { var e = new Error('HTTP ' + r.status + ': ' + String(t).slice(0, 200)); e.status = r.status; throw e; });
      var ct = (r.headers && r.headers.get && r.headers.get('content-type')) || '';
      return ct.indexOf('json') >= 0 ? r.json() : null;
    }, function (e) { self.state.offline = true; throw e; });
  };
  Store.prototype._push = function () {
    var self = this;
    var txIds = Object.keys(this.outbox.tx), metaKeys = Object.keys(this.outbox.meta);
    var jobs = [];
    // send in chunks so a first upload of the whole history stays under request limits
    for (var i = 0; i < txIds.length; i += 300) {
      (function (ids) {
        var rows = ids.filter(function (id) { return self.tx[id]; }).map(function (id) { var r = self.tx[id]; return { id: id, ym: r.ym, data: r.data, updated_at: r.u }; });
        jobs.push(function () {
          if (!rows.length) return Promise.resolve();
          return self._req('tx', { method: 'POST', headers: self._headers({ Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify(rows) }).then(function () {
            rows.forEach(function (row) { if (self.tx[row.id] && self.tx[row.id].u === row.updated_at) delete self.outbox.tx[row.id]; });
          });
        });
      })(txIds.slice(i, i + 300));
    }
    if (metaKeys.length) {
      var mrows = metaKeys.filter(function (k) { return self.meta[k]; }).map(function (k) { return { key: k, data: self.meta[k].data, updated_at: self.meta[k].u }; });
      jobs.push(function () {
        return self._req('meta', { method: 'POST', headers: self._headers({ Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify(mrows) }).then(function () {
          mrows.forEach(function (row) { if (self.meta[row.key] && self.meta[row.key].u === row.updated_at) delete self.outbox.meta[row.key]; });
        });
      });
    }
    return jobs.reduce(function (p, job) { return p.then(job); }, Promise.resolve()).then(function () { self._save(); });
  };
  Store.prototype._pullTable = function (table) {
    var self = this, since = this.pulled[table] || 0, changed = 0;
    function page() {
      var q = table + '?select=*&updated_at=gt.' + since + '&order=updated_at.asc&limit=1000';
      return self._req(q, { method: 'GET', headers: self._headers() }).then(function (rows) {
        rows = rows || [];
        rows.forEach(function (row) {
          var u = +row.updated_at || 0;
          if (u > since) since = u;
          if (table === 'tx') {
            var cur = self.tx[row.id];
            if (self.outbox.tx[row.id] && cur && cur.u >= u) return; // ours is newer and waiting to go out
            if (!cur || u >= cur.u) { self.tx[row.id] = { ym: row.ym || ymOf(row.data && row.data.date), data: row.data, u: u }; changed++; }
          } else {
            var m = self.meta[row.key];
            if (self.outbox.meta[row.key] && m && m.u >= u) return;
            if (!m || u >= m.u) { self.meta[row.key] = { data: row.data, u: u }; changed++; }
          }
        });
        self.pulled[table] = since;
        return rows.length === 1000 ? page() : changed;
      });
    }
    return page();
  };
  Store.prototype.sync = function () {
    if (!this.canSync()) return Promise.resolve(false);
    if (this._syncP) return this._syncP;
    var self = this;
    this.state.syncing = true; this._emit('sync');
    this._syncP = this._push()
      .then(function () { return self._pullTable('meta'); })
      .then(function (a) { return self._pullTable('tx').then(function (b) { return a + b; }); })
      .then(function (changed) {
        self.state.offline = false; self.state.error = null; self.state.lastSync = self.now();
        self._set(KEY_SYNC, { lastSync: self.state.lastSync });
        self._save();
        if (changed) self._emit('pull');
        return true;
      }, function (e) {
        self.state.error = e && e.status ? String(e.message) : null;
        if (!e || !e.status) self.state.offline = true;
        return false;
      })
      .then(function (ok) {
        self.state.syncing = false; self._syncP = null; self._emit('sync');
        if (!ok && self.pendingCount()) { clearTimeout(self._timer); self._timer = setTimeout(function () { self.sync(); }, 30000); }
        return ok;
      });
    return this._syncP;
  };

  Store.META_KEYS = META_KEYS;
  if (typeof module !== 'undefined' && module.exports) module.exports = Store;
  else root.Store = Store;
})(this);
