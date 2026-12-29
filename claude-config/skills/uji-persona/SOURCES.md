# Sources

Searched on 29 December 2026 (GitHub, Hugging Face, Hermes; Higgsfield had nothing findable). No ready skill was mature enough to install, so nothing was copied or run; the scripts are written here. Ideas borrowed:

| Idea | From |
|---|---|
| Check that every control a persona names exists; keep opinions out of the ranking | [jhoard/ux-personas](https://github.com/jhoard/ux-personas) (MIT) |
| Check findings against the screens before reporting | [mahimauiuxdesigner/synthetic-persona-testing](https://github.com/mahimauiuxdesigner/synthetic-persona-testing) (no license stated; idea only) |
| Sort into real bug, low priority, persona noise, feature request | [Hermes adversarial-ux-test](https://hermesagent.com/docs/user-guide/skills/optional/dogfood/dogfood-adversarial-ux-test) (MIT) |
| A "what works" section | [Rob7850/usability-test-skill](https://github.com/Rob7850/usability-test-skill) |
| Severity 0 to 4 from frequency, impact, persistence | [Nielsen Norman Group](https://www.nngroup.com/papers/heuristic/severityrating.html) |

Why the results are called simulated:
- NN/g finds synthetic users too favourable and shallow, and weak at setting priorities: [Synthetic users](https://www.nngroup.com/articles/synthetic-users/).
- Studies of AI heuristic reviews disagree: 73 to 77% of issues found in [one](https://arxiv.org/html/2507.02306v1), 21% in [another](https://arxiv.org/abs/2506.16345). Hence the rule that every finding is checked.
- One rater is unreliable. This skill has one, so treat a severity as a proposal.
