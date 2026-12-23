---
description: Jalankan riset atau link affiliate di Antigravity dari sini, lalu cek hasilnya (satu jendela saja)
argument-hint: riset | affiliate | komentar | performa
disable-model-invocation: true
---

Bryan typed `/gemini $ARGUMENTS`. The point: he stays in this one window; Antigravity (Gemini) does
the legwork in the background through `handoff/gemini.py`, and Claude checks the result. Don't ask
him to confirm the steps. Read `handoff/README.md` only if something below is unclear.

1. **Pick the task** from the argument: `riset` (tops the unbuilt stock up to 5 ideas with a product and 5 without, only the missing kind, into `handoff/inbox/`; `gemini.py` runs `stok.py` first, stops when the stock is full or `inbox/` still holds unchecked files, and says the numbers: tell Bryan them) `affiliate`
   (Shopee links for `checked/` and `approved/`), `komentar` (topic seeds from public YouTube Shorts
   comments into `handoff/komentar/`) or `performa` (1-day and 7-day Studio numbers into
   `handoff/performa/data.csv`). No argument: ask which in one line.
2. **Say the time first**, in one line: a research run takes about 10-25 minutes, an affiliate run
   about 10-20 (internet on). It uses Bryan's Gemini quota, which is separate from Claude's.
3. **For `komentar` first run** `python handoff/ambil_komentar.py` (about 5 minutes, yt-dlp, no browser, run in background); Gemini then reads that raw file. Quotes are verified by `periksa_hasil.py` against the raw file, so no web check.
   **Start it:** `python handoff/gemini.py <riset|affiliate|komentar|performa>` (add `--model pro` only if he asks).
   Antigravity must be open. If the script says it isn't, tell him to open it once and stop. The
   output has a `conversationId`: keep it.
   For `affiliate`, if `handoff/checked/` and `approved/` have no empty `Affiliate link:` line, say
   so and stop.
4. **Wait in the background:** run `python handoff/gemini.py tunggu <conversationId>` with
   `run_in_background: true`. Never poll it yourself. Tell Bryan he can keep working or close
   nothing; Antigravity must stay open.
5. **When it returns,** read the last steps it printed.
   - Affiliate run failed with "conversation is not open in any Hub window" (or `visited_origins: none`):
     a conversation started through the API can only drive the Antigravity browser while it is shown
     in the Antigravity window, which only Bryan can open. Don't retry the same chat. Make the links
     myself instead: one Sonnet subagent with Claude in Chrome (custom link page
     `affiliate.shopee.co.id/offer/custom_link`, Produk 1 only, open each result once to confirm the
     same product), then write the links into the files. Research runs don't need the browser window.
   - Agent reports a login page, captcha, or "aktivitas tidak biasa": tell Bryan plainly; for
     Shopee he logs in himself in the Antigravity browser, then re-run. Stop.
   - `riset`: run `python handoff/periksa_inbox.py`. Clean → run the `/cek-inbox` steps right away.
     Problems left → send them back with one fix pass: re-run `python handoff/gemini.py riset`
     is NOT the fix (it would start a fresh batch); instead repair small format slips yourself, and reject
     what can't be fixed, then continue with `/cek-inbox`.
   - `komentar`: run `python handoff/periksa_hasil.py --komentar`. It already confirms every quoted comment exists in the raw file;
     drop seeds it flags. Report the surviving seeds and tell Bryan the
     next `riset` run will use them. Never build a film from a seed.
   - `performa`: run `python handoff/periksa_hasil.py --performa`. Then compare 5 rows against the live
     pages or the public snapshot; a Studio view count far below the public one is a wrong-account or
     wrong-film read. Report numbers only, no strategy unless Bryan asks. `performa` needs Studio logins
     in the Antigravity browser that only Bryan can do; if Gemini stops at a login, tell him.
   - `affiliate`: run `python handoff/periksa_inbox.py --folder checked`, then open each new
     affiliate link through the Sonnet web-check pattern in `/cek-inbox` step 3 and confirm it is
     the same product. Report which links passed.
6. **Report** in casual Indonesian, short: how many ideas or links, what passed, what's rejected and
   why, and the next move (approve names, or run `/gemini affiliate`).

Never build a film here, never post, never read or print the Antigravity token. `gemini.py` handles
it internally. Conversation transcripts live in `~/.gemini/antigravity/brain/<id>/` if you need to
see exactly what Gemini did: `python handoff/gemini.py lihat <id> 10`.
