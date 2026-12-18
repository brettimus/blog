"""Compare Chromium renders with the visible part of the original painting."""

import sys

import cv2
import numpy as np
from skimage.metrics import structural_similarity

ref = cv2.imread(sys.argv[1])[120:888, 40:1260]
y, x = np.indices(ref.shape[:2])
# Mask the background, desk line and the coffee setup including the hidden sleeve.
mask = (ref.max(axis=2) < 230) & (y < 756) & ~((x > 1110) & (y > 470))
for w in (1220, 610, 305, 190):
    actual = cv2.imread(f"/tmp/boots-{w}.png")
    size = (w, actual.shape[0])
    target = cv2.resize(ref, size, interpolation=cv2.INTER_AREA)
    use = cv2.resize(mask.astype("uint8"), size).astype(bool)
    diff = cv2.absdiff(target, actual)
    _, scores = structural_similarity(target, actual, channel_axis=2, full=True)
    print(
        f"{w}px: mean channel error {diff[use].mean():.2f}/255, SSIM {scores[use].mean():.4f}"
    )
    heat = cv2.applyColorMap(
        cv2.convertScaleAbs(diff.mean(axis=2), alpha=6), cv2.COLORMAP_INFERNO
    )
    heat[~use] = 0
    cv2.imwrite(f"/tmp/boots-diff-{w}.png", heat)
