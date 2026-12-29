---
name: uji-persona
description: Test an app or website with a panel of simulated people (each with a job, a personality and their own phone) who really use it in headless Chrome, then review its look and UX strictly from their profession, with every complaint checked against a screenshot, a measurement or the code. Ends in a ranked list of what to change and what to keep. Use when Bryan says "uji persona", "tes pakai persona", "bikin persona buat nilai aplikasi", "suruh orang-orang nilai app ini", "review UI/UX dari berbagai orang", "persona test". Not for building or restyling UI (ui-ux, impeccable, unslop), not for code bugs (code-review).
---

# Uji persona

Ten invented people cannot replace one real user. What this gives is real defects found by really using
the app, sorted by who gets hurt. Say that in every report, in the first lines.

## 1. Set up

- **Target:** a page that opens in Chrome (local preview, staging, public site). A native app needs its web preview. Never run it against real data or a profile holding real keys: the browser profile is new and empty for each person, and `block` lists hosts the test must not reach (Supabase, analytics).
- Read the app's handover or README and any earlier persona review. List what it promises to do and which screens exist.
- **Map the buttons first.** One short script that opens each screen and prints `p.buttons()`. Guessed labels waste a whole round.

## 2. Pick the people

8 to 10 from [personas.md](personas.md), changed to fit the app. Together they must cover: small phone (360x640), light and dark, 150% text, empty app and months of data, a first-timer, a daily user, someone checking numbers, someone trying to break it. A person without a task of their own is decoration; drop them.

## 3. Run them

Write a cast file beside the app (example: Stack's `tools/persona.js`; format at the top of `scripts/run.js`), then:

```bash
node ~/.claude/skills/uji-persona/scripts/run.js <cast.js> <out-dir outside the repo> [name,name]
python ~/.claude/skills/uji-persona/scripts/sheet.py <out-dir>/<name> 6
```

Four phones run at a time, about 2 minutes for ten people, so split the names over calls. Give each task a `goal`, or "ok" only means nothing crashed. Requires Node 22+ and Chrome; `sheet.py` needs Pillow.

- `NO` in the output is a question, not a finding. Open the FAIL picture: wrong label, wrong goal, or a real dead end?
- `reopen()` kills and reopens the app. A plain reload can leave a browser database locked, which no phone does.
- The log shows what was really tapped (`tap 8 = "8.5"` means the wrong row).

## 4. Look, then check

Read **every** sheet. The measurements find small targets, contrast, cut text and unnamed buttons; only looking finds overlap, two buttons for one thing, mixed shapes, a sentence that is wrong for its screen.

For each complaint, before it goes in the report:
1. Point at it: screenshot, measured number, tap count, or file and line. No pointer, no complaint.
2. Find the cause in the code if you have it. "The next set keeps the old weight" became useful once the code showed the feature existed and never ran.
3. Drop what only the test makes: web-only controls, browser locks, dev error banners, seeded data that looks silly.
4. Sort: defect, missing idea, or taste. Taste stays in that person's quote and never enters the table.
5. If the count or claim is yours, recompute it from the JSON.

## 5. Write it

Severity (Nielsen): 4 blocks the task or loses data, 3 serious and frequent, 2 now and then, 1 cosmetic. Weigh frequency, impact and whether it keeps coming back. Order by severity, then by how many people hit it.

The report, in the project's docs folder and language:
1. What this is and is not, and what the preview could not prove (haptics, smoothness, TalkBack, system font size).
2. Score table: person, job and temper, phone, look, ease, one closing line. 5 works but annoys, 7 good with real faults, 9 needs a reason. If everyone gives 8 they are being polite; go back to the screens.
3. What to change: severity, finding, evidence, proposal.
4. What to keep, with evidence too. It stops the next redesign from breaking it.
5. Each person's words: three to five sentences, strict, from their trade, in their own voice. An auditor adds up the numbers, a doctor asks when to stop. If two people could swap quotes, rewrite them.

Then tell Bryan the top three, in short plain Indonesian, and ask before changing the app. Comparing with an earlier round only counts when the same people did the same tasks.
