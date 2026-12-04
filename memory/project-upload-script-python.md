---
name: project-upload-script-python
description: "Python/Playwright auto-upload for sekitar films, tried 4 Dec 2026; YouTube login refused, Meta stuck at two-step verification, only TikTok logged in"
metadata:
  node_type: memory
  type: project
  originSessionId: 49cbfb8f-ef45-4ab4-a922-8beb9748d804
  modified: 2026-12-04T12:10:31.633Z
---

Bryan wants film uploads done by a Python script so they cost no Claude usage. Tried 4 Dec 2026; work is in `C:\Bryan De Great\Animasi\unggah-otomatis\` (`upload.py` + draft `SKILL.md` adapted from a friend's `autopost` skill, whose script he does not have).

- YouTube: Google refused sign-in in the script-driven Chrome ("browser or app may not be secure"). The official API locks unaudited projects' uploads private.
- Meta Business Suite: the Facebook two-step verification popup never loaded; cause unknown. Told him not to retry that day.
- TikTok: login succeeded; no uploader written yet. Its official API is not usable for personal tools.
- No upload has run through the script. Playwright 1.65.3 is installed.

**Why:** most platforms can't be reached this way, so don't restart from zero or promise a full auto-upload.

**How to apply:** do not disguise automation to get past a refused or stuck login. Built the same day at his yes: `bantu.py <slug>` in that folder (opens each page in his normal Chrome, copies each upload.md text to the clipboard, he clicks; `--cek`, `--mulai <platform>`). Parsing and clipboard tested on 136 films (28 with product); a full real run by him not yet seen. The working upload routes remain `unggah-sekitar` and manual, see [[feedback-bryan-uploads-films]] and [[reference-upload-route]].
