"""從 data/sealevel/world.png（全球 1/3 度陸地遮罩）切出某個經緯範圍的陸地遮罩（白色陸地、透明海）。
用法：python3 -I tools/columbian/build-land.py [西經度 東經度 北緯 南緯 輸出檔]
預設是哥倫布大交換頁：-170 190 62 -42 assets/columbian/land.png
南島語族頁：python3 -I tools/columbian/build-land.py 40 290 30 -50 assets/austronesian/land.png
"""
import sys
import numpy as np
from PIL import Image
a = sys.argv[1:] or ['-170', '190', '62', '-42', 'assets/columbian/land.png']
w0, w1, n, s = map(float, a[:4]); out = a[4]
src = np.array(Image.open('data/sealevel/world.png')) > 0      # 540x1080，經度 -180..180、緯度 90..-90
c0 = int(round((w0 + 180) * 3)); width = int(round((w1 - w0) * 3))
land = np.roll(src, -c0, axis=1)[:, :width]
land = land[int((90 - n) * 3):int((90 - s) * 3)]
al = (land * 255).astype(np.uint8)
Image.fromarray(np.dstack([np.full_like(al, 255)] * 3 + [al]), 'RGBA').save(out)
print(out, al.shape[::-1])
