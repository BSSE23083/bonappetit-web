"""Measures how the cake turns, so the site can draw positions in between frames.

Run after scripts/intro-frames.mjs (needs: pip install opencv-python numpy):
    python scripts/intro-motion.py
Writes public/intro/motion.json:
  angles  how far the cake has turned at each frame (the video's speed is uneven)
  field   which way each point moves per unit of turn; one map fits every frame,
          because the cake only spins in place. Same map for both scenes.
"""
import base64, json
from concurrent.futures import ThreadPoolExecutor
import cv2
import numpy as np

N, GRID, SCALE = 192, (128, 105), 15.0
cv2.setNumThreads(1)
grey = [cv2.imread(f"public/intro/wide/{i:03d}.webp", 0) for i in range(N)]
H, W = grey[0].shape
small = [cv2.resize(g, (W // 2, H // 2), interpolation=cv2.INTER_AREA) for g in grey]


def flow(i):
    return cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(small[i], small[i + 1], None) * 2


with ThreadPoolExecutor(4) as pool:
    F = np.stack(list(pool.map(flow, range(N - 1))))[:, ::2, ::2]

M = np.median(F[30:180], 0)
for _ in range(3):
    moving = np.abs(M).sum(-1) > 1
    m = M[moving]
    rate = np.array([np.median((f[moving] * m).sum(-1) / (m * m).sum(-1)) for f in F])
    ok = rate > 0.5
    M = np.median(F[ok] / rate[ok][:, None, None, None], 0)

field = cv2.resize(cv2.GaussianBlur(M, (0, 0), 1.5), GRID, interpolation=cv2.INTER_AREA)
data = np.clip(np.round(field * SCALE + 128), 0, 255).astype(np.uint8)
angles = np.concatenate([[0], np.cumsum(np.maximum(rate, 0))])
out = {
    "grid": GRID,
    "scale": SCALE,
    "frame": [W, H],
    "angles": [round(float(a), 3) for a in angles],
    "field": base64.b64encode(data.tobytes()).decode(),
}
with open("public/intro/motion.json", "w") as fh:
    json.dump(out, fh, separators=(",", ":"))
print("total turn", round(float(angles[-1]), 1), "max shift", round(float(np.abs(field).max()), 1), "px per unit")
