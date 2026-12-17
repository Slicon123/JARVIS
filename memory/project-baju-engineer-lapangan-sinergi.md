---
name: project-baju-engineer-lapangan-sinergi
description: "Field-engineer shirt for Sinergi asked by mbak Didi 17 Dec 2026: blue, long sleeves, 2 chest pockets, SSS/flag/K3, 'sedikit beda' from the old SSS work jacket; the first photo was ANOTHER company's shirt (reference only, don't copy); current design = grey side panels + FR piping, grey pocket flaps, back logo + www.3s-tech.co.id; files + script"
metadata:
  type: project
---

On 17 Dec 2026 mbak Didi asked Bryan (WhatsApp) for a design of the shirt for engineers working on site. Brief: blue
(clear blue, not grey-blue, said Bryan), long sleeves, 2 chest pockets; logos = SSS, bendera merah putih, K3. It should
be **"sedikit beda" from the old SSS work jacket**. The first photo she sent (blue-grey shirt, one silver band across the
upper back, orange sleeve logo) is **another company's shirt: reference only, never copy it**.

The old SSS work jacket (from her photos): royal-blue body, grey yoke front and back, silver reflective tape along the
yoke seam front and back, SSS icon + `www.3s-tech.co.id` on the grey back yoke, flag right sleeve, K3 patch left sleeve,
white name patch on the chest. Separate from the 3 Oct 2026 options in [[project-seragam-lapangan-sinergi]], whose drawing
code it reuses.

Current design (v3, 17 Dec 2026, one board): blue `#1E56A8` + grey `#8C929B`, same palette as the old jacket but the grey
moves from the yoke to side panels on the body that run down the underarm to the cuff, with 3 mm FR reflective piping in
those seams; 2.5 cm segmented FR tape on the forearms; grey pocket flaps and inner collar; SSS lockup white on the left
chest (9 cm); flag right, K3 left; back = SSS icon + www.3s-tech.co.id in white (± 20 cm) under the collar, on blue; no
wide back band. No name embroidery: confirmed by Bryan 17 Dec 2026 ("nggak usah"), even though the old jacket has a name patch.
Made without asking: no back reflective band.

Earlier versions are in `Baju Engineer Lapangan\_Arsip\`: "(biru abu 17 Des)" and "(biru, tiru foto lain 17 Des)", both
copying the other company's photo, so they are dead.

Files: `Laporan Sinergi\Seragam\Baju Engineer Lapangan\Desain Baju Engineer Lapangan SSS.jpg` + `.pdf`.

**Why:** more revisions are likely (name patch, back band, how different from the old one), then a konveksi vector file.

**How to apply:** `python buat_baju_engineer.py` in `Seragam\_Sumber\` rebuilds it (overwrites; move old to `_Arsip\` first).
Colours, panel shapes and the back print are constants at the top; it imports `buat_seragam.py`, so don't break that file's helpers.
