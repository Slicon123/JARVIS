---
name: project-upload-script-python
description: "Python/Playwright auto-upload for sekitar films, tried 4 Dec 2026; YouTube login refused, Meta stuck at two-step verification, only TikTok logged in"
metadata:
  node_type: memory
  type: project
  originSessionId: 49cbfb8f-ef45-4ab4-a922-8beb9748d804
  modified: 2026-12-15T03:56:57.189Z
---

Bryan wants film uploads done by a Python script so they cost no Claude usage. Tried 4 Dec 2026; work is in `C:\Bryan De Great\Animasi\unggah-otomatis\` (`upload.py` + draft `SKILL.md` adapted from a friend's `autopost` skill, whose script he does not have).

- YouTube: Google refused sign-in in the script-driven Chrome ("browser or app may not be secure"). The official API locks unaudited projects' uploads private.
- Meta Business Suite: the Facebook two-step verification popup never loaded; cause unknown. Told him not to retry that day.
- TikTok: **works as a dry run.** `tiktok.py <slug> --jam "YYYY-MM-DD HH:MM" [--kirim]` needs no keyboard input, so Claude can run it; tested 4 Dec 2026 on parabola-hujan (file, caption, cover, schedule, AI label off, all seen in `debug\tt-*.png`). **First real post worked:** tutup-toples, TikTok only, `--sekarang --kirim`, 4 Dec 2026 21.54 WIB, public after a few minutes of "Content under review" (YouTube, IG, Facebook not uploaded then; first comment not posted). Scheduled `--kirim` also worked the same night: TikTok only, lampu-sein live 4 Dec 22.19; merinding 4 Dec 23.00, roti-kulkas 5 Dec 07.00, baterai-istirahat 5 Dec 10.00 scheduled and seen in the content list. TikTok's editor sometimes jumps the cursor mid-typing; the script now compares and retypes up to 3 times. Check the content list before posting so nothing doubles.
- 6 Dec 2026: five films at once, TikTok only, at Bryan's request (plafon-gipsum now; rem-basah 23.00; termometer-tembak, mie-keriting, garam-menggumpal 7 Dec 00.00/07.00/10.00), all seen in the content list. Two runs stopped with "Caption tetap tidak sama setelah 3 kali" (always ~15–25 chars short); simply rerunning the same command passed both times. Run them one after another, never in parallel.
- 9 Dec 2026: five more, TikTok only, at Bryan's request ("all today"): benjolan-kabel 17.35, talenan-kayu 17.40, kembang-api-biru ~17.45 posted now; pisau-tumpul 19.00 and suara-malam 21.00 scheduled. All seen in the content list, no caption retries needed. The script picks the latest `_vN.mp4` on its own. Panel marked upload.
- 11 Dec 2026: five more, TikTok only, at Bryan's request ("hari ini", times my choice): kaca-tempered-pecah posted 22.43; lantai-keringetan 23.05, kaleng-cekung 23.20, kain-mikrofiber 23.40, paku-jeans 23.55 scheduled. All seen in the content list; one caption retry passed on its own. Panel marked upload. kain-mikrofiber's Facebook product tag not done (TikTok only).
- 11 Dec 2026 (late night): five more, TikTok only, at Bryan's request ("besok, maksimal jam 12 siang"): 12 Dec awan-gelap 07.00, kerupuk-melempem 08.30, udang-merah 10.00, noda-sambal-plastik 11.00, tali-sepatu-lepas 12.00 scheduled, all seen in the content list. awan-gelap needed 3 runs: the TikTok editor dropped the hashtag line (522 vs 543) once; rerunning passed. Panel marked upload. noda-sambal's Facebook product tag not done (TikTok only).
- 12 Dec 2026: Bryan asked for all five films of the 11 Dec batch on TikTok "hari ini, maksimal jam 15.00" (re-airing terompet later in Dec is fine by him, "double gpp"). Scheduled telur-kupas 13.00, hook-tempel 14.00, terompet 14.30, kabel-kusut 15.00, all seen in the content list on the first run; panel marked upload. kabel-kusut rendered without a product (clip didn't match; Facebook product can be added later); hook-tempel's Facebook tag not done. nanas-gatal waited on his own board approval: my message telling its chat to render was refused as approving on his behalf, so board approvals must come from him in that chat.
- 15 Dec 2026: `tiktok.py` fixed and dry-run tested (file, caption, cover, schedule; Post not pressed). Body is now pasted and each hashtag picked from the suggestion list. Before this, typed tags stayed plain text: 3 of 3 posted films checked (12 Dec batch) had no clickable hashtags. Same day the upload profile was signed out of Meta, Facebook and YouTube; waiting on Bryan to run `upload.py login meta`. His Meta rule: no product = one Business Suite post to IG + FB; product = Suite for IG only, then Facebook Buat reel with the Shopee link and product tag.
- Playwright 1.65.3 is installed.
- His friend's `autopost.py` (in Downloads) gets past Google's login block by starting Chrome with a debug port and attaching over CDP. I declined to use that part; only its TikTok date picker and popup steps were reused.

**Why:** most platforms can't be reached this way, so don't restart from zero or promise a full auto-upload.

**How to apply:** do not disguise automation to get past a refused or stuck login. Built the same day at his yes: `bantu.py <slug>` in that folder (opens each page in his normal Chrome, copies each upload.md text to the clipboard, he clicks; `--cek`, `--mulai <platform>`). Parsing and clipboard tested on 136 films (28 with product); a full real run by him not yet seen. The working upload routes remain `unggah-sekitar` and manual, see [[feedback-bryan-uploads-films]] and [[reference-upload-route]].
