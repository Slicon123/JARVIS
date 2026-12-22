#!/usr/bin/env node
/* Montra → Dompet Bryan mirror, step 1: read the phone's Supabase copy and print it in the
   shape of the Dompet Bryan artifact's db (meta/<key>, months/<YYYY-MM>).
   Claude then writes those docs into the artifact with db_write (see README "Mirror to Dompet Bryan").

   node tools/mirror.js <out.json> [--since <ms>]
   Without --since: every live row, for db_write op "set" (a full rebuild).
   With --since (the `mirror.through` value kept in the artifact's meta/settings): only rows changed after it,
   for db_write op "merge"; a row deleted on the phone comes out as {"__delete__": true}.
   The output holds real amounts: write it outside the repo (Claude's scratchpad), never commit it.
   Read-only against Supabase: it sends GET requests only. */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');

var out = process.argv[2];
var si = process.argv.indexOf('--since'), since = si > 0 ? +process.argv[si + 1] || 0 : 0;
if (!out) { console.error('usage: node tools/mirror.js <out.json>'); process.exit(2); }
if (path.resolve(out).indexOf(path.resolve(__dirname, '..', '..', '..')) === 0) {
  console.error('refusing to write real data inside the JARVIS repo: pick a path outside it'); process.exit(2);
}

var cfgFile = path.join(__dirname, '..', 'web', 'config.local.js');
var sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(cfgFile, 'utf8'), sandbox);
var cfg = sandbox.window.DOMPET_CONFIG && sandbox.window.DOMPET_CONFIG.supabase;
if (!cfg || !cfg.url || !cfg.anon || !cfg.key) { console.error('config.local.js has no supabase url/anon/key'); process.exit(1); }

var base = String(cfg.url).replace(/\/+$/, '') + '/rest/v1/';
var headers = { apikey: cfg.anon, 'x-dompet-key': cfg.key };
if (/^eyJ/.test(cfg.anon)) headers.Authorization = 'Bearer ' + cfg.anon;

function getAll(table, order) {
  var rows = [];
  function page(offset) {
    return fetch(base + table + '?select=*&order=' + order + '&limit=1000&offset=' + offset, { headers: headers }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(table + ': HTTP ' + r.status + ' ' + t.slice(0, 200)); });
      return r.json();
    }).then(function (got) { rows = rows.concat(got); return got.length === 1000 ? page(offset + 1000) : rows; });
  }
  return page(0);
}

// the artifact only knows Montra's first eight card colours: newer ones go over as the nearest of those
var NEAR = { marun: 'merah', cabai: 'merah', cokelat: 'oranye', emas: 'oranye', zaitun: 'hijau', daun: 'hijau', botol: 'hijau', laut: 'teal', langit: 'biru', royal: 'biru', dongker: 'biru', lavender: 'ungu', terong: 'ungu', magenta: 'pink', abu: 'grafit', hitam: 'grafit' };
function oldColors(ws) { for (var id in ws) if (ws[id] && NEAR[ws[id].color]) ws[id].color = NEAR[ws[id].color]; }

Promise.all([getAll('meta', 'key.asc'), getAll('tx', 'id.asc')]).then(function (res) {
  var docs = {}, lastU = 0;
  res[0].forEach(function (row) {
    if (row.key === 'settings') return; // phone-only settings (language, capture) stay on the phone
    if (since && !(+row.updated_at > since)) return;
    if (row.key === 'wallets') oldColors(row.data);
    docs['meta/' + row.key] = { list: row.data || {} }; // the artifact keeps each meta list under `list`
    lastU = Math.max(lastU, +row.updated_at || 0);
  });
  var n = 0;
  res[1].forEach(function (row) {
    var d = row.data; if (!d || !d.date) return;
    lastU = Math.max(lastU, +row.updated_at || 0);
    if (since && !(+row.updated_at > since)) return;
    if (d.deleted && !since) return; // a full rebuild holds live rows only; tombstones stay in Supabase
    var ym = row.ym || String(d.date).slice(0, 7);
    var doc = docs['months/' + ym] || (docs['months/' + ym] = { tx: {} });
    doc.tx[row.id] = d.deleted ? { __delete__: true } : d; n++;
  });
  var months = Object.keys(docs).filter(function (k) { return k.indexOf('months/') === 0; }).sort();
  fs.writeFileSync(out, JSON.stringify({ mode: since ? 'merge' : 'set', through: lastU || since, pulledAt: new Date().toISOString(), lastChange: lastU ? new Date(lastU).toISOString() : null, docs: docs }));
  console.log(JSON.stringify({ mode: since ? 'merge' : 'set', through: lastU || since, tx: n, months: months.map(function (k) { return k.slice(7) + ':' + Object.keys(docs[k].tx).length; }), meta: Object.keys(docs).filter(function (k) { return k.indexOf('meta/') === 0; }), lastChange: lastU ? new Date(lastU).toISOString() : null }));
}).catch(function (e) { console.error(String(e.message || e)); process.exit(1); });
