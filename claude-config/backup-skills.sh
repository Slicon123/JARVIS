#!/usr/bin/env bash
# Back up the skills and commands that .gitignore keeps out of this public repo
# to the PRIVATE repo JARVIS-skills. Run: bash claude-config/backup-skills.sh "what changed"
# The list comes from .gitignore, so a newly ignored skill is picked up by itself.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="Slicon123/JARVIS-skills"
gitdir="$HOME/.claude/skills-backup.git"
g() { git --git-dir="$gitdir" --work-tree="$here" "$@"; }

if [ "$(gh repo view "$repo" --json visibility -q .visibility)" != "PRIVATE" ]; then
  echo "STOP: $repo is not private. Nothing was backed up." >&2; exit 1
fi
if [ ! -d "$gitdir" ]; then
  git init -q --bare -b main "$gitdir"
  git --git-dir="$gitdir" config core.bare false
  git --git-dir="$gitdir" config core.autocrlf false
  git --git-dir="$gitdir" config status.showUntrackedFiles no
  git --git-dir="$gitdir" remote add origin "https://github.com/$repo.git"
  echo "__pycache__/" >> "$gitdir/info/exclude"
fi

# synced/ is Anthropic's and agent-reach is reinstalled by its own tool.
mapfile -t paths < <(tr -d '\r' < "$here/../.gitignore" \
  | sed -nE 's#^claude-config/((commands|skills)/.+)$#\1#p' | grep -vE '^skills/(synced|agent-reach)/')
[ "${#paths[@]}" -gt 0 ] || { echo "STOP: no private skills found in .gitignore." >&2; exit 1; }

cd "$here"
g add -A -- "${paths[@]}"
g diff --cached --quiet || g commit -q -m "${1:-Update skills}"
g push -q -u origin main
echo "Backed up ${#paths[@]} items, $(g ls-files | wc -l) files, to $repo ($(g rev-parse --short HEAD))."
