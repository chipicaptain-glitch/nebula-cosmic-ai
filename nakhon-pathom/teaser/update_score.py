"""Music for the update film, 120 beats a minute, on the second trailer's band:  python3 update_score.py music.wav"""
import sys, os, re
trailer = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "play_score.py"), encoding="utf8").read()
exec(trailer[:trailer.index("# 0-2 the first screen")].replace("T = 54.0;", "T = 44.0;"))
def swish(t, g=.26): put("fx", t - .16, whoosh(.17, 900, 8000, 1.6), g); put("fxrev", t, clap(.12), g * .8)
def tune(b, c, up=0, g=.3, steps=99): [(put("dry", at(b, s), ranat(m + up, .9, .5), g, .12), put("rev", at(b, s), ranat(m + up, .7, .5), g * .35, -.25)) for s, m in HOOK[c][:steps]]
def low(b, c, L, g=.5): [put("sub", at(b, s), bass(ROOT[c] + (12 if s in (6, 14) else 0), d * S16), g) for s, d in L]
# 0-8 down the street, through the door, and four more doors
hit(0., .7); groove(0, 0, 1., .85, .7, .95); groove(1, 1, 1., .9, .8, 1., 1., 1); fill(1, 12, .8); hit(4.0, .7)
groove(2, 2, 1., .95, .9, 1.); groove(3, 3, 1., .95, .95, 1., 1., 1); [swish(t) for t in (5., 6., 7.)]; fill(3, 13, .6)
# 8-16 at the counter and at the table: plucked, unhurried
put("fxrev", 8.0, clap(.2), .3); put("fx", 8.0, ching(), .12)
for b, c in ((4, 0), (5, 1), (6, 2), (7, 3)):
    K(b, 0, .62); K(b, 8, .55); [put("drum", at(b, s), clap(.10), .16, -.1) for s in (4, 12)]; low(b, c, ((0, 2.2), (6, 1.4), (8, 2.2), (14, 1.4)), .46); tune(b, c, -12 if b % 2 else 0, .27)
    for i in range(16): put("drum", at(b, i), hat(.02), .07 + .05 * (i % 4 == 2), .3 * (-1) ** i)
    for s in (2, 6, 10, 14): [put("dry", at(b, s), ranat(m, .4, .4), .075, -.3) for m in CH[c][:3]]; put("fx", at(b, s), ching(s == 14), .05, .35)
    for m in CH[c][:3]: put("pump", at(b), pad(m, BAR * .95, .05, .2, 1500), .05)
# 16-18 off again, eating
tune(8, 1, 0, .3); low(8, 1, ((0, 2.4), (3, 1.6), (6, 1.6), (8, 1.6), (10, 1.6), (12, 1.6), (14, 1.6)), .5); [K(8, s, .6 + .02 * s) for s in (0, 4, 8, 12)]; fill(8, 8, .9); put("fx", 16.6, whoosh(1.38, 260, 9000, 2.6), .36)
# 18-29 things to do in town
hit(18.0, 1.2)
for b, c in ((9, 0), (10, 1), (11, 2), (12, 3), (13, 0)): groove(b, c, 1.1, 1.05, 1.2, 1.1, 1.1, 1); [put("pump", at(b, s), stab(m + 12, .10, 5000), .045) for s, m in HOOK[c]]
for t in (21., 24., 26.): swish(t, .3)
fill(12, 12, .7); [K(14, s) for s in (0, 4)]; put("drum", at(14, 4), snare(), .4); low(14, 1, ((0, 2.4), (3, 2.2), (6, 1.6)), .54); tune(14, 1, 0, .34, 4); [put("pump", at(14, s), stab(m, .16, 3400), .13) for s in (3, 6) for m in CH[1]]; put("fx", 28.0, whoosh(.98, 7000, 300, 1.4, True), .2)
# 29-34 the menus: only a beat to tap along to
hit(29.0, .5); K(14, 8, .6); [put("drum", at(14, s), hat(.03), .12) for s in range(8, 16)]; put("drum", at(14, 12), clap(), .2); [put("dry", at(14, s), ranat(m, .8), .26, .1) for s, m in ((8, 81), (11, 85), (14, 88))]
groove(15, 2, .7, .55, .45, .8, 1.); groove(16, 3, .8, .6, .55, .85, 1.); fill(16, 12, .6); put("fx", 32.8, whoosh(1.19, 300, 7000, 2.2), .24)
# 34-38 friends: everyone claps
hit(34.0, .8); groove(17, 0, 1., .8, .6, .95); groove(18, 1, 1., .8, .7, .95)
for b in (17, 18):
    for s in (4, 12): [put("fxrev", at(b, s) + rng.uniform(0, .025), clap(.14), .11, rng.uniform(-.9, .9)) for _ in range(5)]
put("fx", 36.9, whoosh(1.09, 260, 8000, 2.6), .30)
# 38-44 the name, and home
def chord(t, ms, d, g): [(put("dry", t, pad(m, d, .02, 1.4, 2300), g * w), put("rev", t, pad(m, d, .04, 1.4, 2700), g * w * .7)) for m, w in zip(ms, (1.3, 1., 1., .85, .85, .75, .6, .45))]
put("drum", 38.0, boom(3.2, 40), .55); put("fxrev", 38.0, clap(.25), .6); put("rev", 38.0, temple(6.), .24); put("dry", 38.0, temple(6.), .14); chord(38.0, (31, 43, 50, 59, 62, 67, 71, 74), 2.0, .11)
for i, m in enumerate((74, 78, 81, 86, 90)): put("dry", 38.5 + i * .05, ranat(m), .30, -.4 + .2 * i); put("rev", 38.5 + i * .05, bell(m, 3.), .08, .4 - .2 * i)
chord(40.0, (33, 45, 52, 57, 61, 64, 69, 73), 1.6, .10); put("drum", 40.0, boom(2.2, 46), .36); put("drum", 40.0, kick(), .5); put("fx", 40.0, ching(), .14)
for s, m in ((0, 81), (4, 83), (6, 85), (8, 88), (12, 85)): put("dry", 40 + s * S16, ranat(m, .85), .22, .1); put("rev", 40 + s * S16, bell(m, 2.4, .8), .07, -.2)
chord(41.75, (38, 45, 50, 57, 62, 66, 69, 74), 2.2, .11); put("drum", 41.75, boom(2.4, 40), .36); put("rev", 41.75, temple(4.), .16)
for i, m in enumerate((74, 78, 81, 86)): put("dry", 41.75 + i * .06, ranat(m), .26, -.3 + .2 * i); put("rev", 41.75 + i * .06, bell(m, 3.), .08, .3 - .2 * i)
mix_ = trailer[trailer.index("# ---- mix ----"):].replace("int(15 * SR), int(38 * SR)", "int(4 * SR), int(38 * SR)").replace("range(27)", "range(22)")
exec(re.sub(r"np\.interp\(time, \[.*?\], \[.*?\]\)", "np.interp(time, [0, 8, 9, 16, 17.90, 17.94, 17.99, 18, 29, 38, 42.6, 43.95], [1, 1, .92, .95, 1, .2, .15, 1.08, 1.05, 1.05, 1, 0])", mix_, count=1))
