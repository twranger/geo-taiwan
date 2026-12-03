"""Make the Tainan relief picture for villages-1650.html from data/sealevel/tn.png.

tn.png (FABDEM / Copernicus GLO-30, see data/sealevel/tn.json) stores elevation:
0 = ocean, 1-201 = (c-1)/2 m, 202-255 = 100+(c-201)*75 m.
Run: python3 scripts/villages_relief.py   (needs Pillow + numpy)
Writes assets/villages/tainan-relief.webp and prints the crop for villages.js.
"""
import json, numpy as np
from PIL import Image
meta = json.load(open('data/sealevel/tn.json'))
c = np.asarray(Image.open('data/sealevel/tn.png')).astype(float)
LON0, LON1, LAT0, LAT1 = 120.05, 120.55, 22.95, 23.40   # crop shown on the page
cell = meta['cell_deg']
x0 = round((LON0 - meta['lon0']) / cell); x1 = round((LON1 - meta['lon0']) / cell)
y0 = round((meta['lat1'] - LAT1) / cell); y1 = round((meta['lat1'] - LAT0) / cell)
c = c[y0:y1, x0:x1]
sea = c == 0
h = np.where(c <= 201, (c - 1) / 2, 100 + (c - 201) * 75); h[sea] = 0
# hillshade (light from north-west)
gy, gx = np.gradient(h, 90.0)
slope = np.arctan(np.hypot(gx, gy) * 1.6); aspect = np.arctan2(-gx, gy)
az, alt = np.radians(315), np.radians(45)
shade = np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect)
shade = np.clip(shade, 0, 1)
# tint: low plain pale green -> hills warm grey-brown
t = np.clip(h / 400, 0, 1)[..., None]
low = np.array([0xd9, 0xe3, 0xc4]); high = np.array([0xc2, 0xb2, 0x93])
rgb = low * (1 - t) + high * t
rgb = rgb * (0.78 + 0.32 * shade[..., None])
rgb[sea] = [0xcf, 0xe4, 0xe7]
img = Image.fromarray(np.clip(rgb, 0, 255).astype('uint8'))
img = img.resize((img.width * 2, img.height * 2), Image.LANCZOS)
img.save('assets/villages/tainan-relief.webp', quality=82, method=6)
print('crop', LON0, LON1, LAT0, LAT1, 'px', img.size)
