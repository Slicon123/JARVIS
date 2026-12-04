---
name: project-upload-script-python
description: "Python/Playwright auto-upload for sekitar films, tried 4 Dec 2026; YouTube login refused, Meta stuck at two-step verification, only TikTok logged in"
metadata:
  node_type: memory
  type: project
  originSessionId: 49cbfb8f-ef45-4ab4-a922-8beb9748d804
  modified: 2026-12-04T14:59:36.401Z
---

Bryan wants film uploads done by a Python script so they cost no Claude usage. Tried 4 Dec 2026; work is in `C:\Bryan De Great\Animasi\unggah-otomatis\` (`upload.py` + draft `SKILL.md` adapted from a friend's `autopost` skill, whose script he does not have).

- YouTube: Google refused sign-in in the script-driven Chrome ("browser or app may not be secure"). The official API locks unaudited projects' uploads private.
- Meta Business Suite: the Facebook two-step verification popup never loaded; cause unknown. Told him not to retry that day.
- TikTok: **works as a dry run.** `tiktok.py <slug> --jam "YYYY-MM-DD HH:MM" [--kirim]` needs no keyboard input, so Claude can run it; tested 4 Dec 2026 on parabola-hujan (file, caption, cover, schedule, AI label off, all seen in `debug\tt-*.png`). **First real post worked:** tutup-toples, TikTok only, `--sekarang --kirim`, 4 Dec 2026 21.54 WIB, public after a few minutes of "Content under review" (YouTube, IG, Facebook not uploaded then; first comment not posted). The scheduled path with `--kirim` is still untried. Check the content list before posting so nothing doubles.
- Playwright 1.65.3 is installed.
- His friend's `autopost.py` (in Downloads) gets past Google's login block by starting Chrome with a debug port and attaching over CDP. I declined to use that part; only its TikTok date picker and popup steps were reused.

**Why:** most platforms can't be reached this way, so don't restart from zero or promise a full auto-upload.

**How to apply:** do not disguise automation to get past a refused or stuck login. Built the same day at his yes: `bantu.py <slug>` in that folder (opens each page in his normal Chrome, copies each upload.md text to the clipboard, he clicks; `--cek`, `--mulai <platform>`). Parsing and clipboard tested on 136 films (28 with product); a full real run by him not yet seen. The working upload routes remain `unggah-sekitar` and manual, see [[feedback-bryan-uploads-films]] and [[reference-upload-route]].
