---
name: buat-affiliate
description: >-
  Use this skill when Bryan asks to make Shopee affiliate links for the idea files, "buat link
  affiliate", "jalankan affiliate", or after /cek-inbox has moved ideas to checked/. It fills the
  empty "Affiliate link:" lines, at most 10 products per run.
---

# Buat link affiliate

1. Read `GEMINI_AFFILIATE.md` in the workspace root and follow it exactly. It is the single source of
   truth for the steps and the "never" list.
2. Work only in the Antigravity browser where Bryan is already logged in to Shopee Affiliate. If you
   see a login page, a captcha or an "aktivitas tidak biasa" warning, stop and tell Bryan.
3. After writing links, run `python periksa_inbox.py --folder checked` and fix what it reports.
