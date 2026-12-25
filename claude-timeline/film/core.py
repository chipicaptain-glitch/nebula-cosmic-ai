"""Drawing kit: time, easing, text shaping (Thai included), papers, motion blur. Everything is a pure function of time."""
import math, os, functools
import numpy as np, skia, uharfbuzz as hb

FPS = 60
BEAT = 60 / 90; S16 = BEAT / 4; BAR = BEAT * 4          # 90 BPM; every cut sits on a sixteenth
IVORY, INK, CLAY, SLATE = 0xFFFAF9F5, 0xFF141413, 0xFFD97757, 0xFF2B2A27
BUILD = os.environ.get("CT_BUILD", os.path.join(os.path.dirname(__file__), "..", "build"))

clamp = lambda x, a=0., b=1.: a if x < a else b if x > b else x
lerp = lambda a, b, x: a + (b - a) * x
def ss(a, b, x): x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x)
def lin(a, b, x): return clamp((x - a) / (b - a))
out = lambda x, p=4: 1 - (1 - clamp(x)) ** p
outx = lambda x: 1. if x >= 1 else 1 - 2 ** (-10 * max(x, 0))
def io(x, p=3): x = clamp(x); return .5 * (2 * x) ** p if x < .5 else 1 - .5 * (2 - 2 * x) ** p
def back(x, s=1.7): x = clamp(x) - 1; return 1 + x * x * ((s + 1) * x + s)
def h(i, k=0):                                          # repeatable random number in 0..1
    x = math.sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453; return x - math.floor(x)

def col(c, a=1.): return ((int(((c >> 24) & 255) * clamp(a)) << 24) | (c & 0xFFFFFF))
def mix(a, b, x): return 0xFF000000 | sum(int(round(lerp((a >> s) & 255, (b >> s) & 255, clamp(x)))) << s for s in (0, 8, 16))
def paint(c=INK, a=1., **k):
    p = skia.Paint(AntiAlias=True, Color=col(c, a)); [getattr(p, "set" + n)(v) for n, v in k.items()]; return p
def stroke(c, w, a=1., cap=True): return paint(c, a, Style=skia.Paint.kStroke_Style, StrokeWidth=w, StrokeCap=skia.Paint.kRound_Cap if cap else skia.Paint.kButt_Cap, StrokeJoin=skia.Paint.kRound_Join)
def rr(x, y, w, hh, r): return skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x, y, w, hh), r, r)
def shadow(c, r, blur=30, dy=14, a=.25): c.drawRRect(r.makeOffset(0, dy), paint(0xFF000000, a, MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur)))

# ---- text -------------------------------------------------------------------------------------------------
@functools.lru_cache(None)
def face(name):
    f = f"{BUILD}/fonts/{name}.ttf"; return skia.Typeface.MakeFromFile(f), hb.Font(hb.Face(hb.Blob.from_file_path(f)))
THAI = {"sans": "thai", "sansb": "thaib", "mono": "thai", "serif": "thaib", "serifb": "thaib"}
@functools.lru_cache(4096)
def shape(s, name, size, track=0.):
    """-> (blob, width). Thai runs use the Thai face; marks are placed by HarfBuzz."""
    runs = []
    for ch in s:
        th = "\u0e00" <= ch <= "\u0e7f"
        if ch == " " and runs: th = runs[-1][0]
        if runs and runs[-1][0] == th: runs[-1][1] += ch
        else: runs.append([th, ch])
    b = skia.TextBlobBuilder(); x = 0.
    for th, r in runs:
        tf, hf = face(THAI[name] if th else name); sz = size * (1.04 if th else 1); k = sz / hf.face.upem
        buf = hb.Buffer(); buf.add_str(r); buf.guess_segment_properties(); hb.shape(hf, buf)
        f = skia.Font(tf, sz); f.setSubpixel(True); f.setHinting(skia.FontHinting.kNone); f.setEdging(skia.Font.Edging.kAntiAlias)
        g, p = [], []
        for i, q in zip(buf.glyph_infos, buf.glyph_positions):
            g.append(i.codepoint); p.append(skia.Point(x + q.x_offset * k, -q.y_offset * k)); x += q.x_advance * k + (track * sz if q.x_advance else 0)
        b.allocRunPos(f, g, p)
    return b.make(), x - track * size
def width(s, name, size, track=0.): return shape(s, name, size, track)[1]
def text(c, s, x, y, name="sans", size=40, color=INK, a=1., al=0., track=0., p=None):
    """Baseline at y; al: 0 left, .5 centre, 1 right."""
    if not s or a <= 0: return 0
    b, w = shape(s, name, size, track); c.drawTextBlob(b, x - w * al, y, p or paint(color, a)); return w

@functools.lru_cache(None)
def spark():
    """The Claude mark (outline from simple-icons), centred on 0,0 and one unit wide."""
    from fontTools.svgLib.path import parse_path
    from fontTools.pens.basePen import BasePen
    import re
    P = skia.Path()
    class Pen(BasePen):
        def _moveTo(s, p): P.moveTo(*p)
        def _lineTo(s, p): P.lineTo(*p)
        def _curveToOne(s, a, b, q): P.cubicTo(*a, *b, *q)
        def _closePath(s): P.close()
        def _endPath(s): pass
    parse_path(re.search(r' d="([^"]+)"', open(f"{BUILD}/claude.svg").read()).group(1), Pen(None))
    b = P.getBounds(); m = skia.Matrix(); m.setScale(1 / b.width(), 1 / b.width()); m.preTranslate(-b.centerX(), -b.centerY()); P.transform(m); return P
def mark(c, x, y, size, color=CLAY, a=1., rot=0.):
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(size, size); c.drawPath(spark(), paint(color, a)); c.restore()

# ---- pages of real papers -----------------------------------------------------------------------------------
MIP = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)
def to_image(a): return skia.Image.fromarray(np.ascontiguousarray(a), colorType=skia.kRGBA_8888_ColorType, copy=True)
@functools.lru_cache(24)
def page(pdf, n, dark, res=6.0):
    """One page of a PDF as an image: warm paper, or inverted with its hues kept."""
    import pymupdf
    px = pymupdf.open(f"{BUILD}/papers/{pdf}.pdf")[n].get_pixmap(matrix=pymupdf.Matrix(res, res)); a = np.frombuffer(px.samples, np.uint8).reshape(px.height, px.width, 3).astype(np.float32) / 255
    if dark: y = a @ np.float32([.3, .59, .11]); a = np.clip(1 - 2 * y[..., None] + a, 0, 1); a = np.float32([.078, .078, .075]) + a * np.float32([.90, .895, .87])
    else: a = np.float32([.05, .05, .048]) + a * np.float32([.9304, .9265, .9128])
    o = np.full((*a.shape[:2], 4), 255, np.uint8); o[..., :3] = np.clip(a * 255 + .5, 0, 255); return to_image(o).withDefaultMipmaps()
def paper(c, W, H, pdf, n, x, y, z, dark, more=0):
    """Page n with its point (x, y), in PDF points, at the centre of the frame, z pixels per point; `more` pages follow below."""
    for i in range(-1 if n else 0, more + 1):
        im = page(pdf, n + i, dark); s = z * 612 / im.width(); top = H / 2 - y * z + i * (im.height() * s)
        if top > H or top + im.height() * s < 0: continue
        c.drawImageRect(im, skia.Rect.MakeXYWH(W / 2 - x * z, top, 612 * z, im.height() * s), MIP)

# ---- frames -------------------------------------------------------------------------------------------------
_L = np.power(np.arange(256, dtype=np.float32) / 255, 2.2); _G = (np.power(np.linspace(0, 1, 4097), 1 / 2.2) * 255).astype(np.float32)
class Canvas:
    def __init__(s, W, H): s.W, s.H = W, H; s.buf = np.zeros((H, W, 4), np.uint8); s.surf = skia.Surface(s.buf, colorType=skia.kRGBA_8888_ColorType); s.c = s.surf.getCanvas(); s.n = np.random.default_rng(5).random((H, W, 1), np.float32)
    def frame(s, draw, t, K=1, shutter=.6 / FPS):
        """K samples across the shutter, averaged in linear light."""
        if K == 1: s.c.save(); draw(s.c, s.W, s.H, t); s.c.restore(); return s.buf[..., :3].copy()
        acc = np.zeros((s.H, s.W, 3), np.float32)
        for k in range(K): s.c.save(); draw(s.c, s.W, s.H, t + shutter * (k + .5) / K); s.c.restore(); acc += _L[s.buf[..., :3]]
        return np.clip(_G[(acc * (4096 / K)).astype(np.int32)] + s.n - .02, 0, 255).astype(np.uint8)

# ---- light: points added up in float, then bloomed --------------------------------------------------------------
import cv2
def points(W, H, x, y, rgb, r=1.):
    """Add soft points; x, y arrays in pixels, rgb (n, 3) linear light."""
    L = np.zeros((H * W, 3), np.float32); X, Y = x - .5, y - .5; ix, iy = np.floor(X).astype(np.int64), np.floor(Y).astype(np.int64); fx, fy = X - ix, Y - iy
    for dx in (0, 1):
        for dy in (0, 1):
            u, v = ix + dx, iy + dy; m = (u >= 0) & (u < W) & (v >= 0) & (v < H); w = (fx if dx else 1 - fx)[m] * (fy if dy else 1 - fy)[m]; k = v[m] * W + u[m]
            for c in range(3): L[:, c] += np.bincount(k, w * rgb[m, c], H * W).astype(np.float32)
    L = L.reshape(H, W, 3); return cv2.GaussianBlur(L, (0, 0), r) * (2 * math.pi * r * r + 1) * .5 if r > .3 else L
def bloom(L, *lv):
    """lv: (sigma, gain) pairs, done at quarter size."""
    H, W = L.shape[:2]; q = cv2.resize(L, (W // 4, H // 4), interpolation=cv2.INTER_AREA); o = L.copy()
    for s, g in lv: o += g * cv2.resize(cv2.GaussianBlur(q, (0, 0), s / 4), (W, H), interpolation=cv2.INTER_LINEAR)
    return o
def light(c, L, a=1.):
    """Add linear light onto the canvas (film curve, then screen)."""
    v = 1 - np.exp(-np.maximum(L, 0) * a * 1.4); o = np.full((*L.shape[:2], 4), 255, np.uint8); o[..., :3] = np.power(v, 1 / 2.2) * 255; c.drawImage(to_image(o), 0, 0, skia.SamplingOptions(), skia.Paint(BlendMode=skia.BlendMode.kScreen))
@functools.lru_cache(16)
def inside(kind, n, seed=1, size=400, ch="5", name="sansb"):
    """n random points inside the mark (unit wide) or a glyph (1 em, x from its left edge, baseline 0)."""
    a = np.zeros((900, 900, 4), np.uint8); s = skia.Surface(a, colorType=skia.kRGBA_8888_ColorType); c = s.getCanvas()
    if kind == "mark": mark(c, 450, 450, 860, 0xFFFFFFFF); k, ox, oy = 860, 450, 450
    else: text(c, ch, 100, 700, name, 700, 0xFFFFFFFF); k, ox, oy = 700, 100, 700
    v, u = np.nonzero(a[..., 3] > 128); g = np.random.default_rng(seed); i = g.integers(0, len(u), n); return np.stack([(u[i] + g.random(n) - ox) / k, (v[i] + g.random(n) - oy) / k], 1).astype(np.float32)
