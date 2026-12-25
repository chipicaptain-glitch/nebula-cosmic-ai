"""Small stills of every shot, for the wall at the end:  python3 -m film.thumbs W H part parts"""
import sys, os
from PIL import Image
from .core import *
from .film import draw_at
W, H, a, n = map(int, sys.argv[1:]); C = Canvas(W, H); D = f"{BUILD}/thumbs/{W}x{H}"; os.makedirs(D, exist_ok=True); N = 96
for i in range(a, N, n):
    T = .25 + i * (29.25 - .25) / (N - 1); f, t = draw_at(T); Image.fromarray(C.frame(f, t, 1)).resize((W // 4, H // 4), Image.LANCZOS).save(f"{D}/{i:03d}.png")
