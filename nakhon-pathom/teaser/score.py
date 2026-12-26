"""The teaser's music and every sound, made with numpy at 100 BPM:  python3 score.py out.wav"""
import sys, wave
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.ndimage import maximum_filter1d, uniform_filter1d
SR = 48000; T = 31.2; N = int(SR * T); rng = np.random.default_rng(28); S16 = .15; BAR = 2.4; DROP = 9.6; NIGHT = 24.0; TITLE = 26.4
bus = {k: np.zeros((2, N + SR * 8), np.float32) for k in ("dry", "rev", "pump", "pumprev", "drum", "sub", "fx", "fxrev")}
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def at(bar, step=0.): return bar * BAR + step * S16
def put(b, t, x, g=1., pan=0.):
    i = int(t * SR)
    if i < 0: x = x[..., -i:]; i = 0
    n = min(x.shape[-1], bus[b].shape[1] - i)
    if n <= 0: return
    l, r = (x * np.cos((pan + 1) * np.pi / 4) * 1.414, x * np.sin((pan + 1) * np.pi / 4) * 1.414) if x.ndim == 1 else x
    bus[b][0, i:i + n] += g * l[:n]; bus[b][1, i:i + n] += g * r[:n]
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * .45) / (SR / 2), output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), "high", output="sos"), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x)
def tt(d): return np.arange(int(d * SR)) / SR
def tail(x, r=.03): k = min(int(r * SR), len(x)); x[-k:] *= np.linspace(1, 0, k); return x
def ranat(m, v=1., d=.9):
    """a wooden xylophone bar: the note, its high bar overtones and the knock of the stick"""
    t = tt(d); f = hz(m); return tail((np.sin(2 * np.pi * f * t) * np.exp(-t * 6.5) + .34 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 17) + .16 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 38) + bp(rng.standard_normal(len(t)), 900, 4200) * np.exp(-t * 170) * .5) * np.minimum(t / .0012, 1) * v)
def roll(m, d, v=1.):
    """the shimmer of two sticks in octaves"""
    o = np.zeros(int((d + .9) * SR)); n = int(d / .052)
    for i in range(n): x = ranat(m - 12 * (i % 2), v * (.55 + .45 * np.sin(np.pi * (i + .5) / n)) * (1 if i else 1.2)); k = int(i * .052 * SR); o[k:k + len(x)] += x[:len(o) - k]
    return o
def bell(m, d=4., idx=1.6, ratio=2.76): t = tt(d); f = hz(m); return tail(np.sin(2 * np.pi * f * t + idx * np.exp(-t * 3) * np.sin(2 * np.pi * f * ratio * t)) * np.exp(-t * 1.5) * np.minimum(t / .002, 1), .3)
def temple(d=7.): t = tt(d); return tail(sum(a * np.sin(2 * np.pi * 92.5 * r * t + p) * np.exp(-t * k) for r, a, k, p in ((1, .9, .55, 0), (2.02, .7, .8, 1), (2.41, .5, 1.1, 2), (3.0, .5, 1.4, .5), (4.2, .3, 2.2, 1.5), (5.4, .2, 3.4, .2), (6.8, .13, 5, 1))) * np.minimum(t / .004, 1) + bp(rng.standard_normal(len(t)), 300, 2400) * np.exp(-t * 60) * .25, .8)
def pad(m, d, a=.8, r=1.2, cut=1400):
    t = tt(d + r); o = np.zeros((2, len(t)))
    for k in range(5): ph = np.cumsum(hz(m) * (1 + .0035 * (k - 2)) * (1 + .002 * np.sin(2 * np.pi * (.17 + .06 * k) * t + k))) / SR + rng.random(); s = (2 * (ph % 1) - 1) * .5 + np.sin(2 * np.pi * ph) * .6; o[k % 2] += s; o[(k + 1) % 2] += s * .35
    e = np.minimum(t / a, 1) * np.minimum((t[-1] - t) / r, 1); return np.stack([lp(x, cut) * e for x in o]) / 4
def stab(m, d, cut=3000, det=.011):
    t = tt(d + .12); o = np.zeros((2, len(t)))
    for k in range(7): s = 2 * ((t * hz(m) * (1 + det * (k - 3) / 3) + rng.random()) % 1) - 1; p = (k % 2) * .8 + .1; o += np.stack([s * (1 - p), s * p])
    e = np.minimum(t / .006, 1) * (.55 + .45 * np.exp(-t * 7)) * np.minimum((t[-1] - t) / .12, 1); return np.stack([lp(x, cut) * e for x in o]) / 5
def bass(m, d):
    t = tt(d); f = hz(m) * (1 + 1.2 * np.exp(-t * 60)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(t / .003, 1) * np.exp(-t * 1.4); return tail(x * .62 + np.tanh(2.8 * x) * .34 + hp(np.tanh(5 * x), 180) * .14, .035)
def kick(d=.4): t = tt(d); return tail(np.sin(2 * np.pi * (49 * t + 92 / 38 * (1 - np.exp(-38 * t)))) * np.exp(-t * 9) + hp(rng.standard_normal(len(t)), 1800) * np.exp(-t * 170) * .32, .1)
def snare(d=.26): t = tt(d); return tail(np.sin(2 * np.pi * (205 * t + 3 * (1 - np.exp(-30 * t)))) * np.exp(-t * 22) * .6 + bp(rng.standard_normal(len(t)), 900, 9500) * np.exp(-t * 19) * .75)
def clap(d=.22): t = tt(d); return bp(rng.standard_normal(len(t)), 1000, 6500) * (np.exp(-t * 26) * .6 + sum(np.exp(-np.maximum(t - o, 0) * 200) * (t >= o) for o in (0, .009, .019)) * .5)
def hat(d=.03): t = tt(d * 5); return hp(rng.standard_normal(len(t)), 7800) * np.exp(-t / d) * .5
def ching(open_=True): t = tt(1.1 if open_ else .12); return tail(sum(np.sin(2 * np.pi * f * t + i) for i, f in enumerate((3150, 4720, 6010, 8240))) / 4 * np.exp(-t * (4.5 if open_ else 38)) * np.minimum(t / .001, 1))
def boom(d=3., f=40): t = tt(d); return tail(np.tanh(2 * np.sin(2 * np.pi * (f * t + 80 / 9 * (1 - np.exp(-9 * t)))) * np.exp(-t * 1.6)) + lp(rng.standard_normal(len(t)), 500) * np.exp(-t * 6) * 1.1, .4)
def whoosh(d, f0, f1, shape=2., up=True):
    n = int(d * SR); o = []; u = np.linspace(0, 1, n); B = 512
    for c in range(2):
        x = rng.standard_normal(n); y = np.zeros(n); z = np.zeros((1, 2))
        for k in range(0, n, B): f = f0 * (f1 / f0) ** (k / n); y[k:k + B], z = sosfilt(butter(1, [f * .7 / (SR / 2), min(f * 1.5, 20000) / (SR / 2)], "band", output="sos"), x[k:k + B], zi=z)
        o.append(y)
    return np.stack(o) * (u ** shape if up else (1 - u) ** shape)
def engine(d, f0, f1, pops=2.):
    """a small two-stroke: uneven pops through a tin pipe"""
    t = tt(d); f = np.linspace(f0, f1, len(t)); ph = np.cumsum(f) / SR; x = np.exp(-((ph % 1) * 5.)) * (1 + .3 * np.sin(2 * np.pi * ph / 2)) ; x = x - lp(x, 25); x += rng.standard_normal(len(t)) * np.exp(-((ph % 1) * 7)) * .35; return bp(x, 90, 1900) * 1.5 + bp(x, 350, 700) * pops
def horn(f, d=.16): t = tt(d); return tail(np.tanh(3 * (np.sin(2 * np.pi * f * t) + .7 * np.sin(2 * np.pi * f * 1.26 * t))) * np.minimum(t / .006, 1), .03)

# ---- 0-4.8 first light: the temple bell, wind chimes on the eaves, birds, a few wooden notes ----
put("rev", .35, temple(), .30); put("dry", .35, temple(), .15); put("rev", 4.75, temple(), .22)
for m, g in ((38, .11), (45, .10), (50, .08), (57, .07), (64, .05)): put("rev", 0, pad(m, 8.0, 2.2, 1.0, 900), g); put("dry", 0, pad(m, 8.0, 2.6, 1.0, 700), g * .8)
for i in range(26): put("rev", .6 + rng.random() * 7.6, bell(rng.choice([86, 88, 90, 93, 95, 98]), 2., 1.2), .012 + .022 * rng.random(), rng.uniform(-.9, .9))
for i in range(13):
    t0 = .5 + rng.random() * 6.5; f = rng.uniform(2600, 4300); p = rng.uniform(-.9, .9)
    for q in range(rng.integers(2, 5)): t = tt(.07); put("fxrev", t0 + q * .11, np.sin(2 * np.pi * (f * t + rng.uniform(-3500, 5200) * t * t)) * np.sin(np.pi * t / .07) ** 2, .05, p)
LEAD = [(1, 0, 74), (1, 3, 78), (1, 6, 81), (1, 12, 78), (2, 0, 83), (2, 3, 81), (2, 6, 78), (2, 10, 76), (2, 12, 78), (2, 14, 81), (3, 0, 83), (3, 2, 86), (3, 4, 83), (3, 6, 81)]
for b, s, m in LEAD: put("dry", at(b, s), ranat(m), .26, .12); put("rev", at(b, s), ranat(m), .24, -.2)
put("dry", at(0, 8), roll(74, .6, .4), .30); put("rev", at(0, 8), roll(74, .6, .5), .3)
# ---- 4.8-9.6 a pulse under the climb, then the screen turns ----
for i in range(24):
    g = .10 + .012 * i; put("dry", at(2, i), ranat((62, 69, 66, 69)[i % 4] - (0 if i < 16 else 0), .7, .4), g * .55, .5 * (-1) ** i)
    if i % 4 == 0: put("drum", at(2, i), kick(), .22 + .012 * i)
    if i % 8 == 4: put("fx", at(2, i), ching(), .06 + .002 * i, .3)
for m, g in ((43, .10), (50, .10), (59, .08), (66, .08), (71, .05)): put("dry", at(3), pad(m, 2.2, .5, .1, 1800), g)
put("fx", 8.38, whoosh(.80, 260, 3800, .9), .55); put("fx", 9.10, clap(.1), .22); put("fx", 9.10, ching(False), .20)                                          # a quarter turn, and it clicks home
put("fx", 7.2, whoosh(2.24, 300, 9500, 2.4), .50)
for i, s in enumerate((8, 9, 10, 11, 12, 12.5, 13, 13.5, 14, 14.25, 14.5, 14.75)): put("drum", at(3, s), snare(), .16 + .025 * i); put("dry", at(3, s), ranat(74 + i, .8, .3), .16)
# ---- 9.6-24 the drop: tuk-tuk rhythm, wood on top ----
sc = np.ones(N + SR * 8)
def kick_at(t, g=1.): put("drum", t, kick(), .92 * g); i = int(t * SR); k = int(.36 * SR); sc[i:i + k] = np.minimum(sc[i:i + k], 1 - .7 * g * np.exp(-np.arange(k) / SR / .09))
put("drum", DROP, boom(2.4, 44), .42); put("fxrev", DROP, clap(.22), .7); put("fx", DROP, whoosh(1.3, 9000, 600, 1.6, False), .30)
CH = [(35, [59, 62, 66, 69]), (31, [59, 62, 67, 71]), (38, [57, 62, 66, 69]), (33, [57, 61, 64, 69]), (31, [59, 62, 67, 71]), (33, [57, 61, 64, 73])]                                      # Bm G D A G A
HOOK = [[(0, 83), (2, 83), (3, 81), (5, 78), (6, 81), (8, 83), (10, 86), (11, 83), (13, 81), (14, 78)], [(0, 81), (2, 81), (3, 78), (5, 76), (6, 78), (8, 74), (11, 76), (12, 78), (14, 81)],
        [(0, 83), (2, 83), (3, 81), (5, 78), (6, 81), (8, 86), (10, 88), (11, 86), (13, 83), (14, 81)], [(0, 83), (2, 81), (3, 78), (5, 81), (6, 76), (8, 73), (11, 76), (12, 81), (14, 85)],
        [(0, 86), (2, 86), (3, 83), (5, 81), (6, 83), (8, 86), (10, 90), (11, 88), (13, 86), (14, 83)], [(0, 85), (2, 88), (3, 85), (5, 81), (6, 85), (8, 88), (10, 93), (12, 93), (14, 93)]]
for b, (root, v) in enumerate(CH):
    B = 4 + b; last = b == 5
    for s in (0, 4, 8, 12): kick_at(at(B, s), 1. if s in (0, 8) else .82)
    for s in (3, 6, 11, 14): put("drum", at(B, s), snare(), .46 if s in (3, 11) else .54, .1); put("rev", at(B, s), snare(), .05)
    if b >= 2: [put("drum", at(B, s), clap(), .34, -.1) for s in (4, 12)]
    for s, d in ((0, 2.7), (3, 2.7), (6, 1.8), (8, 2.7), (11, 2.7), (14, 1.8)): put("sub", at(B, s), bass(root + (12 if s in (6, 14) else 0), d * S16), .60)
    for i in range(16): put("drum", at(B, i), hat(.018 if i % 4 != 2 else .05), .17 if i % 2 == 0 else .10, .3 * (-1) ** i)
    for i in range(0, 16, 4): put("fx", at(B, i + 2), ching(i % 8 == 0), .11, .35)
    for s in (3, 6, 11, 14):
        for m in v: x = stab(m, .19, 2600 + 260 * b); put("pump", at(B, s), x, .15); put("pumprev", at(B, s), x, .09)
    for m in v[:3]: put("pump", at(B), pad(m, BAR * .95, .02, .1, 1900), .07)
    for s, m in HOOK[b]: put("dry", at(B, s), ranat(m, 1., .7), .40, .10); put("dry", at(B, s), ranat(m - 12, .8, .6), .22, -.15); put("rev", at(B, s), ranat(m, .8), .13, -.3); put("pump", at(B, s), stab(m, .10, 5200), .05)
put("fx", at(9, 4), whoosh(1.78, 400, 10000, 2.2), .36)
for i, s in enumerate((12, 12.5, 13, 13.5, 14, 14.33, 14.67, 15, 15.25, 15.5)): put("drum", at(9, s), snare(), .20 + .03 * i)
for t in (14.4, 15.6, 16.8, 18.0, 19.2, 19.8, 20.4, 21.0, 21.6): put("fx", t - .13, whoosh(.14, 900, 8000, 1.6), .34); put("fxrev", t, clap(.12), .16)
# what you see, heard: the tuk-tuk goes by, the engine beside it, the bike, the pickup
for t0, t in ((9.98, .13), (10.16, .20)): put("fx", t0, horn(415, t), .10, -.25); put("fxrev", t0, horn(415, t), .05)
x = engine(1.2, 41, 47); u = tt(1.2); g = 1 / (1 + ((u - .86) / .17) ** 2); pan = np.tanh((u - .86) * 7) * .8; put("fx", 9.6, np.stack([x * g * np.cos((pan + 1) * np.pi / 4), x * g * np.sin((pan + 1) * np.pi / 4)]), .95)
put("fx", 10.8, engine(1.2, 48, 52) * np.minimum(tt(1.2) / .02, 1), .34, .2); put("fx", 12.0, engine(1.2, 92, 118, 1.), .30, -.05); put("fx", 13.2, engine(1.2, 58, 66, .8) * np.linspace(.25, 1.2, int(1.2 * SR)), .30, .1)
for i in range(9):                                                                                # ten people wave: a short cheer
    f0 = rng.uniform(170, 330); t = tt(.9); vb = np.cumsum(f0 * (1 + .16 * np.sin(np.pi * np.minimum(t / .5, 1)) + .01 * np.sin(2 * np.pi * 6 * t))) / SR; s = 2 * (vb % 1) - 1; put("fxrev", 21.75 + rng.random() * .35, (bp(s, 620, 1100) + .6 * bp(s, 1500, 2600)) * np.sin(np.pi * t / .9) ** .8, .13, rng.uniform(-.9, .9))
# ---- 24 night: everything stops; insects, one bell ----
put("drum", NIGHT, boom(2.6, 42), .40); put("fxrev", NIGHT, clap(.2), .4); put("rev", NIGHT + .02, temple(), .30); put("fx", NIGHT, whoosh(1.6, 6000, 200, 1.4, False), .22)
t = tt(7.2)
for f, r, p in ((4300, 17, -.7), (4750, 21, .6), (5200, 14, .1)): put("fx", NIGHT, np.sin(2 * np.pi * f * t) * np.maximum(np.sin(2 * np.pi * r * t), 0) ** 2 * (np.sin(2 * np.pi * .9 * t + f) > -.3) * np.minimum(t / .8, 1), .011, p)
for m, g in ((43, .10), (50, .09), (59, .08), (62, .07), (66, .06)): put("rev", NIGHT + .1, pad(m, 2.1, .7, .5, 1100), g); put("dry", NIGHT + .1, pad(m, 2.1, .7, .4, 900), g * .7)
for s, m in ((2, 78), (5, 81), (8, 83), (11, 81), (13, 78)): put("dry", NIGHT + s * S16, ranat(m, .8), .26, .1); put("rev", NIGHT + s * S16, ranat(m, .8), .30, -.2)
put("fx", TITLE - .8, whoosh(.79, 300, 7000, 2.4), .30)
# ---- 26.4 the name, 27.6 the date, and the last bell ----
put("drum", TITLE, boom(3.2, 40), .52); put("fxrev", TITLE, clap(.25), .6); put("dry", TITLE, temple(5.), .16); put("rev", TITLE, temple(5.), .26)
for m, g in ((38, .15), (45, .12), (50, .12), (57, .10), (62, .10), (66, .09), (69, .08), (76, .05)): put("dry", TITLE, pad(m, 3.0, .02, 1.6, 2400), g); put("rev", TITLE, pad(m, 3.0, .04, 1.6, 2800), g * .7)
for i, m in enumerate((74, 78, 81, 86, 90)): put("dry", TITLE + i * .05, ranat(m), .30, -.4 + .2 * i); put("rev", TITLE + i * .05, bell(m, 3.), .09, .4 - .2 * i)
put("drum", 27.6, boom(2.0, 46), .34); put("drum", 27.6, kick(), .5); put("dry", 27.6, roll(86, .75, .75), .26, .1); put("rev", 27.6, roll(86, .75, .75), .22); put("fx", 27.6, ching(), .14)
for s, m in ((0, 86), (2, 83), (4, 81), (6, 78), (8, 81), (12, 86)): put("dry", 28.65 + s * S16, ranat(m, .8 - .03 * s), .24, .1); put("rev", 28.65 + s * S16, bell(m, 2.4, .8), .10, -.2)
# ---- mix and master ----
def ir(d, br, pre=.018):
    t = tt(d); o = []
    for c in range(2): y = lp(rng.standard_normal(len(t)) * np.exp(-t * 6.9 / d), br); o.append(np.concatenate([np.zeros(int(pre * SR)), y / np.sqrt((y ** 2).sum())]))
    return np.stack(o)
def verb(x, h): return np.stack([fftconvolve(hp(x[c], 160), h[c])[:x.shape[1]] for c in range(2)]).astype(np.float32)
def eq(x, pts): X = np.fft.rfft(x); f = np.fft.rfftfreq(x.shape[-1], 1 / SR); return np.fft.irfft(X * 10 ** (np.interp(np.log2(np.maximum(f, 5)), np.log2([p[0] for p in pts]), [p[1] for p in pts]) / 20), x.shape[-1])
def smooth(x, a, r):
    k = SR // 1000; n = len(x) // k; y = x[:n * k].reshape(n, k).max(1); o = np.empty(n); v = 0.; ca, cr = np.exp(-1 / a), np.exp(-1 / r)
    for q in range(n): c = ca if y[q] > v else cr; v = c * v + (1 - c) * y[q]; o[q] = v
    return np.interp(np.arange(len(x)), np.arange(n) * k + k // 2, o)
h1, h2 = ir(2.8, 5200), ir(1.1, 7500)
mix = bus["dry"] + bus["pump"] * sc + bus["drum"] + bus["sub"] * (1 - (1 - sc) * .6) + bus["fx"] * .8 + verb(bus["rev"], h1) * .85 + verb(bus["pumprev"], h2) * .6 * sc + verb(bus["fxrev"], h1) * .7 + verb(bus["drum"], h2) * .05
mix = mix[:, :N]; time = np.arange(N) / SR; mix *= np.interp(time, [0, 4.8, 8.4, 9.44, 9.46, 9.585, 9.6, 23.9, 24.0, 26.3, 26.4, 30.2, 31.15], [.85, .95, .95, 1.0, .10, .05, 1, 1, .95, .95, 1.1, 1.05, 0])
mix = np.stack([eq(hp(c, 28), [(20, -6), (45, -1), (90, 0), (160, 1), (320, 1), (900, .5), (2500, 1.5), (6000, 2), (16000, 1)]) for c in mix]); a, b = int(DROP * SR), int(NIGHT * SR); mix /= np.sqrt((mix[:, a:b] ** 2).mean()) / .20
lev = 20 * np.log10(smooth(np.sqrt((mix ** 2).mean(0)), 12, 180) + 1e-5); mix = np.tanh(mix * 10 ** (-np.maximum(lev + 14, 0) * .35 / 20) * 1.1); LIM = 10 ** (-1.6 / 20)
pk = np.abs(mix).max(0); k = int(.004 * SR); gr = np.minimum(1, LIM / np.maximum(uniform_filter1d(maximum_filter1d(pk, 2 * k + 1), k), maximum_filter1d(pk, k) * .999)); mix = np.clip(mix * np.minimum(gr, LIM / np.maximum(pk, LIM)), -LIM, LIM)
w = wave.open(sys.argv[1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes()); w.close()
print("level per bar (dB)", " ".join(f"{20 * np.log10(np.sqrt((mix[:, int(b * BAR * SR):int((b + 1) * BAR * SR)] ** 2).mean()) + 1e-6):.1f}" for b in range(13)), "peak", round(float(np.abs(mix).max()), 3))
