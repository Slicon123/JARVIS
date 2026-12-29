---
name: reference-trip-bali-tracker
description: Private claude.ai page for the December 2026 family Bali trip expenses, updated until he flies home on 26 Dec 2026, with a copy-to-WhatsApp recap
metadata:
  type: reference
---

Page: https://claude.ai/artifact/8WNzyK4EsJ8dQ6ZcEcW8XC ("Biaya trip Bali", private, built 25 December 2026).
Source: `C:\Bryan De Great\Pribadi\Trip Bali 2026\index.html` (local only, never in this repo).

Records live in the artifact's `db`: `entries/{id}` → `{date, name, cat, amount, t}`. `cat` is Penginapan,
Transport, Makan, Belanja or Lainnya. `amount: null` means the price isn't known yet (the hotels at first).
Read the `db` before quoting a total; amounts stay out of memory because the repo is public.

When he sends a new receipt or a new WhatsApp export: compare amount + time + reference number with what is
already there, count a QRIS proof and its paper receipt once, and ask him when anything is doubtful
(his rule, 24 December 2026). Then add it with `db_write`.

Trip ended 26 December 2026. All receipts from the final export with photos were entered on 29 December, no price left empty.
Open: Solo-Surabaya tolls, whether the Banyuwangi hotel was charged, Bedugul costs. The "Indonesia Comnets Plus" payment is
EV charging, not home internet (Bryan, 29 December).

The family reads the recap as pasted WhatsApp text, since a shared link needs a signed-in Claude account.

Related: [[reference-expense-tracker]], [[reference-catering-tracker]]
