"""Extract the brand line art from brand/line-art.pdf into src/features/line-art/artwork.json.

The PDF is the design source of truth. Two of its figures are used:

- The ribbon (bottom right): its exact filled outlines, plus a "pen" path. The ribbon's lines
  merge where they cross, so they cannot be drawn one by one; instead the pen path runs along the
  middle of the band, one loop per lobe, with the band's half-width at each point. The renderer
  reveals the exact outlines along this path, as if the band were being drawn.
- The contours (centre): 22 rings. Each ring is a pair of outlines a hair apart, so it is stored
  as a single line with its thickness and length, ready to be drawn as a stroke.

Run from apps/web:
    pip install pymupdf numpy pillow scipy scikit-image
    python3 scripts/brand/extract-line-art.py
"""
import gzip
import json
import math
import warnings

import numpy as np
import pymupdf
from PIL import Image, ImageChops, ImageDraw
from scipy.ndimage import distance_transform_edt, uniform_filter1d
from skimage.measure import find_contours, label, regionprops
from skimage.morphology import closing, dilation, disk, remove_small_holes, skeletonize

warnings.filterwarnings("ignore")

SOURCE = "brand/line-art.pdf"
OUTPUT = "src/features/line-art/artwork.json"
RIBBON, CONTOURS = 2, range(3, 25)  # drawing indices in the PDF

page = pymupdf.open(SOURCE)[0]
drawings = page.get_drawings()


def fmt(v):
    s = f"{v:.1f}".rstrip("0").rstrip(".")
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
    return out


def subpaths(items):
    groups, last = [], None
    for item in items:
        start = item[1]
        if last is None or abs(start.x - last.x) > 0.05 or abs(start.y - last.y) > 0.05:
            groups.append([])
        groups[-1].append(item)
        last = item[-1]
    return groups


def path_data(items, cx, cy):
    """Relative SVG commands with the origin at (cx, cy)."""
    parts, cur = [], None
    q = lambda p: (round(p.x - cx, 1), round(p.y - cy, 1))
    for item in items:
        pts = [item[1], item[-1]] if item[0] == "l" else list(item[1:5])
        p0 = q(pts[0])
        if cur is None or abs(p0[0] - cur[0]) > 0.05 or abs(p0[1] - cur[1]) > 0.05:
            parts.append(("M" if cur is None else "m") + join(p0 if cur is None else (p0[0] - cur[0], p0[1] - cur[1])))
            cur = p0
        rest = [q(p) for p in pts[1:]]
        cmd = "l" if item[0] == "l" else "c"
        parts.append(cmd + join([v for p in rest for v in (p[0] - cur[0], p[1] - cur[1])]))
        cur = rest[-1]
    out, last = [], None
    for p in parts:
        cmd, body = p[0], p[1:]
        out.append((("" if body.startswith("-") else " ") + body) if cmd == last and cmd in "lc" else p)
        last = cmd
    return "".join(out)


def sample(items, steps=12):
    """Points along a subpath, for measuring length and area."""
    pts = []
    for item in items:
        if item[0] == "l":
            pts += [(item[1].x, item[1].y), (item[2].x, item[2].y)]
        else:
            p0, p1, p2, p3 = item[1:5]
            for i in range(steps + 1):
                t = i / steps
                a, b, c, d = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t**3
                pts.append((a * p0.x + b * p1.x + c * p2.x + d * p3.x, a * p0.y + b * p1.y + c * p2.y + d * p3.y))
    return np.array(pts)


def length(pts):
    return float(np.sum(np.hypot(*np.diff(pts, axis=0).T)))


def area(pts):
    x, y = pts[:, 0], pts[:, 1]
    return abs(0.5 * float(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y)))


# Contours: one stroke per ring.
rings = []
for index in CONTOURS:
    d = drawings[index]
    a, b = sorted(subpaths(d["items"]), key=lambda s: -area(sample(s)))[:2]
    outer, inner = sample(a), sample(b)
    perimeter = (length(outer) + length(inner)) / 2
    thickness = (area(outer) - area(inner)) / perimeter
    r = d["rect"]
    cx, cy = (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2
    rings.append({
        "center": [round(cx, 1), round(cy, 1)],
        "size": [round(r.width, 1), round(r.height, 1)],
        # The middle of the ring is half a thickness inside the outer edge; the outer edge drawn
        # with the full thickness is indistinguishable at these sizes.
        "path": path_data(a, cx, cy),
        "width": round(thickness, 2),
        "length": round(length(outer), 1),
    })

# Ribbon: exact outlines plus the pen path along the middle of the band.
ribbon = drawings[RIBBON]
rect = ribbon["rect"]
rcx, rcy = (rect.x0 + rect.x1) / 2, (rect.y0 + rect.y1) / 2
SCALE, MARGIN = 1.5, 30
# Rasterise the ribbon alone (other figures overlap its box on the page), filling its outlines
# with the even-odd rule.
origin = (rect.x0 - MARGIN, rect.y0 - MARGIN)
size = (int((rect.width + 2 * MARGIN) * SCALE), int((rect.height + 2 * MARGIN) * SCALE))
canvas = Image.new("1", size, 0)
for sub in subpaths(ribbon["items"]):
    pts = sample(sub)
    mask = Image.new("1", size, 0)
    ImageDraw.Draw(mask).polygon(
        [((x - origin[0]) * SCALE, (y - origin[1]) * SCALE) for x, y in pts], fill=1
    )
    canvas = ImageChops.logical_xor(canvas, mask)
image = np.array(canvas, dtype=bool)

band = remove_small_holes(closing(image, disk(14)), 3000)  # merge the lines into one band
skeleton = skeletonize(band)
half_width = distance_transform_edt(band)
faces = label(~dilation(skeleton, disk(1)), connectivity=1)
background = label(~band, connectivity=1)
holes = [r for r in regionprops(background) if r.label != background[0, 0]]
middle = np.mean([h.centroid for h in holes], axis=0)

loops = []
for hole in holes:
    row, col = map(int, hole.centroid)
    contour = max(find_contours((faces == faces[row, col]).astype(float), 0.5), key=len)
    dist = np.r_[0, np.cumsum(np.hypot(*np.diff(contour, axis=0).T))]
    t = np.arange(0, dist[-1], 4.0)
    pts = np.c_[np.interp(t, dist, contour[:, 0]), np.interp(t, dist, contour[:, 1])]
    pts = np.c_[uniform_filter1d(pts[:, 0], 9, mode="wrap"), uniform_filter1d(pts[:, 1], 9, mode="wrap")]
    rows, cols = pts[:, 0], pts[:, 1]
    if np.sum(cols * np.roll(rows, -1) - np.roll(cols, -1) * rows) < 0:
        pts = pts[::-1]  # clockwise on screen
    start = int(np.argmin(np.hypot(pts[:, 0] - middle[0], pts[:, 1] - middle[1])))
    pts = np.roll(pts, -start, axis=0)  # the pen starts in the middle of the knot
    radius = uniform_filter1d(np.array([half_width[int(round(r)), int(round(c))] for r, c in pts]), 15, mode="wrap")
    angle = math.atan2(hole.centroid[0] - middle[0], hole.centroid[1] - middle[1])
    to_units = lambda r, c: (c / SCALE + origin[0] - rcx, r / SCALE + origin[1] - rcy)
    points = []
    for (r, c), rad in zip(pts, radius):
        x, y = to_units(r, c)
        points.append([round(x, 1), round(y, 1), round(rad / SCALE + 2.5, 1)])
    loops.append(((angle + math.pi / 2) % (2 * math.pi), points))
loops.sort(key=lambda item: item[0])  # top lobe first, then clockwise

artwork = {
    "ribbon": {
        "center": [round(rcx, 1), round(rcy, 1)],
        "size": [round(rect.width, 1), round(rect.height, 1)],
        "paths": [path_data(ribbon["items"], rcx, rcy)],
        "pen": [points for _, points in loops],
    },
    "contours": rings,
}
raw = json.dumps(artwork, separators=(",", ":"))
open(OUTPUT, "w").write(raw + "\n")
print(f"{OUTPUT}: {len(raw) / 1024:.0f} KB, {len(gzip.compress(raw.encode())) / 1024:.0f} KB gzipped")
