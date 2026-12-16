"""Write handoff/sudah-dibuat.md: topics Gemini must not suggest again.

Sources: the sekitar idea log, the project's src/pieces folders, ideas already in the
handoff folders, and Kitabedah's Shorts titles (via yt-dlp; skipped with a note if it fails).
Run: python handoff/buat_daftar.py
"""
import datetime
import pathlib
import re
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
PROJECT = pathlib.Path(r"C:\Bryan De Great\Animasi\sekitar")
LOG = PROJECT / "ide" / "log.md"
PIECES = PROJECT / "src" / "pieces"
OUT = HERE / "sudah-dibuat.md"


def log_rows():
    rows = []
    if not LOG.exists():
        return rows
    for line in LOG.read_text(encoding="utf-8").splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 6 or cells[0] in ("tanggal", "---") or set(cells[0]) <= {"-"}:
            continue
        status = cells[5].split(" ")[0]
        if status in ("dibuat", "dipilih", "saran", "ditolak", "ditunda"):
            rows.append((status, cells[2], cells[3]))
    return rows


def handoff_titles():
    titles = []
    for folder in ("inbox", "checked", "approved", "done", "rejected"):
        for f in sorted((HERE / folder).glob("*.md")):
            first = f.read_text(encoding="utf-8").splitlines()[:1]
            title = first[0].lstrip("# ").strip() if first else f.stem
            titles.append(f"{title} ({folder})")
    return titles


def kitabedah():
    try:
        r = subprocess.run(
            [sys.executable, "-m", "yt_dlp", "--flat-playlist", "--print", "title",
             "--no-warnings", "https://www.youtube.com/@Kitabedah/shorts"],
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=120,
            env={**__import__("os").environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"})
        lines = [l.strip() for l in r.stdout.splitlines() if l.strip()]
        return lines, None if lines else (r.stderr.strip()[-200:] or "kosong")
    except Exception as e:  # noqa: BLE001
        return [], str(e)


def main():
    rows = log_rows()
    pieces = sorted(p.name for p in PIECES.iterdir() if p.is_dir()) if PIECES.exists() else []
    kb, kb_err = kitabedah()
    out = [f"# Sudah dibuat atau sudah direncanakan (diperbarui {datetime.date.today()})", "",
           "Jangan sarankan topik atau benda yang ada di daftar ini.", ""]
    out += ["## Film dan ide di log sekitar", ""]
    out += [f"- {t} [{s}]" for s, _, t in rows]
    out += ["", "## Folder film (slug)", "", ", ".join(pieces) or "-"]
    out += ["", "## Ide di folder handoff", ""]
    out += [f"- {t}" for t in handoff_titles()] or ["-"]
    out += ["", "## Judul channel Kitabedah (jangan ditiru)", ""]
    out += [f"- {t}" for t in kb] if kb else [f"- (gagal dibaca: {kb_err})"]
    OUT.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"{OUT}: {len(rows)} log rows, {len(pieces)} pieces, {len(kb)} Kitabedah titles"
          + (f", Kitabedah error: {kb_err}" if kb_err else ""))


if __name__ == "__main__":
    main()
