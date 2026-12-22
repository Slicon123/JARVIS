---
name: reference-jadwal-kuliah-widget
description: "Bryan's class-schedule home screen widget (Claude app for Android), built 22 Dec 2026: where the source lives and how to change it"
metadata:
  type: reference
---

Home screen widget "Jadwal Kuliah" for his Android phone, made as a private artifact from the type "Android widget":
https://claude.ai/artifact/6yQ3uGZDAKF54rsEMvNfHQ

- **Source:** `C:\Bryan De Great\Kuliah\Administrasi\Widget Jadwal\` (not in this public repo). Courses, times, rooms,
  holidays and start/end dates are constants at the top of `widget.js`. No internet, no connector.
- **To change it:** skill `anthropic-skills:android-widget-builder`, "To change a widget": build on the live files, run
  its `check.mjs`, then a new version of the same artifact, never a second one.
- **Testing other dates:** its checker only draws today. Copy the folder, shift `ctx.now` in `render` and `timeline`, and
  run the checker on the copy. This found bugs the normal run missed (progress bar and the 5 Feb note were cut).
- **Look he chose:** like Montra (light gray ground, white cards, one solid card per course color), serif for the time and
  course name, time first in the hierarchy. Inter is not available in widgets.
- **Limits:** cannot notify; can stop if the Claude app is not opened online for 7 days.

Installed on his phone: not confirmed as of 22 Dec 2026. Schedule: [[project-uksw-digital-business]].
