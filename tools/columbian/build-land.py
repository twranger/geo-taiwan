"""把 data/sealevel/world.png（全球 1/3 度陸地遮罩）切成哥倫布大交換頁用的世界地圖遮罩。
範圍：經度 -170 → 190（太平洋從右邊接回左邊），緯度 62 → -42。輸出 assets/columbian/land.png（白色陸地、透明海）。
用法：python3 -I tools/columbian/build-land.py
"""
import numpy as np
from PIL import Image
src = np.array(Image.open('data/sealevel/world.png'))  # 540x1080, 經度 -180..180, 緯度 90..-90
land = src > 0
c0 = int(round((-170 + 180) * 3))          # 從 -170 度開始
land = np.roll(land, -c0, axis=1)          # 每 3 格一度
r0, r1 = (90 - 62) * 3, (90 + 42) * 3
land = land[r0:r1]
a = (land * 255).astype(np.uint8)
img = Image.fromarray(np.dstack([np.full_like(a, 255)] * 3 + [a]), 'RGBA')
img.save('assets/columbian/land.png', optimize=True)
print(img.size)
