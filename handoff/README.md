# Handoff: Gemini cari, Claude cek, Bryan putuskan

| Folder | Isi |
|---|---|
| `inbox/` | Ide baru dari Gemini |
| `checked/` | Sudah dicek Claude, menunggu "ya" dari Bryan |
| `approved/` | Bryan setuju, siap dibuat filmnya |
| `done/` | Film sudah jadi |
| `rejected/` | Gagal cek, ada alasan di catatan status |

`komentar/` dan `performa/` sama. Kelima folder alur, keduanya, dan `sudah-dibuat.md` tidak ikut ke GitHub (lihat `.gitignore`), karena isinya ide yang belum tayang dan link affiliate.

File lain:
- `TEMPLATE.md`: format satu file ide.
- `GEMINI_RESEARCH.md`: prompt riset untuk Antigravity (mengisi stok sampai 10 ide: 5 berproduk + 5 tanpa produk, hanya jenis yang kurang; utamakan mitos kendaraan).
- `stok.py`: menghitung stok ide yang belum dibuat (`checked/` + `approved/`) dan berapa ide baru yang perlu dicari per jenis. Dipakai `gemini.py riset` dan `periksa_inbox.py`.
- `GEMINI_AFFILIATE.md`: prompt pembuat link affiliate (maksimal 10 produk per jalan).
- `ambil_komentar.py`: mengambil komentar publik YouTube Shorts (kanal sendiri + kitabedah.idn) lewat yt-dlp ke `komentar-mentah/`, tanpa browser dan tanpa login. Wajib dijalankan sebelum tugas `komentar`.
- `GEMINI_KOMENTAR.md`: prompt tambang komentar (Gemini membaca file mentah itu, bukan browser; maks 10 bibit, hasil di `komentar/`). Bibitnya belum ide: `GEMINI_RESEARCH.md` memakainya sebagai titik mulai.
- `GEMINI_PERFORMA.md`: prompt pelacak performa (angka Studio film berumur 1 dan 7 hari ke `performa/data.csv`; angka publik sudah dikerjakan skrip `sosmed-audit`). Butuh browser Antigravity yang sudah login oleh Bryan.
- `aturan/`: aturan kecil yang dibaca per langkah (`browser`, `sumber`, `kanal`, `produk`), supaya Gemini tidak memuat semuanya sekaligus. Prompt `GEMINI_*.md` tinggal langkah dan menunjuk file mana dibaca kapan.
- `global-skill/rupanya-gini/`: skill penunjuk jalan yang disalin ke `~/.gemini/skills/rupanya-gini` dan `~/.gemini/config/skills/rupanya-gini` (yang kedua dibaca T3 Code) (skill global Antigravity, jalan di chat tanpa workspace). Sumbernya di sini; ubah di sini lalu salin ulang ke dua tempat itu.
- `periksa_hasil.py`: cek bentuk keluaran dua tugas itu tanpa internet.
- `GEMINI.md`: aturan tetap yang Antigravity muat sendiri saat folder ini dibuka sebagai workspace.
- `.agents/skills/riset-ide`, `buat-affiliate`, `tambang-komentar` dan `lacak-performa`: empat skill Antigravity yang menunjuk ke prompt masing-masing (satu sumber kebenaran, tidak ada salinan).
- Konteks tentang Bryan untuk Gemini, pribadi dan tidak ikut ke GitHub: profil singkat (~190 kata) ada di `~/.gemini/GEMINI.md`, aturan global Antigravity yang dimuat otomatis di setiap chat (teruji 17 Des 2026); `PROFIL_BRYAN.md` (panjang: jadwal kuliah dan status tugas) dibuka hanya bila perlu. Perbarui kalau jadwal atau tugas berubah (terakhir 17 Des 2026).
- `PELAJARAN.md`: pola kesalahan dari ide yang ditolak; Claude menambahnya setelah `/cek-inbox`, Gemini membacanya sebelum riset. Tidak ikut ke GitHub.
- `gemini.py`: memulai tugas di Antigravity dari terminal lewat server lokalnya (`riset`, `affiliate`, `komentar`, `performa`, `lihat`, `tunggu`). Antigravity harus terbuka. Dipakai oleh perintah Claude `/gemini`, jadi Bryan cukup satu jendela. Percakapannya tidak punya workspace, jadi prompt memakai path lengkap.
- `periksa_inbox.py`: cek bentuk file tanpa internet (`--folder checked` untuk folder lain).
- `buat_daftar.py`: menulis `sudah-dibuat.md`, daftar topik yang tidak boleh diusulkan lagi.

Perintah Claude: `/cek-inbox` lalu `/build-approved`.
