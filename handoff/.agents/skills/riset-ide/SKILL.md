---
name: riset-ide
description: >-
  Use this skill when Bryan asks to research new film ideas, run the idea research, "riset ide",
  "cari ide", or "jalankan riset". It produces 10 idea files in inbox/ for the Rupanya Gini channel.
---

# Riset ide

1. Read `GEMINI_RESEARCH.md` in the workspace root and follow it exactly. It is the single source of
   truth for the rules; do not work from memory of it.
2. Read `PELAJARAN.md` and `sudah-dibuat.md` before choosing any topic.
3. Write each idea to `inbox/` using the structure of `TEMPLATE.md`.
4. Run `python periksa_inbox.py`. Fix everything it reports. Repeat until it prints no problems.
5. Finish with the short chat summary that `GEMINI_RESEARCH.md` asks for.
