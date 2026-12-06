"""Extract the brand line art from brand/line-art.pdf into src/features/line-art/artwork.json.

The PDF is the design source of truth. Each figure keeps its exact outlines; paths are stored as
relative SVG commands centred on the figure, so the renderer can move and rotate them.

Run from apps/web:  pip install pymupdf && python3 scripts/brand/extract-line-art.py
"""
import json, gzip, warnings
warnings.filterwarnings("ignore")
import pymupdf

page = pymupdf.open("brand/line-art.pdf")[0]
drawings = page.get_drawings()

PREC = 1  # decimals; lines are ~1.5 artboard units thick, so 0.1 keeps them faithful


def q(v):
    return round(v, PREC)


def fmt(v):
    s = f"{v:.{PREC}f}".rstrip("0").rstrip(".")
    if s.startswith("0."):
        s = s[1:]
    elif s.startswith("-0."):
        s = "-" + s[2:]
    return "0" if s in ("", "-0", "-") else s


def join(nums):
    out = ""
    for n in nums:
        s = fmt(n)
        if out and not s.startswith("-"):
            out += " "
        out += s
    return out.replace(" -", "-")


def path_data(d, cx, cy):
    """Relative SVG commands, origin at (cx, cy)."""
    parts = []
    cur = None  # current point (quantised)
    start = None
    for item in d["items"]:
        kind = item[0]
        pts = [item[1], item[-1]] if kind == "l" else list(item[1:5])
        p0 = (q(pts[0].x - cx), q(pts[0].y - cy))
        if cur is None or abs(p0[0] - cur[0]) > 0.05 or abs(p0[1] - cur[1]) > 0.05:
            if cur is None:
                parts.append("M" + join(p0))
            else:
                parts.append("m" + join((p0[0] - cur[0], p0[1] - cur[1])))
            cur = p0
            start = p0
        if kind == "l":
            p1 = (q(pts[1].x - cx), q(pts[1].y - cy))
            parts.append("l" + join((p1[0] - cur[0], p1[1] - cur[1])))
            cur = p1
        else:
            c = [(q(p.x - cx), q(p.y - cy)) for p in pts[1:]]
            parts.append("c" + join([v for pt in c for v in (pt[0] - cur[0], pt[1] - cur[1])]))
            cur = c[-1]
    # Merge consecutive same commands to save bytes.
    out, last = [], None
    for p in parts:
        cmd, body = p[0], p[1:]
        if cmd == last and cmd in "lc":
            out.append(("" if body.startswith("-") else " ") + body)
        else:
            out.append(p)
        last = cmd
    return "".join(out)


def bbox(ids):
    r = drawings[ids[0]]["rect"]
    for i in ids[1:]:
        r = r | drawings[i]["rect"]
    return r


figures = {}
groups = {
    "spiral": [1],
    "spiralCore": [25],
    "ribbon": [2],
}
for name, ids in groups.items():
    r = bbox(ids)
    cx, cy = (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2
    figures[name] = {
        "center": [round(cx, 1), round(cy, 1)],
        "size": [round(r.width, 1), round(r.height, 1)],
        "paths": [path_data(drawings[i], cx, cy) for i in ids],
    }

# Contours: one path per ring, each centred on its own box so it can move independently.
rings = []
for i in range(3, 25):
    r = drawings[i]["rect"]
    cx, cy = (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2
    rings.append({
        "center": [round(cx, 1), round(cy, 1)],
        "size": [round(r.width, 1), round(r.height, 1)],
        "path": path_data(drawings[i], cx, cy),
    })
figures["contours"] = rings

raw = json.dumps(figures, separators=(",", ":"))
open("src/features/line-art/artwork.json", "w").write(raw + "\n")
print(f"artwork.json: {len(raw) / 1024:.0f} KB, {len(gzip.compress(raw.encode())) / 1024:.0f} KB gzipped")
