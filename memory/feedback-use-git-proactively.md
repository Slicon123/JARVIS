---
name: feedback-use-git-proactively
description: Use git on my own initiative in every session where it helps (commit/push code I change, use history to compare or undo), without waiting to be asked
metadata:
  type: feedback
---

Bryan asked (17 December 2026) that in every conversation I remember git is there and use it whenever it makes the work easier. He doesn't fully understand how git works, so it's my call when to use it.

**Why:** that day Montra's source (`apps/dompet-bryan-app/`) had never been committed. When an edit landed on the wrong line, there was no saved copy to restore it from, so I had to rebuild the line by hand. Since then, each change has been committed and pushed straight away.

**How to apply:**
- After changing code or files in this repo: commit with a clear message, then push. Do this without asking, the same as the memory rule in CLAUDE.md. Exception: skills and commands listed in `.gitignore` stay local. Never force-add them, and leave a new film or research skill uncommitted until he says to publish it. After changing one, run `bash claude-config/backup-skills.sh "what changed"`: it backs them up to the private repo `Slicon123/JARVIS-skills` (he asked for this backup on 23 Dec 2026). A new private skill needs a `.gitignore` line first.
- Before a risky edit, make sure the current state is committed so it can be undone. Use `git diff`, `git log` and `git show` to see what changed and when, and `git checkout -- <file>` or `git restore` to undo only my own mistakes.
- The repo is PUBLIC. Before every commit, check for keys, financial amounts, real names and client material, and keep gitignored files out.
- Explain what git did in plain words ([[feedback-plain-language-explanations]]). Don't push branches or PRs unless he asks; `main` is his normal flow.
- Never use destructive commands (reset --hard, force push, deleting a branch) on his work without asking.

Related: [[reference-expense-tracker]]
