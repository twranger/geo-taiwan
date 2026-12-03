"""Base map for tuntian.html: shaded relief of the southwest plain (Chiayi to Kaohsiung).

Reads the 1 arc-second tiles in data/sealevel/hr (made by build_tiles.py; R = elevation code, B = hillshade),
crops lon 120.02-120.78, lat 22.52-23.42, shrinks 3x (about 90 m per pixel) and writes
assets/tuntian/sw-relief.webp. Run again from the project root if the tiles change.
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..")
HR = os.path.join(ROOT, "data", "sealevel", "hr")
OUT = os.path.join(ROOT, "assets", "tuntian", "sw-relief.webp")
LON0, LAT1, PER, TS = 119.3, 25.4, 3600, 512
BOX = (120.02, 120.78, 22.52, 23.42)  # lon0, lon1, lat0, lat1
STEP = 3

x0 = round((BOX[0] - LON0) * PER); x1 = round((BOX[1] - LON0) * PER)
y0 = round((LAT1 - BOX[3]) * PER); y1 = round((LAT1 - BOX[2]) * PER)
W, H = x1 - x0, y1 - y0
rgb = np.zeros((H, W, 3), np.uint8)
for ty in range(y0 // TS, (y1 - 1) // TS + 1):
    for tx in range(x0 // TS, (x1 - 1) // TS + 1):
        p = os.path.join(HR, f"{tx}_{ty}.png")
        if not os.path.exists(p):
            continue
        t = np.asarray(Image.open(p).convert("RGB"))
        gx0, gy0 = tx * TS, ty * TS
        sx0, sy0 = max(x0, gx0), max(y0, gy0)
        sx1, sy1 = min(x1, gx0 + TS), min(y1, gy0 + TS)
        rgb[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = t[sy0 - gy0:sy1 - gy0, sx0 - gx0:sx1 - gx0]

code = rgb[::STEP, ::STEP, 0].astype(np.float32)
shade = rgb[::STEP, ::STEP, 2].astype(np.float32) / 255
elev = np.where(code <= 201, (code - 1) / 2, 100 + (code - 201) * 75)
land = code > 0
# paper-map colours: low plain pale green, hills warm grey; sea light blue-grey
t = np.clip(elev / 600, 0, 1)[..., None]
low = np.array([222, 232, 214]); high = np.array([200, 190, 170])
base = low * (1 - t) + high * t
lit = base * (0.72 + 0.4 * shade[..., None])
sea = np.array([205, 222, 230])
out = np.where(land[..., None], lit, sea)
img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")
img.save(OUT, "WEBP", quality=72, method=6)
print(OUT, img.size, os.path.getsize(OUT), "bytes")
