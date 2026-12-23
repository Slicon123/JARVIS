# claude-config — the JARVIS persona, synced

Canonical copies of the Claude Code config that makes this assistant JARVIS. These live in
the repo so they reach Bryan's other devices; `~/.claude/` itself is not version-controlled.

| Path | What it does |
| --- | --- |
| `output-styles/JARVIS.md` | **The persona.** Appended to Claude's system prompt every request. Delete it and Claude reverts to its default voice. |
| `commands/*.md` | `/diagnostics`, `/protocol`, `/briefing`, `/ide5`, and the Gemini handoff trio `/gemini`, `/cek-inbox`, `/build-approved`. Manual-invoke only, so they cost no context until typed. |
| `skills/*/SKILL.md` | Model-invoked skills. Only the name and description sit in context; the body loads when the skill fires. `humanizer/` rewrites AI-sounding text (English and Indonesian, pasted or in a Word file; its `scripts/docx_humanize.py` needs `pip install python-docx`), adapted from MIT-licensed blader/humanizer; `skill-audit/` trims a skill or command to what its job needs, starting from the numbers its `scripts/measure.py` prints (stdlib only); `ui-ux/` holds research-backed UI/UX rules for landing pages, apps and forms, with every rule's source in `SOURCES.md`; `file-audit/` checks an Excel, Word, PowerPoint or PDF file before Bryan sends it, then fixes it on a copy and swaps it in safely. Its `scripts/audit.py` (scan, diff, install) needs Office on Windows plus `pip install pywin32 pymupdf pillow`. `animate/` makes short animated videos in code, adapted from MIT-licensed cth9191/animate (local changes in its `CHANGES.md`); it needs Node, ffmpeg (`winget install Gyan.FFmpeg`), `npm i -g playwright && npx playwright install chromium`, and for voice-overs `pip install faster-whisper`. `kom/` builds a PT. Sinergi kick-off-meeting deck from a new TOR on top of the last KOM used; its `scripts/kom.py` (inspect, build, check, schedule-img) needs `pip install lxml pillow pymupdf pywin32` and PowerPoint/Excel on Windows. The per-project specs and decks are client-confidential and stay in `Laporan Sinergi\…\_Sumber\`, never here. `sekitar/` turns a content idea into a vertical 3D cutaway explainer (Remotion + Three.js); `engine/` is copied into the project at `Animasi\sekitar\` by `tools/setup.py`, and it needs Node, ffmpeg and `pip install faster-whisper edge-tts`, plus `GEMINI_API_KEY` in the environment for the publishable voice. Reference videos and API keys never go in this repo. `riset-sekitar/` researches what to film next and hands the chosen idea to `sekitar`; it needs internet, and fetches yt-dlp into the scratchpad when it runs. Its idea log stays in `Animasi\sekitar\ide\`. `riset-produk/` finds best-selling Shopee affiliate products that fit the trend, through Claude in Chrome; riset-sekitar calls it when its stock has fewer than 2 product ideas. Its shortlists stay in `Animasi\sekitar\ide\`, and it never records Bryan's earnings. `sosmed-audit/` reports on @rupanya.gini and plans what's next, from public pages plus his Studio pages; its `scripts/snapshot.py` needs Chrome and fetches yt-dlp into the scratchpad when it runs, and Studio reading needs the Claude in Chrome extension (connects on its own in the desktop app). Snapshots and reports stay in `Konten\Sosmed Audit\`, never here. `rea/` takes apart an app on Bryan's machine with the MIT-licensed morluto/rea CLI (pinned v6.10.1, audited; credit in its `SOURCES.md`) and explains it in plain Indonesian; it runs through `npx` and needs Node 22.23.4+/24.22.1+, plus Ghidra and a JDK only for native `.exe` files. It never runs `rea setup`, which would write into this public repo through the skills junction. `autopost/` posts or schedules finished films on all four platforms by running the local Python upload scripts. `hook-shorts/` holds the hook and retention rules `sekitar` checks every script against. `agent-reach/` drives the read-only Agent Reach CLI. `cinetic-studio/` makes launch and promo films for apps and products in code, from MIT-licensed Leonxlnx/cinetic (audited; credit in its `SOURCES.md`); it needs ffmpeg and a Python venv at `Animasi\cinetic\.venv` with its `requirements.txt`. `impeccable/` is a third-party frontend design skill (Apache 2.0). |
| `mods/link/` | `/link [kata kunci]` prints the claude.ai artifact links recorded in [memory/](../memory/) (a URL with its name quoted after it on the same line). The mod answers by itself, so it costs no model turn. It finds `memory/` three folders above its own, so it works wherever the repo is cloned. Test with `claude plugin test claude-config/mods/link`. |
| `statusline.ps1` | The terminal HUD. Never enters the model's context. |

On this machine `~/.claude/output-styles`, `~/.claude/commands` and `~/.claude/skills` are
**directory junctions** pointing here, the same trick [memory/](../memory/) uses — so edits land straight
in git. `statusline.ps1` needs no link; `settings.json` points at it by absolute path.

## Private skills and their backup

The skills and commands listed in the repo's `.gitignore` are not in this public repo. They are
backed up to the private GitHub repo `Slicon123/JARVIS-skills` (`synced/` and `agent-reach/`
are not; their own tools reinstall them). After changing one, from the repo root in Git Bash:

```bash
bash claude-config/backup-skills.sh "what changed"
```

It reads the list from `.gitignore`, refuses to push if the backup repo isn't private, and keeps
its git history in `~/.claude/skills-backup.git`. To restore on a new device, copy the clone's
`commands/` and `skills/` over `claude-config/`:

```bash
git clone https://github.com/Slicon123/JARVIS-skills.git ~/JARVIS-skills
cp -r ~/JARVIS-skills/commands ~/JARVIS-skills/skills claude-config/
```

## Setting up a new device

Clone the repo, then link the three directories and set two values in `~/.claude/settings.json`.
If `~/.claude/output-styles`, `~/.claude/commands` or `~/.claude/skills` already exist with
files you want, move them into `claude-config/` first — creating a junction requires the path to be free.

```powershell
$cc = "<repo-path>\claude-config"
New-Item -ItemType Junction -Path "$env:USERPROFILE\.claude\output-styles" -Target "$cc\output-styles"
New-Item -ItemType Junction -Path "$env:USERPROFILE\.claude\commands"      -Target "$cc\commands"
New-Item -ItemType Junction -Path "$env:USERPROFILE\.claude\skills"        -Target "$cc\skills"
```

Junctions need no admin rights. On macOS or Linux use `ln -s` and rewrite the status line in
`bash` — `statusline.ps1` is Windows-only.

Then in `~/.claude/settings.json`:

```json
{
  "outputStyle": "JARVIS",
  "statusLine": {
    "type": "command",
    "command": "powershell -NoProfile -ExecutionPolicy Bypass -File \"<repo-path>/claude-config/statusline.ps1\""
  },
  "env": {
    "CLAUDE_CODE_PLUGIN_DIRS": "<repo-path>/claude-config/mods/link"
  }
}
```

`CLAUDE_CODE_PLUGIN_DIRS` loads each mod folder it names (join several with `;` on Windows,
`:` elsewhere). It is read when a session starts, so a new mod needs a new session. To try a
mod headless from Git Bash, set `MSYS_NO_PATHCONV=1` first: otherwise Git Bash rewrites
`claude -p "/link"` into `C:/Program Files/Git/link` and the prompt goes to the model instead.

Use **forward slashes** in that path even on Windows, and keep the quotes — Claude Code runs
status line commands through Git Bash when Git Bash is installed, which eats unquoted
backslashes and splits on the spaces in `Bryan De Great`.

`outputStyle` is read once at session start, so it applies after `/clear` or a restart.
A project-level `outputStyle` in any `.claude/settings.local.json` overrides this one.

## Two things that will silently break the status line

Both were real failures here, and both fail *blank* rather than loudly:

1. **Execution policy.** Launched from Git Bash, `powershell.exe` starts under the machine
   policy and refuses to run an unsigned `.ps1`. Hence `-ExecutionPolicy Bypass`. Testing
   from an already-running PowerShell hides this, because the child process inherits a
   permissive process-scope policy.
2. **Output encoding.** Under Git Bash the console falls back to an OEM codepage and the
   box-drawing glyphs arrive as `?` and `�`. The script forces
   `[Console]::OutputEncoding = UTF8` to prevent it.

The script's source is deliberately **ASCII-only**, building every glyph from `[char]`
codes: PowerShell 5.1 decodes a BOM-less `.ps1` as ANSI, so literal Unicode in the file
would be corrupted before it ever ran.

Test any change the way Claude Code actually invokes it — piped into the real command
string from **Git Bash**, not from the PowerShell tool:

```bash
echo '{"model":{"display_name":"Opus 5"},"cwd":"c:/Bryan De Great/JARVIS","context_window":{"used_percentage":42}}' \
  | powershell -NoProfile -ExecutionPolicy Bypass -File "c:/Bryan De Great/JARVIS/claude-config/statusline.ps1"
```

A non-zero exit or empty output means a blank status line, with no error shown in the UI.
