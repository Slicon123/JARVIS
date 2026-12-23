---
name: project-stack-gym-app
description: Stack, Bryan's private offline Android gym tracker (Expo, formerly IronLog); repo location, status, and rules that would be costly to break
metadata:
  type: project
---

Stack (renamed from IronLog by Bryan, 23 Dec 2026) is his personal gym log: Android only, fully offline, no social
features. Code is in `C:\Users\p\.gemini\antigravity\scratch\ironlog`, private GitHub repo `ironlog` (folder and
repo keep the old name). Its `HANDOVER.md` is the source of truth and is shared with Antigravity.

Milestone 1 finished and checked on his phone 23 Dec 2026 (tag `v0.1.0`). Next is Milestone 2: workout logger plus a
simple backup, moved forward from Milestone 5 because the app has no cloud copy of any kind.

**Why:** he will log real workouts in it, so losing data is the main risk.
**How to apply:** read `HANDOVER.md` first. Never change the app id or the signing key; the APK is built by GitHub
Actions (about 20 min) and installed over USB. He wants to be told when the USB cable can be unplugged.
Related: [[project-gym-hypertrophy]], [[reference-expense-tracker]].
