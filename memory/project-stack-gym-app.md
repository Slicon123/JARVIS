---
name: project-stack-gym-app
description: Stack, Bryan's private Android gym tracker, offline except its update button (Expo, formerly IronLog); repo location, status, and rules that would be costly to break
metadata:
  type: project
---

Stack (renamed from IronLog by Bryan, 23 Dec 2026) is his personal gym log: Android only, fully offline, no social
features. Code is in `C:\Users\p\.gemini\antigravity\scratch\ironlog`, private GitHub repo `ironlog` (folder and
repo keep the old name). Its `HANDOVER.md` is the source of truth and is shared with Antigravity.

Milestone 1 (`v0.1.0`) and Milestone 2 (`v0.2.0`: logger, rest timer, routines, backup) were both finished and checked
on his phone on 23 Dec 2026. Saving and restoring a backup through a folder
was proven on his phone on 25 Dec 2026.

v0.3.0 (workout redesign after his Hevy screenshots) was installed, checked on his phone, merged and tagged on 24 Dec 2026.

v0.5.0 (build #9) was installed, checked on his phone, merged and tagged on 25 Dec 2026. It also contains v0.4.0 (custom
exercises, new type scale), which never got its own tag. Hevy-gap features, own 3D body and 59
exercise videos are in; he approved the final pictures, so do not re-render them unasked. Open: he exports the CSV from Hevy
and imports it in History. Not checked on the phone yet: Send A Copy, timer sound off silent, a real headset.
Never start music on his phone without telling him first.
Lesson: typecheck and tests passed while every screen change was dead (router functions saved too early); only the localhost
preview showed it, so always click through the preview before calling a build ready.
He wants natural human movement, a torso that bends with the load, truly upright standing, machines shaped like real ones, the
right muscles lit, and animation only if it stays light. Never copy or trace Hevy's images. Install only when he says "pasang".

On 26 Dec 2026 he asked for one-tap updates like Montra. Done and proven on his phone the same day (v0.6.1, merged and tagged):
Workout Settings > App > Check For Updates. Ship later changes with `node tools/update.mjs --push` (compiled files go to the
public repo `stack-updates`, which he approved), then tell him to tap after 5 minutes, since an earlier tap caches the old answer.
Only Android-side changes still need an APK over USB. Steps are in `HANDOVER.md` section 0a.

He rejected the old text sizes: weak hierarchy and "PREVIOUS" cut to dots. Text must have clear size steps and column heads
must never be cut; use the roles in `src/ui/type.ts`, never one-off sizes.

His decisions, 23 Dec 2026: all app text in English; Montra colours with Hevy-green finished sets; on silent with the
screen off the rest timer stays quiet.

29 Dec 2026: the home, running-workout bar and bottom tabs were polished to feel like Montra on branch `feat/home-polish`
(sent as v0.7.0 by the update button on 29 Dec 2026; merge to main and tag only after he says it is fine on his phone). Undo point: tag
`sebelum-desain-29des`. The bottom tabs take only the animation of marketplace.rielcode.com (box slides 240 ms, icon grows);
he corrected me when I also took its look. The big design brief (60-30-10, new palette) is on hold because the later task
forbids changing shared defaults.
Same day, 10 professional personas reviewed it: `docs/PERSONA_REVIEW_2.md`, rerun with `tools/persona.js` and the
`uji-persona` skill. Finding 1 (a new weight in set 1 did not carry to the next sets
when a workout starts from a routine) is fixed on the same branch; findings 2 to 13 are open, he decides.

v0.7.1 (sent 29 Dec 2026, 23:40, same branch): bottom tabs can be dragged with a finger and switch screens live; the workout grows
out of the pressed button and collapses into the in-progress bar; "Kg" on the running workout's Volume only (other screens still
"kg", he was asked). Merge and tag only after his phone check. Lesson: Reanimated pauses while React mounts a screen, so never
switch screens in the fast part of an animation.

v0.7.2 (30 Dec 2026): he reported the bottom tabs getting stuck on fast taps; a tap whose finger slid a few px was read as a drag.
Test any gesture with fast taps that slip 9 to 24 px, not only with perfectly still taps.

v0.7.3 (30 Dec 2026): in 0.7.2 the main screen waited until fast tapping stopped, and he rejected that: the screen must follow
every tap. All three tabs now stay mounted and the touch itself switches them; navigation catches up after.

v0.7.4 (30 Dec 2026): he saw a black screen on every tab switch in 0.7.3. Cause: on Android, react-native-screens hides
unfocused tabs with display none, which the web preview does not do. Reproduced by making the web copy behave like Android and
counting black frames from a screen recording (138 of 210 before, 0 after). Lesson: for Stack visuals, check real pixels and
read the Android code path; a web pass alone is not proof. Waiting for his phone check, then merge and tag.

30 Dec 2026: his 3 Hevy routines (17 exercises) are in Stack on his phone. Hevy's CSV holds only workouts, so they were read from the Hevy
screens over adb and added through a Stack backup file and Restore, no app change; script in `local-data/hevy-rutin/susun.ts`.
8 custom exercises keep the exact Hevy name so a later CSV import matches them. When he imports the CSV, do not let it create
the routines again. The workout history itself is still not imported.

30 Dec 2026, v0.8.0 (branch `feat/hevy-exercises`, sent by the update button): 451 exercises with exactly Hevy's names, because he asked for
the same list; the old 59 were renamed to match. His 8 custom exercises are merged into the built-in ones and keep their routines.
The 59 old pictures and videos are unchanged; 75 new exercises borrow the closest one, 317 show only the muscle map. He asked
that models and videos stay "the same as before"; whether the 317 should get their own videos in that style is still his to answer.
Merge and tag after his phone check. Details: `HANDOVER.md` section 0c.

**Why:** he will log real workouts in it, so losing data is the main risk.
**How to apply:** read `HANDOVER.md` first. Never change the app id or the signing key; the APK is built by GitHub
Actions (about 20 min) and installed over USB, only for Android-side changes. He wants to be told when the USB cable can be
unplugged, and wants Stack closed on his phone when testing is done.
Related: [[project-gym-hypertrophy]], [[reference-expense-tracker]].

30 Dec 2026: he checked v0.9.0 on his phone and said it is fine, so v0.7.0 to v0.9.0 are merged to `main` and tagged `v0.9.0`
(older "waiting for his phone check" lines above are settled). He wants every exercise to have its own video, drawn with its
equipment, in the same model and style.

30 Dec 2026: v0.10.0 (batch 2, 40 more videos) checked on his phone, merged to `main` and tagged `v0.10.0`.

30 Dec 2026: v0.11.0 (batch 3, 40 more videos) checked on his phone, merged to `main` and tagged `v0.11.0`.

31 Dec 2026, v0.12.0 sent 00:21 (branch `feat/exercise-videos`): batch 4, 40 more videos. 219 of 451 have their own, 111 borrow, 121 show
only the muscle map; list in `docs/VIDEO_SISA.md`. Next: batch 5, 40 per batch, on the
laptop (about 20 minutes of rendering, no Pro limit). Assets are 21.5 MB, test cap is 25 MB; raise it on purpose in batch 5.

31 Dec 2026, v0.13.0 sent 12:38 (branch `feat/video-on-demand`, on top of batch 4): Bryan wanted a lighter app, so exercise videos are no longer
part of the app or its updates. Each one downloads the first time its How To tab is opened (needs internet once), then stays on the phone.
Update package went from 751 files / 27.2 MB to 532 / 8.8 MB; new batches add only still pictures. Only proven in the web preview and tests:
real download, storage and offline playback on the phone are his to check. Merged 31 Dec, see below. Details: repo `HANDOVER.md` section 0f.
Lesson: test the "file is broken" case too; it exposed an endless re-download loop that typecheck and tests had passed.

31 Dec 2026, v0.14.0 sent 18:17 (branch `feat/batch-5`, on top of v0.13.0): batch 5, 40 more videos, started because he asked to continue
("Lanjut ke batch berikutnya"). 259 of 451 have their own, 114 borrow, 78 show only the muscle map. v0.12.0, v0.13.0 and v0.14.0 were
approved by him on 31 Dec, merged to `main` and tagged. Open question: his "behind the back" curl, cable (exists) or barbell (would need a new biceps exercise).
Next: batch 6 (v0.15.0), then the rest; non-movements such as Yoga or HIIT last, ask him first. Details: repo `HANDOVER.md` section 0g.

31 Dec 2026, v0.15.0 sent 19:31 (branch `feat/batch-6`): batch 6, 40 more videos. 299 of 451 have their own, 117 borrow, 35 show only the muscle map.
Waiting for his phone check; merge to `main` and tag only after he says it is fine. 
31 Dec 2026, v0.16.0 sent 23:48 (branch `feat/batch-7`, on top of batch 6): the last 23 real movements. 322 of 451 have their own video, 117 borrow, 12 show only the muscle map.
Waiting for his phone check of both batches. The 12 left are not one movement (Yoga, HIIT, Swimming and so on): drawings were proposed on 31 Dec, he has not answered. After that, the 117 that borrow. Details: `HANDOVER.md` section 0i.
Open question to him: what to draw for the 12 entries that are not one movement (Aerobics, Boxing, Climbing, HIIT, Skating, Skiing,
Snowboarding, Swimming, Stretching, Warm Up, Yoga, Pilates). Details: repo `HANDOVER.md` section 0h.

2 Jan 2027: batches 6 and 7 approved on his phone ("udh oke lanjut"), merged to `main` and tagged v0.15.0 and v0.16.0. Then v0.17.0 sent 21:12
(branch `feat/batch-8`): the 12 entries that are not one movement, drawn as I proposed (yoga = warrior pose, swimming = front crawl, and so on).
334 of 451 have their own video, 117 borrow a similar one, none show only the muscle map. Merged and tagged v0.17.0 on 2 Jan after his "lanjut"; he does not want the generic how-to text of those 12 rewritten.
Next: the 117 borrowers, then his Hevy CSV import. Details: repo `HANDOVER.md` section 0j.

3 Jan 2027, v0.18.0 sent 00:25 (branch `feat/batch-9`): the last 117 borrowers got their own video, so all 451 exercises have one. Same update: softer,
more colourful log, calendar, stats and bouncing buttons with far fewer words (he asked for it on 2 Jan; a second agent built it). His Hevy history import worked on his phone on 2 Jan.
Waiting for his phone check: do not merge or tag before he says it is fine. To confirm: calendar days stay round when changing months, and whether he likes one colour per muscle group.
Details: repo `HANDOVER.md` section 0k.
