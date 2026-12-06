# Backup desain lama Dompet Bryan (7 Des 2026)

Salinan source persis sebelum desain baru dipasang. Identik dengan artefak yang tayang
(versi platform `1795278743-0557`, "artifact version 15" di git, commit 952bc9a).
`app.js` dan `core.js` cocok byte per byte dengan versi tayang; `index.html` cuma beda
pembungkus `<html><head><body>` yang ditambahkan platform saat publish.

Catatan data: mempublikasi ulang ke link yang sama TIDAK menyentuh database (catatan
transaksi, dompet, kategori). Data ada di db artefak, bukan di folder ini.

## Cara kembali ke desain lama

1. Salin `index.html`, `app.js`, `core.js` dari folder ini ke `apps/dompet-bryan/`
   (timpa), atau jalankan: `git checkout dompet-bryan-desain-lama -- apps/dompet-bryan`
2. `npm test` di `apps/dompet-bryan/`.
3. Publish ke artefak yang sama (slug `3038a096-bd60-4b13-a58a-56bee44f8034`,
   link https://claude.ai/artifact/6xN8zfA4fNfVA1LVdsJR1D) dengan ketiga file itu.
   Minta saja ke Claude: "kembalikan Dompet Bryan ke desain lama".
