#!/usr/bin/env python3
"""Turn type and drawings into the textures the renderer reads.  usage: assets.py <fontdir> <outdir>"""
import sys, os, struct, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import distance_transform_edt as edt
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
FD, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
VAR = f"{FD}/archivo-latin-standard-normal.woff2"

def font(w, wd):
    p = f"{OUT}/archivo-{w}-{wd}.ttf"
    if not os.path.exists(p):
        f = TTFont(VAR); f.flavor = None
        instancer.instantiateVariableFont(f, {"wght": w, "wdth": wd}, inplace=True); f.save(p)
    return p

def text_sdf(name, lines, capU, pad=0.35, gap=0.35, tracking=0):
    """lines: [(text, weight, width, relative size)], capU: cap height in world units of a size-1 line."""
    cap = 220
    ims = []
    for t, w, wd, s in lines:
        f = ImageFont.truetype(font(w, wd), 1000); b = f.getbbox("H")
        f = ImageFont.truetype(font(w, wd), int(round(1000 * cap * s / (b[3] - b[1]))))
        x = 0; adv = []
        for ch in t: adv.append(x); x += f.getlength(ch) + tracking * cap * s
        asc = f.getbbox("H")
        im = Image.new("L", (int(x) + 40, int(cap * s * 1.65)), 0); d = ImageDraw.Draw(im)
        if tracking: 
            for ch, a in zip(t, adv): d.text((a + 20, cap * s * .2 - asc[1]), ch, font=f, fill=255)
        else: d.text((20, cap * s * .2 - asc[1]), t, font=f, fill=255)
        bb = im.getbbox(); im = im.crop((bb[0], int(cap * s * .2), bb[2], max(bb[3], int(cap * s * 1.2)))); ims.append((im, cap * s))
    W = max(i.width for i, _ in ims); P = int(pad * cap); G = int(gap * cap)
    Ht = int(sum(c for _, c in ims) + G * (len(ims) - 1))
    im = Image.new("L", (W + 2 * P, Ht + 2 * P), 0); y = P
    for i, c in ims: im.paste(i, (P + (W - i.width) // 2, int(y)), None); y += c + G
    a = np.asarray(im, np.float32) / 255
    m = a > .5; d = edt(m) - edt(~m) ; d = np.where(np.abs(d) <= 1, a - .5, d - np.sign(d) * .5)
    u = capU / cap
    with open(f"{OUT}/{name}.sdf", "wb") as f: f.write(struct.pack("<iif", im.width, im.height, u)); f.write((d * u).astype("<f4").tobytes())
    return im.size

if __name__ == "__main__":
    B = (800, 125)
    text_sdf("hello", [("Hello.", 800, 125, 1)], 1.0, pad=.9)
    text_sdf("s101", [("101 seconds.", 800, 125, 1)], 1.0, pad=.9)
    text_sdf("claude", [("CLAUDE", 900, 125, 1)], 1.0, pad=.4)
    text_sdf("opus", [("OPUS 5.6", 900, 125, 1)], 1.0, pad=.4)
    # benchmark bars (scores: anthropic.com/news/claude-opus-5-6, Dec 21 2026)
    charts = {
        "c0": [("44.1%", "GPT-6.3", "Astra"), ("46.2%", "Gemini 4", "Neon"), ("47.3%", "Claude", "Opus 5.5"), ("50.2%", "Claude", "Fable 5.2"), ("52.1%", "Claude", "Sonnet 5.6"), ("57.6%", "Claude", "Opus 5.6")],
        "c1": [("60.9%", "Claude", "Sonnet 5.5"), ("65.3%", "Claude", "Opus 5.5"), ("73.1%", "GPT-6.2", "Sol"), ("82.0%", "Claude", "Sonnet 5.6"), ("83.5%", "Claude", "Fable 5.2"), ("91.4%", "Claude", "Opus 5.6")],
        "c2": [("39.4%", "Claude", "Opus 5.5"), ("44.2%", "Gemini 4", "Neon"), ("59.6%", "Claude", "Sonnet 5.6"), ("64.9%", "Claude", "Fable 5.2"), ("75.5%", "GPT-6.3", "Astra"), ("82.2%", "Claude", "Opus 5.6")],
        "c3": [("55", "Claude", "Opus 5.5"), ("59", "Gemini 4", "Neon"), ("59", "Claude", "Sonnet 5.6"), ("61", "GPT-6.3", "Astra"), ("62", "Claude", "Fable 5.2"), ("65", "Claude", "Opus 5.6")]}
    for k, bars in charts.items():
        for i, (v, a, b) in enumerate(bars):
            text_sdf(f"{k}_{i}", [(v, 800, 100, 1 if "%" in v else 1.5), (a, 500, 110, .42), (b, 750, 110, .5)], .30, pad=.12, gap=.3)

    # the jigsaw picture, drawn procedurally: balloons over a valley with a viaduct
    random.seed(7); np.random.seed(7)
    S = 2; W, H = 1600 * S, 900 * S
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u = xx / W; v = yy / H
    def noise(sx, sy, o=5, seed=0):
        r = np.random.RandomState(seed); a = np.zeros((H, W), np.float32); amp = .5
        for i in range(o):
            g = r.rand(int(sy * 2**i) + 2, int(sx * 2**i) + 2).astype(np.float32)
            a += amp * np.asarray(Image.fromarray(g).resize((W, H), Image.BICUBIC)); amp *= .5
        return a
    sky = np.stack([.28 + .62 * v * 1.5, .56 + .34 * v * 1.5, .90 + .06 * v], -1)
    c = np.clip((noise(5, 7, 6, 3) - .47) * 5.5, 0, 1)[..., None] * np.clip(1.25 - v * 2.0, 0, 1)[..., None]
    img = sky * (1 - c) + np.array([1, .97, .92]) * c
    pal = [(.36, .60, .24), (.55, .72, .25), (.82, .76, .26), (.24, .49, .25), (.68, .54, .25), (.45, .68, .33), (.86, .47, .32), (.62, .36, .55)]
    for l in range(7):
        base = .40 + l * .085; hgt = base + .05 * np.sin(u[0] * (5 + l * 2.3) + l * 1.9) + .03 * np.sin(u[0] * 17 + l * 5); 
        cell = (np.floor(u * (30 - l * 2) + 2.0 * np.sin(v * 23 + l)) * 7 + np.floor((v - hgt[None]) * (95 - 9 * l) + 1.3 * np.sin(u * 11 + l)) * 13 + l * 3).astype(int)
        col = np.array(pal)[cell % len(pal)] * (0.72 + .05 * l) * (1 - .22 * (((v - hgt[None]) * 700 + u * 260) % 6 < 2))[..., None]
        haze = .55 * (1 - l / 6); col = col * (1 - haze) + np.array([.72, .82, .90]) * haze
        m = (v > hgt[None])[..., None]; img = np.where(m, col, img)
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    def tree(x, y, r):
        for k in range(26):
            a = random.random() * 6.28; q = random.random()**.5 * r; g = random.randint(70, 150); s = r * .33
            d.ellipse([x + q * math.cos(a) - s, y + q * math.sin(a) * .9 - s, x + q * math.cos(a) + s, y + q * math.sin(a) * .9 + s], fill=(g // 2, g, g // 3))
    for _ in range(230): y = random.uniform(.55, .99); tree(random.uniform(0, 1) * W, y * H, 7 * S + 26 * S * (y - .5) * random.uniform(.5, 1.2))
    # viaduct and train
    y0, y1 = int(.60 * H), int(.80 * H); st = (226, 200, 160)
    d.rectangle([0, y0, W, y0 + 26 * S], fill=st); d.rectangle([0, y0 + 24 * S, W, y0 + 28 * S], fill=(150, 124, 96))
    n = 17; aw = W / n
    for i in range(n + 1):
        x = i * aw; d.rectangle([x - 11 * S, y0 + 26 * S, x + 11 * S, y1 + 20 * S], fill=(214, 186, 146)); d.rectangle([x + 4 * S, y0 + 26 * S, x + 11 * S, y1 + 20 * S], fill=(172, 142, 108))
    for i in range(n):
        x = (i + .5) * aw; r = aw / 2 - 11 * S
        for q in range(0, 181, 3):
            for rr in np.arange(r, r * 1.5, 1.5 * S):
                px, py = x + rr * math.cos(math.radians(q)), y0 + 28 * S + r - rr * math.sin(math.radians(q))
                if py > y0 + 26 * S and abs(px - x) < aw / 2: d.ellipse([px - S * 1.5, py - S * 1.5, px + S * 1.5, py + S * 1.5], fill=st)
    for y in range(y0, y0 + 26 * S, 8 * S):
        for x in range(0, W, 26 * S): o = (y // (8 * S)) % 2 * 13 * S; d.line([x + o, y, x + o, y + 8 * S], fill=(186, 158, 122), width=S); 
        d.line([0, y, W, y], fill=(186, 158, 122), width=S)
    ty = y0 - 34 * S
    for i in range(6): x = W * .22 + i * 118 * S; d.rounded_rectangle([x, ty, x + 108 * S, ty + 32 * S], 6 * S, fill=[(178, 42, 46), (232, 178, 60)][i % 2]); [d.rectangle([x + 9 * S + k * 16 * S, ty + 7 * S, x + 19 * S + k * 16 * S, ty + 17 * S], fill=(240, 236, 205)) for k in range(6)]
    x = W * .22 + 6 * 118 * S; d.rectangle([x, ty - 10 * S, x + 40 * S, ty + 32 * S], fill=(38, 74, 66)); d.rounded_rectangle([x + 36 * S, ty + 2 * S, x + 130 * S, ty + 28 * S], 12 * S, fill=(38, 74, 66)); d.rectangle([x + 102 * S, ty - 18 * S, x + 114 * S, ty + 4 * S], fill=(30, 40, 40))
    for i in range(80): q = i / 80; r = (8 + 44 * q) * S; g = int(255 - 26 * random.random()); px = x + 108 * S - q * W * .36; py = ty - 26 * S - 70 * S * q**.6 + random.uniform(-8, 8) * S; d.ellipse([px - r, py - r * .7, px + r, py + r * .7], fill=(g, g, g))
    # river
    pts = [(W * (.52 + .05 * math.sin(t * 5) + .10 * (t - .5)), H * (.80 + .22 * t), (10 + 90 * t) * S) for t in np.linspace(0, 1, 160)]
    for px, py, r in pts: d.ellipse([px - r, py - r * .3, px + r, py + r * .3], fill=(84, 160, 205))
    for _ in range(700): x, y = random.random() * W, H * random.uniform(.86, 1); r = random.uniform(2, 6) * S; d.ellipse([x - r, y - r, x + r, y + r], fill=random.choice([(236, 74, 72), (250, 200, 60), (240, 240, 235), (206, 92, 180), (250, 140, 60)]))
    def balloon(cx, cy, r, cols, zig):
        n = int(r * 2.35)
        for j in range(n):
            t = j / n; w = r * (math.sqrt(max(0, 1 - ((t - .40) / .40)**2)) if t < .40 else math.cos((t - .40) / .60 * 1.33)**.85)
            for i in range(-int(w), int(w) + 1):
                a = math.asin(max(-1, min(1, i / max(w, 1)))); k = a / math.pi * 10
                band = int(math.floor(t * 7 + (abs((k % 1) - .5) * 1.3 if zig else 0))) if zig else int(math.floor(k))
                c0 = cols[band % len(cols)]; sh = .62 + .45 * math.cos(a - .55) * (1 - .35 * t); im.putpixel((min(W - 1, max(0, int(cx + i))), min(H - 1, max(0, int(cy - r + j)))), tuple(min(255, int(q * sh)) for q in c0))
        by = cy - r + n; d.line([cx - r * .22, by, cx - r * .12, by + r * .35], fill=(80, 60, 40), width=S); d.line([cx + r * .22, by, cx + r * .12, by + r * .35], fill=(80, 60, 40), width=S); d.rectangle([cx - r * .14, by + r * .33, cx + r * .14, by + r * .55], fill=(140, 92, 48))
    Rr, Te, Cr, Go, Pu, Bl = (226, 66, 54), (36, 154, 150), (250, 238, 212), (246, 180, 58), (134, 70, 150), (60, 104, 190)
    for a in [(.14, .30, 62, (Rr, Cr), 0), (.30, .17, 40, (Te, Go, Cr), 1), (.76, .16, 48, (Pu, Go), 0), (.89, .33, 72, (Rr, Go, Cr), 1), (.65, .34, 34, (Bl, Cr), 0), (.38, .38, 30, (Go, Rr), 0), (.06, .13, 30, (Bl, Go), 1), (.50, .27, 128, (Te, Cr, Rr, Go), 1)]: balloon(a[0] * W, a[1] * H, a[2] * S, a[3], a[4])
    im = im.resize((1600, 900), Image.LANCZOS); im.save(f"{OUT}/picture.png")
    with open(f"{OUT}/picture.rgb", "wb") as f: f.write(struct.pack("<ii", 1600, 900)); f.write(im.tobytes())
    print("assets ok")
