"""19.33 s on: four things people did with Claude, then the wall of this film's own frames."""
import json, glob
from .core import *
from .papers import cursor
from .launch import lin3

def cap(c, W, H, main, sub, t, dark=True, shade=True):
    """Caption: one bold line, one quiet line."""
    fg, q = (0xFFFFFFFF if dark else INK), outx((t - .05) / .3); y = H - (118 if H <= W * 1.2 else 330)
    if shade: c.drawRect(skia.Rect.MakeLTRB(0, y - 230, W, H), paint(0xFFFFFFFF, 1, Shader=skia.GradientShader.MakeLinear([skia.Point(0, y - 230), skia.Point(0, H)], [0x00000000, 0xA8000000, 0xC8000000] if dark else [0x00FAF9F5, 0xF0FAF9F5, 0xFFFAF9F5], [0, 210 / (H - y + 230), 1])))
    s = min(58, 58 * (W - 100) / width(main, "sansb", 58, -.01)); text(c, main, W / 2, y + 24 * (1 - q), "sansb", s, fg, q, .5, -.01); text(c, sub, W / 2, y + 60 + 24 * (1 - q), "sans", min(37, 37 * (W - 100) / width(sub, "sans", 37)), 0xFFEBC3B1 if dark else 0xFF7A776E, q, .5)
def tag(c, W, H, dark=True): text(c, "ภาพจำลอง", 44, 50 if H <= W * 1.2 else 150, "sans", 27, 0xFFFFFFFF if dark else INK, .62)

# ---- frames made by the 3D renderer in world/ --------------------------------------------------------------------
@functools.lru_cache(4)
def world(scene, W, H):
    for w, hh in ((W, H), (W // 2, H // 2)):
        f = f"{BUILD}/scenes/{scene}_{w}x{hh}"
        if os.path.exists(f + ".raw"):
            L = [json.loads(l) for l in open(f + ".log") if l.startswith("{")]; way = [l["way"] for l in L if "way" in l]; cam = [l for l in L if "t" in l]; return np.memmap(f + ".raw", np.uint8, "r").reshape(-1, hh, w, 3), cam, np.float32(way[0]) if way else None
    raise FileNotFoundError(f"run render.sh first: no {scene} frames for {W}x{H}")
@functools.lru_cache(2)
def world_image(scene, W, H, i):
    a = world(scene, W, H)[0]; o = np.full((*a.shape[1:3], 4), 255, np.uint8); o[..., :3] = a[min(i, len(a) - 1)]; return to_image(o)
def backdrop(c, scene, W, H, t): c.drawImageRect(world_image(scene, W, H, int(max(t, 0) * FPS + 1e-3)), skia.Rect.MakeWH(W, H), skia.SamplingOptions(skia.CubicResampler.Mitchell()))
def camera(scene, W, H, t):
    cam = world(scene, W, H)[1]; x = clamp(t * FPS, 0, len(cam) - 1.001); i = int(x); q = x - i; return {k: np.float32(cam[i][k]) * (1 - q) + np.float32(cam[i + 1][k]) * q for k in ("pos", "r", "u", "f", "tx", "s")}
def project(P, m, W, H):
    d = np.float32(P) - m["pos"]; z = d @ m["f"]; k = 1 / np.maximum(z, 1e-3) / m["tx"] * W / 2; return np.stack([W / 2 + d @ m["r"] * k, H / 2 - d @ m["u"] * k, z, k], 1)

# ---- 1. the jigsaw --------------------------------------------------------------------------------------------------
NX, NY, PC = 10, 6, 150
@functools.lru_cache(1)
def picture():
    d = np.fromfile(f"{BUILD}/picture.rgb", np.uint8); w, hh = d[:8].view(np.int32); a = d[8:].reshape(hh, w, 3)[:, 50:1550]; o = np.full((*a.shape[:2], 4), 255, np.uint8); o[..., :3] = a; return to_image(o).withDefaultMipmaps()
def edge(p, x0, y0, x1, y1, s):
    """One side of a piece, with a tab (s = +-1) or none."""
    if not s: return p.lineTo(x1, y1)
    dx, dy = x1 - x0, y1 - y0; nx, ny = dy * s, -dx * s; P = lambda a, b: (x0 + dx * a + nx * b, y0 + dy * a + ny * b)
    p.cubicTo(*P(.2, .02), *P(.46, -.05), *P(.40, .07)); p.cubicTo(*P(.30, .27), *P(.70, .27), *P(.60, .07)); p.cubicTo(*P(.54, -.05), *P(.8, .02), *P(1, 0))
@functools.lru_cache(None)
def piece(i, j):
    """Outline in picture pixels, origin at the piece's centre."""
    H_ = lambda a, b: 0 if b in (0, NY) else (1 if h(a, b + 50) > .5 else -1); V_ = lambda a, b: 0 if a in (0, NX) else (1 if h(b, a + 90) > .5 else -1); p = skia.Path(); r = PC / 2; p.moveTo(-r, -r); edge(p, -r, -r, r, -r, H_(i, j)); edge(p, r, -r, r, r, V_(i + 1, j)); edge(p, r, r, -r, r, -H_(i, j + 1)); edge(p, -r, r, -r, -r, -V_(i, j)); p.close(); return p
@functools.lru_cache(None)
def sprite(i, j, kind):
    """A piece drawn once, 260 x 260 picture pixels: 0 as cut, 1 its shadow, 2 plain white."""
    a = np.zeros((260, 260, 4), np.uint8); f = skia.Surface(a, colorType=skia.kRGBA_8888_ColorType); q = f.getCanvas(); q.translate(130, 130); p = piece(i, j)
    if kind == 1: q.drawPath(p, paint(0xFF000000, .5, MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 10)))
    elif kind == 2: q.drawPath(p, paint(0xFFFFFFFF))
    else:
        q.save(); q.clipPath(p, True); q.drawImage(picture(), -(i + .5) * PC, -(j + .5) * PC); q.restore(); q.drawPath(p, stroke(0xFF000000, 2.4, .40)); q.save(); q.translate(-1, -1); q.drawPath(p, stroke(0xFFFFFFFF, 1.6, .38)); q.restore()
    del q, f; return to_image(a).withDefaultMipmaps()
ORDER = sorted(range(NX * NY), key=lambda k: h(k, 7) * .55 + (k // NX) / NY * .45); T_JIG = 8 * S16
LAND = [T_JIG * ((n + 1) / (NX * NY)) ** .62 for n in range(NX * NY)]
def jigsaw(c, W, H, t):
    c.clear(0xFF1D1C1A); tall = H > W * 1.2; bw = min(W - 96, (H - 300) * NX / NY); k = bw / (NX * PC); bh = bw * NY / NX; bx, by = (W - bw) / 2, (H - bh) / 2 - (120 if tall else 62); z = lerp(1.30, 1, outx(t / .55)) * (1 + .012 * t); c.save(); c.translate(W / 2, by + bh / 2); c.scale(z, z); c.translate(-W / 2, -by - bh / 2)
    r = rr(bx - 14, by - 14, bw + 28, bh + 28, 20); shadow(c, r, 50, 20, .5); c.drawRRect(r, paint(0xFF34322E)); c.drawRect(skia.Rect.MakeXYWH(bx, by, bw, bh), paint(0xFF26251F)); [c.drawLine(bx + i * PC * k, by, bx + i * PC * k, by + bh, stroke(0xFFFFFFFF, 1.4, .10)) for i in range(NX + 1)]; [c.drawLine(bx, by + i * PC * k, bx + bw, by + i * PC * k, stroke(0xFFFFFFFF, 1.4, .10)) for i in range(NY + 1)]
    im = picture(); cur = None
    def put(n, x, y, lift, glow=0.):
        i, j = ORDER[n] % NX, ORDER[n] // NX; q = 130 * k * (1 + .06 * lift); R = skia.Rect.MakeLTRB(x - q, y - q, x + q, y + q)
        if lift > 0: c.drawImageRect(sprite(i, j, 1), R.makeOffset(6 * k, 18 * lift * k), MIP)
        c.drawImageRect(sprite(i, j, 0), R, MIP)
        if glow > 0: c.drawImageRect(sprite(i, j, 2), R, MIP, paint(0xFFFFFFFF, .55 * glow))
    home = lambda n: (bx + (ORDER[n] % NX + .5) * PC * k, by + (ORDER[n] // NX + .5) * PC * k)
    def loose(n):                                       # thrown out from the middle on the drop
        q = outx((t + .06) / .5); x, y = W * (.05 + .90 * h(n, 21)), lerp(by + 50, by + bh - 70 + (260 if tall else 0), h(n, 22)); return lerp(W / 2, x, q), lerp(by + bh / 2, y, q)
    done = [n for n in range(NX * NY) if t >= LAND[n]]; todo = [n for n in range(NX * NY) if t < LAND[n]]
    for n in done: put(n, *home(n), 0, math.exp(-(t - LAND[n]) / .05) if t - LAND[n] < .25 else 0)
    e = ss(T_JIG, T_JIG + .3, t)                        # the seams almost vanish once it is whole
    if e > 0: c.drawImageRect(im, skia.Rect.MakeXYWH(bx, by, bw, bh), MIP, paint(0xFFFFFFFF, .6 * e))
    for n in reversed(todo[1:]): put(n, *loose(n), .35)
    if todo:
        n = todo[0]; a = LAND[n - 1] if n else 0.; q = (t - a) / (LAND[n] - a); (x0, y0), (x1, y1) = loose(n), home(n); px, py = home(n - 1) if n else (W / 2, by + bh / 2)
        if q < .4: u = io(q / .4, 2); cur = lerp(px, x0, u), lerp(py, y0, u); put(n, x0, y0, .35)
        else: u = io((q - .4) / .6, 2); cur = lerp(x0, x1, u), lerp(y0, y1, u); put(n, *cur, 1)
    else:
        u = outx((t - T_JIG) / .5); hx, hy = home(NX * NY - 1); cur = lerp(hx, bx + bw * .80, u), lerp(hy, by + bh * .80, u); g = (t - T_JIG) / .5
        if g < 1: c.save(); c.clipRect(skia.Rect.MakeXYWH(bx, by, bw, bh)); X = bx + lerp(-.4, 1.4, g) * bw; c.drawRect(skia.Rect.MakeXYWH(bx, by, bw, bh), paint(0xFFFFFFFF, 1, Shader=skia.GradientShader.MakeLinear([skia.Point(X - 190, by), skia.Point(X + 190, by + 130)], [0x00FFFFFF, 0x99FFFFFF, 0x00FFFFFF]))); c.restore()
    cursor(c, *cur, 1.75); c.restore(); cap(c, W, H, "Opus 5.6 ต่อจิ๊กซอว์ โดยไม่ดูภาพตัวอย่าง", "ใช้เมาส์เองเหมือนคน · เสร็จครบ 5 รอบ รอบละ 13–17 นาที", t, True, False); tag(c, W, H)

# ---- 2. Mars ----------------------------------------------------------------------------------------------------------
def mars(c, W, H, t):
    backdrop(c, "mars", W, H, t); m = camera("mars", W, H, t); way = world("mars", W, H)[2]; far = ss(1.95, 1.2, t); s = float(m["s"]); n = clamp(41 * io((t - .02) / .72, 2), 0, 40); D = []
    P = project(way, m, W, H); ok = lambda i: P[i, 2] > 1.2 and -900 < P[i, 0] < W + 900 and -900 < P[i, 1] < H + 900
    p = skia.Path(); up = False
    for i in range(int(n) + 1):
        if not ok(i): up = False; continue
        (p.lineTo if up else p.moveTo)(float(P[i, 0]), float(P[i, 1])); up = True
    i = int(n)
    if i < 40 and up: q = n - i; p.lineTo(float(lerp(P[i, 0], P[i + 1, 0], q)), float(lerp(P[i, 1], P[i + 1, 1], q)))
    al = lerp(.0, 1, far); c.drawPath(p, stroke(INK, 11, .35 * al)); c.drawPath(p, stroke(0xFFFFFFFF, 5, .95 * al))
    for i in range(int(n) + 1):
        if not ok(i) or P[i, 2] < 2: continue
        x, y = float(P[i, 0]), float(P[i, 1]); a = n - i; pop = back(a / 2.5, 3) if i < n else 0
        if far > .02: r = 8.5 * pop; c.drawCircle(x, y, r + 3.5, paint(INK, .55 * far)); c.drawCircle(x, y, r, paint(0xFFFFFFFF if i * 10 > s else 0xFFFFB38F, far))
        if far < .98 and s + 4 < i * 10 < s + 120:      # on the ground: rings lying on the sand
            k = float(P[i, 3]); r = .55 * k; b = (1 - far) * ss(0, .3, a); e = skia.Rect.MakeXYWH(x - r, y - r * .27, 2 * r, r * .54); c.drawOval(e, stroke(INK, max(2.5, .1 * k), .3 * b)); c.drawOval(e, stroke(0xFFFFFFFF, max(2, .06 * k), .95 * b))
    if t < 1.3:                                         # the rover, circled from orbit
        b = ss(1.3, 1.05, t); pos = np.float32([[np.interp(s / 10, np.arange(41), way[:, j]) for j in range(3)]]); x, y = map(float, project(pos, m, W, H)[0, :2]); r = 30 + 90 * (1 - outx(t / .4)); c.drawCircle(x, y, r, stroke(INK, 8, .4 * b)); c.drawCircle(x, y, r, stroke(0xFFFFFFFF, 4, b)); text(c, "Perseverance", x + 46, y + 11, "sansb", 32, 0xFFFFFFFF, b, p=None)
    top = 62 if H <= W * 1.2 else 150; text(c, "SOL 1707 + 1709", W - 44, top, "mono", 31, 0xFFFFFFFF, .95, 1); tag(c, W, H); cap(c, W, H, "Claude วางเส้นทางให้รถสำรวจดาวอังคาร", "NASA JPL · 8 และ 10 ธ.ค. 2025 · ราว 400 เมตร", t)

# ---- 3. sixteen agents, one compiler ------------------------------------------------------------------------------
CODE = """fn parse_expr(&mut self) -> Expr {|    let lhs = self.unary();|    self.binary(lhs, 0)|}|struct Token { kind: Kind, pos: usize }|match self.peek() {|    Kind::Star => self.deref(),|    Kind::Amp => self.addr_of(),|    _ => self.primary(),|}|impl Codegen for Arm64 {|    fn emit(&mut self, op: &Op) {|        self.out.push(op.encode());|    }|}|let reg = self.alloc.next(ty);|if ty.is_float() { self.xmm(reg) }|for block in &func.blocks {|    self.lower(block);|}|cargo test --release|git pull --rebase|git push|fn fold(e: Expr) -> Expr {|    match e { Bin(o, a, b) => o.eval(a, b),|              other => other }|}|self.emit_label(&name);|let size = ty.size_align().0;|pub mod lexer;|pub mod parser;|pub mod riscv;""".split("|")
def compiler(c, W, H, t):
    c.clear(0xFFE9E5D9); g = 22; fs = 1.32 if W > H else 1.; w = (W - 5 * g) / 4; hh = (H - 5 * g) / 4 if H <= W * 1.2 else w * 1.35; oy = (H - (4 * hh + 3 * g)) / 2; q = io((t - .16) / .72, 3); z = lerp(3.55, 1.0, q) * (1 + .10 * math.exp(-t * 9)) + .02 * t; fx, fy = lerp(g + 1.5 * w + g + 18, W / 2, q), lerp(oy + 1.5 * hh + g, H / 2, q); c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-fx, -fy)
    for i in range(16):
        x, y = g + (i % 4) * (w + g), oy + (i // 4) * (hh + g)
        if (x + w - fx) * z < -W / 2 or (x - fx) * z > W / 2 or (y + hh - fy) * z < -H / 2 or (y - fy) * z > H / 2: continue
        r = rr(x, y, w, hh, 12); c.drawRRect(r, paint(INK)); c.save(); c.clipRRect(r, True); text(c, f"Claude {i + 1:02d}", x + 14, y + 27, "sansb", 16 * fs ** .5, CLAY); c.drawCircle(x + w - 20, y + 21, 5, paint(0xFF9DB08A, .5 + .5 * math.sin(t * 12 + i))); lh = 21 * fs; v = t * (11 + 5 * h(i, 3)) + 9 + 30 * h(i, 4); base = int(v); rows = int((hh - 44) / lh)
        for r_ in range(rows):
            n = base - rows + 1 + r_; s = CODE[int(n + i * 7) % len(CODE)]; s = s[:int((v - base) * len(s) * 1.4) + 1] if n == base else s; text(c, s, x + 14, y + 48 + 8 * fs + r_ * lh, "mono", 12.6 * fs, 0xFFE8A48C if s.startswith(("fn", "impl", "struct", "pub")) else 0xFF9DB08A if s.startswith(("cargo", "git")) else 0xFFD6D3C8)
        c.restore()
    c.restore(); v = t - 6 * S16
    if v > 0:
        e = outx(v / .2); zz = lerp(1.22, 1, e) * (1 + .012 * v); c.drawRect(skia.Rect.MakeLTRB(0, H / 2 - 215 * e, W, H / 2 + 215 * e), paint(CLAY)); q = int(v * FPS + 1e-3) / FPS; n = int(100000 * outx(q / .75)) if q < .75 else 100000; c.save(); c.translate(W / 2, H / 2); c.scale(zz, zz); text(c, f"{n:,}", 0, -8, "sansb", 200, 0xFFFFFFFF, 1, .5, -.035); text(c, "บรรทัด โดย Claude 16 ตัวช่วยกัน", 0, 72, "sansb", 50, 0xFFFFFFFF, 1, .5); text(c, "คอมไพเลอร์ภาษา C · ใช้สร้าง Linux 6.9 ได้จริง", 0, 146, "sans", 42, 0xFFFFE9DF, ss(.12, .3, v), .5); c.restore(); text(c, "ภาพจำลอง", W - 36, H / 2 + 196, "sans", 26, 0xFFFFFFFF, .62 * e, 1)

# ---- 4. the bridge ------------------------------------------------------------------------------------------------------
T_WORLD = 2.667 - 1.72
def bay_cam(W, H, t):
    q = (t - T_WORLD) / 1.72; mixp = lambda a, b: np.float32([lerp(x, y, q) for x, y in zip(a, b)]); pos, at = mixp((-1085, 150, -262), (-1010, 128, -300)), mixp((-330, 104, 40), (-300, 106, 30)); n = lambda v: v / np.linalg.norm(v); f = n(at - pos); r = n(np.cross(f, (0, 1, 0))); return dict(pos=pos, f=f, r=r, u=np.cross(r, f), tx=math.tan(math.radians(26)) * (.80 * W / H if W > H else 1))
@functools.lru_cache(1)
def wire():
    """The bridge as line segments (n, 2, 3), sorted along its length."""
    S = []; a = lambda *p: S.append(p); cy = lambda x: 75 + 147 * (x / 640) ** 2 if abs(x) < 640 else 222 - 152 * min((abs(x) - 640) / 343, 1)
    def bx(x0, x1, y0, y1, z0, z1):
        for x in (x0, x1):
            for y in (y0, y1): a((x, y, z0), (x, y, z1))
            for z in (z0, z1): a((x, y0, z), (x, y1, z))
        for y in (y0, y1):
            for z in (z0, z1): a((x0, y, z), (x1, y, z))
    for s in (-640, 640):
        for z in (-13.7, 13.7):
            y = 0
            for y1, k in ((67, 1.25), (108, 1), (146, .88), (184, .76), (227, .66)): bx(s - 5.4 * k, s + 5.4 * k, y, y1, z - 3.7 * k, z + 3.7 * k); y = y1
        for y, hh in ((220, 4.5), (182, 3.6), (144, 3.8), (106, 4.2), (62, 4.5)): bx(s - 3.6, s + 3.6, y - hh, y + hh, -11, 11)
        for z in (1, -1): a((s, 5, -12 * z), (s, 61, 12 * z))
        bx(s - 20, s + 20, -7, 11, -33, 33)
    xs = np.arange(-983, 984, 15.24)
    for z in (-13.4, 13.4):
        for x0, x1 in zip(xs[:-1], xs[1:]):
            a((x0, 67, z), (x1, 67, z)); a((x0, 60, z), (x1, 60, z)); a((x0, 60, z), (x0 + 7.6, 67, z)); a((x0 + 7.6, 67, z), (x1, 60, z)); a((x0, cy(x0), z), (x1, cy(x1), z)); a((x0, 67, z), (x0, cy(x0), z))
    for x in xs[::2]: a((x, 67, -13.4), (x, 67, 13.4))
    S = np.float32(S); return S[np.argsort(S[:, :, 0].mean(1))]
def segs(c, A, m, W, H, p):
    n = len(A); P = project(A.reshape(-1, 3), m, W, H).reshape(n, 2, 4); P = P[(P[:, :, 2] > 5).all(1) & (np.abs(P[:, :, 0]) < 4000).all(1)]; q = skia.Path()
    for (x0, y0, *_), (x1, y1, *_) in P.tolist(): q.moveTo(x0, y0); q.lineTo(x1, y1)
    c.drawPath(q, p)
_L = np.arange(-975, 976, 46.); LAMP = np.float32([(x, 72, z) for x in _L for z in (-12.5, 12.5)]); BEACON = np.float32([(s, 231, z) for s in (-640, 640) for z in (-13.7, 13.7)]); _r2 = np.random.default_rng(8); CITY = np.stack([_r2.uniform(1500, 7000, 700), 4 + 46 * _r2.random(700) ** 3, _r2.uniform(-1500, 6000, 700)], 1).astype(np.float32); CARS = _r2.random((70, 2)).astype(np.float32)
@functools.lru_cache(2)
def night(W, H, i, nn):
    t = i / FPS; m = bay_cam(W, H, t); X, Cc = [], []
    def add(P, rgb, f=1.):
        q = project(P, m, W, H); k = q[:, 2] > 5; X.append(q[k, :2]); Cc.append((np.broadcast_to(np.float32(rgb), (len(P), 3)) * np.broadcast_to(np.reshape(f, (-1, 1)), (len(P), 1)) * np.clip(700 / np.maximum(q[:, 2:3], 1), .25, 1.6))[k])
    on = np.clip(nn * 2.2 - .3 - _r2.random(1) * 0 - np.abs(LAMP[:, 0]) / 2400, 0, 1); add(LAMP, (9, 5.2, 2.1), on); add(BEACON, (14, .9, .5), nn * (.55 + .45 * math.sin(t * 9))); tw = np.sin(t * 7 + np.arange(700) * 1.7) * .3 + .7; add(CITY, (3.2, 2.1, 1.1), nn * tw)
    d = np.where(CARS[:, 1] > .5, 1, -1); x = ((CARS[:, 0] * 1950 + d * t * 160) % 1950) - 975; car = np.stack([x, np.full(70, 69.), d * 6.], 1).astype(np.float32); add(car, (6, 5.6, 5), nn * (d < 0)); add(car, (7, .7, .4), nn * (d > 0)); X, Cc = np.concatenate(X), np.concatenate(Cc).astype(np.float32); return bloom(points(W, H, X[:, 0], X[:, 1], Cc, 1.1), (5, .8), (20, .7))
def bridge(c, W, H, t):
    m = bay_cam(W, H, t); w = lin(.667, 1.0, t); wx = lerp(-.05, 1.08, io(w, 2)) * W
    if w < 1:
        c.clear(0xFF3A3A3C); g = np.float32([((x, 0, -900), (x, 0, 2600)) for x in range(-1000, 2601, 150)] + [((-1000, 0, z), (2600, 0, z)) for z in range(-900, 2601, 150)]); segs(c, g, m, W, H, stroke(0xFFFFFFFF, 1.2, .10)); A = wire(); n = int(len(A) * io((t + .06) / .56, 2)); segs(c, A[:n], m, W, H, stroke(0xFFFF9A5C, 1.7, .9))
        if n < len(A): segs(c, A[max(0, n - 60):n], m, W, H, stroke(0xFFFFFFFF, 3.4))
    if w > 0:
        c.save(); c.clipRect(skia.Rect.MakeLTRB(0, 0, wx, H)); u = max(t - T_WORLD, 0); backdrop(c, "bay", W, H, u); cam = world("bay", W, H)[1]; nn = cam[min(int(u * FPS + 1e-3), len(cam) - 1)]["night"]
        if nn > .3 and u > .9: light(c, night(W, H, int(t * FPS + 1e-3), (nn - .3) / .7))
        if w < 1: segs(c, wire(), m, W, H, stroke(0xFFFF9A5C, 1.6, .9 * (1 - w)))
        c.restore()
        if w < 1: c.drawRect(skia.Rect.MakeXYWH(wx - 3, 0, 6, H), paint(0xFFFFFFFF, .95))
    top = 30 if H <= W * 1.2 else 118; a = ss(1.7, 1.2, t); r = rr(W - 300, top, 262, 62, 31); c.drawRRect(r, paint(INK, .72 * a)); hot = t > .64
    for i in range(3):
        x = W - 262 + i * 92; k = (0 if not hot else 2) == i; c.drawCircle(x, top + 31, 21, paint(CLAY if k else 0xFFFFFFFF, a * (1 if k else .14)))
        if i == 0: [c.drawOval(skia.Rect.MakeXYWH(x - 12 * s, top + 19, 24 * s, 24), stroke(0xFFFFFFFF, 2, a)) for s in (1, .4)]; c.drawLine(x - 12, top + 31, x + 12, top + 31, stroke(0xFFFFFFFF, 2, a))
        else: c.drawCircle(x, top + 31, 12, paint(0xFFFFFFFF, a, Shader=skia.GradientShader.MakeRadial(skia.Point(x - 4, top + 26), 17, [0xFFFFFFFF, 0xFF6E6A60 if i == 1 else 0xFFB5553A])) if a > .5 else paint(0xFFFFFFFF, a))
    e = io((t - .28) / .3, 2); e2 = io((t - .72) / .5, 2); cx, cy_ = lerp(lerp(W * .46, W - 80, e), W * .62, e2), lerp(lerp(H * .52, top + 34, e), H * .60, e2)
    if hot and t < .95: q = (t - .64) / .31; c.drawCircle(W - 78, top + 31, 24 + 60 * outx(q), stroke(0xFFFFFFFF, 5, 1 - q))
    if a > .3: cursor(c, cx, cy_, 1.6)
    tag(c, W, H); cap(c, W, H, "Opus 5.6 ปั้นสะพาน Golden Gate", "ใน Blender ใช้แค่เมาส์กับคีย์บอร์ด · จากรุ่งเช้าถึงกลางคืน", t)

# ---- the end: this film, frame by frame, becomes the mark --------------------------------------------------------------
@functools.lru_cache(2)
def tiles(W, H):
    from PIL import Image
    r = []
    for f in sorted(glob.glob(f"{BUILD}/thumbs/{W}x{H}/*.png")): a = np.asarray(Image.open(f).convert("RGBA")); r.append(to_image(a).withDefaultMipmaps())
    return r
GRID = 25; HIT = 16 * S16 - .004                              # the song's last note, 32.0 s
def wall(c, W, H, z):
    T = tiles(W, H); w, hh = W / GRID, H / GRID; s = GRID // 2; m = min(int(.5 * GRID / z) + 2, s) if z > 1 else s
    for j in range(s - m, s + m + 1):
        for i in range(s - m, s + m + 1):
            if (i, j) != (s, s) or z < GRID * .2: k = int(h(i * 31 + j, 5) * 9999) % len(T) if (i, j) != (s, s) else len(T) - 1; c.drawImageRect(T[k], skia.Rect.MakeXYWH((i - s - .5) * w, (j - s - .5) * hh, w - .8, hh - .8), MIP)
def finale(c, W, H, t):
    e = t - HIT; c.clear(IVORY if e < 0 else mix(IVORY, 0xFFF0B79F, .85 * math.exp(-e * 6))); z = math.exp(lerp(math.log(GRID), 0, io(t / 1.05, 3))) * lerp(1, .97, ss(1, 1.5, t)); fade = ss(1.02, 1.38, t); tint = ss(1.15, 1.6, t); up = io((t - 1.36) / .5, 3); M = min(W, H); S = lerp(M * .80, 300, up); cy = H / 2 - 195 * up
    if fade < 1: c.saveLayerAlpha(None, int(255 * (1 - fade))); c.save(); c.translate(W / 2, H / 2); c.scale(z, z); wall(c, W, H, z); c.restore(); c.restore()
    if z > GRID * .2:                                   # the middle tile is the shot before
        c.save(); c.translate(W / 2, H / 2); c.scale(z / GRID, z / GRID); c.translate(-W / 2, -H / 2); c.clipRect(skia.Rect.MakeWH(W, H)); bridge(c, W, H, 2.667 + t * .0); c.restore()
    if fade > 0:
        k = S / (M * .80); c.save(); c.translate(W / 2, cy); c.rotate(20 * up + 6 * max(t - 1.8, 0) + 30 * outx((t - HIT) / .5)); S *= 1 + .30 * math.exp(-(t - HIT) * 6.5) * (t >= HIT); p = skia.Path(spark()); mm = skia.Matrix(); mm.setScale(S, S); p.transform(mm); c.clipPath(p, True)
        if tint < 1: c.save(); c.scale(z * k, z * k); c.saveLayerAlpha(None, int(255 * fade)); wall(c, W, H, 1); c.restore(); c.restore()
        c.drawRect(skia.Rect.MakeXYWH(-W, -H, 2 * W, 2 * H), paint(CLAY, tint)); c.restore()
    if e > 0:                                           # the last note sends rings out from the mark
        for i in range(3): a = e - i * .07; a > 0 and c.drawCircle(W / 2, cy, 150 + 1000 * outx(a / 1.5), stroke(CLAY, 16 - 4 * i, .55 * math.exp(-a * 3.4)))
        z2 = 1 + .055 * math.exp(-e * 8); c.translate(W / 2, H / 2 + 110); c.scale(z2, z2); c.translate(-W / 2, -H / 2 - 110)
    v = t - 1.667
    if v > 0:
        q = lambda d: outx((v - d) / .4); a = lambda d: ss(d, d + .12, v); f = lambda d: 34 * (1 - q(d)); text(c, "Claude", W / 2, H / 2 + 112 + f(0), "sansb", 168, INK, a(0), .5, -.03); text(c, "2023–2026", W / 2, H / 2 + 190 + f(.08), "mono", 50, CLAY, a(.08), .5); text(c, "ทุกเฟรมในคลิปนี้ Claude เขียนด้วยโค้ด", W / 2, H / 2 + 300 + f(.2), "sansb", 44, INK, a(.2), .5); text(c, "คลิปแฟนเมด ไม่ใช่ของทางการ", W / 2, H - (62 if H <= W * 1.2 else 200), "sans", 30, 0xFF7A776E, a(.3), .5)
