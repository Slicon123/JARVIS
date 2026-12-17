---
name: reference-hyperframes
description: "HyperFrames (HeyGen, HTML to MP4) audited 18 Dec 2026 and installed as a test CLI in Animasi\\hyperframes-test; telemetry off, no plugin, no login; animate vs Manim vs HyperFrames verdict"
metadata:
  node_type: memory
  type: reference
  originSessionId: 61a19b55-f1af-4fbb-8344-46a2782763f4
  modified: 2026-12-17T17:06:01.563Z
---

HyperFrames (github.com/heygen-com/hyperframes, npm `hyperframes`, Apache-2.0) is the open-source "write HTML, render MP4" framework. It was audited on 18 Dec 2026 and no red flags were found: verified HeyGen org, npm provenance, no install scripts, no eval or pipe-to-shell, core skills clean. The scan was targeted at the CLI, the core skills and the manifests. It was not a line-by-line read, and the `studio` and `engine` packages were not read.

**Installed** as a pinned local CLI, v0.10.46, in `C:\Bryan De Great\Animasi\hyperframes-test` (`npm install --ignore-scripts`). Run it with `.\node_modules\.bin\hyperframes`. The `doctor` check passes its required items. The first render downloads chrome-headless-shell.

**Safeguards chosen:** telemetry (PostHog, on by default) disabled with `hyperframes telemetry disable`; set `HYPERFRAMES_NO_TELEMETRY=1` as well. No Claude plugin or skills installed, no HeyGen login, no cloud or Studio paid features, and no community skills (not reviewed, and `agent-wrapped` handles agent sessions).

**Why:** Bryan wanted something more capable than the `animate` skill for detailed motion graphics. `animate` is a single-file 2D canvas with no real LaTeX, 3D or footage. Manim Community is math-only. HyperFrames is the closest fit for general graphic motion work, because it uses HTML, CSS and JS with fonts, images, video and 3D.

**How to apply:** do not install the plugin or community skills without a fresh audit. A bigger test needs his reference video first. Do not let it write into the public JARVIS repo. Optional features install npm packages on first use (onnxruntime-node, @google/genai).

Related: [[project-animate-skill]], [[feedback-search-before-building]].
