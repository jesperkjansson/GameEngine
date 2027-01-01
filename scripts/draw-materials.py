"""Draws the materials of the table: wood, paper, cards, tiles and buttons.

    python3 scripts/draw-materials.py packages/styles/materials/table

Every picture is made of whole pixels from one palette, by day and by night.
Frames are drawn to be cut in nine: the corners stay, the sides and the middle repeat.
Needs numpy, pillow and scipy. The pictures are kept in the repository, so nobody needs this to build.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
PALETTE = np.array([rgb(c) for c in """#0b0807 #140d0b #1e1410 #2a1b14 #38241a #482e20 #5a3a27 #6e4830 #84583a #9b6b46 #b38257 #c99a6b
#faf1dc #f3e4c4 #e8d5ae #dcc496 #c9ad7c #ab8d60 #8a6f4a #6a5337 #4c3a27 #33261a
#3a0f10 #5c1717 #86211d #ad3127 #cf4b33 #e77350
#4a3208 #7a5410 #a97a1b #d3a232 #efc95a #fbe89a
#0a1020 #101a33 #1a2a4c #27406b #3a5d8c #5682ae
#10201a #1a342a #28503c #3c6e4e #5d9265
#201a26 #332a3c #4b3f55""".split()])
DITHER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47
WEIGHT = np.array([.55, .8, .45])

def noise(h, w, sy, sx, seed):
    """Grain that meets itself at every edge."""
    n = gaussian_filter(np.random.default_rng(seed).standard_normal((h, w)), (sy, sx), mode="wrap")
    return n / n.std()

def grain(size, cut, sy, sx, seed):
    """Grain whose middle, inside the cut, meets itself, and whose sides do along their length."""
    n = size - cut * 2; i = (np.arange(size) - cut) % n
    return noise(n, n, sy, sx, seed)[np.ix_(i, i)][..., None]

def to_palette(im, strength=15):
    h, w = im.shape[:2]
    near = np.clip(im + np.tile(DITHER, (h // 4 + 1, w // 4 + 1))[:h, :w, None] * strength, 0, 250)
    far = ((near[:, :, None] - PALETTE) * WEIGHT) ** 2
    # Pale yellow is for gold, not for paper.
    return PALETTE[(far.sum(3) + np.isin(np.arange(len(PALETTE)), (32, 33)) * 260).argmin(2)]

class Drawn:
    def __init__(self, h, w): self.im, self.on = np.zeros((h, w, 3)), np.ones((h, w), bool)
    def box(self, x0, y0, x1, y1):
        m = np.zeros_like(self.on); m[y0:y1, x0:x1] = True; return m
    def nip(self, m, n=1):
        """Takes the corners off, in steps."""
        ys, xs = np.where(m); t, b, l, r = ys.min(), ys.max(), xs.min(), xs.max()
        for a in range(n):
            for y in (t + a, b - a): m[y, l:l + n - a] = m[y, r - (n - a) + 1:r + 1] = False
        return m
    def bevel(self, m, light=.25, dark=.35):
        top = m & ~np.roll(m, 1, 0) | m & ~np.roll(m, 1, 1); low = m & ~np.roll(m, -1, 0) | m & ~np.roll(m, -1, 1)
        self.im[top] = self.im[top] * (1 + light) + 12 * light; self.im[low] *= 1 - dark

def planks(h=172, w=256, high=43):
    d, y = Drawn(h, w), np.arange(h)
    g = noise(h, w, 1.1, 40, 1) * .55 + noise(h, w, .6, 16, 2) * .3 + noise(h, w, 7, 60, 3) * .4
    for k, tone in enumerate((0, .35, -.4, .2)): g[y // high == k] += tone
    d.im = rgb("#4b3020") * (1 + .17 * g[..., None])
    d.im[y % high == 0] *= .38; d.im[y % high == 1] *= 1.28; d.im[y % high == high - 1] *= .72
    for k in range(h // high):
        x = (k * 97 + 40) % w; d.im[k * high:(k + 1) * high, x] *= .42; d.im[k * high:(k + 1) * high, x + 1] *= 1.2
    return d

def paper(size=112, cut=16, colour="#eedcb6", seed=9, torn=True, edge=None, dark=.42):
    d = Drawn(size, size); r = np.random.default_rng(seed); last = size - 1
    d.im[:] = rgb(colour); d.im *= 1 + .014 * grain(size, cut, 5, 7, seed)
    if torn:
        # Not near the corners or where the sides begin again.
        for i in range(2, last - 1):
            for at in ((0, i), (last, i), (i, 0), (i, last)):
                if r.random() < .13: d.on[at] = False
    near = np.minimum(np.arange(size), np.arange(size)[::-1]).astype(float)
    far = np.minimum.outer(near, near); shade = np.clip(1 - far / (cut - 1), 0, 1) ** 1.6 * (1 + .22 * grain(size, cut, 3, 3, seed + 1)[..., 0])
    d.im *= 1 - dark * np.clip(shade, 0, 1)[..., None] * np.array([.8, 1, 1.35])
    for c in ((0, 0), (0, last), (last, 0), (last, last)): d.on[c] = False
    if edge:
        rim = d.box(0, 0, size, size) & ~d.box(2, 2, size - 2, size - 2); d.on |= rim; d.im[rim] = rgb(edge); d.nip(d.on, 1); d.bevel(rim & d.on, .5, .3)
    return d

def tile(colour, size=36, cut=6, line=None, rough=.1, seed=4):
    d = Drawn(size, size); d.im[:] = rgb(colour); d.im *= 1 + rough * grain(size, cut, 1.2, 1.2, seed)
    d.nip(d.on, 2); d.bevel(d.on, .45, .45)
    if line:
        rim = d.box(2, 2, size - 2, size - 2) & ~d.box(3, 3, size - 3, size - 3); d.im[rim] = rgb(line)
    return d

def shade(corner=150, steps=12, most=.6):
    """The dark at the edges of the table: black in steps, with the steps worked into each other."""
    size = corner * 2 + 4; near = np.minimum(np.arange(size), np.arange(size)[::-1]).astype(float)
    side = np.clip(1 - near / corner, 0, 1); a = np.minimum(1, np.hypot(side[:, None], side[None])) ** 2.2
    return np.floor(a * steps + np.tile(DITHER + .47, (size // 4 + 1,) * 2)[:size, :size]).clip(0, steps) / steps * most

LAMP = "#45342a"
PIECES = {  # by day, by night
    "wood": (planks, None),
    "paper": (paper, lambda: paper(colour=LAMP, dark=.55)),
    "card": (lambda: paper(72, 10, seed=21, dark=.34), lambda: paper(72, 10, LAMP, 21, dark=.5)),
    "card-on": (lambda: paper(72, 10, seed=21, edge="#d3a232", dark=.34), lambda: paper(72, 10, LAMP, 21, edge="#a97a1b", dark=.5)),
    "tile": (lambda: tile("#482e20", line="#6e4830"), lambda: tile("#201510", line="#4c3a27")),
    "tile-on": (lambda: tile("#86211d", line="#efc95a"), lambda: tile("#5c1717", line="#a97a1b")),
    "button": (lambda: tile("#5a3a27", 24, 4, rough=.05), None),
    "button-main": (lambda: tile("#86211d", 24, 4, rough=.05), lambda: tile("#86211d", 24, 4, rough=.05)),
}

def save(path, pixels, on=None):
    rgba = np.dstack([pixels, np.full(pixels.shape[:2], 255) if on is None else on * 255]).astype("uint8")
    Image.fromarray(rgba).quantize(64, dither=Image.Dither.NONE).save(path, optimize=True)

if __name__ == "__main__":
    out = Path(sys.argv[1])
    for night, when in enumerate(("day", "night")):
        (out / when).mkdir(parents=True, exist_ok=True)
        for name, draw in PIECES.items():
            d = (draw[night] or draw[0])(); dim = night and name == "wood"
            save(out / when / f"{name}.png", to_palette(d.im * (np.array([.5, .5, .58]) if dim else 1), 15 if d.im.mean() > 100 else 9), d.on)
    Image.fromarray(np.dstack([np.zeros((304, 304, 3)), shade() * 255]).astype("uint8")).quantize(16).save(out / "shade.png", optimize=True)
