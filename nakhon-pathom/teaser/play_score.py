"""Music for the second trailer, 120 beats a minute, on the teaser's instruments:  python3 play_score.py music.wav"""
import sys, os, wave
import numpy as np
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "score.py"), encoding="utf8").read()
exec(src[:src.index("# ---- 0-4.8 first light")].replace("T = 31.2;", "T = 54.0;").replace("S16 = .15; BAR = 2.4;", "S16 = .125; BAR = 2.0;"))
exec(src[src.index("def ir(d, br"):src.index("h1, h2 = ir(")])
sc = np.ones(N + SR * 8)
def K(b, s, g=1.): t = at(b, s); put("drum", t, kick(), .86 * g); i = int(t * SR); k = int(.34 * SR); sc[i:i + k] = np.minimum(sc[i:i + k], 1 - .66 * g * np.exp(-np.arange(k) / SR / .085))
# D major, bright: D  A  Bm  G
ROOT = [38, 33, 35, 31]; CH = [[62, 66, 69, 74], [61, 64, 69, 73], [62, 66, 71, 74], [62, 67, 71, 74]]
HOOK = [[(0, 81), (2, 78), (3, 81), (6, 86), (8, 85), (10, 81), (12, 78), (14, 76)], [(0, 76), (2, 73), (3, 76), (6, 81), (8, 85), (11, 83), (12, 81), (14, 76)],
        [(0, 78), (2, 74), (3, 78), (6, 83), (8, 86), (10, 83), (12, 81), (14, 78)], [(0, 79), (2, 83), (3, 86), (6, 83), (8, 81), (10, 79), (12, 76), (14, 78)]]
def groove(b, c, wood=1., drums=1., stabs=1., low=1., hats=1., hop=0):
    r, v = ROOT[c], CH[c]
    if drums:
        for s in (0, 4, 8, 12): K(b, s, drums)
        if hop: K(b, 10, .55 * drums)
        for s in (4, 12): put("drum", at(b, s), snare(), .42 * drums); put("drum", at(b, s), clap(), .26 * drums, -.1); put("rev", at(b, s), snare(), .04)
    if hats:
        for i in range(16): put("drum", at(b, i), hat(.045 if i % 4 == 2 else .017), (.18 if i % 4 == 2 else .085) * hats, .28 * (-1) ** i)
        for i in (2, 6, 10, 14): put("fx", at(b, i), ching(i % 8 == 2), .075 * hats, .35)
    if low:
        for s, d in ((0, 2.6), (3, 2.4), (6, 1.8), (8, 2.6), (11, 2.4), (14, 1.8)): put("sub", at(b, s), bass(r + (12 if s in (6, 14) else 0), d * S16), .54 * low)
    if stabs:
        for s in (3, 6, 11, 14):
            for m in v: x = stab(m, .16, 2500 + 500 * stabs); put("pump", at(b, s), x, .115 * stabs); put("pumprev", at(b, s), x, .07 * stabs)
    for m in v[:3]: put("pump", at(b), pad(m, BAR * .95, .03, .12, 1700), .06)
    if wood:
        for s, m in HOOK[c]: put("dry", at(b, s), ranat(m, 1., .6), .32 * wood, .12); put("dry", at(b, s), ranat(m - 12, .8, .5), .17 * wood, -.15); put("rev", at(b, s), ranat(m, .7, .6), .10 * wood, -.3)
def fill(b, s0=12, g=1.):
    for i, s in enumerate(np.arange(s0, 16, .5 if s0 >= 12 else 1)): put("drum", at(b, s), snare(.13), (.10 + .028 * i) * g)
def hit(t, g=1.): put("drum", t, boom(2.0, 44), .40 * g); put("fxrev", t, clap(.2), .5 * g); put("fx", t, whoosh(1.1, 8500, 600, 1.7, False), .20 * g); put("fx", t, ching(), .13 * g)
# 0-2 the first screen: a held breath and a few wooden notes
for m, g in ((50, .10), (57, .09), (62, .07), (66, .06)): put("rev", 0, pad(m, 2.0, .3, .5, 1300), g); put("dry", 0, pad(m, 2.0, .3, .4, 1000), g * .7)
for s, m in ((0, 74), (3, 78), (6, 81), (8, 86), (11, 81)): put("dry", at(0, s), ranat(m, .9), .26, .1); put("rev", at(0, s), ranat(m, .8), .18, -.2)
fill(0, 13, .8); put("fx", .7, whoosh(1.29, 300, 7000, 2.2), .22)
# 2-8 in we go
hit(2.0, .8); groove(1, 0, .8, .75, .5, .9); groove(2, 1, .9, .8, .6, .9); groove(3, 3, 1., .85, .7, 1.); fill(3); put("fx", 6.9, whoosh(1.09, 300, 6000, 2), .18)
# 8-12 indoors: the drums stay outside
put("rev", 8.0, temple(5.), .22); put("dry", 8.0, temple(5.), .10)
for b, c in ((4, 2), (5, 3)):
    for m, g in zip((ROOT[c] + 12, *CH[c]), (.10, .09, .08, .07, .05)): put("rev", at(b), pad(m, 2.0, .15, .5, 1300), g); put("dry", at(b), pad(m, 2.0, .15, .3, 1000), g * .7)
    for i in range(16): put("dry", at(b, i), ranat(CH[c][i % 4] + 12, .6, .5), .13 + .02 * (i % 4 == 0), .5 * (-1) ** i); put("rev", at(b, i), ranat(CH[c][i % 4] + 12, .5, .5), .10, -.4 * (-1) ** i)
for s in (0, 6, 8, 14): put("drum", at(5, s), kick(), .26)
fill(5, 12, .7); put("fx", 11.0, whoosh(.99, 300, 7000, 2.2), .22)
# 12-15 the list of jobs: only a beat to tap along to
hit(12.0, .6); groove(6, 0, .55, .7, .45, .8, 1.)
for s in range(8): (put("drum", at(7, s), clap(), .20 + .02 * s) if s % 2 == 0 else 0); put("drum", at(7, s), hat(.02), .14)
for s in (0, 4): K(7, s, .7)
fill(7, 4, .55); put("fx", 14.1, whoosh(.89, 300, 8000, 2.2), .26)
# 15-27 work, money, a fast car (from the third beat of bar 7)
hit(15.0, .9)
for s in (8, 12): K(7, s, .9); put("drum", at(7, s + (4 if s == 8 else 0)), snare(), .4)
for s, m in ((8, 81), (10, 85), (12, 88), (14, 90)): put("dry", at(7, s), ranat(m), .34, .1); put("rev", at(7, s), ranat(m), .12, -.2)
for s in (8, 11, 14): put("sub", at(7, s), bass(33, .3), .5)
for b in range(8, 13): c = (b - 8) % 4; groove(b, c, 1., 1., .85 + .05 * (b - 8), 1., 1., b % 2)
for t in (17.5, 20.0, 23.0, 25.0): put("fx", t - .16, whoosh(.17, 900, 8000, 1.6), .26); put("fxrev", t, clap(.12), .20)
fill(12, 12)
c = 1                                                                                              # half a bar more under the car, then the lights
for s in (0, 4): K(13, s); put("drum", at(13, s + 2), hat(.04), .2)
for s in (0, 3, 6): put("sub", at(13, s), bass(33, .3), .52); [put("pump", at(13, s), stab(m, .16, 3200), .12) for m in CH[1]]
for s, m in HOOK[1][:4]: put("dry", at(13, s), ranat(m + 0), .32, .1)
put("fx", 26.2, whoosh(.79, 6000, 300, 1.4, True), .2)
# 27-30 three, two, one
for i, t in enumerate((27.0, 28.0, 29.0)): put("drum", t, boom(1.0, 42 + 3 * i), .34 + .05 * i); put("fxrev", t, clap(.2), .25)
for i in range(24):
    t = 27 + i * .125; put("pump", t, lp(bass(26, .12), 240 + i * 90), .16 + .012 * i)
    if i >= 8: put("drum", t, hat(.02), .06 + .006 * i, .3 * (-1) ** i)
for i in range(16): put("drum", 29 + i * .0625, snare(.1), .05 + .020 * i)
put("fx", 27.6, whoosh(2.38, 220, 9500, 2.6), .42)
# 30-38 the race, and the bends
hit(30.0, 1.25)
for b, c in ((15, 0), (16, 1), (17, 2), (18, 3)): groove(b, c, 1.1, 1.08, 1.25, 1.1, 1.15, 1); [put("pump", at(b, s), stab(m + 12, .10, 5200), .05) for s, m in HOOK[c]]
for t in (32.0, 35.0): put("fx", t - .16, whoosh(.17, 900, 8000, 1.6), .28); put("fxrev", t, clap(.12), .22)
fill(18, 12); put("fx", 36.6, whoosh(1.38, 9000, 400, 1.2, False), .10)
# 38-43 friends: lighter, everyone clapping on two and four
hit(38.0, .55)
for b, c in ((19, 0), (20, 1)): groove(b, c, .95, .62, .35, .8, .8)
for b, s in ((19, 4), (19, 12), (20, 4), (20, 12), (21, 4)): [put("fxrev", at(b, s) + rng.uniform(0, .025), clap(.14), .11, rng.uniform(-.9, .9)) for _ in range(5)]
for s in (0, 4): K(21, s, .6)
for s in (0, 3, 6): put("sub", at(21, s), bass(35, .3), .45)
for s, m in HOOK[2][:4]: put("dry", at(21, s), ranat(m), .30, .1); put("rev", at(21, s), ranat(m), .12, -.2)
for m in CH[2]: put("pump", at(21), pad(m, 1.0, .03, .2, 1700), .06)
# 43-46 night on the road: half the speed
put("drum", 43.0, boom(2.2, 42), .32); put("rev", 43.0, temple(5.), .16)
for m, g in ((31, .10), (43, .10), (50, .09), (59, .08), (62, .07), (66, .05)): put("rev", 43.0, pad(m, 3.0, .3, .7, 1200), g); put("dry", 43.0, pad(m, 3.0, .3, .5, 1000), g * .7)
for i in range(24): put("drum", 43 + i * .125, hat(.02), .05 + .04 * (i % 4 == 2), .3 * (-1) ** i)
for t in (43.0, 44.5, 45.0): put("drum", t, kick(), .42)
for t in (44.0,): put("drum", t, snare(), .26); put("rev", t, snare(), .16)
for s, m in ((0, 78), (3, 81), (6, 83), (10, 86), (14, 83), (17, 81), (20, 78), (22, 81)): put("dry", 43 + s * S16, ranat(m, .8), .22, .1); put("rev", 43 + s * S16, ranat(m, .8), .26, -.2)
put("fx", 44.9, whoosh(1.09, 260, 8000, 2.6), .34)
# 46 the name, 48 the day, and home
def chord(t, ms, d, g): [(put("dry", t, pad(m, d, .02, 1.4, 2300), g * w), put("rev", t, pad(m, d, .04, 1.4, 2700), g * w * .7)) for m, w in zip(ms, (1.3, 1., 1., .85, .85, .75, .6, .45))]
put("drum", 46.0, boom(3.2, 40), .55); put("fxrev", 46.0, clap(.25), .6); put("rev", 46.0, temple(6.), .24); put("dry", 46.0, temple(6.), .14); chord(46.0, (38, 45, 50, 57, 62, 66, 69, 76), 2.0, .11)
for i, m in enumerate((74, 78, 81, 86, 90)): put("dry", 46 + i * .05, ranat(m), .30, -.4 + .2 * i); put("rev", 46 + i * .05, bell(m, 3.), .08, .4 - .2 * i)
put("drum", 48.0, boom(2.2, 46), .38); put("drum", 48.0, kick(), .5); chord(48.0, (31, 43, 50, 59, 62, 67, 71, 74), 2.0, .10); put("fx", 48.0, ching(), .14)
for s, m in ((0, 86), (4, 83), (6, 81), (8, 79), (12, 81), (14, 83)): put("dry", 48 + s * S16, ranat(m, .85), .22, .1); put("rev", 48 + s * S16, bell(m, 2.4, .8), .07, -.2)
chord(50.0, (33, 45, 52, 57, 61, 64, 69, 73), 1.0, .09); chord(51.0, (38, 45, 50, 57, 62, 66, 69, 74), 2.2, .11); put("drum", 51.0, boom(2.4, 40), .36); put("rev", 51.0, temple(4.), .16)
put("dry", 50.0, roll(81, .95, .6), .20, .1); put("rev", 50.0, roll(81, .95, .6), .16)
for i, m in enumerate((74, 78, 81, 86)): put("dry", 51 + i * .06, ranat(m), .26, -.3 + .2 * i); put("rev", 51 + i * .06, bell(m, 3.), .08, .3 - .2 * i)
# ---- mix ----
h1, h2 = ir(2.6, 5200), ir(1.0, 7500)
mix = bus["dry"] + bus["pump"] * sc + bus["drum"] + bus["sub"] * (1 - (1 - sc) * .6) + bus["fx"] * .8 + verb(bus["rev"], h1) * .85 + verb(bus["pumprev"], h2) * .6 * sc + verb(bus["fxrev"], h1) * .7 + verb(bus["drum"], h2) * .05
mix = mix[:, :N]; time = np.arange(N) / SR; mix *= np.interp(time, [0, 1.93, 2.0, 8, 12, 29.90, 29.94, 29.99, 30.0, 38, 46, 52.4, 53.9], [.8, .9, 1, 1, 1, 1, .15, .1, 1.08, 1.05, 1.05, 1, 0])
mix = np.stack([eq(hp(c, 28), [(20, -6), (45, -1), (90, 0), (160, 1), (320, .5), (900, 0), (2500, 1.5), (6000, 2.5), (16000, 1.5)]) for c in mix]); a, b = int(15 * SR), int(38 * SR); mix /= np.sqrt((mix[:, a:b] ** 2).mean()) / .20
lev = 20 * np.log10(smooth(np.sqrt((mix ** 2).mean(0)), 12, 180) + 1e-5); mix = np.tanh(mix * 10 ** (-np.maximum(lev + 14, 0) * .35 / 20) * 1.1); LIM = 10 ** (-1.6 / 20)
pk = np.abs(mix).max(0); k = int(.004 * SR); gr = np.minimum(1, LIM / np.maximum(uniform_filter1d(maximum_filter1d(pk, 2 * k + 1), k), maximum_filter1d(pk, k) * .999)); mix = np.clip(mix * np.minimum(gr, LIM / np.maximum(pk, LIM)), -LIM, LIM)
w = wave.open(sys.argv[1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes()); w.close()
print("dB per bar", " ".join(f"{20 * np.log10(np.sqrt((mix[:, int(b * BAR * SR):int((b + 1) * BAR * SR)] ** 2).mean()) + 1e-6):.1f}" for b in range(27)), "peak", round(float(np.abs(mix).max()), 3))
