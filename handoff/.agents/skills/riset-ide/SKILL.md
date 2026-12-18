---
name: riset-ide
description: >-
  Use this skill when Bryan asks to research new film ideas, run the idea research, "riset ide",
  "cari ide", or "jalankan riset". It tops the stock of unbuilt ideas up to 5 with a product and 5 without, writing only the missing kind to inbox/ for the Rupanya Gini channel.
---

# Riset ide

1. Read `GEMINI_RESEARCH.md` in the workspace root and follow it exactly. It is the single source of
   truth for the rules; do not work from memory of it.
2. Run `python stok.py` and write exactly the numbers it prints. "Stok sudah penuh" means stop: write nothing.
3. Read `PELAJARAN.md` and `sudah-dibuat.md` before choosing any topic.
4. Write each idea to `inbox/` using the structure of `TEMPLATE.md`.
5. Run `python periksa_inbox.py`. Fix everything it reports. Repeat until it prints no problems.
6. Finish with the short chat summary that `GEMINI_RESEARCH.md` asks for.
