---
name: reference-sculta-3d-tool
description: "Sculta (headless Rust 3D modeling engine for AI agents, github.com/wrong-nebula/sculta) — rechecked from README 23 Dec 2026: not needed for sekitar films and does not add realism; it models, it does not light or render the film"
metadata:
  node_type: memory
  type: reference
  originSessionId: 328ea044-8d00-45ac-9ac6-ca1ad09e4454
  modified: 2026-12-23T10:43:33.932Z
---

Bryan first sent a TikTok about Sculta (15 Dec 2026), then the GitHub repo (23 Dec 2026), hoping it makes videos more realistic. README read on 23 Dec; not installed or tested.

What it is: GPL-3.0 headless polygon modeling engine in Rust (CLI, MCP, WASM). Exports GLB, OBJ, STEP, 3MF and more. Its renderer only makes preview PNGs. Sister tool `wrong-nebula/jolteon` (MIT) is the lighting/path-tracing renderer.

**Why not:** realism in a film comes from materials, light and rendering. sekitar renders with Three.js in Remotion and already builds shapes in code. Sculta would add parts in a second language; GLB could be loaded, but that changes nothing about the look.

**How to apply:** for "more realistic", improve the sekitar engine itself (tone mapping, textures, contact shadows, HDRI, CC0 GLB models). Revisit Sculta only if a film needs exact CAD geometry. Jolteon would mean replacing the renderer; audit and test before suggesting it. See [[feedback-search-before-building]], [[project-konten-edukasi-sekitar]].

