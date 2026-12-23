---
name: reference-cinetic
description: "cinetic-studio (Leonxlnx/cinetic, launch/promo films in code): audited, tested on Montra and made a permanent skill 23 Dec 2026; films go in Animasi/cinetic/<slug>"
metadata:
  type: reference
---

cinetic (github.com/Leonxlnx/cinetic, MIT, v3.0.0) is a skill for launch/promo films made in code. Bryan tried it on 23 Dec 2026 with his Montra app, then chose to keep it as a permanent skill the same day.

- **Skill:** `claude-config/skills/cinetic-studio/` (public, MIT, credit in its `SOURCES.md`). Shared venv: `C:\Bryan De Great\Animasi\cinetic\.venv`. New films: `Animasi\cinetic\<slug>\`. The test folder `Animasi\cinetic-test` stays as the worked example.
- **Audit:** a syntax-tree scan of all its Python scripts and HTML pages found only local FFmpeg/ffprobe calls, no network and no credential reads. The older Remotion kit (`cinetic` v2) was not installed or fully read.
- **Test film:** `out\montra-cinetic-test.mp4` (13 s, 1080x1920, 60 fps). `film.py` draws it, `sound.py` makes the score and effects from scratch, `montra-ui\layers.js` captures real Montra screens with invented data and a blanked sync key.
- **What it gives:** direction guides plus render, effect and review tools. The film code still has to be written per film. No voiceover pipeline, so it does not replace `sekitar`.
- **Alternatives seen, not audited:** Vincentwei1021/video-shotcraft (closest rival), doorlessai/explainer-video, talsiach/take-one.

**How to apply:** for a Montra or other product promo, use the skill and copy from the test folder. Never use his real balances: keep the invented data in `layers.js`. Full render took about 7 minutes in 4 parallel parts.

Related: [[reference-hyperframes]], [[project-animate-skill]], [[reference-expense-tracker]], [[feedback-search-before-building]]
