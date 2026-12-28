"""Music for the two update films in one: 28 new seconds, then the first film's own music.  python3 update2_score.py music.wav"""
import sys, os, re
here = os.path.dirname(os.path.abspath(__file__)); trailer = open(os.path.join(here, "play_score.py"), encoding="utf8").read(); first = open(os.path.join(here, "update_score.py"), encoding="utf8").read(); LEN = 68.0
exec(trailer[:trailer.index("# 0-2 the first screen")].replace("T = 54.0;", f"T = {LEN};"))
exec(first[first.index("def swish"):first.index("# 0-8 down the street")])
OFF, put0 = 0., put                                                                                 # everything below is written from its own zero and laid down OFF seconds later
def put(bus, t, *a): put0(bus, t + OFF, *a)
def K(b, s, g=1.): t = at(b, s); put("drum", t, kick(), .86 * g); i = int((t + OFF) * SR); k = int(.34 * SR); sc[i:i + k] = np.minimum(sc[i:i + k], 1 - .66 * g * np.exp(-np.arange(k) / SR / .085))
# 0-4 the last seconds of the year: a held chord, a pulse, and everything pulling towards the first shell
for m, g in ((38, .10), (45, .09), (50, .08), (57, .07), (62, .05), (66, .04)): put("rev", 0, pad(m, 4.0, .2, .3, 900), g); put("dry", 0, pad(m, 4.0, .2, .2, 800), g * .7)
for i, t in enumerate((.3, 1.3, 2.3)): put("drum", t, boom(1.1, 42 + 3 * i), .34 + .05 * i); put("fxrev", t, clap(.2), .2)
put("rev", 2.3, temple(5.), .22); put("dry", 2.3, temple(5.), .10); [put("dry", 2.3 + i * .06, ranat(m), .24, -.3 + .2 * i) for i, m in enumerate((74, 78, 81, 86))]
for i in range(32): put("pump", i * .125, lp(bass(26, .12), 180 + i * 70), .12 + .009 * i)
for i in range(28): put("drum", 2.25 + i * .0625, snare(.1), .03 + .014 * i)
put("fx", 2.2, whoosh(1.79, 220, 9500, 2.6), .42)
# 4-8 the sky opens
hit(4.0, 1.25); tune(2, 0, 0, .1)
for b, c in ((2, 0), (3, 1)): groove(b, c, 1.1, 1.05, 1.2, 1.1, 1.1, 1); [put("pump", at(b, s), stab(m + 12, .10, 5000), .05) for s, m in HOOK[c]]; [put("rev", at(b, s), bell(m, 2.4, .8), .05, .3) for s, m in HOOK[c][::2]]
fill(3, 13, .7)
# 8-13 presents
swish(8.); groove(4, 2, 1., .8, .7, .95, .9); groove(5, 3, 1., .85, .75, .95, .9); swish(11.)
[K(6, s, .8) for s in (0, 4)]; low(6, 1, ((0, 2.4), (3, 2.2), (6, 1.6)), .5); tune(6, 1, 0, .32, 4); [put("pump", at(6, s), stab(m, .16, 3000), .11) for s in (3, 6) for m in CH[1]]; [put("drum", at(6, s), snare(), .34) for s in (4,)]; put("fx", 12.0, whoosh(.98, 7000, 300, 1.4, True), .2)
OFF = 1.
# 13-17 the list of servers: a beat to tap along to
hit(12.0, .5); groove(6, 0, .7, .55, .45, .8, 1.); groove(7, 1, .8, .6, .55, .85, 1.); fill(7, 12, .6); put("fx", 14.8, whoosh(1.19, 300, 7000, 2.2), .24)
# 17-21 friends: everyone claps
hit(16.0, .8); groove(8, 2, 1., .8, .6, .95); groove(9, 3, 1., .8, .7, .95); [put("fxrev", at(b, s) + rng.uniform(0, .025), clap(.14), .11, rng.uniform(-.9, .9)) for b in (8, 9) for s in (4, 12) for _ in range(5)]
# 21-25 voices: the band leans back and listens
put("fxrev", 20.0, clap(.2), .3)
for b, c in ((10, 0), (11, 1)):
    K(b, 0, .6); K(b, 8, .5); [put("drum", at(b, s), clap(.10), .15, -.1) for s in (4, 12)]; low(b, c, ((0, 2.2), (6, 1.4), (8, 2.2), (14, 1.4)), .44); tune(b, c, -12, .2)
    for i in range(16): put("drum", at(b, i), hat(.02), .06 + .04 * (i % 4 == 2), .3 * (-1) ** i)
    for m in CH[c][:3]: put("pump", at(b), pad(m, BAR * .95, .05, .2, 1500), .055)
# 25-28 a name and a password, and on to the first film
hit(24.0, .5); groove(12, 2, .8, .7, .6, .9, 1.); [K(13, s, .8) for s in (0, 4)]; low(13, 1, ((0, 2.4), (3, 2.2), (6, 1.6)), .5); tune(13, 1, 0, .3, 4)
for i, s in enumerate(np.arange(4, 8, .5)): put("drum", at(13, s), snare(.13), .10 + .025 * i)
put("fx", 25.8, whoosh(1.19, 300, 8000, 2.2), .28)
# 28-62 the first film, without its friends
OFF = 28.; exec(first[first.index("# 0-8 down the street"):first.index("# 34-38 friends")]); put("fx", 32.9, whoosh(1.09, 260, 8000, 2.6), .26)
# 62-68 the name, and home
OFF = 24.; exec(first[first.index("# 38-44 the name"):first.index("mix_ =")]); OFF = 0.; put = put0
mix_ = trailer[trailer.index("# ---- mix ----"):].replace("int(15 * SR), int(38 * SR)", "int(28 * SR), int(62 * SR)").replace("range(27)", "range(34)")
exec(re.sub(r"np\.interp\(time, \[.*?\], \[.*?\]\)", "np.interp(time, [0, 2, 3.90, 3.94, 3.99, 4, 8, 13, 17, 21, 21.3, 25, 28, 36, 37, 44, 45.90, 45.94, 45.99, 46, 57, 62, 66.6, 67.95], [.8, .9, 1, .25, .2, 1.1, 1, .95, 1, 1, .86, .95, 1, 1, .92, .95, 1, .2, .15, 1.08, 1.05, 1.05, 1, 0])", mix_, count=1))
