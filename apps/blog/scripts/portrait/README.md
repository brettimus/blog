# Boots portrait

Use `<img src="/boots.svg" width="305" height="192" alt="Brett looking over his laptop">`.
The SVG is self-contained and has a transparent background. Its groups separate
the wool, face, eyes, laptop and four stickers. No generator runs on page load.

To fit the paths again, use the original 1536 × 1024 Chemex concept PNG from
this thread (exec-503e5cd7-aa29-446f-961f-b6f5347d0e8d.png). Run from apps/blog
with Potrace 1.16, Python with numpy, opencv-python-headless and scikit-image,
and the project's Playwright Chromium installed.

```sh
python scripts/portrait/draw.py "$REFERENCE"  # overwrites public/boots.svg
bun scripts/portrait/render.ts
python scripts/portrait/compare.py "$REFERENCE"
```

The last two commands can run independently of the generator. Inspect
`/tmp/boots-{width}.png` and `/tmp/boots-diff-{width}.png`. Brighter pixels
show greater mean channel error, amplified six times. The comparison excludes
the white background, baseline and coffee area. Inspect the new right sleeve
outline separately.
