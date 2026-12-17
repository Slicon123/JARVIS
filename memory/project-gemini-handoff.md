---
name: project-gemini-handoff
description: Gemini (Antigravity) researches sekitar ideas + affiliate links into JARVIS/handoff; Claude checks with /cek-inbox and builds with /build-approved; set up 16 Dec 2026
metadata:
  node_type: memory
  type: project
  originSessionId: 7c33f6d2-8b4f-4357-9a04-5d12177dcb4f
  modified: 2026-12-17T12:53:33.984Z
---

Set up 16 Dec 2026 to cut Claude usage on research. Gemini 4 Hydrogen in Google Antigravity (free tier, quota resets weekly, size unpublished; Bryan may subscribe to Google AI Pro, about Rp 309.000/bulan, 5-hour refresh) does the legwork; Claude checks; Bryan approves.

- Flow: Gemini runs `handoff/GEMINI_RESEARCH.md` → files in `handoff/inbox/` → `/cek-inbox` moves them to `checked/` or `rejected/` → Gemini runs `GEMINI_AFFILIATE.md` on `checked/` → Bryan moves picks to `approved/` (or "approve <nama>") → `/build-approved` opens one film chat per idea (max 5) → film chat moves the file to `done/`.
- Bryan's rules (16 Dec 2026): 10 ideas per run, at least 5 with a Shopee product; myth priority is motorbikes, engines, vehicles/transport (at least 4 of 10), first-aid myths second; affiliate run max 10 products. Every fact carries an exact quote from its source page, checked by a Sonnet subagent. Claude does open his affiliate links to confirm the same product (his explicit choice).
- Antigravity: use its built-in browser (own profile; Bryan logs in to Shopee Affiliate there once himself), not `/browser`, which needs remote debugging on his everyday Chrome. Antigravity quota is separate from the Gemini TTS quota.
- Work folders and `sudah-dibuat.md` are git-ignored (public repo); prompts, template, README and `buat_daftar.py` are tracked. Logged ideas get "(handoff)" in log.md so riset-sekitar sees them.
- 17 Dec 2026 integration upgrade: `handoff/GEMINI.md` (always-on rules) + `.agents/skills/riset-ide` and `buat-affiliate` (point to the two prompt files, no copies); `PELAJARAN.md` (git-ignored rejection patterns, Claude appends after /cek-inbox, Gemini reads before research); `periksa_inbox.py` (free form check, run by Gemini before finishing and by /cek-inbox first). I cannot type into Antigravity (IDE = click-only tier), so Bryan opens `JARVIS\handoff` as workspace and runs the prompt.
- 17 Dec 2026 one-window route: `handoff/gemini.py` starts an Antigravity agent conversation from the terminal (`agentapi new-conversation`, address + CSRF token read from `~/.gemini/antigravity/daemon/hub_*.json` of the live `language_server.exe`; token never printed); `/gemini riset|affiliate` command drives it, waits in the background, then runs periksa + /cek-inbox. Tested with a tiny prompt (flash_lite, ~21k input tokens, answered). API conversations have NO workspace, so GEMINI.md and `.agents/skills` do not autoload there: prompts use full paths. Antigravity must stay open. Full research run not yet tested (quota).
- 17 Dec 2026 rules Bryan set: every Gemini task = a NEW Antigravity chat (`gemini.py` always makes one); check slots first (idea files exist? `Affiliate link:` already filled? then don't redo); ONE link per idea (Produk 1 only); Gemini keeps `handoff/CATATAN_GEMINI.md` (its own mistakes, read before / appended after every run, git-ignored; I merge key patterns into PELAJARAN.md); Gemini must NOT edit `.agents/`, prompts, scripts (it rewrote SKILL.md + added a helper script + a global skill on its own once; reverted, copies kept in scratchpad gemini-skill-backup). Shopee CAPTCHA: only Bryan solves it. Bryan said 17 Dec: when he is away, decide myself, never ask.
- riset-sekitar, riset-produk, sekitar, hook-shorts, sosmed-audit unchanged and stay the fallback.

**Why:** research was eating his Claude usage. **How to apply:** for idea work, prefer this flow; never build an unapproved file; never post. Related: [[project-konten-edukasi-sekitar]], [[feedback-web-work-cheaper-model]], [[feedback-make-affiliate-link]].
