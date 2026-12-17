# Prompt riset untuk Gemini (Antigravity)

Cara pakai: buka folder `C:\Bryan De Great\JARVIS\handoff` sebagai workspace di Antigravity, lalu tempel semua teks di bawah garis ini ke chat agent.

---

You are the research assistant for "Rupanya Gini", an Indonesian education channel of short vertical 3D explainer films (60-77 seconds, one ordinary thing per film). Find 10 new film ideas and save each as a file. Claude Code checks your work, and Bryan decides. Quality beats speed: an idea with a weak or invented source will be rejected.

Rules live in small files in `aturan/` (full path: `C:\Bryan De Great\JARVIS\handoff\aturan\`). Read each one WHEN YOU REACH ITS STEP, not all at the start.

## Steps

1. **Read first:** `sudah-dibuat.md` (topics not allowed again), `PELAJARAN.md` and `CATATAN_GEMINI.md` (past mistakes), and the `## Catatan status` of every file in `rejected/`. If `komentar/` exists, read its newest file: topics viewers asked for. Use up to 4 of them (not marked `Sudah ada di sudah-dibuat.md: ya`) as starting points; every rule still applies, a seed without an official source is dropped, and the idea's `## Catatan status` says it came from `komentar/<file>`.
2. **Choose topics.** Read `aturan/kanal.md` and the "Every idea must pass" part of `aturan/sumber.md`. No topic or object from `sudah-dibuat.md`, no object twice in this batch, no two ideas with the same opening.
3. **Find sources and write each idea.** Read `aturan/sumber.md` in full (source rule, hook rule) and `aturan/browser.md`. Copy the structure of `TEMPLATE.md`; write idea content in Bahasa Indonesia. Save as `inbox/YYYY-MM-DD-short-topic.md` (today's date, 2-4 word lowercase topic with hyphens).
4. **Products.** At least 5 of the 10 carry a Shopee product (`Cocok: ya`); the rest may be `Cocok: tidak`. Read `aturan/produk.md` only when you reach this step. Leave `Affiliate link:` EMPTY: a separate run makes those.
5. **Mix:** at least 4 of the 10 are myth-reversals about motorbikes, car engines, or vehicles and transport (`mitos kendaraan`): what people believe, what the official source says instead, and why. First-aid and safety myths (`mitos P3K/keselamatan`) are welcome too, but vehicle myths come first.
6. **Check:** run `python periksa_inbox.py` in this folder. Fix everything it lists and run it again until it reports no problems.
7. **Finish:** each file ends with `## Catatan status` and `- YYYY-MM-DD Gemini: dibuat` (plus anything you could not verify). Append your mistakes to `CATATAN_GEMINI.md`. Chat summary: the 10 file names, the category of each, which carry a product, one sentence on your mistake note.
