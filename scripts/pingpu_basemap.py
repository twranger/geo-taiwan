"""pingpu.html 的底圖：臺灣本島地形淡陰影＋今天的鄉鎮界與縣市界。
輸入：data/sealevel/tw.png（高程碼）、tw_dist.png（鄉鎮編號 R*256+G）、names.json。
輸出：assets/pingpu/tw-base.webp；鄉鎮中心點寫到 /tmp/towns-all.json，給 pingpu_data.py 用。
執行：python3 scripts/pingpu_basemap.py
"""
import json, numpy as np
from PIL import Image, ImageFilter
D = 'data/sealevel/'
meta = json.load(open(D + 'tw.json'))
names = json.load(open(D + 'names.json'))
C = meta['cell_deg']
L0, T0 = meta['lon0'], meta['lat1']
BOX = (119.98, 122.04, 21.87, 25.33)            # lon0 lon1 lat0 lat1
x0 = round((BOX[0] - L0) / C); x1 = round((BOX[1] - L0) / C)
y0 = round((T0 - BOX[3]) / C); y1 = round((T0 - BOX[2]) / C)
el = np.array(Image.open(D + 'tw.png')).astype(int)[y0:y1, x0:x1]
d = np.array(Image.open(D + 'tw_dist.png')).astype(int)
did = (d[..., 0] * 256 + d[..., 1])[y0:y1, x0:x1]
land = el > 0
h = np.where(el <= 201, (el - 1) / 2, 100 + (el - 201) * 75).astype(float)
h[~land] = 0
# 淡淡的陰影（西北光）
gy, gx = np.gradient(h)
shade = np.clip(0.5 + (-gx + gy) * 0.004, 0, 1)
S = 2
H, W = land.shape
up = lambda a: np.kron(a, np.ones((S, S), dtype=a.dtype))
L = up(land); I = up(did); SH = up(shade)
county = np.vectorize(lambda i: hash(names[i - 1][0]) if i > 0 else 0)(np.unique(did))
cmap = dict(zip(np.unique(did), county)); CI = np.vectorize(cmap.get)(I)
def edges(a):
    e = np.zeros(a.shape, bool)
    e[:, 1:] |= a[:, 1:] != a[:, :-1]; e[1:, :] |= a[1:, :] != a[:-1, :]
    return e
eT = edges(I) & L; eC = edges(CI) & L; coast = edges(L.astype(int))
img = np.zeros((H * S, W * S, 4), float)
sea = np.array([205, 222, 214, 0]) / 255           # 海：透明，讓 CSS 底色透出
paper = np.array([250, 248, 242]) / 255
img[..., 3] = L
base = paper[None, None, :] * (0.95 + 0.05 * SH[..., None])
img[..., :3] = base
def ink(mask, rgb, a):
    m = np.array(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))) / 255 * a
    for k in range(3): img[..., k] = img[..., k] * (1 - m) + rgb[k] / 255 * m
    img[..., 3] = np.maximum(img[..., 3], m)
ink(eT & ~eC, (140, 160, 160), .55)
ink(eC, (95, 118, 122), .9)
ink(coast, (70, 96, 104), 1)
Image.fromarray((img * 255).astype(np.uint8), 'RGBA').save('assets/pingpu/tw-base.webp', quality=82, method=6)
# 鄉鎮中心點（像素重心）
out = {}
ys, xs = np.nonzero(did)
for i in np.unique(did):
    if i == 0: continue
    m = did == i
    yy, xx = np.nonzero(m)
    c, t = names[i - 1]
    out[c[:2] + t] = [round(BOX[0] + (xx.mean() + .5) * C, 3), round(BOX[3] - (yy.mean() + .5) * C, 3)]
json.dump({'box': BOX, 'w': W * S, 'h': H * S, 'towns': out}, open('/tmp/towns-all.json', 'w'), ensure_ascii=False)
print(W * S, H * S, len(out))
