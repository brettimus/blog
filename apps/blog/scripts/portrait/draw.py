"""Fit layered gouache shapes to the approved portrait. Run from apps/blog.
Requires Python with numpy and opencv-python-headless, plus potrace 1.16.
Coordinates are in the 1536 x 1024 reference's coordinate system.
"""

import re
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

rgb = cv2.cvtColor(cv2.imread(sys.argv[1]), cv2.COLOR_BGR2RGB)
assert rgb.shape == (1024, 1536, 3)
y, x = np.indices(rgb.shape[:2])
light = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
svg = [
    """<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 120 1220 768" width="1220" height="768">
<title>Brett in a green sweater looking over his laptop</title>
<defs>
<radialGradient id="graphite" cx=".84" cy=".29" r=".83">
<stop stop-color="#4b453f"/><stop offset=".58" stop-color="#423e39"/><stop offset="1" stop-color="#393530"/>
</radialGradient>
<linearGradient id="bevel" x2="0" y2="1">
<stop stop-color="#998e83"/><stop offset=".15" stop-color="#81796e"/><stop offset="1" stop-color="#514a41"/>
</linearGradient>
</defs>

<g transform="translate(0 1024) scale(.5 -.5)">"""
]


def path(mask, color, size=6, smooth=0.45):
    # Fit cubic curves to ink contours. Half-unit coordinates preserve fine strokes.
    pbm = cv2.imencode(".pbm", np.where(mask, 0, 255).astype("uint8"))[1]
    result = subprocess.check_output(
        ["potrace", "-s", "-u", "2", "-t", str(size), "-O", str(smooth), "-o", "-"],
        input=pbm.tobytes(),
    ).decode()
    curves = "".join(re.findall(r'<path d="([^"]+)', result)).replace("\n", " ")
    if curves:
        svg.append(f'<path fill="#{color}" d="{curves}"/>')


def paint(name, mask, thresholds, blur, size):
    # Each lighter pigment covers a subset of the previous wash.
    svg.append(f'<g id="{name}">')
    tone = cv2.GaussianBlur(light, (0, 0), blur)
    for low, high in zip(thresholds, thresholds[1:] + [256]):
        pixels = rgb[mask & (tone >= low) & (tone < high)]
        if not len(pixels):
            continue
        color = bytes(np.median(pixels, axis=0).astype("uint8")).hex()
        path(mask & (tone >= low), color, size)
    svg.append("</g>")


def polygon(points):
    layer = np.zeros_like(light)
    return cv2.fillPoly(layer, [np.int32(points)], 1).astype(bool)


# Stop tracing at the unobstructed edge. Finish the elbow with a curved seam.
figure = (light < 195) & (y < 877) & (x < 1148 + np.clip((y - 660) * 0.45, 0, 34))
# Interior highlights are paint, not pinholes.
inside = cv2.morphologyEx(
    figure.astype("uint8"), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)
)
cv2.floodFill(inside, None, (0, 0), 2)
figure |= (inside != 2) & (y > 350)
# Continue the fold into a gently rounded elbow with adjacent knit tones.
edge = np.interp(
    y,
    [745, 766, 794, 820, 842, 856, 868, 877],
    [1183, 1194, 1205, 1208, 1205, 1199, 1189, 1171],
)
extension = (y >= 745) & (y < 877) & (x >= 1162) & (x < edge)
figure = (figure & ((y < 745) | (x < 1162))) | extension
rgb[extension] = rgb[y[extension], x[extension] - 58]
light = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
# Suppress pale background fringes on the curls, retaining the silhouette.
light[~figure & (y < 505)] = 45
light[(y < 350) & (rgb[:, :, 2] > 145)] = 68
head = polygon(
    [
        (395, 412),
        (493, 328),
        (520, 128),
        (969, 128),
        (900, 465),
        (868, 489),
        (870, 527),
        (490, 528),
        (480, 481),
        (453, 451),
        (413, 423),
    ]
)
lid = polygon(
    [(445, 512), (1036, 512), (1049, 528), (1014, 875), (458, 875), (431, 530)]
)

path(figure, "252419", 12)
paint("wool", figure & ~head & ~lid, [0, 37, 48, 60, 74, 93, 119], 0.85, 8)
# Broken highlights along individual wool fibres.
wool = cv2.erode((figure & ~head & ~lid).astype("uint8"), np.ones((7, 7), np.uint8))
grain = light.astype(int) - cv2.GaussianBlur(light, (0, 0), 2)
svg.append('<g id="fibres" opacity=".19">')
path((wool > 0) & (grain > 16), "b8aa76", 4, 0.5)
svg.append("</g>")
paint(
    "portrait",
    figure & head,
    [0, 32, 43, 56, 70, 83, 98, 114, 129, 143, 156, 169, 182],
    0.78,
    4,
)
red, green, blue = rgb.astype(int).transpose(2, 0, 1)
for i, (cx, cy) in enumerate([(652, 448), (790, 448)]):
    eye = ((x - cx) / 33) ** 2 + ((y - cy) / 10) ** 2 < 1
    # Cool grays in the eyes need a separate palette from the warm skin.
    paint(f"eye{i}", eye & (red - blue < 30), [0, 38, 56, 72, 88, 102, 124], 0.38, 1)
svg.append("""</g>
<g id="sclera">
<path fill="#85888a" d="M631 447 Q635 445 639 444 L643 451 Q637 449 631 447Z
M664 442 Q669 443 672 446 Q669 452 658 453 Q663 448 664 442Z"/>
<path fill="#787775" d="M769 447 Q772 445 775 445 Q776 451 779 454 Q772 453 769 447Z"/>
<path fill="#96928b" d="M795 456 Q799 452 802 448 L808 450 Q803 455 795 456Z"/>
</g>
<g id="irises">
<path fill="#285440" d="M642 442 Q650 439 662 442 Q662 454 652 453 Q642 453 642 442Z
M779 444 Q787 440 800 446 Q799 455 790 455 Q779 455 779 444Z"/>
<path fill="#60965f" d="M643 444 Q651 449 660 444 Q658 452 651 452 Q644 451 643 444Z
M781 446 Q789 451 798 447 Q796 454 789 454 Q782 453 781 446Z"/>
<path fill="#96b867" d="M645 448 Q649 451 654 450 Q650 453 645 448Z M782 449 Q786 452 791 452 Q786 455 782 449Z"/>
<g fill="#191c18"><circle cx="652" cy="444" r="4.3"/><circle cx="789" cy="446" r="4.3"/></g>
</g>
<g id="catchlights" fill="#bdd0da" opacity=".65">
<circle cx="658" cy="443" r="1.45"/><circle cx="797" cy="443" r="1.3"/>
</g>
<g id="macbook">
<path fill="url(#graphite)" stroke="url(#bevel)" stroke-width="3" d="M449 511 Q770 508 1030 512 Q1051 512 1049 535 L1016 854 Q1014 877 994 877 H482 Q461 877 459 855 L429 534 Q428 511 449 511Z"/>
<g transform="translate(0 1024) scale(.5 -.5)">""")
path((x > 685) & (x < 803) & (y > 625) & (y < 749) & (light < 34), "151412")
for name, left, top, right, bottom in [
    ("balloon", 451, 522, 564, 702),
    ("lucky-cat", 880, 535, 1014, 685),
    ("lettering", 461, 733, 598, 860),
    ("king", 897, 709, 1007, 862),
]:
    box = (x > left) & (x < right) & (y > top) & (y < bottom)
    outline = box & ((light > 88) | (light < 39))
    regions = cv2.findContours(
        outline.astype("uint8"), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
    )[0]
    shape = cv2.drawContours(np.zeros_like(light), regions, -1, 1, -1).astype(bool)
    svg.append(f'<g id="{name}">')
    path(shape, "211d19")
    if name == "lucky-cat":
        shape = cv2.erode(shape.astype("uint8"), np.ones((3, 3), np.uint8)).astype(bool)
    path(shape & (light > 95), "9e8e7c", 2)
    path(shape & (light > 132), "e9dbca", 1, 0.15)
    path(shape & (red - green > 60), "b63521", 2)
    path(shape & (green - blue > 49), "d89a39", 2)
    svg.append("</g>")
svg.append("""</g></g>
<path fill="#352e26" d="M56 880 Q150 875 361 875 L827 875 Q1155 874 1246 880 Q1221 883 1034 882 L619 883 Q99 884 56 880Z"/>
</svg>""")
Path("public/boots.svg").write_text("\n".join(svg) + "\n")
