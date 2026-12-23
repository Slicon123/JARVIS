# Native side: auto-capture of payments

The web UI (`web/`) runs in Capacitor's WebView. Everything that has to work while the app is
closed lives in Java under `android/app/src/main/java/id/bryan/dompet/capture/`:

| Class | Job |
|---|---|
| `PayListenerService` | `NotificationListenerService`. Hands every posted notification to `Pipeline`. |
| `Parser` | Pure Java, no Android imports. Text of one notification → `Parsed` or `null`. Unit-tested. |
| `Pipeline` | Parse, de-duplicate, store, then ask (post the approval notification). Also used by `simulate`. |
| `CaptureStore` | `captures.json` in `filesDir`, newest first, keeps the last 600. Thread-safe. |
| `ConfigStore` | `config.json` in `filesDir`, written by the web side through `setConfig`. |
| `Approver` | Posts the approval notification with three actions; builds the tx on approval. |
| `ActionReceiver` | `BroadcastReceiver` for the Catat / Abaikan actions. |
| `SupabasePush` | Upserts one approved tx to Supabase on a background thread. Never throws to callers. |
| `PayCapturePlugin` | Capacitor plugin `PayCapture`, the bridge the web side calls. |

## Capture (one JSON object per captured notification)

```json
{
  "id": "c<postedAt base36><4 hex of hash>",
  "pkg": "com.gojek.app", "app": "Gojek", "title": "...", "text": "...",
  "postedAt": 1797433020000,
  "amount": 25000,
  "dir": "out | in | topup",
  "merchant": "Kopi Kenangan" ,
  "source": "gopay | shopeepay | bca | ovo | dana | bri | mandiri | bni | seabank | jago | blu | sms | other",
  "watched": true,
  "status": "pending | approved | rejected | manual | ignored | dup | logged",
  "dupOf": null,
  "pair": null,
  "txId": null,
  "tx": null,
  "decidedAt": null,
  "pushed": false
}
```

- `watched`: the app is switched on in config `apps`. Payment-looking notifications from apps that are
  not watched are kept with status `logged` (shown in the app's capture log so Bryan can switch that app on),
  never prompted.
- `manual`: Bryan tapped "Ubah". The web side opens the add sheet prefilled and, once he saves,
  calls `resolve` with status `approved` and the `txId` it used.
- `pair`: when a bank debit and an e-wallet top-up of the same amount arrive within 5 minutes, they become
  one capture with `dir: "topup"`, `source` = the e-wallet, and `pair` = the bank capture's source. Its tx is
  a transfer from the bank wallet to the e-wallet wallet. The other notification is stored as `dup`.

## Config (`setConfig`, persisted natively)

```json
{
  "enabled": true,
  "apps": { "com.gojek.app": { "on": true, "source": "gopay" } },
  "wallets": { "gopay": "<walletId>", "bca": "<walletId>" },
  "rules": [ { "m": "kopi kenangan", "c": "makan" } ],
  "known": [ ["makan", "gofood,kopi"] ],
  "defaultOut": "lainnya-out", "defaultIn": "lainnya-in",
  "walletNames": { "<walletId>": "GoPay" },
  "catNames": { "makan": "Makan & Minum" },
  "catIcons": { "makan": "utensils" },
  "supabase": { "url": "https://x.supabase.co", "anon": "<anon key>", "key": "<sync secret>" }
}
```

`rules` match when the lower-cased merchant (or, without a merchant, the text) contains `m`; first match wins.
`known` (from `KNOWN_SHOPS` in `web/core.js`) is tried next, for spending only and on whole words; both sides guess the same.

## Transaction built natively on approval

Same shape the web side stores (see `memory/reference-expense-tracker.md`), plus `auto`:

```json
{ "date": "YYYY-MM-DD (phone's local date of postedAt)", "type": "out | in | transfer", "amount": 25000,
  "wallet": "<id>", "toWallet": null, "category": "makan", "fee": 0, "note": "Kopi Kenangan",
  "debt": null, "debtRole": null, "recurring": null, "adjust": false,
  "createdAt": 1797433020000, "deleted": false, "auto": "<capture id>" }
```

Tx id = `"a" + captureId`, so approving twice, or the web side inserting it again, never makes two.
`topup` → `type: "transfer"`, `wallet` = bank wallet, `toWallet` = e-wallet wallet, `category: null`.
When the source has no wallet mapped, approval from the notification is not offered: the notification shows
only "Ubah" and "Abaikan".

## Supabase row

`POST {url}/rest/v1/tx` with headers `apikey: anon`, `Authorization: Bearer anon`, `x-dompet-key: key`,
`Content-Type: application/json`, `Prefer: resolution=merge-duplicates,return=minimal`,
body `[{"id": txId, "ym": "YYYY-MM", "data": tx, "updated_at": <ms>}]`. On success set `pushed: true`.
On failure leave `pushed: false`; the web side pushes it on the next open.

## Plugin `PayCapture`

| Method | Returns |
|---|---|
| `getStatus()` | `{ listenerEnabled, notificationsAllowed, batteryUnrestricted, sdk }` |
| `openListenerSettings()` / `openAppDetails()` / `requestIgnoreBattery()` | opens the system screen |
| `requestNotificationPermission()` | `{ granted }` (POST_NOTIFICATIONS on 13+) |
| `setConfig({ config })` | `{}` |
| `getCaptures({ since? })` | `{ captures: [...] }`, newest first |
| `resolve({ id, status, txId?, tx? })` | `{}`; also cancels that capture's notification |
| `takeLaunchCapture()` | `{ id }` or `{ id: null }`: the capture whose "Ubah" opened the app, consumed once |
| `simulate({ pkg, title, text })` | `{ capture }` or `{ capture: null }`: runs the pipeline as if it was posted |

Events (`addListener`): `capture` `{ capture }` whenever a capture is added or changes while the app runs;
`openCapture` `{ id }` when "Ubah" is tapped while the app is already open.

## Approval notification

Channel `konfirmasi` ("Konfirmasi pengeluaran"), high importance. One notification per capture, id derived
from the capture id. Laid out like a Riwayat row (`layout/notif_row.xml`, chosen by Bryan 23 Dec 2026): category
icon, shop over category, amount over wallet; no `−`, `·` or `→` joining the texts (income keeps a `+`). The
icon comes from `catIcons`; after changing `CAT_GLYPH`, run `node tools/gen_cat_icons.js`, and list a new name in
`Approver.icon`. Actions in this order: **Catat** (approve), **Ubah** (opens the form), **Abaikan** (reject).
Tapping the body = Ubah.

## Implementation notes (native side, 16 Dec 2026)

Details the contract above left open, as the Java code does them:

- **Not stored:** notifications the parser rejects (promo, OTP, pending/reminder, failed, no amount) are
  dropped, never written with status `ignored`. Chat/social apps (WhatsApp, Telegram, LINE, Instagram,
  Messenger, Facebook, Discord, X, TikTok, YouTube) are never parsed. `enabled: false` captures nothing.
- **SMS:** `source` is the bank read from the sender (title), or a bank tag at the start of the text
  ("m-BCA:", "Livin by Mandiri:"); SMS without one are dropped. A capture never has `source: "sms"`.
- **Unknown apps:** `source: "other"`, unless `config.apps[pkg].source` names a real source.
- **Top-ups on their own:** a bank notification that names an e-wallet as target ("Transfer ke GOPAY",
  "Top up OVO") is already a `topup` with `source` = e-wallet, `pair` = bank. An e-wallet top-up that names
  its bank ("Top up GoPay dari BCA", "via BRI") gets `pair` too. A bank "top up" with no e-wallet named is
  stored as `out`.
- **Merging:** the capture that arrived *first* is kept and becomes the merged one (its `dir`, `source`,
  `pair` are rewritten and its notification re-posted); the later one is `dup` with `dupOf`. Same-event
  duplicates (3 min) need the same amount, `dir` **and `source`** from different packages. If the earlier
  capture was `logged` and the later one is watched, the earlier one becomes watched and `pending`.
  Earlier captures that are `rejected` never absorb a new one; `approved`/`manual` ones do (new one `dup`).
- **Approval offered** only when the wallet(s) are mapped: `out`/`in` need `wallets[source]`, `topup` needs
  both `wallets[pair]` and `wallets[source]`. Catat acts only on `pending` captures.
- **Tx extras:** `note` = merchant, else the app label; top-ups `note: "Top up GoPay"`. `createdAt` = `postedAt`.
- **Notification text:** top-up row `Top up GoPay` / `Dari BCA`, `Rp100.000` / `Transfer`. Wallet names come from
  `walletNames`, else the source label. When approval is not offered, the second line says "Pilih dompet lewat Ubah".
- **Ubah:** opens `MainActivity` with extra `id.bryan.dompet.CAPTURE_ID`; the capture becomes `manual`
  (with `decidedAt`) and its notification is cancelled. If the web side has an `openCapture` listener it gets
  the event, otherwise the id waits for `takeLaunchCapture` (never both). Abaikan still works on a `manual` one.
- **`getCaptures({ since })`:** captures with `postedAt >= since` or `decidedAt >= since`.

## Over-the-air web updates (17 Dec 2026)

The web layer (`web/`) can reach the phone without a cable. Lainnya → Pengaturan → **Cek pembaruan**
(`web/update.js`) reads `release/manifest.json` from GitHub's raw URL. If the version there is newer than
`web/version.js`, it downloads the zip, checks its SHA-256, switches to it and reloads.

- **Library:** [`@capgo/capacitor-updater`](https://github.com/Cap-go/capacitor-updater) 9.1.4, MPL-2.0, pinned
  exactly. It was audited before installing. Used in manual mode only: `capacitor.config.json` blanks
  `statsUrl`, `updateUrl` and `channelUrl` and sets `autoUpdate: false`, so it never contacts Capgo's servers.
- **Rollback:** `notifyAppReady()` runs on start. A bundle that doesn't call it within 10 s is rolled back.
  `resetWhenUpdate` returns to the built-in bundle when an APK with a **higher `versionCode`** is installed. Raise it for
  every APK, otherwise the last downloaded bundle keeps running and new native code gets an old web side.
- **Keys:** the zip never carries `config.local.js`. On its first run, the APK copies its built-in Supabase
  config into localStorage (`dompet:ui:cloud`), and downloaded bundles read it from there.
- **Release:** run `python tools/release_web.py`, then commit and push `web/version.js` and `release/manifest.json`.
  The zips are assets of the GitHub release `montra-web`.
- **Native changes:** Java, permissions or plugins still need an APK over USB. When a web change depends on
  new native code, raise `MIN_NATIVE` in the script. Older APKs are then told to update over the cable.
- **Timing:** raw.githubusercontent.com can cache the manifest for up to ~5 minutes after a push.
