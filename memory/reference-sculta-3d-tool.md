---
name: reference-sculta-3d-tool
description: "Sculta (headless Rust 3D modeling engine for AI agents, seen in a @wutronic TikTok \"Bye bye blender?\") — judged not useful for sekitar films on 15 Dec 2026; revisit only for exact CAD-style geometry or if GLB/OBJ export is confirmed"
metadata:
  node_type: memory
  type: reference
  originSessionId: 328ea044-8d00-45ac-9ac6-ca1ad09e4454
  modified: 2026-12-15T16:52:18.813Z
---

Bryan sent a TikTok by @wutronic ("Bye bye blender? 🤔", 37 s, 146K views, vt.tiktok.com/ZSGypYScF) and named the tool **Sculta** (15 Dec 2026). Judged from web search summaries only; not installed or tested.

What it is: open-source (listing says GPL-3.0) headless polyhedral modeling engine in pure Rust. CLI, MCP server, WebAssembly, Rust library. An AI agent describes solid shapes declaratively instead of scripting Blender through `bpy`. Exports STEP and 3MF (CAD / 3D printing).

**Why:** not useful for @rupanya.gini films. The sekitar pipeline already builds 3D in code and doesn't use Blender. Sculta targets hard-edged solid parts, not curved everyday objects with materials. STEP/3MF output would still need converting and restyling. Product films must match the real Shopee product with no logo or text, which an AI-made part would not guarantee.

**How to apply:** if Bryan asks about Sculta or "AI 3D tools replacing Blender", answer from this without re-researching. Revisit only if (a) a film needs exact clean CAD-style geometry, or (b) GLB/OBJ export turns out to exist (the one unchecked detail). Before installing anything, follow [[feedback-search-before-building]]: audit first, credit in SOURCES.md. Context: [[project-konten-edukasi-sekitar]].
