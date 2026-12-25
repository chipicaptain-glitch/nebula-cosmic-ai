"""The shot list, and a renderer that runs it:  python3 -m film.film -t 1.2,3.4 -o stills   |   -r 0 33.167 > frames.rgb"""
import sys, argparse
from .core import *
from . import papers as P, launch as L, work as X
b = lambda n: n * BAR
SHOTS = [  # cut to the song: bars of 2.667 s, accents on sixteenths 8 and 12, the drop on bar 7, the last note on bar 12
    (b(0), P.claude1), (b(1), P.claude2), (b(2), P.claude3), (b(3), P.claude35), (b(4), P.claude37), (b(4) + 8 * S16, P.code),
    (b(5), L.ladder), (b(5) + 6 * S16, L.ads), (b(6), L.five), (b(6) + 6 * S16, L.effort), (b(6) + 9 * S16, L.six),
    (b(7) + 4 * S16, X.jigsaw), (b(8), X.mars), (b(9), X.compiler), (b(10), X.bridge), (b(11), X.finale)]
FRAMES = 1990                                          # 33.167 s, the length of the song
FAST = {P.claude1: lambda t: 3 if t < .35 or t % BEAT < .2 else 1, P.claude35: lambda t: 3 if t < .3 or t > 1.5 else 1, P.claude37: lambda t: 3 if t < .35 or t % BEAT < .2 else 1, L.ads: lambda t: 2 if t < .9 else 1, L.six: lambda t: .6, L.five: lambda t: .8,
        X.jigsaw: lambda t: 2.4, X.mars: lambda t: 1 if 1 < t < 2.2 else .5, X.compiler: lambda t: 2.4 if .3 < t < 1.5 else 1, X.bridge: lambda t: .8, X.finale: lambda t: 2.4 if t < 1.1 or 1.4 < t < 1.9 else .8}
FAST[P.claude2] = FAST[P.claude3] = FAST[P.claude1]
def draw_at(T):
    i = max(k for k, s in enumerate(SHOTS) if s[0] <= T + 1e-6); return SHOTS[i][1], T - SHOTS[i][0]
def draw(c, W, H, T): f, t = draw_at(T); f(c, W, H, max(t, 0))
if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("-W", type=int, default=1080); a.add_argument("-H", type=int, default=1080); a.add_argument("-k", type=int, default=5); a.add_argument("-t"); a.add_argument("-o", default="still"); a.add_argument("-r", type=float, nargs=2); a.add_argument("-s", type=int, default=1); o = a.parse_args(); C = Canvas(o.W, o.H)
    def frame(n):                                       # samples never cross a cut
        f, t = draw_at(n / FPS + 1e-4); return C.frame(f, t, max(1, round(o.k * FAST.get(f, lambda t: 1)(t))))
    if o.t:
        from PIL import Image
        for s in o.t.split(","): Image.fromarray(frame(round(float(s) * FPS))).save(f"{o.o}_{float(s):06.2f}.png")
    else:
        for n in range(round(o.r[0] * FPS), round(o.r[1] * FPS)):
            if (n - round(o.r[0] * FPS)) % o.s == 0: im = frame(n).tobytes()
            sys.stdout.buffer.write(im)
