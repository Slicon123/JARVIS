---
name: tambang-komentar
description: >-
  Use this skill when Bryan asks to mine comments, "tambang komentar", "cari ide dari komentar", or "bibit topik". It produces one seed list in komentar/ for the Rupanya Gini channel.
---

# tambang-komentar

1. Read `GEMINI_KOMENTAR.md` in the workspace root and follow it exactly. It is the single source of truth for
   the rules; do not work from memory of it.
2. Read `CATATAN_GEMINI.md` before starting.
3. Write the single file in `komentar/` as the prompt describes.
4. Run `python periksa_hasil.py --komentar`. Fix everything it reports. Repeat until it prints no problems.
5. Append your mistakes to `CATATAN_GEMINI.md` and finish with the short chat summary the prompt asks for.
