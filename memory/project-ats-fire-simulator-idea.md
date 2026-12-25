---
name: project-ats-fire-simulator-idea
description: "ATS/genset + FSS sequence simulator, first version built 25 Dec 2026 (apps/simulator-ats-fss + private artifact); its numbers are not verified yet"
metadata:
  type: project
---

**Built 25 Dec 2026** in `apps/simulator-ats-fss/` (Bryan asked for "something useful" and left the choice to me; he has not
reviewed it yet). Published as the private artifact "Simulator ATS dan FSS". Open: every timing is from search summaries or is
an example, because the source sites were blocked in that cloud session. Check them against the real documents (his own ATS,
DSE and panel manuals are the best source) before any number reaches a client document. The README there says how to mark one
as checked. A free English ATS-only simulator also exists (engineersuniverse.com, licence unknown).

History: recommended to Bryan on 2026-09-04 as a "fun and useful" project: a single self-contained
HTML file (same shape as [retro-shooter.html](../retro-shooter.html)) simulating an ATS
(automatic transfer switch) panel sequence and a fire alarm/suppression sequence — PLN
outage → sensing delay → genset crank → transfer → retransfer → cooldown; and
detector → panel → alarm verification → suppression release countdown/abort.

**Why:** His own career research ([[project-post-graduation-career-target]]) flags that his
technical depth in ATS/FSS is a real gap, not a strength, for the BD/Bid Manager target role —
he writes documentation for systems he's never operated ([[user-bryan-profile]]). Building a
simulator forces him to source and understand real timer values and interlock logic to make
it animate correctly, and the resulting state diagram doubles as a reusable flowchart for
[[project-fss-ats-documentation]]. He hasn't started it yet as of 2026-09-04.

**Condition set when proposed:** sequence timings/logic must come from actual specs/standards,
not recalled/invented — he can't catch a wrong figure ([[feedback-self-correct-and-verify]]).

**How to apply:** when he works on an ATS or FSS document, offer the simulator to explain the sequence, and use its
step list as a flowchart draft. Never quote its numbers as fact.

Related: [[user-bryan-profile]], [[project-post-graduation-career-target]], [[project-fss-ats-documentation]]
