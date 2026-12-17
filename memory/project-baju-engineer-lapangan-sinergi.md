---
name: project-baju-engineer-lapangan-sinergi
description: "Field-engineer shirt for Sinergi asked by mbak Didi 17 Dec 2026: blue, long sleeves, 2 chest pockets, SSS/flag/K3, no name, 'sedikit beda' from the old SSS jacket; her first photo is ANOTHER company's shirt (never copy); 3 options built 17 Dec (Yoke Lengkung, Bahu Raglan, Biru Polos), Bryan to pick; files + script"
metadata:
  type: project
---

On 17 Dec 2026 mbak Didi asked Bryan (WhatsApp) for a design of the shirt for engineers working on site. Brief: blue
(clear blue, not grey-blue, said Bryan), long sleeves, 2 chest pockets; logos = SSS, bendera merah putih, K3. No employee
name (Bryan: "nggak usah"). It should be **"sedikit beda" from the old SSS work jacket**. The first photo she sent
(blue-grey shirt, one silver band across the upper back, orange sleeve logo) is **another company's shirt: reference only,
never copy it**.

The old SSS work jacket (from her photos): royal-blue body, grey yoke front and back, silver reflective tape along the
yoke seam front and back, SSS icon + `www.3s-tech.co.id` on the grey back yoke, flag right sleeve, K3 patch left sleeve,
white name patch on the chest. Separate from the 3 Oct 2026 options in [[project-seragam-lapangan-sinergi]], whose drawing
code it reuses.

Single-design attempts (all in `Baju Engineer Lapangan\_Arsip\`): two copied the other company's photo (dead), and v3
"panel samping" (grey side panels + FR piping) Bryan found "kurang cocok". So on 17 Dec he asked for 3 options to pick from,
all blue `#1E56A8` + grey `#8C929B`, FR reflective, flag right / K3 left, SSS lockup left chest:
1. **Yoke Lengkung**: closest to the old one; grey yoke front (bottom edge arches up) and back (dips down) with 3 mm FR
   piping instead of the wide tape; forearm FR tape; back = SSS icon + website on the grey yoke (± 10 cm).
2. **Bahu Raglan**: grey raglan shoulders + upper sleeves, FR piping in the raglan seams, FR tape at the grey/blue split on
   the sleeve; patches sit on grey; back = icon + website on blue.
3. **Biru Polos**: plain blue, grey only on collar, cuffs and pocket flaps; forearm FR tape; back = big logo + PT name (28 cm) + pleat.
Waiting for Bryan's pick (as of 17 Dec 2026).

Files in `Laporan Sinergi\Seragam\Baju Engineer Lapangan\`: `Usulan Baju Engineer Lapangan SSS - 3 Desain.pdf`,
`0 - Ringkasan 3 Desain.jpg`, `1 - Yoke Lengkung.jpg`, `2 - Bahu Raglan.jpg`, `3 - Biru Polos.jpg`.

**Why:** after the pick come revisions on that design and a konveksi vector file.

**How to apply:** `python buat_baju_engineer.py` in `Seragam\_Sumber\` rebuilds all 4 pages + PDF (overwrites; move old to
`_Arsip\` first). Colours, yoke curves (`YOKE_F`/`YOKE_B`), raglan split and texts are constants/`DESIGNS` in the script; it
imports `buat_seragam.py` and swaps its `insets`/`KICK`/`DESIGNS`, so don't break that file's helpers.
