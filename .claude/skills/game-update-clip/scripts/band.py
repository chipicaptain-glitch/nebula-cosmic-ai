"""The band: every instrument is worked out with numpy, so there is no licence to ask for."""
import numpy as np
from scipy.signal import butter, sosfilt
SR = 48000; rng = np.random.default_rng(28); bus = {}
def start(T): bus.update({k: np.zeros((2, int(SR * T) + SR * 8), np.float32) for k in ("dry", "rev", "pump", "pumprev", "drum", "sub", "fx", "fxrev")})
def hz(m): return 440 * 2 ** ((m - 69) / 12)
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
def horn(f, d=.16): t = tt(d); return tail(np.tanh(3 * (np.sin(2 * np.pi * f * t) + .7 * np.sin(2 * np.pi * f * 1.26 * t))) * np.minimum(t / .006, 1), .03)
