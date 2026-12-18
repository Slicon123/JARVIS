"""Hitung stok ide yang belum dibuat, dan berapa ide baru yang perlu dicari.

Aturan Bryan (18 Des 2026): stok 10 ide = 5 berproduk + 5 tanpa produk. Lihat dulu
isi stok; riset hanya mengisi jenis yang kurang. Kalau produk sudah 5 atau lebih,
ide baru tanpa produk semua, dan sebaliknya. Mitos kendaraan: minimal 4 di stok.

Stok = file di checked/ dan approved/ yang belum berstatus "chat film dibuka" atau
"film jadi". inbox/ belum dicek Claude, jadi tidak dihitung: kosongkan dulu lewat /cek-inbox.

    python stok.py          # ringkasan
    python stok.py --json   # untuk skrip lain
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
TARGET_PRODUK = 5
TARGET_TANPA = 5
TARGET_KENDARAAN = 4
SUDAH_JALAN = ("chat film dibuka", "film jadi")


def info(path):
    teks = path.read_text(encoding="utf-8")
    produk = re.search(r"^## Produk Shopee[^\n]*\n(.*?)(?=^## |\Z)", teks, re.S | re.M)
    cocok = bool(produk and re.search(r"^Cocok:\s*ya\b", produk.group(1), re.M | re.I))
    kat = re.search(r"^Kategori:\s*(.+)", teks, re.M)
    status = re.search(r"^## Catatan status[^\n]*\n(.*)", teks, re.S | re.M)
    jalan = bool(status and any(s in status.group(1).lower() for s in SUDAH_JALAN))
    return cocok, (kat.group(1).strip() if kat else ""), jalan


def hitung():
    produk = tanpa = kendaraan = 0
    for sub in ("checked", "approved"):
        for f in sorted((HERE / sub).glob("*.md")):
            cocok, kat, jalan = info(f)
            if jalan:
                continue
            produk += cocok
            tanpa += not cocok
            kendaraan += kat == "mitos kendaraan"
    inbox = len(list((HERE / "inbox").glob("*.md")))
    perlu_produk = max(0, TARGET_PRODUK - produk)
    perlu_tanpa = max(0, TARGET_TANPA - tanpa)
    perlu_total = perlu_produk + perlu_tanpa
    return {
        "stok_produk": produk, "stok_tanpa": tanpa, "stok_kendaraan": kendaraan, "inbox": inbox,
        "perlu_produk": perlu_produk, "perlu_tanpa": perlu_tanpa, "perlu_total": perlu_total,
        "perlu_kendaraan": min(perlu_total, max(0, TARGET_KENDARAAN - kendaraan)),
    }


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    h = hitung()
    if "--json" in sys.argv:
        print(json.dumps(h))
        return 0
    print(f"Stok belum dibuat: {h['stok_produk']} berproduk, {h['stok_tanpa']} tanpa produk "
          f"({h['stok_kendaraan']} mitos kendaraan). inbox/: {h['inbox']} file belum dicek.")
    if h["perlu_total"]:
        print(f"Perlu ide baru: {h['perlu_produk']} berproduk, {h['perlu_tanpa']} tanpa produk, "
              f"minimal {h['perlu_kendaraan']} mitos kendaraan di antaranya.")
    else:
        print("Stok sudah penuh: tidak perlu riset.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
