---
name: reference-expense-tracker
description: Bryan's "Dompet Bryan" expense tracker (artifact + Montra Android app with Supabase sync) — URLs, schema, how to read spending, 16 Dec 2026 cloud incident + phone install checks
metadata:
  type: reference
---

App: https://claude.ai/artifact/6xN8zfA4fNfVA1LVdsJR1D ("Dompet Bryan", private, built
5 October 2026 to the `ui-ux` skill). He uses it on his Android phone via a Chrome
home-screen shortcut. Source and tests live in `apps/dompet-bryan/` in this repo: edit there, run
`npm test`, then publish with `url` set to the link above (see its README).

Data lives in the artifact's `db`, readable with `ArtifactData`:
- `meta/wallets|categories|budgets|recurring|goals|debts` → `{list: {id: {...}}}`. A recurring item is either
  monthly (`day`, `lastDone: YYYY-MM`; no `freq` also means monthly) or `freq: "days"` (`every`, `next: YYYY-MM-DD`).
- `meta/settings` → `{lastBackup, lang: id|en, gapReminder}` (the app switches between Indonesian and English, under Lainnya; default categories show English names while their stored name is the Indonesian default).
- `months/{YYYY-MM}` → `{tx: {id: {date, type: out|in|transfer, amount, wallet, toWallet, category, fee, note, debt, debtRole, recurring, adjust, createdAt, deleted}}}`.
- Amounts are whole rupiah. `deleted: true` is a tombstone (ignore it). Wallet balance = `initial` + in − out −
  transfer out − fee + transfer in, across all months.
- Reports leave out transfers, `adjust` (balance corrections) and `debt` movements, and count
  transfer `fee` as spending in category `admin`.

When he asks "bulan ini habis berapa?" or something similar, read `months/<YYYY-MM>` and work it out
the same way. Don't guess. **Never copy his balances or amounts into memory: this repo is public.**

It belongs to his current Claude account. Before he moves accounts ([[user-claude-account-context]]),
he should use Lainnya → Backup & pindah data → Download backup on the old account, then use
Pulihkan dari file on a new copy of the app.

Since 6 October 2026 the page keeps a local copy of the db and an outbox of unsent changes in the browser
(`apps/dompet-bryan/README.md`, "Bad signal"). So a change he made with no signal can be on his phone and not
in the db yet. If the db doesn't match what he says he recorded, ask whether the page shows "perubahan belum
terkirim" before assuming a mistake. When Chrome shows the offline dinosaur, the page can't open at all, since it
is served by claude.ai. For that case he was told to note it in Google Keep and enter it later.

Related: [[reference-catering-tracker]], [[user-claude-account-context]]

**Android app (16 December 2026).** `apps/dompet-bryan-app/` is the Capacitor rebuild, branded **Montra** on the outside only (launcher name, icon, notification icon, splash; mark = one rounded-stroke M with a higher second peak, ink #0B0B0F tile, off-white mark). He asked that the screens inside stay as they are; the app ID stays `id.bryan.dompet` so his data survives reinstalls (USB `adb install -r`, since Play Protect blocks sideloading it): a Worthful-style UI with a motion
layer in `web/motion.js`, and native auto-capture of payment notifications from GoPay, ShopeePay, BCA and bank SMS
(an approval notification with Setujui / Tolak / Isi sendiri buttons). `NATIVE.md` has the native contract. Tests: `npm test`
(web) and `gradlew testDebugUnitTest` (Java). The data is local-first and syncs to his own Supabase project
"dompet-bryan" (org "Dompet Bryan", Singapore, ref `alweplypeodehjxxjeuq`), tables `tx` and `meta`. Row-level security
only lets in requests with the right `x-dompet-key` header; the database stores only its sha256. The URL, publishable key
and sync key live only in the gitignored `web/config.local.js`. Schema: `supabase/schema.sql`. The artifact stays live
until he restores its backup into the app.

**Montra app: what went wrong on 16 December 2026, and the checks that came from it.**
- *Demo data reached his real cloud.* A browser preview tab still held demo data from motion tests. Once `config.local.js` existed, that tab synced and wrote the demo data to Supabase. Sync is a blind upsert (`merge-duplicates`), so the server does not keep the newer row: the demo `meta` (wallets and categories) replaced his real `meta`, and 51 demo tx were added.
  - The repair: tombstone the demo rows, then re-stamp every `meta` key on the phone with `putMeta` and sync.
  - The phone is the source of truth. Real wallet IDs look like `wm…`; demo IDs are `wa`–`wd` and `t0`…
  - Since then the built-in key only syncs inside the native app (`Capacitor.isNativePlatform()`).
  - Never put test or demo data in a profile that has his real keys.
- *Installing on his phone* (Samsung, Android 17): use `adb install -r` with the phone on USB.
  - If Windows sees only "SAMSUNG Mobile USB Modem" and adb lists nothing, USB debugging went off, or Auto Blocker is on.
  - Ask him to toggle USB debugging, pause Auto Blocker and replug, then check with `adb devices` before installing.
- *The phone WebView can be checked live:* `adb forward tcp:9444 localabstract:webview_devtools_remote_<pid>`, then evaluate JS over CDP.
- *Fixes he asked for that day:*
  - History donut: small categories (under 5%) are grouped into "N lainnya", with a pill legend below (no floating labels).
  - Sheets: `#sheet-form` is a flex column, so only `.sh-body` scrolls, and the page is locked while a sheet is open.

Related: [[feedback-self-correct-and-verify]]

**17 December 2026 fixes and build notes.**
- Building here: Java is not on PATH, set `JAVA_HOME=C:\Users\p\Android\jdk21`. adb is `C:\Users\p\Android\sdk\platform-tools\adb.exe`. `npx cap sync android` then `gradlew.bat assembleDebug`; gradle's daemon keeps the call hanging after the APK is written, so check the APK timestamp instead of waiting.
- The ⋯ / page menu redraws only the dock (`D.renderDock`), never the whole page, and its pills and scrim have no blur: the old full re-render plus eight blurred layers made it stutter.
- History day map: each month's name sits above its own 7-row grid (before, cells slipped into the header row and the weekdays shifted), and cell size is computed from screen width.
- Category tiles: neutral raised surface, colour only on the icon.


**Montra → Dompet Bryan mirror (17 December 2026).** Bryan wants spending questions answered from Dompet Bryan, while he records in Montra.
- The artifact page has no network access, so the page can't pull from Supabase by itself. Claude does the mirroring.
- Before answering a spending question:
  1. Read `meta/mirror` in the artifact. It holds `through`, the ms timestamp of the last mirrored change.
  2. Run `node apps/dompet-bryan-app/tools/mirror.js <scratchpad>/delta.json --since <through>`. It only sends GETs to Supabase, and it refuses to write inside the repo.
  3. If it reports `tx: 0`, the artifact is already current. Otherwise `db_write` `merge` each `months/<ym>` and `meta/<key>` doc from the file (a phone deletion arrives as `{"__delete__": true}`), then set `meta/mirror.through` to the new value.
  4. Then read `months/<ym>` as described above.
- Without `--since`, the script prints the whole live history for a `set` rebuild. Tombstones are left out, and meta is wrapped in `{list: …}` the way the artifact stores it.
- The first run on 17 December found both sides identical: 107 live transactions, last phone change 16 December 2026 23:42 WIB. Only `meta/mirror` was written.
- Dompet Bryan ignores unknown meta docs, so `meta/mirror` is safe there.
- If the phone shows changes not yet sent, Supabase (and so the mirror) won't have them yet.

**Montra category icons (17 December 2026).** At his request, Montra's categories use their own glyphs (`CAT_GLYPH` + `catIcon()` in `web/app.js`, `.ic.cg` in `styles.css`). Redrawn 22 December 2026: solid filled shapes, sharp corners, thin cut-outs, grown-up motifs (fork and knife, bus, safe for `piggy`). He rejected the grey duotone as not bold enough and a chunky rounded set as childish. Stored icon names didn't change. They must never go back to the plain lucide lines Dompet Bryan uses. Same day he asked for no colour accents ("gamau aksen warna neon, maunya yang clean"): the glyphs are always `--ink` on a plain `--card-2` tile, in both themes. Then he had the category colour feature removed: there is no colour picker, and new categories store no `color`. Charts colour categories by rank instead (`rankHex`: biggest first, grey for "N lainnya"). A bill with no card colour picked gets a steady colour from its id, no longer from its category. Old `color` fields in the data are simply ignored. The UI icons (dock, buttons) are still lucide.

**Montra over-the-air updates (17 December 2026).** Bryan wanted updates without plugging in the cable.
- Changes to `web/` ship with `python apps/dompet-bryan-app/tools/release_web.py`, then commit and push `web/version.js` and `release/manifest.json`.
- He then taps Lainnya → Pengaturan → **Cek pembaruan** on the phone.
- How it works and its limits are in NATIVE.md, "Over-the-air web updates" (Capgo updater with every server URL blanked).
- APK changes still go over USB; he chose to keep the cable for those (no wireless debugging).
- After any Montra web change, release it OTA rather than reinstalling over USB, unless native code changed too.

**Montra UI tidy-up (19 December 2026, OTA 2026.12.19.1).** Bryan asked for every point to be removable on its own, so each is one commit on main (`Montra rapi 1`–`7`; remove one with `git revert <hash>`, all 128 combinations were checked to apply cleanly).
- The dock is now five fixed buttons (Dompet, Riwayat, +, Tagihan, ⋯); page titles are plain, no title menu.
- `web/scale.css` loads after `styles.css` and overrides every font-size and border-radius onto one scale. After changing a size in `styles.css`, rerun `python tools/gen_scale.py web/styles.css web/scale.css`, or the change has no effect.
- Open points he has not decided: in Riwayat the "Masuk" view still lists expenses under the income donut; Transfer opens with only one wallet; the transfer toast doesn't name the target wallet.

**Montra wallet + bills redesign (22 December 2026).** Bryan's rules for the coloured boxes, modelled on Apple Wallet:
- No white gradients, sheen or haze on wallets or bills. Solid white (text, a button, a label) is fine.
- Wallets look like a real debit card: chip, contactless mark, balance where the number sits, DEBIT / E-WALLET bottom right. Never show an invented card number or a bank logo.
- Bills are not debit cards: one flat solid colour, every closed box the same height (96 px).
- Summary is one shared card (`sumBox` in `web/app.js`) on Dompet and Tagihan.
- He approved the design; it shipped with the persona fixes as OTA 2026.12.22.1. The six persona ideas were shown as before/after pictures first, then he approved all six: OTA 2026.12.22.2, one commit each ("Montra ide 1"–"6"): dock names, "Semua" lists, due bills and total above the cards, no automatic red on bills, search in Kategori. For design ideas, before/after pictures made from the real app work well for him.

**Montra smoothness (22 December 2026, his feedback on the phone).** Round buttons: one solid face, one soft shadow, never a border or inner light line (he saw two rings and called it messy). He also felt the app got heavier.
- No `backdrop-filter`, no `will-change` on cards, entrance animations fill `backwards`, never `both`: finished `both` animations made Dompet draw 50 layers per frame.
- After a visual change, compare speed old against new before releasing (headless Chrome, 4x slower CPU); a fast laptop hides it.
- Page changes run one after the other (old page gone, then the new one fades in): he dislikes two titles overlapping. Dragged forms: test with real touch events starting ON the grab line, not only the title; a `<select>` inside makes Chrome repaint the whole form, so a text copy stands in during the drag.
- Dragging the front wallet card sideways or slantwise (or holding it, then moving any way, also straight up or down) turns it with the finger; let go past half way, or flick, and it stays on the other side, always upright; a straight up/down swipe without holding still scrolls; a tap on the back returns it. He rejected a hold that flips by itself (22 Dec 2026): he wants cards to feel held and floating, not triggered. The card's middle must stay fixed: when it slid with the finger, turned about 60% of its height and answered sideways moves backwards past half way, he lost track of its centre; now it turns like a ball on a fixed pin, always the way the finger goes. He also saw the sides swap before the card was edge-on (a clamp at 86 degrees), and wanted more depth: the held card now has a 6 px body (its edge is one SVG outline computed per frame; stacked slabs were rejected, he counted 4 layers edge-on), print at different heights and a shadow, and swaps at 90 degrees. Speed lesson: turn .w-body, not the .wcard button; the button holds the colour variables, so changing its style restyles everything inside. Test tip: python http.server refuses connections when two test Chromes load at once; use a small node server. On the back the figure is the balance left after that wallet's unpaid bills. Rejected: a text report with a dark magnetic stripe, then a pure chart ("nggak kayak kartu lagi"). Chosen from three sketches: signature panel + category box, panel in the card's own colour (cream looked stuck on), and two overlapping discs, silver foil and clear glass, bottom right (picked from four; a foil box with rings was rejected twice). For a look he can't describe, show 3 sketches and let him pick.

**Montra shadow, page change, back arrow (23 December 2026).** He saw a line in the held card's shadow and a stutter going from Riwayat to Dompet.
- The shadow is the card's own outline drawn on a small canvas and blurred after the turn (`cast()` in `web/motion.js`). Never turn a blurred box in 3D: the blur gets squeezed into a hard line. Leave `willReadFrequently` off, it made the phone-like GPU run repaint every frame.
- On a page change every block starts and stops together, and the card stack moves as one block. Staggered ends each caused a redraw in the middle of the glide.
- Test the turn with a sideways drag or a hold: a finger that first moves up or down counts as scrolling, and the speed test then measures nothing.

**Montra bill model (22 December 2026, commit `2e0183c`).** A payment stores `period`, the due date it settles; unpaid months stay visible as late.
- `lastDone` alone no longer counts as proof of payment. It and `next` are still written only so Dompet Bryan keeps working.
- Checked read-only against his real bills the same day: nothing turned late by the change.
- `npm test` runs 4 parallel parts; `node test/run.js <words>` runs only tests whose name matches.

Detail moved from the index (23 Dec 2026): expense-tracker artifact + Montra Android app (apps/dompet-bryan-app, Supabase sync, phone is source of truth); never sync demo data with his real keys (16 Dec 2026 incident); Samsung adb: USB debugging + Auto Blocker; how to read spending; Montra→artifact mirror: run tools/mirror.js --since meta/mirror.through before answering spending (17 Dec 2026); Montra category glyphs are its own duotone set; UI tidy-up 19 Dec 2026 = commits "Montra rapi 1–7", scale.css must be regenerated after a size change; bill model + persona fixes shipped as OTA 2026.12.22.1 (22 Dec), six approved ideas as 2026.12.22.2

**Montra notification (23 December 2026).** Bryan found the approval notification untidy and "AI banget": texts joined with `−`, `·`, `→`.
- From three pictures (sentence, Riwayat row, big amount) he picked the Riwayat row: category icon, shop over category, amount over wallet.
- Buttons are now Catat / Ubah / Abaikan. The review card inside the app still says Setujui / Tolak / Isi sendiri.
- Installed over USB and seen on his phone the same day, dark and light. Samsung puts the app icon left of the row, so space is tight: long shop names are cut until the notification is opened.
- Raise `versionCode` for every APK, or the phone keeps running the last downloaded web bundle.
- Category guess: shops he filed himself win, then a built-in word list (`KNOWN_SHOPS` in `web/core.js`, 3.6 KB). He asked for a stress test with 10 personas: `npm run test:personas` runs 306 payments through the real Java code. First score on unseen names was 77 of 90, then 29 of 36, every miss landing in Other; all pass after adding the misses. Leave out words that are also people's names.

**Montra "refresh twice" after saving (29 December 2026).** The "Menyimpan ke cloud…" line came and went with each sync and pushed the whole page down and up. A sync that works must show nothing on the page; only offline, failed or full storage may. One save = one redraw of the page (there is a test for it).

**Montra donut entrance (30 December 2026).** Bryan saw the Riwayat ring "patah-patah" when he opened the page. A single clockwise sweep of the whole ring was smooth but he rejected the look: he wants each category line to pop up on its own, as before.
- Now `Motion.ring` turns finished arcs out from behind fixed windows, all on one clock. Never animate `stroke-dashoffset`: it repaints the ring every frame.
- When fixing smoothness, keep the look of the animation he already has.
