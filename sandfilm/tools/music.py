#!/usr/bin/env python3
"""Original score and sound design, synthesised with numpy.  usage: music.py out.wav"""
import sys
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt, lfilter
SR = 48000; T = 101.0; N = int(SR * T); rng = np.random.default_rng(56)
BEAT = .5
bus = {k: np.zeros((2, N + SR * 8), np.float32) for k in ("dry", "rev", "pump", "pumprev", "drum", "fx", "fxrev")}
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def put(b, t, x, g=1., pan=0.):
    i = int(t * SR)
    if i < 0: x = x[..., -i:]; i = 0
    n = min(x.shape[-1], bus[b].shape[1] - i)
    if n <= 0: return
    if x.ndim == 1: l, r = x * np.cos((pan + 1) * np.pi / 4) * 1.414, x * np.sin((pan + 1) * np.pi / 4) * 1.414
    else: l, r = x
    bus[b][0, i:i + n] += g * l[:n]; bus[b][1, i:i + n] += g * r[:n]
def env(n, a, d, s=0., r=.05, hold=None):
    t = np.arange(n) / SR; e = np.minimum(t / max(a, 1e-4), 1) * (s + (1 - s) * np.exp(-np.maximum(t - a, 0) / d))
    rl = int(r * SR); e[-rl:] *= np.linspace(1, 0, rl) ** 1.5 if rl <= n else 1; return e
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * .45) / (SR / 2), output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), "high", output="sos"), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x)
def sweep(x, f0, f1, res=.3, curve=1., blk=256):
    """state variable low pass with moving cutoff; returns low, band"""
    n = len(x); u = np.linspace(0, 1, n // blk + 1) ** curve; out = np.zeros(n); zi = np.zeros((1, 2)); z2 = np.zeros((1, 2))
    for k in range(n // blk + 1):
        s = x[k * blk:(k + 1) * blk]
        if not len(s): break
        f = f0 * (f1 / f0) ** u[k]; q = 1 / (2 * res + .2); w = 2 * np.pi * min(f, SR * .42) / SR; al = np.sin(w) / (2 * q); c = np.cos(w); a0 = 1 + al
        sos = np.array([[(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, 1, -2 * c / a0, (1 - al) / a0]]); s, zi = sosfilt(sos, s, zi=zi); out[k * blk:k * blk + len(s)] = s
    return out
def saw(f, n, ph=0.): p = (np.arange(n) * f / SR + ph) % 1; x = 2 * p - 1; return x
def supersaw(m, d, cut=4000, a=.02, r=.25, det=.011):
    n = int((d + r) * SR); L = np.zeros(n); R = np.zeros(n)
    for k in range(7):
        f = hz(m) * (1 + det * (k - 3) / 3); s = saw(f, n, rng.random()); p = (k % 2) * .8 + .1; L += s * (1 - p); R += s * p
    e = env(n, a, 4, .8, r); return np.stack([lp(L, cut) * e, lp(R, cut) * e]) / 5
def pad(m, d, a=.8, r=1.2, cut=1400):
    n = int((d + r) * SR); t = np.arange(n) / SR; o = np.zeros((2, n))
    for k in range(5):
        f = hz(m) * (1 + .0035 * (k - 2)); v = 1 + .002 * np.sin(2 * np.pi * (.17 + .06 * k) * t + k); ph = np.cumsum(f * v) / SR + rng.random(); s = (2 * (ph % 1) - 1) * .5 + np.sin(2 * np.pi * ph) * .6; o[k % 2] += s; o[(k + 1) % 2] += s * .35
    e = env(n, a, 20, 1, r); return np.stack([lp(o[0], cut) * e, lp(o[1], cut) * e]) / 4
def piano(m, d=2.5, v=1.):
    n = int((d + .4) * SR); t = np.arange(n) / SR; f = hz(m); x = np.zeros(n)
    for k in range(1, 13):
        fk = f * k * np.sqrt(1 + .0004 * k * k)
        if fk > 11000: break
        x += np.sin(2 * np.pi * fk * t + k) * np.exp(-t * (.75 + .42 * k) * (f / 330) ** .45) / k ** (1.35 + .5 * (1 - v)) 
    x += lp(rng.standard_normal(n), 1800) * np.exp(-t * 90) * .10; e = np.minimum(t / .003, 1); e[-int(.4 * SR):] *= np.linspace(1, 0, int(.4 * SR)); return x * e * v * .5
def bell(m, d=3., ratio=3.5, idx=2.2):
    n = int(d * SR); t = np.arange(n) / SR; f = hz(m); return np.sin(2 * np.pi * f * t + idx * np.exp(-t * 5) * np.sin(2 * np.pi * f * ratio * t)) * np.exp(-t * 2.1) * np.minimum(t / .002, 1) * np.linspace(1, 0, n)
def pluck(m, d=.35, cut=3200):
    n = int(d * SR); t = np.arange(n) / SR; f = hz(m); x = saw(f, n) * .6 + saw(f * 1.005, n, .3) * .6; b = np.sin(2 * np.pi * f * t); k = np.exp(-t * 14); return (lp(x, cut) * k * .7 + b * np.exp(-t * 7) * .5 + lp(x, 900) * np.exp(-t * 6) * .4) * np.minimum(t / .002, 1) * np.linspace(1, 0, n)
def bass(m, d):
    n = int(d * SR); t = np.arange(n) / SR; f = hz(m); x = lp(saw(f, n) + saw(f * 1.007, n, .5), 520, 4) * .7 + np.sin(2 * np.pi * f * t) * .9 + np.tanh(2.5 * np.sin(2 * np.pi * f * t)) * .2; e = np.minimum(t / .004, 1); k = int(.03 * SR); e[-k:] *= np.linspace(1, 0, k); return x * e * .6
def kick(g=1., deep=0):
    n = int(.42 * SR); t = np.arange(n) / SR; ph = 2 * np.pi * (46 * t + (150 + 40 * deep) / 32 * (1 - np.exp(-32 * t))); return (np.tanh(1.8 * np.sin(ph) * np.exp(-t * 7.5)) + hp(rng.standard_normal(n), 2500) * np.exp(-t * 260) * .35) * g
def clap():
    n = int(.32 * SR); t = np.arange(n) / SR; x = bp(rng.standard_normal(n), 900, 5200); e = np.exp(-t * 17) * .7 + sum(np.exp(-np.maximum(t - o, 0) * 180) * (t >= o) for o in (0, .011, .023)) * .6; return x * e * .8
def hat(d=.05, g=1.): n = int((d * 4) * SR); t = np.arange(n) / SR; return hp(rng.standard_normal(n), 7500) * np.exp(-t / d) * g * .5
def boom(d=3.5, f=38):
    n = int(d * SR); t = np.arange(n) / SR; ph = 2 * np.pi * (f * t + 70 / 9 * (1 - np.exp(-9 * t))); return np.tanh(2 * np.sin(ph) * np.exp(-t * 1.5)) * np.linspace(1, 0, n) + lp(rng.standard_normal(n), 380) * np.exp(-t * 5) * 1.6
def noise(d, f0, f1, shape=1., res=.3, up=True, stereo=.5):
    n = int(d * SR); o = []
    for c in range(2):
        x = sweep(rng.standard_normal(n), f0, f1, res); o.append(x)
    t = np.linspace(0, 1, n); e = t ** shape if up else (1 - t) ** shape; return np.stack(o) * e
def wind(d, f=500, g=1., sp=1.):
    n = int(d * SR); t = np.arange(n) / SR; o = []
    for c in range(2):
        x = rng.standard_normal(n); m = np.interp(t, np.arange(0, d + 1, .7 / sp), rng.random(int((d + 1) / (.7 / sp)) + 1)[:len(np.arange(0, d + 1, .7 / sp))]); y = bp(x, f * .5, f * 1.6) * (.35 + m) + bp(x, f * 2, f * 5) * m ** 2 * .35; o.append(y)
    e = np.minimum(t / (d * .3), 1) * np.minimum((d - t) / (d * .3), 1); return np.stack(o) * e * g
def grit(d, dens=900, f=3500, up=False):
    n = int(d * SR); x = np.zeros((2, n)); k = int(dens * d); u = rng.random(k); u = u ** (.5 if up else 1.6); i = (u * (n - 400)).astype(int); a = rng.random(k) ** 3
    np.add.at(x[0], i, a * rng.choice([-1, 1], k)); np.add.at(x[1], (i + rng.integers(0, 300, k)), a * rng.choice([-1, 1], k)); return np.stack([bp(x[0], f * .5, min(f * 2.4, 20000)), bp(x[1], f * .5, min(f * 2.4, 20000))]) * 3

# ---- harmony: D minor, resolving to D major on the last line ----
Dm, Bb, F, C, Gm, A, D = (38, [50, 57, 62, 65, 69]), (34, [50, 58, 62, 65, 69]), (41, [53, 57, 60, 65, 69]), (36, [52, 55, 60, 64, 67]), (43, [50, 55, 58, 62, 70]), (45, [52, 57, 61, 64, 69]), (38, [50, 57, 62, 66, 76])
CH = [(17.5, Dm), (21, Bb), (24, F), (27, C), (30, Dm), (32.5, Bb), (35.25, F), (37.5, C), (39.5, Dm), (41, Bb), (44, Gm), (47, A), (52.5, Dm), (54, Bb), (55.5, F), (57, C), (58.5, Dm), (60, Bb), (61.5, F), (63, C), (64.5, Gm), (66, Bb), (67.25, F), (68.5, C), (70, Bb), (72.5, C), (74, A), (75, Dm), (76.5, Bb), (77.5, F), (78.5, C), (79.5, Gm), (80.5, A), (82, Bb), (83.75, C), (84.75, Dm), (86.5, F), (88, Bb), (90.5, C), (93.5, F), (96, Gm), (98.5, D), (101, None)]
def chord(t): 
    for (a, c), (b, _) in zip(CH, CH[1:]):
        if a <= t + 1e-6 < b: return c
    return Dm
def beats(a, b, s=BEAT): return np.arange(a, b - 1e-6, s)

# 0-17.5  a grain, a clock, a furnace, a city
n = int(18 * SR); t = np.arange(n) / SR; dr = sum(np.sin(2 * np.pi * hz(m) * t + k) * a for k, (m, a) in enumerate([(26, .8), (38, .5), (45, .22), (50.05, .15)])) * np.minimum(t / 3, 1) * np.minimum(np.maximum(17.3 - t, 0) / .3, 1); put("dry", 0, dr, .13); put("rev", 0, dr, .05)
for tt, m, p in [(.35, 81, -.3), (1.05, 86, .4), (1.75, 88, -.1), (2.45, 93, .3)]: put("rev", tt, bell(m, 4), .15, p); put("dry", tt, bell(m, 4), .05, p)
for i, tt in enumerate(beats(3, 6)): x = bp(rng.standard_normal(int(.05 * SR)), 1800, 5200) * np.exp(-np.arange(int(.05 * SR)) / SR * 130); put("fx", tt, x, .8 if i % 2 == 0 else .5, .1); put("fxrev", tt, x, .4)
put("fx", 3, grit(3, 700, 5200), .5)
for tt, m in [(3, 74), (4, 77), (5, 81), (5.5, 84)]: put("rev", tt, piano(m, 3, .7), .30); put("dry", tt, piano(m, 3, .7), .16)
put("fx", 5.6, noise(2.9, 120, 900, .8, .5), .20); put("fxrev", 6, boom(2.6, 40), .20); put("fx", 6, boom(2.6, 40), .28); put("rev", 6, pad(50, 2.2, .3, .6, 900), .5); put("rev", 6, pad(57, 2.2, .3, .6, 900), .4)
ar = [62, 69, 74, 77, 81, 77, 74, 69]
for i, tt in enumerate(beats(8.5, 16.5, .125)): g = .06 + .13 * (tt - 8.5) / 8; m = ar[i % 8] + (12 if (i // 8) % 4 == 3 else 0) + (0 if tt < 12.5 else (-4 if ar[i % 8] % 12 == 2 else 0)); put("dry", tt, pluck(m, .3, 1200 + 3000 * (tt - 8.5) / 8), g, .6 * np.sin(i * .7)); put("rev", tt, pluck(m, .3, 2000), g * .5, -.5 * np.sin(i * .7))
for tt in beats(8.5, 14): put("drum", tt, kick(.55), .7); 
for tt in beats(8.5, 14, .25): put("drum", tt + .125, hat(.03), .16, .3)
for a, b, m in [(8.5, 10.5, 38), (10.5, 12.5, 34), (12.5, 14, 41), (14, 15.5, 36), (15.5, 16.5, 45)]:
    for tt in beats(a, b, .25): put("dry", tt, bass(m, .22), .20)
    for q in (0, 7, 12): put("rev", a, pad(m + 24 + q, b - a, .2, .5, 1200 + 180 * (a - 8)), .22)
for i, tt in enumerate(beats(14, 16.5, .125)): put("drum", tt, clap()[:int(.09 * SR)] * (.12 + .6 * (tt - 14) / 2.5), .5)
for tt in (14, 14.5, 15.5): put("fx", tt, boom(1.2, 52), .35)
put("fx", 13.2, noise(3.3, 300, 9000, 2.2, .5), .32); put("fx", 16.5, noise(1.0, 6000, 200, .7, .4, False), .10)
n = int(1.0 * SR); t = np.arange(n) / SR; put("fxrev", 16.5, np.sin(2 * np.pi * np.cumsum(1500 * np.exp(-t * 2.2)) / SR) * .10 * (1 - t), 1)

# 17.5-30  hello / one song / forget
put("fx", 17.5, boom(4), .75); put("fxrev", 17.5, boom(3), .3); put("fx", 17.5, grit(2.6, 5200, 3800), .8); put("fx", 17.5, noise(1.8, 5000, 400, 1.6, .3, False), .24)
for (a, c), (b, _) in zip(CH, CH[1:]):
    if 17.5 <= a < 30 or 41 <= a < 47 or a >= 88:
        for q in c[1]: put("rev", a, pad(q, b - a, .7 if a != 98.5 else .05, 1.4, 1500), .19); put("dry", a, pad(q, b - a, .7, 1.2, 1100), .10)
        put("dry", a, pad(c[0], b - a, .4, .8, 400), .24)
mel = [(18.5, 81), (19, 77), (19.5, 76), (20, 74), (21, 77), (21.5, 74), (22, 69), (23, 72), (24, 81), (24.5, 79), (25, 77), (25.5, 72), (26, 76), (27, 79), (27.5, 76), (28, 72), (28.75, 71)]
for tt, m in mel: put("dry", tt, piano(m, 3, .8), .30, .1); put("rev", tt, piano(m, 3, .8), .34, -.1)
for tt in (17.5, 21, 24, 27): put("dry", tt, piano(chord(tt)[0] + 12, 4, .8), .30, -.2); put("rev", tt, piano(chord(tt)[0] + 12, 4), .2)
put("fx", 20.6, wind(4.2, 420), .16); put("fx", 24, grit(1.8, 2600, 4200, True), .45); put("fx", 26.6, wind(4.2, 620, 1, 2), .62); put("fx", 27, grit(3, 5200, 4300, True), .55)

# 30-41  the ones before me: a march, one hit per model
cuts = [30, 32.5, 34, 35.25, 36.5, 37.5, 38.5, 39.5, 40.25]
for i, c in enumerate(cuts): put("drum", c, kick(1.1, 1), 1); put("fx", c, boom(1.4, 46), .36); put("fx", c, grit(.7, 5200, 3000), .8); put("fxrev", c, clap(), .22); put("rev", c, bell(74 + [0, 3, 5, 7, 10, 12, 15, 17, 19][i], 2.5), .16)
for tt in beats(30, 41): put("drum", tt, kick(.75), .8)
for i, tt in enumerate(beats(31, 41, 1)): put("drum", tt - .5 + .0, clap(), .16)
for i, tt in enumerate(beats(30, 41, .125)): put("drum", tt, hat(.022 if i % 4 != 2 else .06), .10 if i % 2 else .17, .35)
for i, tt in enumerate(beats(30, 41, .25)): c = chord(tt); put("pump", tt, bass(c[0], .2), .34 if i % 2 else .26); q = c[1][[0, 2, 1, 3, 2, 4, 3, 1][i % 8]] + 12; put("dry", tt, pluck(q, .32, 1700 + 160 * (tt - 30)), .20, .5 * np.sin(i)); put("rev", tt, pluck(q, .3), .10, -.4)
put("fx", 40, noise(1, 400, 6000, 2, .4), .2)
# 41-52  the field, the wind, the vortex
put("fx", 41, boom(3), .45)
for tt, m in [(41, 81), (41.75, 82), (42.5, 86), (43.25, 84), (44, 82), (44.75, 79), (45.5, 77), (46.25, 74)]: put("dry", tt, piano(m, 3, .85), .28); put("rev", tt, piano(m, 3, .85), .36); put("rev", tt, supersaw(m, .7, 1800, .1, .6), .14)
put("fx", 44.4, wind(8, 520, 1, 2.5), .55); put("fx", 45, grit(6.8, 6500, 3600, True), .55); put("fx", 47, noise(4.9, 180, 7000, 1.7, .6), .42)
n = int(4.9 * SR); t = np.arange(n) / SR; ph = np.cumsum(hz(33) * (1 + (t / 4.9) ** 2)) / SR; put("dry", 47, lp(np.tanh(3 * np.sin(2 * np.pi * ph)) + .6 * (2 * (ph * 2.01 % 1) - 1), 900) * (t / 4.9) ** 1.2, .34)
tt = 47.
while tt < 51.85: u = (tt - 47) / 4.9; put("drum", tt, kick(.5 + .7 * u, 1), .7); put("drum", tt, bp(clap(), 300, 2400), .14 + .5 * u); tt += .5 if u < .4 else .25 if u < .75 else .125
for i, tt in enumerate(beats(47, 51.85, .125)): put("rev", tt, pluck([69, 73, 76, 81][i % 4] + 12 * (i // 16 % 2), .25, 1200 + 900 * (tt - 47)), .10 + .03 * (tt - 47), np.sin(i))

# 52.5-88  the drop
def drop(a, b, lead=1., soft=0.):
    for tt in beats(a, b): put("drum", tt, kick(1.), 1.); 
    for tt in beats(a + .5, b, 1): put("drum", tt, clap(), .42)
    for i, tt in enumerate(beats(a, b, .125)): put("drum", tt, hat(.02 if i % 4 != 2 else .085), .14 if i % 4 != 2 else .24, .25 * (-1) ** i)
    for i, tt in enumerate(beats(a, b, .25)): c = chord(tt); put("pump", tt, bass(c[0] + (12 if i % 8 in (3, 6) else 0), .235), .46)
    for i, tt in enumerate(beats(a, b, .125)): c = chord(tt); q = c[1][[0, 2, 4, 3, 1, 4, 2, 3][i % 8]] + 12 + (12 if i % 16 > 11 else 0); put("dry", tt, pluck(q, .26, 3400), .15 * (1 - .4 * soft), .7 * np.sin(i * 1.3)); put("rev", tt, pluck(q, .26, 3000), .07, -.6 * np.sin(i * 1.3))
def stabs(a, b, g=1., cut=5200):
    for (s, c), (e, _) in zip(CH, CH[1:]):
        if a <= s < b:
            for q in c[1]: x = supersaw(q + 12, e - s, cut, .008, .12); put("pump", s, x, .15 * g); put("pumprev", s, x, .10 * g)
            for q in c[1][1:4]: put("pump", s, supersaw(q, e - s, 2600, .01, .1), .12 * g)
put("fx", 52.5, boom(4, 36), .95); put("fxrev", 52.5, boom(2.5), .4); put("fx", 52.5, noise(2.6, 14000, 900, 2, .2, False), .34); put("fx", 52.5, grit(2.2, 6500, 4200), .7)
drop(52.5, 58.5); stabs(52.5, 58.5, 1.1); drop(58.5, 64.5, soft=1); stabs(58.5, 64.5, .62, 2600); drop(64.5, 70); stabs(64.5, 70, 1)
def lead(seq, g=1.):
    for tt, m, d in seq: x = supersaw(m, d, 6500, .012, .18, .007); put("pump", tt, x, .23 * g); put("pumprev", tt, x, .22 * g); put("rev", tt, bell(m, 1.6), .10 * g)
lead([(52.5, 81, .7), (53.25, 77, .2), (53.5, 81, .45), (54, 82, .7), (54.75, 77, .2), (55, 82, .45), (55.5, 84, .7), (56.25, 81, .2), (56.5, 84, .45), (57, 88, .7), (57.75, 86, .2), (58, 84, .45)])
lead([(64.5, 82, .7), (65.25, 86, .7), (66, 86, .55), (66.6, 89, .6), (67.25, 88, .55), (67.85, 84, .6), (68.5, 91, .7), (69.25, 88, .7)], .9)
for tt in (54.75, 57): put("fx", tt - .5, noise(.5, 700, 7000, 1.6, .4), .22); put("fx", tt, noise(.8, 7000, 400, 1.4, .4, False), .18)
for tt in (58.5, 60, 61.5): put("fx", tt, boom(1.5, 44), .34); put("fxrev", tt, bell(86, 2, 1.41, 3), .12)
n = int(.5 * SR); t = np.arange(n) / SR; put("fxrev", 60.12, np.sin(2 * np.pi * np.cumsum(500 + 1500 * t) / SR) * np.exp(-t * 14), .5)
for i in range(5): put("fx", 61.6 + i * .42, noise(.42, 1200, 5200, 1.2, .3), .10); put("fx", 62.0 + i * .42, hat(.02), .5)
for k, (a, c0) in enumerate([(64.5, 0), (66, 1), (67.25, 2), (68.5, 3)]):
    put("fx", a, grit(.9, 5200, 2600), .7)
    for i in range(6): put("drum", a + .30 + i * .055, kick(.35, 1), .5); q = chord(a)[1][min(i, 4)] + 24 + (12 if i == 5 else 0); put("rev", a + .30 + i * .055, bell(q, 1.4), .13, -.7 + .28 * i); put("dry", a + .30 + i * .055, bell(q, 1.2), .07, -.7 + .28 * i)
# 70-75 jigsaw: clicks and pizzicato
for i, tt in enumerate(beats(70, 73.9, .125)):
    c = chord(tt); q = c[1][[0, 3, 1, 4, 2, 3, 4, 2][i % 8]] + 12 + (12 if i % 8 > 4 else 0); put("dry", tt, pluck(q, .2, 2400), .24, .8 * np.sin(i * 2.1)); put("rev", tt, pluck(q, .2, 2400), .16)
for i in range(144):
    edge = min(min(i % 16, 15 - i % 16), min(i // 16, 8 - i // 16)); tt = 70 + .15 + edge * .42 + rng.random() * .62 + .56; x = bp(rng.standard_normal(int(.03 * SR)), 1500, 4200) * np.exp(-np.arange(int(.03 * SR)) / SR * 260); put("fx", tt, x, .55 * (.5 + rng.random()), (i % 16) / 8 - 1)
for tt in beats(70, 74): put("drum", tt, kick(.6), .7)
for tt in beats(72, 74, .25): put("drum", tt + .125, hat(.03), .16)
for tt in beats(70, 74, .5): put("dry", tt, bass(chord(tt)[0], .3), .26)
put("fx", 73.6, wind(1.9, 900, 1, 3), .7); put("fx", 73.9, grit(1.15, 9000, 4200, True), .9); put("fx", 73.5, noise(1.5, 300, 9000, 2, .5), .36)
# 75-88 ask me for ...
put("fx", 75, boom(3, 38), .8); drop(75, 82); stabs(75, 82, 1.05); drop(82, 88); stabs(82, 88, 1.25, 7000)
lead([(75, 81, .95), (76, 84, .45), (76.5, 86, .95), (77.5, 84, .45), (78, 81, .45), (78.5, 79, .95), (79.5, 82, .95), (80.5, 85, .7), (81.25, 88, .7)], .85)
lead([(82, 89, .95), (83, 86, .7), (83.75, 91, .95), (84.75, 93, .7), (85.5, 89, .95), (86.5, 96, 1.45)], 1.1)
for tt in (76.5, 77.5, 78.5, 79.5, 80.5, 82, 83, 83.75, 84.75, 85.5, 86.5): put("fx", tt, boom(1.3, 46), .36); put("fx", tt - .12, noise(.5, 3500, 600, 1.2, .3, False), .16); put("fx", tt, grit(.6, 5200, 3400), .5)
n = int(1.6 * SR); t = np.arange(n) / SR; f0 = 190 + 260 * np.sin(np.pi * t / 1.6) ** 2 + 8 * np.sin(2 * np.pi * 5 * t); w = sum(np.sin(2 * np.pi * np.cumsum(f0 * k) / SR) / k ** 1.4 for k in range(1, 6)) * np.sin(np.pi * t / 1.6) ** .7; put("fxrev", 75.05, w, .22)
x = sum(np.sin(2 * np.pi * 146.8 * r * np.arange(int(3 * SR)) / SR) * np.exp(-np.arange(int(3 * SR)) / SR * (.9 + .5 * r)) / (1 + .5 * i) for i, r in enumerate([1, 2, 2.4, 3, 4.1, 5.4, 6.8])); put("fxrev", 76.5, x, .20); put("fx", 76.5, x, .10)
for tt in (77.5, 78.0): put("fx", tt, lp(kick(1, 1), 200), 1.0); put("fx", tt + .16, lp(kick(.8, 1), 160), .8)
put("fx", 78.6, lp(noise(1.3, 300, 2600, .4, .2), 3000), .6)
for i in range(8): put("fx", 79.5 + i * .12, bp(noise(.11, 700, 1800, 1, .2), 300, 2500), .4)
put("fx", 87.2, noise(.8, 500, 9000, 2, .4), .3)

# 88-101  thirteen seconds
put("fx", 88, boom(3.5, 34), .5)
for i in range(11): tt = 88 + i; x = bp(rng.standard_normal(int(.05 * SR)), 1800, 5200) * np.exp(-np.arange(int(.05 * SR)) / SR * 130); put("fx", tt, x, .8 - .035 * i, .1); put("fxrev", tt, x, .5); put("fx", tt + .5, x, .35, -.1)
for tt, m in [(88.5, 82), (89, 81), (89.5, 77), (90.5, 79), (91, 76), (92, 72), (93.5, 81), (94.25, 77), (95, 76), (96, 74), (96.75, 77), (97.5, 70)]: put("dry", tt, piano(m, 4, .75), .34, .1); put("rev", tt, piano(m, 4, .75), .42, -.1)
for tt in (88, 90.5, 93.5, 96): put("dry", tt, piano(chord(tt)[0] + 12, 5, .7), .3, -.2)
put("fx", 88, grit(2.4, 2600, 5600), .4); put("fx", 89.1, grit(1.6, 6500, 2800, True), .6); put("fx", 89.2, lp(noise(1.6, 200, 900, .6, .2), 900), .5); put("fx", 90.5, grit(3, 900, 5600), .35)
put("fx", 93.5, grit(3.4, 5200, 5200), .42); put("fx", 96.3, wind(2.4, 560, 1, 2), .6); put("fx", 96.4, grit(2.0, 5200, 3800, True), .5)
for tt, m in [(98.5, 74), (98.5, 81), (98.62, 86), (98.74, 90), (99.0, 93)]: put("dry", tt, piano(m, 4, .7), .24); put("rev", tt, bell(m, 4), .16); put("rev", tt, piano(m, 4, .7), .4)
put("dry", 98.5, piano(38, 5, .9), .4)

# ---- mix ----
def ir(d, br, pre=.018):
    n = int(d * SR); t = np.arange(n) / SR; o = []
    for c in range(2): x = rng.standard_normal(n) * np.exp(-t * 6.9 / d); y = lp(x, br); o.append(np.concatenate([np.zeros(int(pre * SR)), y / np.sqrt((y ** 2).sum())]))
    return np.stack(o)
def verb(x, h): return np.stack([fftconvolve(hp(x[c], 160), h[c])[:x.shape[1]] for c in range(2)]).astype(np.float32)
sc = np.ones(N + SR * 8); 
for a, b in ((30, 41), (52.5, 74), (75, 88)):
    d = .30 if a > 40 else .18; k = int(.5 * SR); e = 1 - (.78 if a > 40 else .4) * np.exp(-np.arange(k) / SR / d * 2.2) 
    for tt in beats(a, b): i = int(tt * SR); sc[i:i + k] = e
h1, h2 = ir(3.4, 5200), ir(1.7, 7000)
dry = bus["dry"] * (1 - (1 - sc) * .45) + bus["pump"] * sc + bus["drum"]
wet = verb(bus["rev"], h1) * .85 * (1 - (1 - sc) * .4) + verb(bus["pumprev"], h2) * .55 * sc + verb(bus["fxrev"], h1) * .8 + verb(bus["drum"], h2) * .06
mix = (dry + wet + bus["fx"] * .85)[:, :N]
tt = np.arange(N) / SR; g = np.interp(tt, [0, 3, 8.5, 17.4, 17.5, 30, 41.2, 47, 52, 52.5, 70, 75, 88, 88.2, 98, 99.5, 100.4, 100.98, 101], [1.1, 1.1, 1.0, 1.05, 1.0, .82, .85, .95, 1.1, 1.05, 1.02, 1.08, 1.08, .82, .82, .9, .6, 0, 0]); g *= np.interp(tt, [51.88, 51.93, 52.47, 52.5], [1, .0, .0, 1]); mix = mix * g
# ---- master: tonal balance, glue, lift of the quiet parts, look-ahead limiter ----
def eq(x, pts):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(x.shape[-1], 1 / SR); g = np.interp(np.log2(np.maximum(f, 5)), np.log2([p[0] for p in pts]), [p[1] for p in pts]); return np.fft.irfft(X * 10 ** (g / 20), x.shape[-1])
def smooth(x, a, r):
    """attack / release follower on a 1 ms grid"""
    k = SR // 1000; n = len(x) // k; y = x[:n * k].reshape(n, k).max(1); o = np.empty(n); v = 0.; ca, cr = np.exp(-1 / a), np.exp(-1 / r)
    for q in range(n): c = ca if y[q] > v else cr; v = c * v + (1 - c) * y[q]; o[q] = v
    return np.interp(np.arange(len(x)), np.arange(n) * k + k // 2, o)
mix = np.stack([eq(hp(c, 28), [(20, -9), (45, -7.5), (80, -5.5), (140, -2.5), (250, 1.5), (400, 3), (900, 3.5), (2000, 4), (4000, 3.5), (8000, 3), (16000, 2)]) for c in mix])
mix /= np.sqrt((mix[:, int(53 * SR):int(58 * SR)] ** 2).mean()) / .17
lev = 20 * np.log10(smooth(np.sqrt((mix ** 2).mean(0)), 12, 180) + 1e-5); mix = mix * 10 ** (-np.maximum(lev + 14, 0) * .35 / 20)
slow = 20 * np.log10(smooth(np.sqrt((mix ** 2).mean(0)), 300, 1400) + 1e-5); mix = mix * 10 ** (np.clip((-20 - slow) * .2, 0, 1.5) * (slow > -45) / 20)
mix = np.tanh(mix * 1.12); LIM = 10 ** (-2.2 / 20); mix *= 1.05
pk = np.abs(mix).max(0); k = int(.004 * SR)
from scipy.ndimage import maximum_filter1d, uniform_filter1d
gr = np.minimum(1, LIM / np.maximum(uniform_filter1d(maximum_filter1d(pk, 2 * k + 1), k), maximum_filter1d(pk, k) * .999)); mix = mix * np.minimum(gr, LIM / np.maximum(pk, LIM)); mix = np.clip(mix, -LIM, LIM)
import wave
w = wave.open(sys.argv[1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes()); w.close()
r = [float(np.sqrt((mix[:, int(a * SR):int((a + 2) * SR)] ** 2).mean())) for a in range(0, 100, 4)]; print("rms/4s", " ".join(f"{x:.2f}" for x in r))
