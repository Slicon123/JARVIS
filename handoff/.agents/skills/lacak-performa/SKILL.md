---
name: lacak-performa
description: >-
  Use this skill when Bryan asks to record film numbers, "lacak performa", "catat views", or "angka Studio". It appends 1-day and 7-day Studio numbers to performa/data.csv.
---

# lacak-performa

1. Read `GEMINI_PERFORMA.md` in the workspace root and follow it exactly. It is the single source of truth for
   the rules; do not work from memory of it.
2. Read `CATATAN_GEMINI.md` before starting.
3. Append rows to `performa/data.csv` as the prompt describes; never edit old rows.
4. Run `python periksa_hasil.py --performa`. Fix everything it reports. Repeat until it prints no problems.
5. Append your mistakes to `CATATAN_GEMINI.md` and finish with the short chat summary the prompt asks for.
