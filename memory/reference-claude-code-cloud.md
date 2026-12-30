---
name: reference-claude-code-cloud
description: Claude Code cloud sessions tested for rendering 30 Dec 2026 - correct pictures but 5.9x slower than the laptop (4 vCPU, no GPU); no separate compute charge but uses Pro limits; good for work while the laptop is off
metadata:
  type: reference
---

Bryan asked on 30 Dec 2026 whether Claude Code cloud could render his films for free.

- **Cost (official docs):** included in Pro, no separate VM charge, but it counts toward the same plan limits as all other Claude use. Machine about 4 vCPU, 16 GB RAM, Ubuntu; none of the tests found a GPU.
- **Full film (bedong-bayi, 2,053 frames):** cloud 972 s vs laptop 166 s the same day. Setup was only 6 s; Chrome and ffmpeg were already there.
- **Short tests mislead:** 90 frames took 38 s cloud vs 44.5 s laptop, because start-up dominates. Always time a full film.
- **Picture:** worst SSIM 0.989 on frames 1130-1219 against the laptop reference. The rest of the full film was not compared.
- **Renderer:** `--gl=swiftshader --browser-executable=/usr/bin/google-chrome` (swangle 47 s vs swiftshader 38 s on 90 frames).
- **Starting:** `claude --cloud` refuses without an interactive terminal, and a new folder shows a trust prompt Bryan must accept. Follow-ups work headless: `claude -p "..." --cloud <session-id>`. Read results with the claude-code-remote list_events tool.
- **Not tested:** getting an mp4 back out. The docs only describe pushing a branch to GitHub, and JARVIS is a public repo, so films would need a private one.

**How to apply:** keep rendering on the laptop. Offer cloud for repo work while the laptop is off, or as a slow backup renderer. See [[reference-colab-render]], [[project-sekitar-daily-rhythm]].
