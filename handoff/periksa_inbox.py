"""Cek bentuk file ide di handoff, tanpa internet dan tanpa token Claude.

Dipakai Gemini sebelum menyatakan selesai, dan Claude di awal /cek-inbox.
Hanya memeriksa BENTUK (bagian lengkap, kutipan ada, hook, kata terlarang).
Apakah kutipan benar-benar ada di halaman sumber tetap dicek Claude.

    python periksa_inbox.py                  # memeriksa inbox/
    python periksa_inbox.py --folder checked # folder lain
Kode keluar 0 = bersih, 1 = ada masalah.
"""
import argparse
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
KATEGORI = {"mitos kendaraan", "mitos P3K/keselamatan", "hal sehari-hari", "produk"}
BAGIAN = ["## Hook", "## Fakta utama", "## Sumber", "## Gambar 3D", "## Produk Shopee", "## Catatan status"]
TERLARANG = ["kita bedah", "kubus", "kuning", "yellow", "cube"]
HOOK_AKHIR = "Rupanya gini."
HOOK_MAKS_KATA = 28  # prompt minta sekitar 20; longgar sedikit supaya tidak cerewet


def bagian(teks, judul):
    """Isi satu bagian '## judul' sampai bagian berikutnya."""
    m = re.search(rf"^{re.escape(judul)}[^\n]*\n(.*?)(?=^## |\Z)", teks, re.S | re.M)
    return m.group(1).strip() if m else ""


def periksa_file(path):
    masalah = []
    teks = path.read_text(encoding="utf-8")
    nama = path.name

    if not re.match(r"\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.md$", nama):
        masalah.append("nama file harus YYYY-MM-DD-topik-singkat.md")

    for b in BAGIAN:
        if b not in teks:
            masalah.append(f"bagian hilang: {b}")

    slug = re.search(r"^Slug:\s*(\S+)", teks, re.M)
    if not slug:
        masalah.append("baris Slug: kosong atau hilang")
    elif not nama.endswith(f"-{slug.group(1)}.md"):
        masalah.append(f"Slug '{slug.group(1)}' tidak cocok dengan nama file")

    kat = re.search(r"^Kategori:\s*(.+)", teks, re.M)
    if not kat or kat.group(1).strip() not in KATEGORI:
        masalah.append("Kategori harus salah satu: " + " | ".join(sorted(KATEGORI)))

    hook = bagian(teks, "## Hook")
    if not hook:
        masalah.append("hook kosong")
    else:
        if not hook.rstrip().endswith(HOOK_AKHIR):
            masalah.append(f'hook harus berakhir dengan "{HOOK_AKHIR}"')
        kata = len(hook.split())
        if kata > HOOK_MAKS_KATA:
            masalah.append(f"hook {kata} kata, targetnya sekitar 20")

    sumber = bagian(teks, "## Sumber")
    blok = re.split(r"^- Fakta:", sumber, flags=re.M)[1:]
    if not blok:
        masalah.append("tidak ada blok '- Fakta:' di Sumber")
    for i, b in enumerate(blok, 1):
        link = re.search(r"^\s*Link:\s*(\S+)", b, re.M)
        kut = re.search(r'^\s*Kutipan:\s*"(.{15,})"\s*$', b, re.M | re.S)
        if not link or not link.group(1).startswith("http"):
            masalah.append(f"fakta {i}: Link harus URL lengkap")
        elif re.fullmatch(r"https?://[^/]+/?", link.group(1)):
            masalah.append(f"fakta {i}: Link cuma beranda situs, harus halaman yang memuat kutipan")
        if not kut:
            masalah.append(f'fakta {i}: Kutipan kosong atau bukan dalam tanda kutip "..."')

    low = teks.lower()
    for kata in TERLARANG:
        # "kuning" dan "cube" hanya dipermasalahkan di bagian visual/hook, bukan nama produk
        area = (hook + "\n" + bagian(teks, "## Gambar 3D")).lower()
        if kata in area:
            masalah.append(f"kata terlarang di hook/gambar 3D: '{kata}'")

    produk = bagian(teks, "## Produk Shopee")
    cocok = re.search(r"^Cocok:\s*(ya|tidak)\b", produk, re.M | re.I)
    if not cocok:
        masalah.append('baris "Cocok: ya | alasan" atau "Cocok: tidak | alasan" hilang')
    elif cocok.group(1).lower() == "ya":
        daftar = re.split(r"^### Produk \d+", produk, flags=re.M)[1:]
        if not daftar:
            masalah.append("Cocok: ya tapi tidak ada '### Produk 1'")
        if len(daftar) > 3:
            masalah.append("maksimal 3 produk")
        for i, p in enumerate(daftar, 1):
            for f in ("Nama", "Harga", "Komisi", "Terjual", "Link biasa", "Sudut film", "Kelemahan"):
                if not re.search(rf"^- {f}[^:\n]*:\s*\S", p, re.M):
                    masalah.append(f"produk {i}: isian '{f}' kosong")
            if "tokopedia" in p.lower() or "lazada" in p.lower():
                masalah.append(f"produk {i}: hanya Shopee Penawaran Produk")
            if not re.search(r"^- Affiliate link:", p, re.M):
                masalah.append(f"produk {i}: baris '- Affiliate link:' hilang (boleh kosong)")

    status = bagian(teks, "## Catatan status")
    if not re.search(r"^- \d{4}-\d{2}-\d{2} Gemini:", status, re.M):
        masalah.append("Catatan status butuh baris '- YYYY-MM-DD Gemini: dibuat'")

    return masalah, (kat.group(1).strip() if kat else ""), bool(cocok and cocok.group(1).lower() == "ya")


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--folder", default="inbox")
    args = ap.parse_args()

    folder = HERE / args.folder
    files = sorted(folder.glob("*.md")) if folder.is_dir() else []
    if not files:
        print(f"{args.folder}/ kosong, tidak ada yang diperiksa.")
        return 0

    total, kendaraan, produk = 0, 0, 0
    semua = {}
    for f in files:
        m, kat, ada_produk = periksa_file(f)
        kendaraan += kat == "mitos kendaraan"
        produk += ada_produk
        if m:
            semua[f.name] = m
            total += len(m)

    # slug ganda dengan folder lain
    lain = {}
    for sub in ("inbox", "checked", "approved", "done", "rejected"):
        for f in (HERE / sub).glob("*.md"):
            lain.setdefault(re.sub(r"^\d{4}-\d{2}-\d{2}-", "", f.stem), []).append(f"{sub}/{f.name}")
    for slug, where in lain.items():
        if len(where) > 1 and any(w.startswith(args.folder + "/") for w in where):
            semua.setdefault(where[0].split("/", 1)[1], []).append("topik sama di: " + ", ".join(where))
            total += 1

    for nama, m in semua.items():
        print(f"\n{nama}")
        for x in m:
            print(f"  - {x}")

    if args.folder == "inbox":
        # target dari stok (checked/ + approved/ yang belum dibuat), aturan Bryan 18 Des 2026
        from stok import hitung
        h = hitung()
        batch = []
        if len(files) != h["perlu_total"]:
            batch.append(f"jumlah ide {len(files)}, stok butuh {h['perlu_total']}")
        if produk != h["perlu_produk"]:
            batch.append(f"{produk} ide berproduk, stok butuh tepat {h['perlu_produk']}")
        if len(files) - produk != h["perlu_tanpa"]:
            batch.append(f"{len(files) - produk} ide tanpa produk, stok butuh tepat {h['perlu_tanpa']}")
        if kendaraan < h["perlu_kendaraan"]:
            batch.append(f"hanya {kendaraan} mitos kendaraan, minimal {h['perlu_kendaraan']}")
        if batch:
            print("\nBatch:")
            for x in batch:
                print(f"  - {x}")
            total += len(batch)

    print(f"\n{len(files)} file diperiksa, {total} masalah." if total else f"\n{len(files)} file diperiksa, bersih.")
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main())
