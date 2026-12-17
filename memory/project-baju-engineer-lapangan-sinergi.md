---
name: project-baju-engineer-lapangan-sinergi
description: "Field-engineer shirt for Sinergi asked by mbak Didi 17 Dec 2026 from a photo: blue (#1E56A8) long-sleeve, 2 chest flap pockets, one FR reflective band across the upper back, SSS logo, flag right sleeve, K3 left; one board sent, no name embroidery; files + script"
metadata:
  type: project
---

On 17 Dec 2026 mbak Didi asked Bryan (WhatsApp) for a design of the shirt for engineers working on site, sending a photo
of a blue-grey workshirt with one silver reflective band across the upper back. Her brief: 2 chest pockets, blue, long
sleeves; logos = SSS, bendera merah putih, K3. This is a new request, separate from the 3 options of Oct 2026 in
[[project-seragam-lapangan-sinergi]], which reuses its drawing code.

Built as one design (she asked for one, not options): blue `#1E56A8`, classic collar, concealed placket, 2 flap
pockets with hidden buttons (pen slot left), SSS lockup white on the left chest (9 cm), flag right upper sleeve, K3 left,
2.5 cm FR reflective band across the upper back, big back logo + "PT. SINERGI SARANA SOLUSI" (28 cm) under it, 2-button cuffs.
Choices I made without asking, so they may come back: no employee name (not in her brief, unlike the Oct designs), band on the back only, not around the sleeves.

Revisi 1, 17 Dec 2026 (Bryan): "tetap biru aja, jangan biru keabu-abuan", so the first steel blue `#4A5F86` (matched to the photo) became a clear blue `#1E56A8`; the old version is in `Baju Engineer Lapangan\_Arsip\` with "(biru abu 17 Des)".

Files: `Laporan Sinergi\Seragam\Baju Engineer Lapangan\Desain Baju Engineer Lapangan SSS.jpg` + `.pdf`.

**Why:** revisions (name, colour, band) are likely, then a konveksi vector file.

**How to apply:** `python buat_baju_engineer.py` in `Seragam\_Sumber\` rebuilds it (overwrites; move old to `_Arsip\` first).
Colour and band position are constants at the top; it imports `buat_seragam.py`, so don't break that file's helpers.
