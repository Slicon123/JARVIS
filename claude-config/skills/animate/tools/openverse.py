"""Find and fetch a free music track from Openverse for a piece's optional music slot.

  python openverse.py search "<keywords>" [--n 10] [--min 60] [--max 240] [--vocal]
  python openverse.py get <id> <piece-dir>

`search` lists candidates: id, licence, length, title, artist, genres. Only licences that
allow commercial use without ShareAlike or NoDerivatives are asked for (by, cc0, pdm), and
a track must be tagged instrumental unless --vocal is given.
`get` saves <piece-dir>/audio/track.mp3 and <piece-dir>/audio/credit.txt (the line to paste
into the video description; CC BY requires it, CC0 / public domain do not).

Stdlib only. No API key: anonymous limits are 20 requests/min and 200/day, printed after each call.
"""
import argparse, html, json, os, sys, urllib.parse, urllib.request

API = "https://api.openverse.org/v1/audio/"
UA = "animate-openverse-tool"
LICENSES = "by,cc0,pdm"


sys.stdout.reconfigure(encoding="utf-8")


def call(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            left = r.headers.get("x-ratelimit-available-anon_sustained")
            return r.read(), left
    except urllib.error.HTTPError as e:
        sys.exit(f"Openverse answered {e.code} {e.reason}" + (" (rate limit; wait a minute)" if e.code == 429 else ""))


def clean(s):
    return html.unescape(s or "")


def search(a):
    q = {"q": a.q, "category": "music", "license": LICENSES, "license_type": "commercial",
         "page_size": 20}  # anonymous maximum; 401 above it
    body, left = call(API + "?" + urllib.parse.urlencode(q))
    rows = []
    for r in json.loads(body)["results"]:
        tags = [t["name"] for t in r.get("tags") or []]
        sec = round((r.get("duration") or 0) / 1000)
        if not a.vocal and "instrumental" not in tags:
            continue
        if sec < a.min or sec > a.max:
            continue
        rows.append((r, sec))
    for r, sec in rows[: a.n]:
        print(f'{r["id"]}  {r["license"]:<4} {sec:>4}s  {clean(r["title"])[:38]:<38} {clean(r["creator"])[:22]:<22} {",".join(r.get("genres") or [])}')
    print(f"{min(len(rows), a.n)} of {len(rows)} matches shown; {left} anonymous requests left today", file=sys.stderr)


def get(a):
    body, left = call(API + urllib.parse.quote(a.id) + "/")
    r = json.loads(body)
    if r["license"] not in LICENSES.split(","):
        sys.exit(f'refused: licence is {r["license"]}, only {LICENSES} are allowed')
    data, _ = call(r["url"])
    if len(data) < 100_000 or not (data[:3] == b"ID3" or (data[0] == 0xFF and data[1] & 0xE0 == 0xE0)):
        sys.exit(f"not an mp3 ({len(data)} bytes); nothing saved")
    out = os.path.join(a.piece, "audio")
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "track.mp3"), "wb") as f:
        f.write(data)
    credit = clean(r["attribution"]) if r["license"] == "by" else f'"{clean(r["title"])}" by {clean(r["creator"])} ({r["license"].upper()})'
    with open(os.path.join(out, "credit.txt"), "w", encoding="utf-8") as f:
        f.write(f'Music: {credit} {r["foreign_landing_url"]}\n')
    print(f'saved {out}\\track.mp3 ({len(data)//1024} KB, {round((r["duration"] or 0)/1000)} s) and credit.txt; {left} requests left today', file=sys.stderr)
    print(open(os.path.join(out, "credit.txt"), encoding="utf-8").read().strip())


p = argparse.ArgumentParser()
s = p.add_subparsers(dest="cmd", required=True)
x = s.add_parser("search"); x.add_argument("q"); x.add_argument("--n", type=int, default=10)
x.add_argument("--min", type=int, default=0); x.add_argument("--max", type=int, default=100000)
x.add_argument("--vocal", action="store_true")
y = s.add_parser("get"); y.add_argument("id"); y.add_argument("piece")
a = p.parse_args()
{"search": search, "get": get}[a.cmd](a)
