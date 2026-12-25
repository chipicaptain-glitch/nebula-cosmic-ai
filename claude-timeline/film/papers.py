"""0-13.33 s: Claude to Claude 3.7, each over a paper that studied it, then Claude Code."""
from .core import *

def title(c, W, H, name, year, t, dark, band=True, face_="sansb", size=212, cy=None, year_col=CLAY, gone=0.):
    """Big name in a clear band; lands from slightly larger and out of focus."""
    cy = H / 2 if cy is None else cy; k = 1.22 if W > H else 1.; size *= k; bg, fg = (INK, 0xFFFAF9F5) if dark else (IVORY, INK); e = outx(t / .22); z = lerp(1.32, 1, e) * (1 + .012 * min(t, 2)); bl = 16 * (1 - outx(t / .13))
    if band: c.drawRect(skia.Rect.MakeLTRB(0, cy - 200 * k ** .5, W, cy + 200 * k ** .5), paint(bg))
    size = min(size, size * (W - 90) / width(name, face_, size, -.03)); c.save(); c.translate(W / 2, cy); c.scale(z, z)
    f = dict(MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, bl)) if bl > .4 else {}
    text(c, name, 0, size * .28, face_, size, al=.5, track=-.03, p=paint(fg, 1, **f)); text(c, str(year), 0, 146 * k ** .7, "mono", 50 * k ** .5, al=.5, p=paint(year_col, 1, **f)); c.restore()

def credit(c, W, H, s, dark, a=1., fade=True):
    bg, fg = (INK, 0xFFFAF9F5) if dark else (IVORY, INK); y = H - (62 if H <= W * 1.2 else 210)
    if fade: c.drawRect(skia.Rect.MakeLTRB(0, y - 190, W, H), paint(0xFFFFFFFF, a, Shader=skia.GradientShader.MakeLinear([skia.Point(0, y - 190), skia.Point(0, H)], [bg & 0xFFFFFF, col(bg, .93), bg], [0, (130 / (H - y + 190)), 1])))
    text(c, s, W / 2, y + 6, "sans", 33, fg, a * .92, .5)

def scroll(t, d):                                       # a push on every beat, slowing between them
    return sum(d * outx((t - i * BEAT) / .5) for i in range(4) if t > i * BEAT) + 5 * t

def paper_shot(name, year, pdf, dark, label, start, step, cuts):
    p0, x0, y0 = start
    def draw(c, W, H, t):
        u = t / S16; c.clear(INK if dark else IVORY)
        for a, b, pg, A, B, keep in cuts:
            if a <= u < b:
                q = (u - a) / (b - a); e = lerp(outx(q * 1.5), q, .35); x, y, z = (lerp(m, n, e) for m, n in zip(A, B)); x, z = (lerp(x, 306, .72), z * 1.02) if W > H else (x, z); z *= 1 + .10 * math.exp(-(u - a) * 1.6)
                paper(c, W, H, pdf, pg, x, y, z, dark, 1)
                if u - a < keep: title(c, W, H, name, year, 1.4, dark)
                return credit(c, W, H, label, dark)
        z = (3.5 if W > H else 2.86) * lerp(2.3, 1, outx(t / .42)); y = y0 + scroll(t, step)
        paper(c, W, H, pdf, p0, x0, y, z, dark, 1); title(c, W, H, name, year, t, dark); credit(c, W, H, label, dark, ss(.1, .3, t))
    return draw

claude1 = paper_shot("Claude", 2023, "cai", False, "งานวิจัย: Constitutional AI (2022)", (0, 306, 225), 62, [
    (8, 12, 1, (225, 150, 4.7), (330, 165, 4.1), 1), (12, 15, 2, (232, 170, 4.4), (268, 148, 5.0), 0)])
claude2 = paper_shot("Claude 2", 2023, "syco", True, "งานวิจัย: Sycophancy in Language Models (2023)", (0, 306, 210), 58, [
    (8, 12, 2, (190, 130, 5.0), (400, 140, 4.6), 1), (12, 15, 6, (190, 118, 5.6), (420, 118, 5.0), 0)])
claude3 = paper_shot("Claude 3", 2024, "faking", False, "งานวิจัย: Alignment Faking กับ Claude 3 Opus (2024)", (0, 306, 230), 60, [
    (8, 12, 3, (170, 150, 4.3), (330, 150, 3.7), 1), (12, 15, 4, (215, 110, 4.3), (330, 118, 3.9), 0)])
_c37 = paper_shot("Claude 3.7", 2025, "cot", True, "งานวิจัย: Reasoning Models Don’t Always Say… (2025)", (0, 306, 225), 66, [])
def claude37(c, W, H, t):
    u = t / S16
    if u < 4 or u >= 7: return _c37(c, W, H, t)
    q = (u - 4) / 3; e = lerp(outx(q * 1.3), q, .5); c.clear(INK); paper(c, W, H, "cot", 1, lerp(290, 322, e) if W > H else lerp(212, 388, e), 160, 4.3 if W > H else 3.4, True); u < 5 and title(c, W, H, "Claude 3.7", 2025, 1.2, True); credit(c, W, H, "งานวิจัย: Reasoning Models Don’t Always Say… (2025)", True)

# ---- Claude 3.5: bars of cut paper that move like a level meter, then how computer use works ----------------
@functools.lru_cache(1)
def fibre():
    r = np.random.default_rng(3); n = r.normal(0, 1, (512, 512)); f = np.fft.fft2(n); k = np.hypot(np.fft.fftfreq(512)[:, None] * 1.0, np.fft.fftfreq(512)[None] * 6); n = np.fft.ifft2(f / (1 + (k * 60) ** 1.3)).real; n = n / n.std() * .5 + r.normal(0, .55, n.shape)
    a = np.zeros((512, 512, 4), np.uint8); a[..., :3] = np.where(n[..., None] > 0, 255, 0); a[..., 3] = np.clip(np.abs(n) * 17, 0, 60); a[..., :3] = (a[..., :3] * (a[..., 3:] / 255.)).astype(np.uint8); return to_image(a)
def fibre_paint(a=1., s=1.6): return paint(0xFF000000, a, Shader=fibre().makeShader(skia.TileMode.kRepeat, skia.TileMode.kRepeat, skia.SamplingOptions(skia.FilterMode.kLinear), skia.Matrix.Scale(s, s)))
CLAYS = [0xFFD97757, 0xFFC6613F, 0xFFE8A48C, 0xFFB5553A, 0xFFD97757, 0xFFEFC4B1]
def claude35(c, W, H, t):
    u = t / S16
    if u >= 8: return use(c, W, H, t - 8 * S16, u)
    c.clear(INK); cy = H / 2 + 40; n = int(H / 118) + 2; z = lerp(1.35, 1, outx(t / .4))
    for i in range(-n, n):
        k = i + .5; pulse = math.exp(-((t % BEAT) / BEAT) * 3.2); th = 26 + 62 * h(i, 1) * (.45 + .55 * pulse * (.4 + h(i, int(t / BEAT) + 5))); y = cy + (k * 104 + 14 * math.sin(t * .9 + i)) * z + (70 if k > 0 else -70)
        r = skia.Rect.MakeXYWH(-20 + 40 * (h(i, 9) - .5), y - th / 2, W + 40, th); g = skia.GradientShader.MakeLinear([skia.Point(0, 0), skia.Point(W, 0)], [CLAYS[i % 6], mix(CLAYS[i % 6], INK, .62 * h(i, 3))] if i % 2 else [mix(CLAYS[i % 6], INK, .62 * h(i, 3)), CLAYS[i % 6]])
        c.drawRect(r, paint(0xFFFFFFFF, 1, Shader=g)); c.save(); c.clipRect(r); c.translate(h(i, 2) * 300 - 300, h(i, 4) * 300 - 300 + y); c.drawRect(skia.Rect.MakeXYWH(-10, -900, W + 700, 2000), fibre_paint()); c.restore()
    title(c, W, H, "Claude 3.5", 2024, t, True, cy=cy); mark(c, W / 2, cy - 330, 190 * lerp(1.5, 1, outx(t / .3)), 0xFFFAF9F5, rot=lerp(-60, 0, outx(t / .5)) + 6 * t); credit(c, W, H, "ต.ค. 2024: เริ่มใช้คอมพิวเตอร์ได้เอง", True, ss(.35, .6, t))

def arrow(c, x, y0, y1, a=1.): c.drawLine(x, y0, x, y1 - 6, stroke(0xFF8C8A82, 5, a)); p = skia.Path(); p.moveTo(x - 13, y1 - 20); p.lineTo(x, y1 - 2); p.lineTo(x + 13, y1 - 20); c.drawPath(p, stroke(0xFF8C8A82, 5, a))
def cursor(c, x, y, s=1., dark=False):
    p = skia.Path(); [p.lineTo(*q) if i else p.moveTo(*q) for i, q in enumerate([(0, 0), (0, 40), (9.5, 31), (16, 46), (23, 43), (16.5, 28.5), (29, 28.5)])]; p.close(); c.save(); c.translate(x, y); c.scale(s, s)
    c.drawPath(p, paint(0xFF000000, .35, MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 5))); c.drawPath(p, stroke(0xFFFFFFFF, 5)); c.drawPath(p, paint(0xFF141413)); c.restore()
def window(c, x, y, w, hh, hot=0.):
    """A small web form; the button lights up when it is pressed."""
    r = rr(x, y, w, hh, 22); shadow(c, r, 26, 14, .35); c.drawRRect(r, paint(0xFFFFFFFF)); c.save(); c.clipRRect(r, True); c.drawRect(skia.Rect.MakeXYWH(x, y, w, 46), paint(0xFFEDEAE0)); [c.drawCircle(x + 30 + i * 26, y + 23, 7, paint(k)) for i, k in enumerate((0xFFD97757, 0xFFE3B36B, 0xFF9DB08A))]; c.restore()
    for i, q in enumerate((.62, .8, .45)): c.drawRRect(rr(x + 38, y + 78 + i * 36, (w - 76) * q, 15, 7), paint(0xFFDAD6C8 if i else 0xFF5E5C55))
    b = rr(x + w - 238, y + hh - 92, 200, 58, 14); c.drawRRect(b, paint(mix(CLAY, 0xFF9C4526, hot))); text(c, "ส่งฟอร์ม", x + w - 138, y + hh - 53, "sansb", 27, 0xFFFFFFFF, 1, .5); return x + w - 138, y + hh - 63
def use(c, W, H, t, u):
    """How computer use works: look, count pixels, click. Three stops down one column."""
    k = 0 if u < 10 else 1 if u < 12 else 2; v = u - (8, 10, 12)[k]; c.clear(SLATE); X = W / 2 + 175; L0 = X - 270 - 340 if W > H else 74; gap = 700; yy = k * gap + lerp(60, 0, outx(v * .5)) + 7 * v; c.translate(0, H / 2 - yy)
    for i in range(3):
        y = i * gap; x = X - 270; arrow(c, X, y - 420, y - 205); text(c, str(i + 1), L0, y - 70, "mono", 54, CLAY)
        for j, s in enumerate((("ถ่ายภาพ", "หน้าจอ"), ("นับพิกเซล", "หาตำแหน่ง"), ("เลื่อนเมาส์", "แล้วคลิก"))[i]): text(c, s, L0, y + 10 + j * 62, "sansb", 50, 0xFFFAF9F5)
        hot = 1. if i == 2 and k == 2 and v > .9 else 0.; bx, by = window(c, x, y - 190, 540, 350, hot)
        if i == 0: q = clamp(v / 1.6) if k == 0 else 1; c.drawRRect(rr(x - 12, y - 202, 564, 374, 30), stroke(CLAY, 6)); c.drawRect(skia.Rect.MakeXYWH(x, y - 190 + 340 * q, 540, 6), paint(CLAY, .9 if q < 1 else 0))
        if i == 1:
            q = outx(v / 1.3) if k == 1 else 1.; [c.drawLine(x + g * 30, y - 190, x + g * 30, y + 160, stroke(CLAY, 1.5, .28)) for g in range(1, 18)]; [c.drawLine(x, y - 190 + g * 30, x + 540, y - 190 + g * 30, stroke(CLAY, 1.5, .28)) for g in range(1, 12)]
            c.drawLine(x, by, x + (bx - x) * q, by, stroke(CLAY, 5)); c.drawLine(bx, y - 190, bx, y - 190 + (by - y + 190) * q, stroke(CLAY, 5)); n = outx(int(v * 10 + 1e-3) / 13) if k == 1 else 1.; s = f"x={int(812 * n)}  y={int(508 * n)}"; c.drawRRect(rr(x + 20, by - 66, 290, 50, 10), paint(INK)); text(c, s, x + 165, by - 31, "mono", 27, 0xFFFAF9F5, 1, .5)
        if i == 2:
            q = io(v / .9) if k == 2 else 0; 
            if hot: r = outx((v - .9) / 1.6); c.drawCircle(bx, by, 20 + 95 * r, stroke(CLAY, 7, 1 - r))
            cursor(c, lerp(x + 120, bx, q), lerp(y - 60, by, q), 1.6)
    if u >= 15: c.resetMatrix(); title(c, W, H, "Claude 3.5", 2024, 1.4, False)

# ---- Claude Code: the name, then a terminal ------------------------------------------------------------------
def code(c, W, H, t):
    u = t / S16
    if u < 4.0:
        c.clear(IVORY); s = "Claude Code"; n = clamp(int(t / .028) + 1, 0, len(s)); w = width(s, "sansb", 142, -.03); z = 1 + .02 * t; c.translate(W / 2, H / 2); c.scale(z, z); x = text(c, s[:int(n)], -w / 2, 48, "sansb", 142, INK, track=-.03)
        c.drawRect(skia.Rect.MakeXYWH(-w / 2 + x + 16, -62, 12, 124), paint(CLAY)); return
    v = t - 4 * S16; c.clear(CLAY); c.translate(W / 2, H / 2); z = lerp(1.12, 1.03, outx(v / .3)); c.scale(z, z); c.rotate(-2.2); w, hh = 940, 760; r = rr(-w / 2, -hh / 2, w, hh, 30); shadow(c, r, 40, 26, .4); c.drawRRect(r, paint(INK)); [c.drawCircle(-w / 2 + 44 + i * 34, -hh / 2 + 42, 9, paint(0xFF5E5C55)) for i in range(3)]
    L = [("$ claude", 0xFFFAF9F5), ("", 0), ("  อ่านโค้ดทั้งโปรเจกต์…", 0xFFB0AEA5), ("  แก้ 3 ไฟล์", 0xFFB0AEA5), ("  รันเทสต์", 0xFFB0AEA5), ("  ✓ ผ่านหมด", 0xFF9DB08A), ("", 0), ("> ทำอะไรต่อดี", 0xFFE8A48C)]
    for i, (s, k) in enumerate(L):
        a = v - .012 - i * .045
        if a > 0 and s: s = s.replace("✓ ", ""); text(c, s[:int(a / .008) + 1], -w / 2 + 60, -hh / 2 + 150 + i * 76, "mono", 46, k); 
    if v > .2: mark(c, w / 2 - 120, -hh / 2 + 128, 96, CLAY, rot=v * 200)
