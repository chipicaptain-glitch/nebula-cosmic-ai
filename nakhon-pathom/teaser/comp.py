"""Puts the shots, the turning phone, the words and the music together:  python3 comp.py <frames> <words> <score.wav> <out.mp4> [still seconds,...]"""
import sys, os, subprocess
import numpy as np
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFilter
F, W, WAV, OUT = sys.argv[1:5]; FPS = 30; TOTAL = 936; X, Y = 1920, 1080
CUTS = [(0, "dawn"), (144, "climb"), (288, "pass"), (324, "side"), (360, "bike"), (396, "bridge"), (432, "rajini"), (468, "station"), (504, "palace"), (540, "central"), (576, "phrapathom"), (594, "hospital"), (612, "church"), (630, "vihara"), (648, "cast"), (720, "night")]
# word, from, to (seconds), x, y, anchor
WORDS = [("know", 1.2, 4.5, 370, 540, "c"), ("walk", 5.4, 7.75, 1550, 540, "c"), ("turn", 7.8, 8.86, 370, 540, "c"), ("drive", 9.75, 14.25, 72, 1010, "b"), ("check", 14.5, 21.5, 72, 838, "b"),
         *[(n, a, b, 72, 1010, "b") for n, a, b in (("rajini", 14.4, 15.6), ("station", 15.6, 16.8), ("palace", 16.8, 18.0), ("central", 18.0, 19.2), ("phrapathom", 19.2, 19.8), ("hospital", 19.8, 20.4), ("church", 20.4, 21.0), ("vihara", 21.0, 21.6))],
         ("cast", 21.8, 23.9, 72, 40, "t"), ("title", 26.4, 99, 606, 370, "c"), ("date", 27.6, 99, 590, 668, "c"), ("web", 28.5, 99, 590, 940, "c"), ("credit", 28.8, 99, 46, 1042, "b")]
ease = lambda u: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, u)))
out3 = lambda u: 1 - (1 - min(1, max(0, u))) ** 3
yy, xx = np.mgrid[0:Y, 0:X].astype(np.float32); VIG = 1 - .30 * np.clip((((xx - X / 2) / (X * .62)) ** 2 + ((yy - Y / 2) / (Y * .72)) ** 2) - .35, 0, 1)[..., None]
pics = {n: Image.open(f"{W}/{n}.png").copy() for n in {w[0] for w in WORDS}}

def shot(n):
    a, name = [c for c in CUTS if c[0] <= n][-1]; return Image.open(f"{F}/{name}-{n - a:04d}.jpg").convert("RGB"), n - a, name
def rounded(w, h, r, turn, s=2):
    """an upright box turned by `turn` degrees, as a soft mask"""
    d = int(np.hypot(w, h)) + 8; m = Image.new("L", (d * s, d * s)); c = d * s / 2; ImageDraw.Draw(m).rounded_rectangle((c - w * s / 2, c - h * s / 2, c + w * s / 2, c + h * s / 2), r * s, fill=255)
    m = m.rotate(turn, Image.BICUBIC).resize((d, d), Image.LANCZOS); o = Image.new("L", (X, Y)); o.paste(m, (X // 2 - d // 2, Y // 2 - d // 2)); return o
def frame(n):
    t = n / FPS; im, k, name = shot(n)
    if n >= 288 and k < 6 and name != "night":                                              # every cut lands with a small push
        z = 1 + .045 * (1 - out3(k / 6)); w, h = X / z, Y / z; im = im.transform((X, Y), Image.AFFINE, (1 / z, 0, (X - w) / 2, 0, 1 / z, (Y - h) / 2), Image.BICUBIC)
    a = np.asarray(im, np.float32) * VIG
    if n < 288:                                                                                # seen through an upright phone, which turns and opens
        u = ease((t - 8.4) / .72); u = u + .05 * np.sin(np.pi * min(1, max(0, (t - 8.85) / .5))) * (t < 9.35); v = min(1, max(0, (t - 9.12) / .46)) ** 2.2; long, short = 930 + (2200 - 930) * v, 440 + (1240 - 440) * v; r = 58 * (1 - v)
        glow = np.asarray(im.resize((48, 27), Image.BOX).filter(ImageFilter.GaussianBlur(5)).resize((X, Y), Image.BICUBIC), np.float32) * .16
        inn = np.asarray(rounded(short, long, r, 90 * u), np.float32)[..., None] / 255; rim = np.asarray(rounded(short + 26, long + 26, r + 13, 90 * u), np.float32)[..., None] / 255; edge = np.asarray(rounded(short + 32, long + 32, r + 16, 90 * u), np.float32)[..., None] / 255
        a = (glow * (1 - edge) + np.array([92, 90, 88], np.float32) * edge) * (1 - rim) + np.array([12, 12, 13], np.float32) * rim * (1 - inn) + a * inn
    if 288 <= n < 296: a = a + (255 - a) * .75 * (1 - (n - 288) / 8) ** 2
    if name == "night": a *= .35 + .65 * out3(k / 20)
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    for w, t0, t1, x, y, an in WORDS:
        if not t0 <= t < t1: continue
        p = pics[w]; fast = w in ("phrapathom", "hospital", "church", "vihara"); e = out3((t - t0 + 1 / FPS) / (.13 if fast else .8 if w == "title" else .3)); q = min(1, (t1 - t) / .22) if an == "c" or w in ("drive", "cast") else 1
        X0 = x - p.width / 2 if an == "c" else x - 48; Y0 = {"c": y - p.height / 2, "b": y - p.height + 40, "t": y}[an] + (1 - e) * (14 if fast else 34)
        al = p.getchannel("A").point(lambda v, g=e * q: int(v * g)); im.paste(p.convert("RGB"), (round(X0), round(Y0)), al)
    f = min(1, t / .9) * min(1, max(0, (31.13 - t) / .75)); a = np.asarray(im, np.float32) * f
    if f > .02: a += np.random.default_rng(n).normal(0, 1.5, (Y, X, 1)).astype(np.float32)
    return np.clip(a, 0, 255).astype(np.uint8).tobytes()

if __name__ == "__main__":
    if len(sys.argv) > 5:
        for s in sys.argv[5].split(","): n = round(float(s) * FPS); Image.frombytes("RGB", (X, Y), frame(n)).save(f"{OUT}-{n:04d}.jpg", quality=92)
        sys.exit()
    enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{X}x{Y}", "-r", str(FPS), "-i", "-", "-i", WAV, "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-vf", "scale=out_color_matrix=bt709", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for b in pool.imap(frame, range(TOTAL), 4): enc.stdin.write(b)
    enc.stdin.close(); sys.exit(enc.wait())
