---
name: project-sekitar-pipeline-mod
description: "sekitar-pipeline mod (17 Nov 2026) — Claude Desktop panel showing each film's stage, session state and Gemini quota; installed locally (user scope) from ~/.claude/local-mods"
metadata:
  node_type: memory
  type: project
  originSessionId: 8a66ef1d-8c50-4048-a50e-576e1cf4fa15
  modified: 2026-12-16T08:55:56.039Z
---

Built 17 Nov 2026 as Bryan's first try of Claude Code mods: a pane listing each sekitar film with 4 stages (Naskah, Voice, Render, Upload), its session state (Claude kerja / nunggu kamu / sesi ditutup / belum dibuka), a [produk] tag, and the Gemini count from `~/.claude/sekitar-gemini-usage.json`. `/pipeline` opens it.

- Source: `C:\Users\p\.claude\local-mods\sekitar-pipeline\` (outside the repo, by his choice: "lokal dulu"), a folder marketplace `bryan-local`; installed as `sekitar-pipeline@bryan-local`, user scope, read from that folder: edit there, then `/reload-plugins`, no reinstall. The first dev-mods copy was deleted to avoid a double load. 3 tests pass (`claude plugin test`).
- Data: one file per film in `~/.claude/sekitar-pipeline/<slug>.json`, session→film links in `sessions/`. Files, not `$.store`, so 5 sessions never overwrite each other.
- Fed by the tool `pipeline_update` (slug, stage ide/naskah/voice/render/upload/hapus, title, product). [[project-konten-edukasi-sekitar]]'s `sekitar` skill calls it at naskah/voice/render, `autopost` at upload.
- Installed 17 Nov 2026 at his yes; a fresh `claude -p` session listed the tool. A dev-mods mod alone loads only in the session that wrote it.
- Panes belong to one chat. 17–20 Nov 2026 each film chat opened its own. **Since 21 Nov 2026 (Bryan's rule) the panel lives only in the main chat**, the one that runs `riset-sekitar` and starts the film sessions (one session per film via start_session), never in the film sub-chats. The mod marks the main chat with `~/.claude/sekitar-pipeline/main/<session id>` when it calls the `riset-sekitar` Skill, types `/riset-sekitar`, or starts a session whose brief begins `/sekitar`; a marked chat reopens it on start or reload, and every other chat closes it on start. `/pipeline` still opens it anywhere by hand. 8 tests pass (`timeoutMs: 20000`, because renders slow the laptop and the default 5 s timed out).
- **Bryan's rules, 18 Nov 2026** (after I put 6 fresh research ideas on the panel unasked):
  - An idea goes on the panel only when Bryan has its block pasted into its own film chat (or tells me to set up the film chats), never from `riset-sekitar`, the stock or a new suggestion. The tool description, `riset-sekitar` and `sekitar` say so.
  - A film with every stage ticked is never removed by itself: it stays, marked "selesai · tunggu kamu konfirmasi hapus", and I ask him first; `stage: "hapus"` only on his yes. The old end-of-day auto-hide was removed; `/pipeline` lists finished films awaiting his yes. Unfinished films still drop after 7 days without an update.
  - First run: he confirmed hiding lampu-sensor-gerak, telinga-pesawat, cacing-hujan, penyerap-lembap, tekanan-ban-dingin. `tes-panel` (test entry) is still there.
- 16 Dec 2026: he asked to see all films without scrolling. Button `toggle` in the pane switches Ringkas (slim card per film: title, stage, 4-part SVG bar; the default) and Detail (full cards). The Gemini quota card stays big in both (his correction); the choice is kept in `$.store`. All pane text is English except film titles, and the button sits beside the first group heading (his ask). 9 tests pass.
- `Progress` is not in this build's element table (2.1.325) despite the docs; the Gemini bar is drawn with text.

**Why:** he wanted to learn mods and see the 5-film pipeline at a glance.
**How to apply:** if the panel stays empty, check the mod is installed in that session first; on another device the skills skip the tool silently.

Detail moved from the index (23 Dec 2026): Desktop panel: film stages + session state + Gemini quota (17 Nov 2026); installed locally from ~/.claude/local-mods (edit there + /reload-plugins); ideas go on it only from their own film chat, never from research; finished films stay until Bryan confirms hapus (18 Nov)
