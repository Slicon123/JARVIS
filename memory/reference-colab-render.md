---
name: reference-colab-render
description: Google Colab CLI for rendering sekitar films, tested 29 Dec 2026 - works natively on Windows, but a T4 was 4.4x slower than his laptop and broke frames; test scripts in Animasi\colab-tes
metadata:
  type: reference
---

Bryan asked on 23 Dec and again on 29 Dec 2026 to render films on Colab hardware (Colab compute units come with his Google AI plan; balance read 246.65 units on 29 Dec). Tested 29 Dec 2026.

- **CLI:** official `google-colab-cli` 0.8.1 (googlecolab, Apache-2.0), source checked. Docs say no Windows, but usage, sessions, new, upload, exec, download and stop all ran natively, no WSL. Installed with `UV_TOOL_DIR=C:\Users\p\.local\share\uv-tools` because a copy in AppData made from the desktop app is invisible to his own terminal.
- **Login:** done by Bryan; token in Windows Credential Manager. The login link wraps in the terminal and breaks (Error 400, missing response_type): open the whole URL for him with Start-Process.
- **T4 standard result:** 2 cores, film bedong-bayi (2,053 frames) 678 s vs 153 s on the laptop; about 19 min end to end including 6 min of renderer tests; 0.38 units. `--gl=vulkan` gave corrupt pictures (3D missing, title tiled) in 15 of 103 sampled frames while exiting 0; `angle-egl` was slower and its picture was not checked.
- **Bigger machines:** L4 and T4 `--high-mem` returned HTTP 503 (no capacity) that evening.
- **Retry 30 Dec 2026:** L4 and G4, one try each, both HTTP 503 again after about 3.5 min; 0 units used (balance stayed 246.27), no session left behind. So no L4 or G4 result exists. Recommendation given: stop trying and stay on the laptop.
- **Test:** `Animasi\colab-tes\tes_colab.py <T4|T4-hm|L4|G4>` rents, renders, downloads and always asks the machine to stop; it only accepts a renderer whose picture matches the laptop (SSIM).

**How to apply:** keep rendering sekitar films on the laptop unless a bigger machine beats it with correct pictures. Never trust exit 0 from a Colab render: compare frames. After any run check `colab sessions` is empty. See [[project-sekitar-daily-rhythm]], [[project-upload-script-python]].
