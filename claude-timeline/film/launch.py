"""13.33-19.33 s: Opus 4 to 4.8, the ad-free ad, Claude 5, then 5.5 turning into 5.6."""
from .core import *
from .papers import credit, cursor
RNG = np.random.default_rng(11); lin3 = lambda c: np.float32([(((c >> s) & 255) / 255) ** 2.2 for s in (16, 8, 0)])
OPUS = [("4", "22 พ.ค. 2025"), ("4.1", "5 ส.ค. 2025"), ("4.5", "24 พ.ย. 2025"), ("4.6", "5 ก.พ. 2026"), ("4.7", "16 เม.ย. 2026"), ("4.8", "28 พ.ค. 2026")]   # dates: anthropic.com/news

def ladder(c, W, H, t):
    """Six releases on six sixteenths; the version number rolls like an odometer."""
    u = t / S16; i = min(int(u), 5); v = u - i; c.clear(0xFFF3D3C2); m = max(W, H)
    for k, (cc, x, y, r) in enumerate([(0xFFD97757, .1, .85, .8), (0xFFF7E3B8, .75, .2, .7), (0xFFB9CDE0, .95, .75, .6), (0xFFEFB6A0, .3, .15, .6), (0xFFFAF1E6, .55, .55, .5)]):
        a = t * (.9 + .3 * k) + k * 2; c.drawCircle(W * x + 110 * math.cos(a), H * y + 110 * math.sin(a), m * r * .62, paint(cc, .85, MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, m * r * .22)))
    z = (1.2 if W > H else 1) * lerp(.80, 1.04, t / 1.0) + .035 * math.exp(-v * 5); c.translate(W / 2, H / 2); c.scale(z, z); w, hh = 900, 330; r = rr(-w / 2, -hh / 2, w, hh, 56); shadow(c, r, 46, 26, .22); c.drawRRect(r, paint(0xFFFFFFFF)); a = "Claude Opus "; S = 98; wa = width(a, "sansb", S, -.025); x = -w / 2 + 72; text(c, a, x, 6, "sansb", S, INK, track=-.025); xn = x + wa + 20
    c.save(); c.clipRect(skia.Rect.MakeLTRB(xn - 6, -92, xn + 230, 32), True); q = outx(v / .8)
    text(c, OPUS[i][0], xn, 6 + 130 * (1 - q), "sansb", S, CLAY, track=-.025)
    if i: text(c, OPUS[i - 1][0], xn, 6 - 130 * q, "sansb", S, CLAY, track=-.025)
    c.restore(); text(c, OPUS[i][1], x + 3, 92, "sans", 48, 0xFF7A776E)

POP = [("ลด 70%", 0xFFFFD21F, 0xFFC4161C), ("คลิกเลย!", 0xFFE5252A, 0xFFFFFFFF), ("สปอนเซอร์", 0xFF2A6BF2, 0xFFFFFFFF), ("ฟรี!!", 0xFF22B455, 0xFFFFFFFF), ("อย่าเพิ่งไป", 0xFFFFFFFF, 0xFF1B1B1B), ("ด่วน!", 0xFFFF7A1A, 0xFFFFFFFF), ("แถม 1", 0xFFB026D9, 0xFFFFFFFF), ("เหลือ 2 ชิ้น", 0xFFFFE96B, 0xFF111111)]
def ads(c, W, H, t):
    """The line from Claude's Super Bowl spot, set twice: in a pile of pop-ups, then in quiet."""
    u = t / S16
    if u < 5:
        c.clear(0xFFE9E9EE); n = int((4 + u * 11) * (1.7 if W > H else 1))
        for i in range(n):
            s, bg, fg = POP[(i * 5 + i // 8) % 8]; a = u - max(i / (1.7 if W > H else 1) - 4, -8) / 11; q = back(a * 3.2, 2.4); w = 300 + 190 * h(i, 1); hh = w * (.5 + .22 * h(i, 2)); x, y = W * (.04 + .92 * h(i, 3)), H * ((i % 7 + h(i, 4)) / 7); c.save(); c.translate(x, y); c.rotate(-9 + 18 * h(i, 5) + 1.5 * math.sin(t * 22 + i)); c.scale(q, q); r = rr(-w / 2, -hh / 2, w, hh, 14); shadow(c, r, 18, 10, .35); c.drawRRect(r, paint(bg)); sz = min(hh * .46, hh * .46 * (w - 50) / width(s, "sansb", hh * .46)); text(c, s, 0, sz * .36, "sansb", sz, fg, 1, .5)
            c.drawCircle(w / 2 - 24, -hh / 2 + 24, 16, paint(0xFF000000, .35)); [c.drawLine(w / 2 - 24 - 7, -hh / 2 + 24 - 7 * k, w / 2 - 24 + 7, -hh / 2 + 24 + 7 * k, stroke(0xFFFFFFFF, 3.5)) for k in (1, -1)]; c.restore()
        z = lerp(1.2, 1, outx(t / .2)); sh = 7 * math.exp(-t * 3); c.translate(W / 2 + sh * math.sin(t * 90), H / 2 + sh * math.cos(t * 77)); c.drawRect(skia.Rect.MakeLTRB(-W, -140, W, 140), paint(INK)); c.scale(z, z); text(c, "Ads are coming to AI.", 0, 4, "sansb", 94, 0xFFFFFFFF, 1, .5, -.03); text(c, "โฆษณากำลังจะมาอยู่ใน AI", 0, 82, "sans", 44, 0xFFB9B6AC, 1, .5); return
    v = t - 5 * S16; c.clear(IVORY); z = 1 + .03 * v; c.save(); c.translate(W / 2, H / 2); c.scale(z, z); mark(c, 0, -190, 120, CLAY, ss(0, .1, v), rot=30 * v); text(c, "But not to Claude.", 0, 26, "sansb", 106, INK, 1, .5, -.03); text(c, "แต่ไม่ใช่ที่ Claude", 0, 116, "sans", 50, 0xFF7A776E, ss(.05, .2, v), .5); c.restore(); credit(c, W, H, "โฆษณา Super Bowl ของ Claude · ก.พ. 2026", False)

N5 = 30000; _m = inside("mark", N5, 2); _r = np.hypot(_m[:, 0], _m[:, 1]); _a = np.arctan2(_m[:, 1], _m[:, 0]); _q = RNG.random((N5, 6)).astype(np.float32); _n = RNG.normal(0, 1, (N5, 2)).astype(np.float32)
def five(c, W, H, t):
    """Thirty thousand embers wind up into the mark."""
    c.clear(0xFF0B0908); e = outx(t / .75); S = lerp(300, 1530 if W > H else 1330, e) * (1 + .05 * t); wind = (1 - e) * 5.5 * (1.15 - _r) + .30 * t * (1.4 - _r); loose = (.012 + .10 * (1 - e) + .035 * _q[:, 0] ** 4 * 6 * _r); a = _a + wind; x = W / 2 + S * (_r * np.cos(a) + _n[:, 0] * loose); y = H / 2 + S * (_r * np.sin(a) + _n[:, 1] * loose)
    k = np.clip(_r / .5, 0, 1)[:, None]; cc = lin3(0xFFFFE9CF) * (1 - k) ** 2 + lin3(0xFFF0A070) * 2 * k * (1 - k) + lin3(0xFFD9552F) * k ** 2; tw = .35 + .65 * np.sin(_q[:, 1] * 40 + t * (3 + 9 * _q[:, 2])) ** 2; b = (tw * (.25 + 5.5 * _q[:, 3] ** 9))[:, None] * lerp(1.6, .95, e)
    L = points(W, H, x, y, (cc * b).astype(np.float32), .8); light(c, bloom(L, (10, .5), (46, .75)) * .8)
    c.save(); c.translate(W / 2, H / 2); z = lerp(1.3, 1, outx(t / .25)) * (1.2 if W > H else 1); c.scale(z, z); g = paint(0xFF0B0908, .55, MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 60)); c.drawRect(skia.Rect.MakeXYWH(-430, -90, 860, 190), g); text(c, "Claude 5", 0, 64, "sansb", 212, 0xFFFFFFFF, 1, .5, -.03); c.restore()
    for i, (s, d) in enumerate((("Fable 5", "9 มิ.ย."), ("Sonnet 5", "30 มิ.ย."), ("Opus 5", "24 ก.ค."))):
        v = t - i * S16 * 1.5; X = W / 2 + (i - 1) * (400 if W > H else 300); Y = H - 150 + 30 * (1 - outx(v / .3))
        if v > 0: q = ss(0, .08, v); text(c, s, X, Y, "sansb", 46, 0xFFFFFFFF, q, .5); text(c, d + " 2026", X, Y + 52, "sans", 33, 0xFFE8A48C, q, .5)

NS = 2600; _s = RNG.random((NS, 5)).astype(np.float32)
def dusk(c, W, H, a, t, sun=0.):
    """Night over a horizon. sun: how far the light has come up."""
    if a <= 0: return
    c.saveLayerAlpha(None, int(255 * clamp(a))); c.drawRect(skia.Rect.MakeWH(W, H), paint(0xFFFFFFFF, 1, Shader=skia.GradientShader.MakeLinear([skia.Point(0, 0), skia.Point(0, H)], [0xFF07070A, 0xFF100D10, mix(0xFF1B1210, 0xFF5A2A1C, sun)], [0, .55, 1])))
    x = (_s[:, 0] * 1.3 - .15 + .012 * t * _s[:, 2]) * W; y = _s[:, 1] * H * 1.05; b = (_s[:, 3] ** 7 * 5 + .10) * (.6 + .4 * np.sin(t * 5 * _s[:, 4] + 50 * _s[:, 2])); cc = (lin3(0xFFFFFFFF)[None] * (1 - _s[:, 4:5]) + lin3(0xFFF2B08C)[None] * _s[:, 4:5]) * b[:, None] * (1 - .5 * sun)
    L = bloom(points(W, H, x, y, cc.astype(np.float32), .9), (7, .8))
    if sun > 0:                                         # the limb of a world, lit from behind
        R = W * 1.55; cx, cy = W / 2, H + R - lerp(-30, .20 * min(W, H), sun); yy, xx = np.mgrid[0:H:2, 0:W:2].astype(np.float32); d = np.hypot(xx - cx, yy - cy) - R; ax = np.exp(-((xx - cx) / (W * lerp(.16, .50, sun))) ** 2); g = np.where(d > 0, np.exp(-d / 9) * 3.2 + np.exp(-d / 60) * .55 + np.exp(-d / 230) * .22, np.exp(d / 5) * 2.4) * ax * sun; h2 = np.exp(-np.hypot((xx - cx) / 2.2, d) / 34) * 5 * sun ** 2
        G = g[..., None] * lin3(0xFFF08A5C) + h2[..., None] * lin3(0xFFFFE3C4); m = (1 / (1 + np.exp(-d / 3)))[..., None]; L = L * cv2.resize(m, (W, H))[..., None] + cv2.resize(G, (W, H))
    light(c, L); c.restore()

FS = 124; NAME = "Claude Opus 5."
def nameplate(c, W, H, last, z=1., a=1., y=0., glow=0.):
    w = width(NAME + "5", "sansb", FS, -.025); c.save(); c.translate(W / 2, H / 2 + y); c.scale(z, z)
    if glow > 0: text(c, NAME + last, -w / 2, 42, "sansb", FS, p=paint(0xFFFFB48C, glow, MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 26)), track=-.025)
    text(c, NAME + last, -w / 2, 42, "sansb", FS, 0xFFFFFFFF, a, track=-.025); c.restore(); return W / 2 + (-w / 2 + width(NAME, "sansb", FS, -.025) - .025 * FS) * z, H / 2 + y + 42 * z, FS * z

def effort(c, W, H, t):
    """The effort slider goes to the top; the panel falls out of focus and only the name stays."""
    t *= 4 / 3; Z = 1.36 if W > H else 1.
    k = io((t - .30) / .36); bl = 34 * k; K = c; fl = skia.ImageFilters.Blur(max(bl, .01), max(bl, .01), skia.TileMode.kClamp); K.saveLayer(None, skia.Paint(ImageFilter=fl) if bl > .3 else skia.Paint()); K.clear(0xFFF4F1E8); K.save(); K.translate(W / 2, H / 2); z = 1.12 + .10 * t; K.scale(z, z)
    q = lerp(.56, 1, io(t / .24)); r = rr(-430, -250, 860, 520, 44); shadow(K, r, 40, 20, .13); K.drawRRect(r, paint(0xFFFFFFFF)); text(K, "Effort", -370, -160, "sans", 44, 0xFF7A776E); s = ["Medium", "High", "Xhigh", "Max"][min(int((q - .5) / .5 * 3.99), 3)]; text(K, s, 370, -160, "sansb", 50, CLAY, 1, 1)
    x0, x1 = -350, 350; y = 128; K.drawRRect(rr(x0 - 20, y - 26, x1 - x0 + 40, 52, 26), paint(0xFFE9E5D9)); K.drawRRect(rr(x0 - 20, y - 26, (x1 - x0) * q + 40, 52, 26), paint(CLAY)); [K.drawCircle(lerp(x0, x1, i / 4), y, 6, paint(0xFFFFFFFF if i / 4 < q else 0xFFC9C4B4)) for i in range(5)]; kx = lerp(x0, x1, q); K.drawCircle(kx, y + 6, 40, paint(0xFF000000, .22, MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 12))); K.drawCircle(kx, y, 39, paint(0xFFFFFFFF)); K.restore(); K.restore()
    dusk(c, W, H, ss(.34, .64, t), t); w = mix(INK, 0xFFFFFFFF, ss(.36, .52, t)); z = lerp(.62, Z, io((t - .22) / .44)); wd = width(NAME + "5", "sansb", FS, -.025); c.save(); c.translate(W / 2, H / 2 - 34 * (1 - k)); c.scale(z, z); text(c, NAME + "5", -wd / 2, 42, "sansb", FS, w, track=-.025); c.restore()

NB = 9000; _g = inside("glyph", NB, 4); _b = RNG.random((NB, 5)).astype(np.float32)
T_BURST, T_LIGHT = 3 * S16, 7 * S16                    # 18.0 s and the drop at 18.667
def six(c, W, H, t):
    """5.5 bursts into 5.6 on the last accent before the drop; on the drop the light comes over the edge."""
    Z = 1.36 if W > H else 1.; v, w = t - T_BURST, t - T_LIGHT; sun = .95 * outx(w / .55) + .05 * lin(0, .7, w) if w > 0 else .10 * ss(0, T_LIGHT - T_BURST, v); dusk(c, W, H, 1, t + .5, sun)
    z = Z * (1 + .03 * t + (.10 * math.exp(-w * 7) if w > 0 else .07 * math.exp(-v * 9) if v > 0 else 0)); x, y, f = nameplate(c, W, H, "5" if v < 0 else "6", z, 1, 0, .5 * math.exp(-max(v, 0) * 3) * (v > 0) + .35 * sun)
    if v >= 0:
        s = outx(v / 1.5); an = _b[:, 0] * 2 * np.pi; sp = (40 + 760 * _b[:, 1] ** 2.2); px = x + _g[:, 0] * f + np.cos(an + .9 * s * (_b[:, 4] - .5)) * sp * s; py = y + _g[:, 1] * f + np.sin(an) * sp * s * .92 - 40 * s * _b[:, 2]; b = (np.exp(-v * (1.2 + 3.2 * _b[:, 3])) * (.25 + 2.6 * _b[:, 2] ** 5) * (.5 + .5 * np.sin(v * 30 * _b[:, 4] + _b[:, 0] * 9)))[:, None]
        light(c, bloom(points(W, H, px, py, (b * (lin3(0xFFFFD9BC) * (1 - _b[:, 1:2]) + lin3(0xFFE8703F) * _b[:, 1:2])).astype(np.float32), .8), (9, .7), (40, .4 * math.exp(-v * 4) * 3)))
    for a, g in ((v, .30), (w, .55)):
        if 0 <= a < .16: c.drawRect(skia.Rect.MakeWH(W, H), paint(0xFFFFE3CF, g * (1 - a / .16) ** 2))
