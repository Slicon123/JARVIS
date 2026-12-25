# Simulator ATS dan FSS

An interactive page (Indonesian) that plays two sequences Bryan writes documents about: PLN outage → genset →
return to PLN, and smoke → cross-zone alarm → countdown → clean agent discharge → hold time.

| File | Role |
|---|---|
| `core.js` | Pure logic, no DOM and no clock: `createATS`, `createFSS`, `tick(seconds)` |
| `app.js` | Screen, texts, default numbers, and the source and status of every number |
| `index.html` | Markup and CSS |
| `test/core.test.js` | `npm test`: fixed scenarios plus 8,000 random runs (both breakers never closed together, no release without two zones or a manual pull) |

Open `index.html` in a browser to run it; no build step.

## The numbers are not verified

On 25 Dec 2026 none of the source documents could be opened. Values marked `LEAD` in `app.js` come from search
summaries; values marked `EX` are examples with no source. When one is checked against the real document, add a new
status for it in `STATUS`, use it on that row, and only then soften the red warning on the page.

Simplified on purpose: gas leakage is an illustration, only the ULI abort mode is modelled, and there is no UPS.
