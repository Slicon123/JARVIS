---
name: rupanya-gini
description: >-
  Router for the Rupanya Gini film channel work (research film ideas, make Shopee affiliate links,
  mine viewer comments, record film numbers). Use when Bryan mentions Rupanya Gini, "riset ide",
  "link affiliate", "tambang komentar", "lacak performa", "handoff", or asks to do something in the
  JARVIS handoff folder. Works in any chat, with or without a workspace.
---

# Rupanya Gini: which file to read

Workspace folder: `C:\Bryan De Great\JARVIS\handoff`. Always use full paths; this chat may have no workspace. Read ONLY the files for the task you were given, and each rule file only when you reach its step.

| Task | Read | Output |
|---|---|---|
| Research film ideas | `GEMINI_RESEARCH.md` | `inbox\` |
| Shopee affiliate links | `GEMINI_AFFILIATE.md` | `Affiliate link:` lines in `approved\`, `checked\` |
| Mine viewer comments | `GEMINI_KOMENTAR.md` | `komentar\` |
| Record Studio numbers | `GEMINI_PERFORMA.md` | `performa\data.csv` |

Always, before starting: `GEMINI.md` (scope, learning rule), the short profile of Bryan is already loaded from `~/.gemini/GEMINI.md` (private, never copy it into results; open the long `PROFIL_BRYAN.md` only if the task involves his classes or he asks) and `CATATAN_GEMINI.md` (your own past mistakes).
Rule files in `aturan\`: `browser.md` (any web page), `sumber.md` (facts, quotes, hook), `kanal.md` (forbidden words and visuals), `produk.md` (only when filling a product).

Never edit these files, `.agents`, scripts, or this skill; suggest changes in chat. Append only to `CATATAN_GEMINI.md`, `inbox\`, `komentar\`, `performa\data.csv`, and the `Affiliate link:` lines.
