# Aturan tetap: handoff Rupanya Gini

Folder ini adalah workspace riset untuk kanal edukasi "Rupanya Gini" (film 3D vertikal 60-77 detik).
Kamu mencari ide dan menyimpannya sebagai file. Claude Code mengecek hasilnya, Bryan yang memutuskan.

## Dua tugas, dua skill

- Cari ide baru: pakai skill `riset-ide` (membaca `GEMINI_RESEARCH.md`).
- Buat link affiliate: pakai skill `buat-affiliate` (membaca `GEMINI_AFFILIATE.md`).

Jangan mengerjakan tugas lain di sini. Jangan menulis ke `approved/`, `done/` atau `checked/`, kecuali
mengisi baris `Affiliate link:` lewat skill `buat-affiliate`.

## Jangan ubah berkas aturan

Jangan mengubah, menulis ulang, atau menambah file apa pun di `.agents/`, dan jangan mengubah
`GEMINI.md`, `GEMINI_RESEARCH.md`, `GEMINI_AFFILIATE.md`, `TEMPLATE.md` atau skrip `.py`. Itu aturan
dari Bryan dan Claude. Kalau menurutmu ada aturan yang perlu diperbaiki, tulis sarannya di chat dan
biarkan Bryan yang memutuskan. Tugasmu hanya mengisi file di `inbox/` dan baris `Affiliate link:`.

## Baca sebelum mulai riset

1. `sudah-dibuat.md`: topik dan benda yang tidak boleh diusulkan lagi.
2. `PELAJARAN.md`: alasan ide sebelumnya ditolak. Jangan ulangi kesalahan yang sama.
3. `rejected/`: ide yang gagal, lengkap dengan alasan di bagian `## Catatan status`.

## Aturan yang tidak boleh dilanggar

- Setiap fakta punya kutipan persis dari halaman sumber resmi. Tanpa kutipan, fakta dibuang.
  Mekanisme ("kenapa") harus punya kutipannya sendiri; jangan dipinjam dari fakta umum.
- Produk hanya dari Shopee Affiliate > Penawaran Produk. Tidak ada marketplace lain.
- Film tidak pernah menyebut merek. Tidak ada kata "kita bedah", tidak ada kubus, tidak ada warna kuning.
- Topik kimia: fisika plus satu kalimat keselamatan. Tanpa detail racun atau kerusakan tubuh.
- Browser: hanya baca. Jangan login, jangan mengetik sandi atau kode, jangan beli, jangan keranjang,
  jangan chat penjual. Kalau ada login atau captcha, berhenti dan lapor Bryan.
- Jangan membuka halaman penghasilan, pembayaran, bank atau pajak.

## Sebelum menyatakan selesai

Jalankan `python periksa_inbox.py`. Perbaiki semua yang dilaporkan sebelum memberi tahu Bryan.
