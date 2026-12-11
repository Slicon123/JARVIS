---
name: reference-calendar-connector-timezone
description: Calendar + Gmail connectors are on his personal account (11 Dec 2026), no calendarId needed; update_event reads times as UTC unless timeZone Asia/Jakarta is passed
metadata:
  type: reference
---

Since 11 Dec 2026 the Google Calendar and Gmail connectors are signed in to Bryan's personal
daily account. Use the default calendar and inbox directly; the old shared-calendar route
(passing `calendarId` on every call) is no longer needed.

On 13 Oct 2026, `update_event` with `startTime` 09:00 and no `timeZone` set the event to
UTC, so it landed at 16:00 WIB. Passing `timeZone: "Asia/Jakarta"` put it right. Bryan's
calendar runs on Asia/Jakarta.

**How to apply:** pass `timeZone: "Asia/Jakarta"` on every create/update, even though the
tool says to leave it unset, and check the returned `start` shows `+07:00` in Asia/Jakarta.
To move one class meeting, update that instance's id (`<recurringId>_<date>`); the series stays as it is.

Related: [[project-uksw-digital-business]]
