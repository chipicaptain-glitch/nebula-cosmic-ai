#!/usr/bin/env python3
"""Contact sheet from ppm/png frames: sheet.py out.jpg cols width files..."""
import sys, os
from PIL import Image, ImageDraw
o, c, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); fs = sys.argv[4:]
h = w * 9 // 16; r = (len(fs) + c - 1) // c; S = Image.new("RGB", (c * w, r * h))
for i, f in enumerate(fs):
    im = Image.open(f).convert("RGB").resize((w, h), Image.LANCZOS); ImageDraw.Draw(im).text((6, 4), os.path.basename(f).split("_")[-1][:-4], fill=(0, 255, 0)); S.paste(im, (i % c * w, i // c * h))
S.save(o, quality=90)
