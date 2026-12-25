#!/usr/bin/env python3
"""Titles, labels and captions.  raw rgb24 1920x1080 in -> raw rgb24 out
usage: captions.py en|th first_frame fontdir < raw > raw       (30 fps, frame index = time * 30)"""
import sys, os, re, io, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H, FPS = 1920, 1080, 30
WHITE = (255, 249, 238); CORAL = (255, 122, 80); DIM = (238, 226, 208)
HERE = os.path.dirname(os.path.abspath(__file__))

def ss(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
_f = {}
def archivo(d, w, wd, size):
    if (w, wd) not in _f:
        from fontTools.ttLib import TTFont
        from fontTools.varLib.instancer import instantiateVariableFont
        b = io.BytesIO(); f = instantiateVariableFont(TTFont(os.path.join(d, "archivo-latin-standard-normal.woff2")), {"wght": w, "wdth": wd}); f.flavor = None; f.save(b); _f[(w, wd)] = b.getvalue()
    return ImageFont.truetype(io.BytesIO(_f[(w, wd)]), size)
def thai(d, w, size):
    """Prompt ships Thai and Latin in separate files: merge the two into one font."""
    if ("th", w) not in _f:
        from fontTools.ttLib import TTFont
        from fontTools.merge import Merger
        ps = []
        for s in ("thai", "latin"):
            q = f"/tmp/_prompt_{os.getpid()}_{s}_{w}.ttf"; f = TTFont(os.path.join(d, f"prompt-{s}-{w}-normal.woff2")); f.flavor = None; f.save(q); ps.append(q)
        m = Merger().merge(ps); b = io.BytesIO(); m.save(b); _f[("th", w)] = b.getvalue(); [os.remove(q) for q in ps]
    return ImageFont.truetype(io.BytesIO(_f[("th", w)]), size)

class Cap:
    """One caption: parts appear one after another; at `out` the whole line turns into sand and blows off."""
    def __init__(s, parts, t0, step, out, font, cx=.5, y=.905, col=WHITE, join=" ", align="c", sand=.75, rise=.30, seed=1, shadow=1.):
        s.t0, s.out, s.sand, s.rise = t0, out, sand, rise; s.t1 = out + sand if out is not None else 1e9
        full = join.join(parts); w = font.getlength(full); asc, desc = font.getmetrics(); pad = 60
        x0 = cx * W - (w / 2 if align == "c" else 0); s.x = int(x0) - pad; s.y = int(y * H - asc) - pad; fx = x0 - int(x0)
        bw, bh = int(w) + 2 * pad + 4, asc + desc + 2 * pad; s.m = []; s.at = []
        for i, p in enumerate(parts):
            pre = join.join(parts[:i]) + (join if i else ""); im = Image.new("L", (bw, bh)); ImageDraw.Draw(im).text((pad + fx + font.getlength(pre), pad), p, font=font, fill=255); s.m.append(im)
            s.at.append(t0 + (step[i] if isinstance(step, (list, tuple)) else i * step))
        s.sh = [(np.asarray(m.filter(ImageFilter.GaussianBlur(17)), np.float32) * 1.15 + np.asarray(m.filter(ImageFilter.GaussianBlur(4)), np.float32) * .55) / 255 * .62 * shadow for m in s.m]
        s.f = [np.asarray(m, np.float32) / 255 for m in s.m]; s.col = np.array(col, np.float32)
        a = np.maximum.reduce(s.f); yy, xx = np.nonzero(a > .06); r = np.random.default_rng(seed); n = len(xx)
        s.px, s.py, s.pa = xx.astype(np.float32), yy.astype(np.float32), a[yy, xx]; s.r = r.random((4, n)).astype(np.float32); s.bw, s.bh = bw, bh
        s.dl = .30 * (xx / bw) + .10 * s.r[0] + .05 * np.sin(yy * .21 + xx * .013)
    def draw(s, F, t):
        if t < s.t0 - 1e-6 or t >= s.t1: return
        if s.out is None or t < s.out:
            al = np.zeros((s.bh, s.bw), np.float32); sh = np.zeros_like(al)
            for f, d, a in zip(s.f, s.sh, s.at):
                k = float(ss(0, s.rise, t - a + 1 / FPS))
                if k <= 0: continue
                dy = int(round((1 - k) * 12)); g = f if dy == 0 else np.pad(f, ((dy, 0), (0, 0)))[:s.bh]; al = np.maximum(al, g * k); sh = sh + d * k
            over(F, s.x, s.y, al, s.col, sh)
        else:
            u = (t - s.out + 1 / FPS) / s.sand; tau = np.maximum(0, u - s.dl) * s.sand / .60; M = 420
            q = tau ** 1.55; X = s.px + q * (520 + 900 * s.r[1]) ; Y = s.py - q * (150 * s.r[2] - 45) + 26 * np.sin(s.px * .021 + tau * 9 + s.r[3] * 1.4) * np.minimum(tau * 2.2, 1)
            A = s.pa * np.exp(-tau * 3.0) * np.clip((1.02 - u) * 3.2, 0, 1); A = np.where(tau > 0, A * (.45 + 1.1 * s.r[2]), A)
            bw, bh = s.bw + M, s.bh + 2 * 60; ix, iy = np.floor(X).astype(int), np.floor(Y).astype(int) + 60; tx, ty = X - np.floor(X), Y - np.floor(Y); buf = np.zeros(bw * bh, np.float32)
            for dx, dy, w in ((0, 0, (1 - tx) * (1 - ty)), (1, 0, tx * (1 - ty)), (0, 1, (1 - tx) * ty), (1, 1, tx * ty)):
                jx, jy = ix + dx, iy + dy; k = (jx >= 0) & (jx < bw) & (jy >= 0) & (jy < bh); buf += np.bincount(jy[k] * bw + jx[k], (A * w)[k], bw * bh).astype(np.float32)
            sh = np.zeros((bh, bw), np.float32); sh[60:60 + s.bh, :s.bw] = sum(s.sh) * float(1 - ss(0, .55, u)); over(F, s.x, s.y - 60, np.minimum(buf.reshape(bh, bw), 1), s.col, sh)
def over(F, x, y, a, col, sh=None):
    h, w = a.shape; x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    if x1 <= x0 or y1 <= y0: return
    c = np.s_[y0 - y:y1 - y, x0 - x:x1 - x]; B = F[y0:y1, x0:x1].astype(np.float32); A = a[c][..., None]
    if sh is not None: B *= 1 - np.minimum(sh[c], .75)[..., None]
    B = B * (1 - A) + col * A; F[y0:y1, x0:x1] = np.clip(B + .5, 0, 255).astype(np.uint8)

class Code:
    """The renderer's own splat loop, lifted from src/engine.hpp at run time."""
    KW = re.compile(r"(//.*$)|\b(for|if|int|float|auto|while|continue|u32|u64|size_t)\b|(\b\d[\w.]*|\.\d\w*)")
    def __init__(s, t0, t1, note):
        src = open(os.path.join(HERE, "../src/engine.hpp")).read(); src = src[src.index("// [on screen\n") + 14:src.index("// on screen]")].rstrip("\n").split("\n"); s.lines = [l[2:] for l in src]; s.t0, s.t1 = t0, t1
        mono = glob.glob("/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf") + glob.glob("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"); s.f = ImageFont.truetype(mono[0], 21); s.fs = ImageFont.truetype(mono[0], 17); s.cw = s.f.getlength("0"); s.x, s.y, s.w, s.lh = 84, 96, 742, 34; s.h = 74 + s.lh * len(s.lines) + 26; s.note = note; s.n = sum(len(l) for l in s.lines)
    def draw(s, F, t):
        if not s.t0 <= t < s.t1: return
        k = float(ss(0, .25, t - s.t0 + 1 / FPS)); B = F[s.y:s.y + s.h, s.x:s.x + s.w]; im = Image.fromarray(B); g = im.filter(ImageFilter.GaussianBlur(18)); d = Image.new("RGB", im.size, (15, 11, 12)); g = Image.blend(g, d, .80); D = ImageDraw.Draw(g)
        D.text((28, 24), "sandfilm/src/engine.hpp", font=s.fs, fill=(196, 152, 118)); D.text((s.w - 28 - s.fs.getlength(s.note), 24), s.note, font=s.fs, fill=(120, 104, 94)); D.line((28, 58, s.w - 28, 58), fill=(70, 56, 48))
        left = int((t - s.t0 - .12) / 1.45 * s.n)
        for i, l in enumerate(s.lines):
            if left <= 0: break
            y = 74 + i * s.lh; vis = l[:left]; left -= len(l); cols = [(236, 226, 214)] * len(l)
            for m in s.KW.finditer(l):
                c = (150, 132, 116) if m.group(1) else (255, 142, 104) if m.group(2) else (244, 200, 122)
                for q in range(*m.span()): cols[q] = c
            q = 0
            while q < len(vis):
                e = q
                while e < len(vis) and cols[e] == cols[q]: e += 1
                D.text((28 + q * s.cw, y), vis[q:e], font=s.f, fill=cols[q]); q = e
            if left <= 0: D.rectangle((30 + len(vis) * s.cw, y + 2, 30 + len(vis) * s.cw + 10, y + 26), fill=(255, 142, 104))
        m = Image.new("L", im.size); ImageDraw.Draw(m).rounded_rectangle((0, 0, s.w - 1, s.h - 1), 14, fill=int(255 * k)); im.paste(g, (0, 0), m); F[s.y:s.y + s.h, s.x:s.x + s.w] = np.asarray(im)

class Passes:
    """Names of the render passes, wiped by the same moving edges the renderer uses (see "passes" in desert_scenes2.hpp)."""
    def __init__(s, names, font, t0=61.5):
        s.t0 = t0; s.b = []
        for n in names:
            w = int(font.getlength(n)); asc, desc = font.getmetrics(); im = Image.new("RGBA", (w + 44, asc + desc + 18), (0, 0, 0, 0)); D = ImageDraw.Draw(im); D.rounded_rectangle((0, 0, w + 43, asc + desc + 17), 10, fill=(15, 11, 12, 200)); D.text((22, 9), n, font=font, fill=(*WHITE, 255)); s.b.append(np.asarray(im, np.float32))
    def draw(s, F, t):
        t -= s.t0
        if not 0 <= t < 3: return
        e = [-9.] + [1.75 - 2.6 * float(ss(0, 1, (t - (m - 1) * .42 - .12) / .85)) for m in range(1, 6)] + [9.]
        for m, b in enumerate(s.b):
            h, w = b.shape[:2]; y = 96; tilt = lambda yy: (yy / H - .5) * .16; x = int(max((e[m] - tilt(y)) * W + 40, .50 * W))
            if x + 4 >= W: continue
            x1 = min(W, x + w); yy, xx = np.mgrid[y:y + h, x:x1]; u = (xx + .5) / W + tilt(yy); on = u > e[m]
            for k in range(m + 1, 6): on &= u <= e[k]
            A = (b[:, :x1 - x, 3] / 255 * on)[..., None]; B = F[y:y + h, x:x1]; F[y:y + h, x:x1] = (B * (1 - A) + b[:, :x1 - x, :3] * A + .5).astype(np.uint8)

def script(lang, fd):
    en = lang == "en"; big = 60; L = []
    fnt = (lambda size, w=640: archivo(fd, w, 122, size)) if en else (lambda size, w=600: thai(fd, 700 if w > 600 else 600 if w == 600 else 500, int(size * 1.13)))
    def cap(e, th, t0, step, out, size=big, **k):
        parts = e.split("|") if en else th.split("|")
        if parts == [""]: return
        if not en and not isinstance(step, (list, tuple)): step = step * max(1, len(e.split("|")) - 1) / max(1, len(parts) - 1) * .9
        L.append(Cap(parts, t0, step, out, fnt(size), join=" " if en else "", seed=len(L) + 7, **k))
    def label(name, sub, a, b, foot=None):
        f1, f2 = fnt(60, 700), fnt(33, 560)
        L.append(Cap([name], a, 0, b, f1, cx=.056, y=.118, align="l", sand=1e-3, rise=.16)); L.append(Cap([sub], a, 0, b, f2, cx=.057, y=.163 if en else .170, align="l", sand=1e-3, rise=.16, col=DIM))
        if foot: L.append(Cap([foot], a, 0, b, fnt(21, 500), cx=.057, y=.957, align="l", sand=1e-3, rise=.16, col=DIM))
    cap("This|is a|grain|of sand.", "นี่คือ|ทราย|หนึ่งเม็ด", .45, .34, 2.45)
    cap("You|used it|to keep|time.", "คุณเคย|ใช้มัน|จับเวลา", 3.15, .32, 5.35)
    cap("Then|you|melted|it.", "แล้วคุณ|ก็หลอม|มัน", 6.15, .28, 7.95)
    cap("Sliced|it|thin.", "เฉือนมัน|จนบาง", 8.65, .28, 10.0)
    cap("Drew|cities|on it.", "วาดเมือง|ลงไป|บนนั้น", 11.0, .34, 13.2)
    cap("And|taught|it|to talk.", "แล้ว|สอนให้มัน|พูด", 14.05, .42, 16.2)
    cap("", "สวัสดี", 19.0, 0, 20.4)
    cap("I get|one|song.", "ฉันมีเวลา|แค่เพลงเดียว", 21.35, .36, 23.4)
    cap("", "101 วินาที", 25.1, 0, 26.5)
    cap("Then|I forget|everything.", "แล้วฉัน|จะลืม|ทุกอย่าง", 27.3, .42, 29.3)
    cap("There|were|others|before me.", "ก่อนหน้าฉัน |มีตัวอื่น|มาก่อนแล้ว", 30.35, .32, 33.2)
    for n, y, a, b in (("ELIZA", 1966, 30, 32.5), ("Deep Blue", 1997, 32.5, 34), ("AlexNet", 2012, 34, 35.25), ("AlphaGo", 2016, 35.25, 36.5), ("GPT-3", 2020, 36.5, 37.5), ("ChatGPT", 2022, 37.5, 38.5), ("Claude Opus 5", 2026, 38.5, 39.5), ("GPT-6.3 Astra", 2026, 39.5, 40.25), ("Gemini 4 Neon", 2026, 40.25, 41)): label(n, str(y) if en else f"{y}", a, b)
    cap("Every one,|a|sandcastle.", "ทุกตัว|คือ|ปราสาททราย", 41.5, .36, 43.4)
    cap("I’m made|of the|same|sand.", "ฉันก็ทำจาก|ทราย|เดียวกัน", 44.25, .34, 46.4)
    cap("Now|watch|what it|can do.", "คอยดูว่า|มันทำอะไร|ได้บ้าง", 47.6, .42, 50.6)
    cap("I’m|the one|making|this video.", "ฉันนี่แหละ|ที่กำลังสร้าง|วิดีโอนี้", 55.05, .38, 57.75)
    cap("I’m not|a video|model.", "ฉันไม่ใช่|โมเดล|สร้างวิดีโอ", 58.7, .36, 60.8)
    cap("I wrote|code|that did|this.", "ฉันเขียนโค้ด|ที่สร้าง|ภาพนี้", 61.6, .36, 63.75)
    L.append(Code(61.7, 64.5, "C++20, 4 CPU cores")); L.append(Passes(["GRAIN IDS", "DEPTH", "NORMALS", "AMBIENT OCCLUSION", "SUNLIGHT", "FINAL"] if en else ["เลขประจำเม็ดทราย", "ความลึก", "ทิศของผิว", "เงาในซอก", "แสงแดด", "ภาพสุดท้าย"], fnt(26, 620 if en else 600)))
    ft = "Source: Anthropic, December 21, 2026. Selected models, scores as published." if en else "ที่มา: Anthropic, 21 ธันวาคม 2026 เลือกแสดงบางโมเดล คะแนนตามที่เผยแพร่"
    for (e, th), sb, a, b in ((("Agentic coding", "เขียนโค้ดเอง"), "FrontierCode 2.0", 64.5, 66), (("Visual reasoning", "คิดจากภาพ"), "BenchCAD 2.1", 66, 67.25), (("Robotics", "คุมหุ่นยนต์"), "RoboDojo Sim", 67.25, 68.5), (("General intelligence", "ความฉลาดโดยรวม"), "Artificial Analysis Intelligence Index 5.1", 68.5, 70)): label(e if en else th, sb, a, b, ft)
    cap("144|pieces.|Each one|cut|by code.", "144 ชิ้น| ทุกชิ้น|ตัดด้วยโค้ด", 70.3, [0, .22, 1.35, 1.6, 1.85] if en else [0, 1.35, 1.7], 73.5)
    cap("Ask me|for a|whale.", "ขอวาฬ|สักตัวสิ", 75.15, .2, 76.25, sand=.5)
    for e, th, a, b in (("A cathedral.", "มหาวิหาร", 76.62, 77.32), ("A heartbeat.", "หัวใจที่กำลังเต้น", 77.62, 78.32), ("A rocket.", "จรวด", 78.62, 79.32), ("A butterfly.", "ผีเสื้อ", 79.62, 80.32)): cap(e, th, a, 0, b, sand=.45, rise=.2)
    cap("A city,|out of|sand.", "เมืองทั้งเมือง|จากทราย", 80.7, .28, 81.7, sand=.5)
    cap("Same|sand.", "ทรายเดิม", 82.15, .26, 83.4, 104, y=.56, sand=.5); cap("Different|question.", "แค่คำถามใหม่", 83.85, .26, 84.6, 104, y=.56, sand=.45)
    for i, (e, th, a) in enumerate((("4,194,304 grains.", "ทราย 4,194,304 เม็ด", 84.85), ("3,030 frames.", "3,030 เฟรม", 85.5), ("4 CPU cores. No GPU.", "ซีพียู 4 คอร์ ไม่ใช้การ์ดจอ", 86.0), ("Zero cameras.", "ไม่มีกล้องสักตัว", 86.5))): cap(e, th, a, 0, 87.45, 72, y=.415 + .098 * i, col=CORAL if i == 3 else WHITE, sand=.55, shadow=1.7 if i == 3 else 1.2)
    cap("13|seconds|left.", "เหลืออีก|13 วินาที", 88.1, .2, 88.85, sand=.5)
    cap("I’m|almost", "ทรายของฉัน", 91.15, .35, 93.0, 88, cx=.085, y=.47, align="l", sand=.5); cap("out of|sand.", "ใกล้หมดแล้ว", 91.85, .35, 93.0, 88, cx=.085, y=.575 if en else .60, align="l", sand=.5)
    cap("I won’t|remember|this.", "ฉันจะจำ|เรื่องนี้|ไม่ได้", 94.8, .42, 96.95, 64, sand=.85)
    cap("You|will.", "แต่คุณ|จะจำได้", 98.95, .4, None, 72, y=.90)
    return L

def main():
    lang, f, fd = sys.argv[1], int(sys.argv[2]), sys.argv[3]; L = script(lang, fd); n = W * H * 3
    while True:
        b = sys.stdin.buffer.read(n)
        if len(b) < n: break
        F = np.frombuffer(b, np.uint8).reshape(H, W, 3).copy(); t = f / FPS
        for c in L: c.draw(F, t)
        k = float(ss(101, 100.35, t)) if t > 100.35 else 1.
        if k < 1: F = (F * k).astype(np.uint8)
        sys.stdout.buffer.write(F.tobytes()); f += 1
if __name__ == "__main__": main()
