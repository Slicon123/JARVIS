"""Cek bentuk keluaran tugas komentar dan performa, tanpa internet.

    python periksa_hasil.py                # komentar\\ dan performa\\data.csv
    python periksa_hasil.py --komentar     # hanya file komentar terbaru
    python periksa_hasil.py --performa     # hanya performa\\data.csv

Keluar dengan kode 1 kalau ada masalah. Yang dicek hanya bentuk; isi komentar dicocokkan ke halaman
oleh Claude setelah itu.
"""
import argparse
import csv
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
HEADER = ("tanggal_baca,platform,slug_atau_judul,url,umur,views,suka,komentar,rata_tonton_detik,"
          "tonton_penuh_persen,skip_persen,pengikut_baru,catatan").split(",")
ANGKA = ("views", "suka", "komentar", "rata_tonton_detik", "tonton_penuh_persen", "skip_persen", "pengikut_baru")
KATEGORI = {"mitos kendaraan", "mitos P3K/keselamatan", "hal sehari-hari"}


def cek_komentar():
    masalah = []
    files = sorted((HERE / "komentar").glob("*.md"))
    if not files:
        return ["komentar/: belum ada file"]
    f = files[-1]
    teks = f.read_text(encoding="utf-8")
    mentah = sorted((HERE / "komentar-mentah").glob("*.md"))
    raw = " ".join(mentah[-1].read_text(encoding="utf-8").split()) if mentah else None
    if raw is None:
        masalah.append("komentar-mentah/: kosong, jalankan python ambil_komentar.py")
    biji = re.split(r"(?m)^## (?=\d+\. )", teks)[1:]
    if not biji:
        return [f"{f.name}: tidak ada bagian '## <n>. <topik>'"]
    if len(biji) > 10:
        masalah.append(f"{f.name}: {len(biji)} bibit, maksimal 10")
    for b in biji:
        judul = b.splitlines()[0].strip()
        kat = re.search(r"(?m)^Kategori:\s*(.+)$", b)
        if not kat or kat.group(1).strip() not in KATEGORI:
            masalah.append(f"'{judul}': Kategori harus salah satu dari {sorted(KATEGORI)}")
        if not re.search(r"(?m)^Permintaan:\s*\S", b):
            masalah.append(f"'{judul}': baris Permintaan kosong")
        if not re.search(r"(?m)^Sudah ada di sudah-dibuat\.md:\s*(ya|tidak)\s*$", b):
            masalah.append(f"'{judul}': baris 'Sudah ada di sudah-dibuat.md' harus ya atau tidak")
        film = re.findall(r"(?m)^- Film:\s*(https://www\.youtube\.com/shorts/\S+)", b)
        komen = re.findall(r'(?m)^\s+Komentar:\s*"(.+)"\s*\(\d+ like\)\s*$', b)
        if not film:
            masalah.append(f"'{judul}': tidak ada baris '- Film: <URL Shorts lengkap>'")
        if not komen:
            masalah.append(f"'{judul}': tidak ada baris Komentar dalam tanda kutip dengan '(<n> like)'")
        if raw is not None:
            for u in film:
                if u.rstrip(").,") not in raw:
                    masalah.append(f"'{judul}': URL {u} tidak ada di komentar-mentah")
            for q in komen:
                if " ".join(q.split()) not in raw:
                    masalah.append(f"'{judul}': komentar tidak ada persis di komentar-mentah: \"{q[:60]}\"")
        if len(film) != len(komen):
            masalah.append(f"'{judul}': jumlah Film ({len(film)}) dan Komentar ({len(komen)}) tidak sama")
    for m in re.finditer(r"(?<!\w)@[\w.]{3,}", teks):
        masalah.append(f"{f.name}: ada nama akun '{m.group(0)}', hapus (hanya komentar, tanpa nama)")
    return masalah


def cek_performa():
    f = HERE / "performa" / "data.csv"
    if not f.is_file():
        return ["performa/data.csv: belum ada"]
    masalah = []
    with f.open(encoding="utf-8", newline="") as fh:
        baris = list(csv.reader(fh))
    if not baris or baris[0] != HEADER:
        return ["performa/data.csv: header tidak sama persis dengan yang diminta di GEMINI_PERFORMA.md"]
    ada = set()
    for i, r in enumerate(baris[1:], start=2):
        if len(r) != len(HEADER):
            masalah.append(f"baris {i}: {len(r)} kolom, harus {len(HEADER)}")
            continue
        d = dict(zip(HEADER, r))
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", d["tanggal_baca"]):
            masalah.append(f"baris {i}: tanggal_baca bukan YYYY-MM-DD")
        if d["platform"] not in ("youtube", "tiktok", "instagram"):
            masalah.append(f"baris {i}: platform '{d['platform']}' bukan youtube/tiktok/instagram")
        if d["umur"] not in ("1h", "7h"):
            masalah.append(f"baris {i}: umur harus 1h atau 7h")
        if not d["url"].startswith("https://"):
            masalah.append(f"baris {i}: url bukan link lengkap")
        for k in ANGKA:
            if d[k] and not re.fullmatch(r"\d+(\.\d+)?", d[k]):
                masalah.append(f"baris {i}: {k}='{d[k]}' bukan angka polos (tanpa titik ribuan, rb, K, %)")
        if not d["views"]:
            masalah.append(f"baris {i}: views kosong; kalau tidak terlihat, jangan buat barisnya")
        kunci = (d["platform"], d["url"], d["umur"])
        if kunci in ada:
            masalah.append(f"baris {i}: ganda untuk {kunci}")
        ada.add(kunci)
    return masalah


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--komentar", action="store_true")
    ap.add_argument("--performa", action="store_true")
    a = ap.parse_args()
    semua = not (a.komentar or a.performa)
    masalah = []
    # Tanpa pilihan, hasil yang memang belum pernah dibuat tidak dihitung sebagai masalah.
    ada = lambda m: not (semua and m.endswith(("belum ada file", "belum ada")))
    if semua or a.komentar:
        masalah += [m for m in cek_komentar() if ada(m)]
    if semua or a.performa:
        masalah += [m for m in cek_performa() if ada(m)]
    if masalah:
        print("\n".join(f"- {m}" for m in masalah))
        return 1
    print("Tidak ada masalah bentuk.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
