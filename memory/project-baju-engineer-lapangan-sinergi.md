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
Bryan asked for more detail on design 1 (17 Dec 2026), so it has its own 3-page PDF `Desain 1 - Yoke Lengkung (detail).pdf`
(+ JPGs `1a ... ukuran & posisi`, `1b ... detail jahitan`): the design page, a measurement sheet (letters A–M on the drawing,
measured from the shoulder seam and centre front; drawing ≈ size L: half chest ± 53, body ± 77, sleeve ± 60 cm) and a page
of 6 close-ups (collar, front yoke piping, pockets + chest logo, forearm tape, cuff, back yoke embroidery) with a spec list
for the konveksi. Not confirmed yet whether he has picked design 1 or only wanted to see it in more detail.
Bryan then clarified (17 Dec 2026): "lebih detail" meant **draw the jacket itself more correctly**, not explain it more.
He was confused by the collar (grey showed behind the blue collar points, reading as a two-colour collar). Fixed in
`collar()`: whole collar blue (grey inside removed, also on design 2), sharper straight collar points, back collar lies on
the neckline instead of floating; design 1 also got 7 visible front buttons. Lesson: in these flat sketches, never let an
"inside" colour show where it reads as part of the outside.
Then (17 Dec 2026) Bryan asked for two packs of design 1, replacing the earlier "(detail)" PDF (archived):
- `Baju Engineer Lapangan\Untuk Mbak Didi\` — one simple page (big front/back without markers + 4 short cards: warna,
  logo, lengan, keamanan); he thinks she wants it simple.
- `Baju Engineer Lapangan\Untuk Vendor\` — `Tech Pack Baju Engineer SSS.pdf` (4 pages: drawing with callouts, measurements
  A–M, construction close-ups, BOM + size table + pre-production checklist) + `Artwork Bordir 1-1 (A4).pdf` (chest 9,1 × 2,2,
  back 17 × 9,4 cm, flag, K3 at true size). BOM counts: 7 front buttons Ø14 + 9 small Ø11–12 + 1 spare, FR piping ± 1,2 m,
  FR tape ± 0,7 m, fabric ± 1,6 m blue + 0,3 m grey (estimates). Size table: only L filled (from the drawing), other sizes
  left for the konveksi; order quantities left blank for SSS.
Fixed the same day: the back logo+website on designs 1 and 2 was labelled ± 10 cm but drawn at ± 17 cm; now 6,5 cm logo +
17 cm text everywhere.

Files in `Laporan Sinergi\Seragam\Baju Engineer Lapangan\`: `Usulan Baju Engineer Lapangan SSS - 3 Desain.pdf`,
`0 - Ringkasan 3 Desain.jpg`, `1 - Yoke Lengkung.jpg`, `2 - Bahu Raglan.jpg`, `3 - Biru Polos.jpg`.

**Why:** after the pick come revisions on that design and a konveksi vector file.

**How to apply:** `python buat_baju_engineer.py` in `Seragam\_Sumber\` rebuilds the 3-option set and the design 1 detail PDF
(`--hanya-paket` = only the Mbak Didi page + vendor pack) (overwrites; move old to
`_Arsip\` first). Colours, yoke curves (`YOKE_F`/`YOKE_B`), raglan split and texts are constants/`DESIGNS` in the script; it
imports `buat_seragam.py` and swaps its `insets`/`KICK`/`DESIGNS`, so don't break that file's helpers.

Detail moved from the index (23 Dec 2026): mbak Didi 17 Dec 2026: blue, 2 chest pockets, SSS/flag/K3, "sedikit beda" from the old SSS jacket; her first photo is another company's shirt, never copy; 3 options built 17 Dec (Yoke Lengkung, Bahu Raglan, Biru Polos) after v3 side panels didn't suit him; design 1 redrawn (collar, buttons) + a simple page for Mbak Didi and a vendor tech pack + 1:1 embroidery artwork; no name patch (Bryan confirmed)
