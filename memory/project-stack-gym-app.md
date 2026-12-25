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

v0.3.0 (workout redesign after his Hevy screenshots) was installed, checked on his phone, merged and tagged on 24 Dec 2026.

v0.4.0 (24 Dec 2026, branch `feat/custom-exercises`) is on GitHub only: his own custom exercises, a new type scale, and fixes
from a 12-persona critique he asked for (`docs/PERSONA_REVIEW.md` in that repo ranks what Stack lacks against Hevy). He says
when to install; after the phone check, merge and tag. Until then test it myself in the web preview at phone size.

v0.5.0 (branch `feat/hevy-gaps`): all work finished 25 Dec 2026. Hevy-gap features, own 3D body and 59 exercise videos, data and
on-screen stress tests, all found bugs fixed with regression tests. He approved the final pictures and said "pasang" on
25 Dec 2026: build #8 is on his phone and passed the phone check. Build #9 adds two small fixes (headset play button hit the
exercise video, label cut at 200% font); not installed, merged or tagged yet because he left. Steps are in `HANDOVER.md`
section 0, "Yang tersisa". Never start music on his phone without telling him first.
Lesson: typecheck and tests passed while every screen change was dead (router functions saved too early); only the localhost
preview showed it, so always click through the preview before calling a build ready.
He wants natural human movement, a torso that bends with the load, truly upright standing, machines shaped like real ones, the
right muscles lit, and animation only if it stays light. Never copy or trace Hevy's images. Install only when he says "pasang".

He rejected the old text sizes: weak hierarchy and "PREVIOUS" cut to dots. Text must have clear size steps and column heads
must never be cut; use the roles in `src/ui/type.ts`, never one-off sizes.

His decisions, 23 Dec 2026: all app text in English; Montra colours with Hevy-green finished sets; on silent with the
screen off the rest timer stays quiet.

**Why:** he will log real workouts in it, so losing data is the main risk.
**How to apply:** read `HANDOVER.md` first. Never change the app id or the signing key; the APK is built by GitHub
Actions (about 20 min) and installed over USB. He wants to be told when the USB cable can be
unplugged, and wants Stack closed on his phone when testing is done.
Related: [[project-gym-hypertrophy]], [[reference-expense-tracker]].
