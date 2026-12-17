# Handoff: Gemini cari, Claude cek, Bryan putuskan

| Folder | Isi |
|---|---|
| `inbox/` | Ide baru dari Gemini |
| `checked/` | Sudah dicek Claude, menunggu "ya" dari Bryan |
| `approved/` | Bryan setuju, siap dibuat filmnya |
| `done/` | Film sudah jadi |
| `rejected/` | Gagal cek, ada alasan di catatan status |

Kelima folder itu dan `sudah-dibuat.md` tidak ikut ke GitHub (lihat `.gitignore`), karena isinya ide yang belum tayang dan link affiliate.

File lain:
- `TEMPLATE.md`: format satu file ide.
- `GEMINI_RESEARCH.md`: prompt riset untuk Antigravity (10 ide, minimal 5 berproduk, utamakan mitos kendaraan).
- `GEMINI_AFFILIATE.md`: prompt pembuat link affiliate (maksimal 10 produk per jalan).
- `GEMINI.md`: aturan tetap yang Antigravity muat sendiri saat folder ini dibuka sebagai workspace.
- `.agents/skills/riset-ide` dan `.agents/skills/buat-affiliate`: dua skill Antigravity yang menunjuk ke dua prompt di atas (satu sumber kebenaran, tidak ada salinan).
- `PELAJARAN.md`: pola kesalahan dari ide yang ditolak; Claude menambahnya setelah `/cek-inbox`, Gemini membacanya sebelum riset. Tidak ikut ke GitHub.
- `gemini.py`: memulai tugas di Antigravity dari terminal lewat server lokalnya (`riset`, `affiliate`, `lihat`, `tunggu`). Antigravity harus terbuka. Dipakai oleh perintah Claude `/gemini`, jadi Bryan cukup satu jendela. Percakapannya tidak punya workspace, jadi prompt memakai path lengkap.
- `periksa_inbox.py`: cek bentuk file tanpa internet (`--folder checked` untuk folder lain).
- `buat_daftar.py`: menulis `sudah-dibuat.md`, daftar topik yang tidak boleh diusulkan lagi.

Perintah Claude: `/cek-inbox` lalu `/build-approved`.
