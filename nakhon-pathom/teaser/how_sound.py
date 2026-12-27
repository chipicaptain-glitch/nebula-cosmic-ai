"""Music and taps for the how-to-enter clip, on the trailer's instruments:  python3 how_sound.py music.wav"""
import sys, os, json
here = os.path.dirname(os.path.abspath(__file__)); H = json.load(open(os.path.join(here, "how_cut.json"))); P = open(os.path.join(here, "play_score.py"), encoding="utf8").read(); MIX = P[P.index("# ---- mix ----"):]
exec(P[:P.index("# 0-2 the first screen")].replace("T = 54.0;", f"T = {H['seconds']:.1f};"))
# a light tune under the talking: wood, small drums, no big hits until the game opens
for s, m in ((0, 74), (3, 78), (6, 81), (8, 86), (11, 81)): put("dry", at(0, s), ranat(m, .9), .26, .1); put("rev", at(0, s), ranat(m, .8), .16, -.2)
for m in CH[0][:3]: put("pump", 0, pad(m, 2.0, .05, .2, 1500), .06)
fill(0, 13, .5)
for b in range(1, 12): c = (b - 1) % 4; soft = b in (5, 6, 10, 11); groove(b, c, .75 if soft else .95, .0 if soft else .62, .25 if soft else .5, .7, .55 if soft else .8)
for b in (5, 6, 10, 11): [put("drum", at(b, s), clap(), .10) for s in (4, 12)]; [K(b, s, .45) for s in (0, 8)]
fill(11, 8, .55); put("fx", 22.9, whoosh(1.09, 300, 7000, 2.2), .22); hit(24.0, .55)
for b, c in ((12, 0), (13, 1), (14, 2), (15, 3)): groove(b, c, 1., .85, .8, .95, 1., b % 2)
fill(15, 8, .7)
def chord(t, ms, d, g): [(put("dry", t, pad(m, d, .02, 1.2, 2300), g * w), put("rev", t, pad(m, d, .04, 1.2, 2700), g * w * .7)) for m, w in zip(ms, (1.3, 1., 1., .85, .85, .75, .6, .45))]
put("drum", 32.0, boom(2.4, 40), .45); put("rev", 32.0, temple(4.), .16); chord(32.0, (38, 45, 50, 57, 62, 66, 69, 76), 2.4, .11)
for i, m in enumerate((74, 78, 81, 86, 90)): put("dry", 32 + i * .05, ranat(m), .28, -.4 + .2 * i); put("rev", 32 + i * .05, bell(m, 2.6), .07, .4 - .2 * i)
# each press clicks, each turn of the page breathes, each ring is a pen on glass
def tone(f, d, k): t = tt(d); return np.sin(2 * np.pi * f * t) * np.exp(-t * k) * np.minimum(t / .002, 1)
for p in [q[0] for q in H["taps"]] + [28.24]: put("fx", p, tone(1450, .06, 75) + .6 * tone(2900, .06, 110), .62); put("fx", p + .06, whoosh(.32, 5200, 900, 1.4, False), .13)
for r in H["rings"]: put("fx", r[0], whoosh(.5, 1500, 5200, 5.), .13, .2)
for i, h in enumerate((784, 1047)): put("fx", H["toast"] + .05 + i * .09, tone(h, .5, 8), .26)
S0, S1 = f"int({4.0} * SR)", f"int({20.0} * SR)"
MIX = MIX[:MIX.index("print(")].replace("[0, 1.93, 2.0, 8, 12, 29.90, 29.94, 29.99, 30.0, 38, 46, 52.4, 53.9], [.8, .9, 1, 1, 1, 1, .15, .1, 1.08, 1.05, 1.05, 1, 0]", f"[0, 24, 24.1, {T - 1.0}, {T - .1}], [.95, .95, 1.05, 1.05, 0]").replace("int(15 * SR), int(38 * SR)", "int(4 * SR), int(24 * SR)")
exec(MIX.replace("w = wave.open", "mix = mix * .74; w = wave.open")); print("peak", round(float(np.abs(mix).max()), 3), " ".join(f"{20 * np.log10(np.sqrt((mix[:, int(b * 2 * SR):int((b + 1) * 2 * SR)] ** 2).mean()) + 1e-6):.0f}" for b in range(int(T // 2))))
