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
- `buat_daftar.py`: menulis `sudah-dibuat.md`, daftar topik yang tidak boleh diusulkan lagi.

Perintah Claude: `/cek-inbox` lalu `/build-approved`.
