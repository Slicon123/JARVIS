---
name: project-stack-gym-app
description: Stack, Bryan's private offline Android gym tracker (Expo, formerly IronLog); repo location, status, and rules that would be costly to break
metadata:
  type: project
---

Stack (renamed from IronLog by Bryan, 23 Dec 2026) is his personal gym log: Android only, fully offline, no social
features. Code is in `C:\Users\p\.gemini\antigravity\scratch\ironlog`, private GitHub repo `ironlog` (folder and
repo keep the old name). Its `HANDOVER.md` is the source of truth and is shared with Antigravity.

Milestone 1 (`v0.1.0`) and Milestone 2 (`v0.2.0`: logger, rest timer, routines, backup) were both finished and checked
on his phone on 23 Dec 2026. Open: he still has to try saving a backup to a folder; the Hevy history import (CSV) comes
next but he deferred it, and he must export the file from Hevy himself.

v0.3.0 (24 Dec 2026, branch `feat/workout-redesign`): workout section redesigned after his Hevy screenshots, with own moving
figures and muscle maps. On GitHub only. He said: install on the phone only when he asks; after that check, merge and tag.
Until then test it myself in the web preview at phone size.

His decisions, 23 Dec 2026: all app text in English; Montra colours with Hevy-green finished sets; on silent with the
screen off the rest timer stays quiet.

**Why:** he will log real workouts in it, so losing data is the main risk.
**How to apply:** read `HANDOVER.md` first. Never change the app id or the signing key; the APK is built by GitHub
Actions (about 20 min) and installed over USB. He wants to be told when the USB cable can be
unplugged, and wants Stack closed on his phone when testing is done.
Related: [[project-gym-hypertrophy]], [[reference-expense-tracker]].
