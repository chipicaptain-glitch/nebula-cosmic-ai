"""Music for the race clip, 140 beats a minute, played on the teaser's instruments:  python3 race_score.py music.wav [game.wav mix.wav]"""
import sys, os, wave
import numpy as np
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "score.py"), encoding="utf8").read()
exec(src[:src.index("# ---- 0-4.8 first light")].replace("T = 31.2;", "T = 941 / 30;").replace("S16 = .15; BAR = 2.4;", "S16 = 60 / 140 / 4; BAR = 240 / 140;"))
exec(src[src.index("def ir(d, br"):src.index("h1, h2 = ir(")])
END = 16.5; kicks = []
def K(b, s, g=1.): kicks.append(at(b, s)); put("drum", at(b, s), kick(), .62 * g)
# ---- the grid: a low pulse that tightens with every red light ----
for i in range(48):
    b, s = i // 16, i % 16; g = .16 + .30 * (i / 48) ** 1.4
    if i % 2 == 0: put("pump", at(b, s), lp(bass(26, .18), 260 + i * 34), g)
    if i >= 16 and i % 2 == 0 or i >= 32: put("drum", at(b, s), hat(.02), .05 + .10 * (i - 16) / 32, .3 * (-1) ** i)
    if i % 8 == 0: put("sub", at(b, s), boom(1.0, 42), .10 + .004 * i)
for i in range(32, 47): put("drum", at(2, i - 32), snare(.14), .05 + .30 * ((i - 32) / 15) ** 1.6)
put("fx", at(1), whoosh(BAR * 2 - .06, 240, 6200, 2.4), .16)
put("rev", at(0), roll(62, BAR * 2.9, .55), .20); put("dry", at(1), roll(69, BAR * 1.9, .5), .12)
# ---- green light ----
ROOT = [38, 38, 43, 45, 38, 41, 43, 45, 38, 38, 43, 45, 38, 38]; CH = {38: (62, 69, 74, 76), 43: (62, 67, 71, 74), 45: (64, 69, 73, 76), 41: (60, 65, 69, 76)}
RIFF = [[74, 0, 76, 78, 0, 81, 0, 78, 83, 0, 81, 0, 78, 76, 0, 74], [81, 0, 0, 81, 83, 0, 86, 0, 83, 81, 0, 78, 0, 76, 78, 0], [79, 0, 81, 83, 0, 86, 0, 83, 81, 0, 79, 0, 76, 0, 74, 76], [76, 0, 78, 81, 0, 85, 0, 81, 88, 0, 85, 0, 81, 0, 78, 76]]
for t0, g in ((3, .5), (7, .3), (9, .3), (15, .5)): put("sub", at(t0), boom(2.2, 38), g); put("fx", at(t0), whoosh(1.5, 7000, 500, 2, False), .13); put("fx", at(t0), ching(), .16)
for b in range(3, 17):
    r = ROOT[(b - 3) % len(ROOT)]; last = 8 if b == 16 else 16; quiet = b == 13
    for s in range(last):
        if s % 4 == 0 and not quiet: K(b, s)
        if s in (10,) and b % 2 and not quiet: K(b, s, .6)
        if s % 8 == 4: put("drum", at(b, s), snare(), .34 if not quiet else .14); put("drum", at(b, s), clap(), .22 if not quiet else .1)
        put("drum", at(b, s), hat(.045 if s % 4 == 2 else .018), (.20 if s % 4 == 2 else .085) * (.6 if quiet else 1), .25 * (-1) ** s)
        if s % 4: put("pump", at(b, s), bass(r - 12 + (12 if s % 8 == 6 else 0), S16 * .95), .34 if not quiet else .16)
        if s in (0, 3, 6, 11) or b % 4 == 2 and s == 14:
            for m in CH[r]: put("pump", at(b, s), stab(m, S16 * 1.5, 2600 + 260 * (b % 4), .012), .085 if not quiet else .05)
        n = RIFF[(b - 3) % 4][s]
        if n and b not in (9, 10): put("dry", at(b, s), ranat(n, .9, .5), .23, .2); put("rev", at(b, s), ranat(n, .6, .4), .08, -.3); put("dry", at(b, s), ranat(n - 12, .8, .4), .10, -.25)
        elif n and b in (9, 10): put("pump", at(b, s), stab(n - 12, S16 * .9, 4200, .018), .10)
    for m in CH[r][:3]: put("pumprev", at(b), pad(m, BAR * .9, .05, .2, 2100), .05)
    if b in (6, 12, 14):
        for i in range(8): put("drum", at(b, 8 + i), snare(.12), .10 + .03 * i)
put("fx", at(14), whoosh(BAR - .03, 300, 6500, 2.6), .15)
# ---- the last note ----
put("sub", at(END), boom(2.6, 36), .6); put("drum", at(END), kick(), .7); put("fx", at(END), ching(), .2); kicks.append(at(END))
for m in (50, 57, 62, 66, 69, 74): put("dry", at(END), stab(m, .5, 3600), .10); put("rev", at(END), pad(m, 1.4, .02, 1.2, 2000), .12)
for s, m in ((0, 74), (3, 78), (6, 81), (9, 83), (12, 86)): put("dry", at(END, 4 + s), ranat(m, .85), .30, .1); put("rev", at(END, 4 + s), bell(m, 2.0, .8), .09, -.2)
sc = np.ones(N + SR * 8, np.float32)
for k in kicks: i = int(k * SR); n = int(.21 * SR); sc[i:i + n] = np.minimum(sc[i:i + n], .28 + .72 * np.linspace(0, 1, n) ** 1.3)
h1, h2 = ir(1.6, 5600), ir(.8, 7500)
mix = bus["dry"] + bus["pump"] * sc + bus["drum"] + bus["sub"] * (1 - (1 - sc) * .5) + bus["fx"] * .8 + verb(bus["rev"], h1) * .8 + verb(bus["pumprev"], h2) * .6 * sc + verb(bus["drum"], h2) * .04
mix = mix[:, :N]; time = np.arange(N) / SR; g3 = 3 * BAR; mix *= np.interp(time, [0, g3 - .1, g3 - .09, g3 - .005, g3, T - .5, T], [1, 1, .12, .05, 1, 1, 0])
mix = np.stack([eq(hp(c, 30), [(20, -6), (45, -1), (90, 0), (250, -1), (900, .5), (2500, 1), (6000, 1.5), (16000, .5)]) for c in mix]); mix /= np.sqrt((mix[:, int(3 * BAR * SR):int(END * BAR * SR)] ** 2).mean()) / .19
def save(p, x): w = wave.open(p, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1).T * 32767).astype("<i2").tobytes()); w.close()
def limit(x, top=10 ** (-1.5 / 20)): x = np.tanh(x * 1.05); pk = np.abs(x).max(0); k = int(.004 * SR); return np.clip(x * np.minimum(1, top / np.maximum(uniform_filter1d(maximum_filter1d(pk, 2 * k + 1), k), 1e-6)), -top, top)
save(sys.argv[1], limit(mix))
if len(sys.argv) > 3:
    w = wave.open(sys.argv[2]); game = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, 2).T.astype(np.float32) / 32768; game = np.pad(game, ((0, 0), (0, max(0, N - game.shape[1]))))[:, :N]; game = np.stack([eq(hp(c, 70), [(20, -12), (90, -2), (200, 0), (1500, 1), (5000, 0), (16000, -3)]) for c in game])
    on = np.sqrt((game ** 2).mean()) + 1e-9; game *= .105 / on; level = np.interp(time, [0, 3 * BAR - .05, 3 * BAR, 5 * BAR, 5 * BAR + .1, 7 * BAR, 7 * BAR + .05, END * BAR, END * BAR + .4], [1, 1, 1.15, 1.1, .6, .6, 1.1, 1, 0]); out = limit(mix * .80 + game * level); save(sys.argv[3], out)
    for n, x in (("music", mix * .8), ("game", game * level), ("both", out)): print(n.ljust(6), " ".join(f"{20 * np.log10(np.sqrt((x[:, int(b * BAR * SR):int((b + 1) * BAR * SR)] ** 2).mean()) + 1e-6):.0f}" for b in range(18)), "peak", round(float(np.abs(x).max()), 2))
