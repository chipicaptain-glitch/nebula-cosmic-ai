"""Music that follows the cuts, the sounds of the game, and the voice in front of both:  python3 sound.py <project>   ->  <project>/mix.wav
clip.json: "music" = a file of your own (else it is composed), "bpm", "key" (semitones up or down), "end" (second where the closing title starts); a cut may have "energy" 1 calm, 2 normal, 3 full."""
import glob, json, os, subprocess, sys, wave
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve
from band import *
P = sys.argv[1]; C = json.load(open(f"{P}/clip.json", encoding="utf8")); T, FPS, CUTS, LINES = C["seconds"], C.get("fps", 30), C["cuts"], C["lines"]; N = int(SR * T); start(T); db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
def read(f, ch=1, *more): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", *more, "-i", f, "-ar", str(SR), "-ac", str(ch), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(np.float64).reshape(-1, ch).T
def limit(m, top=-1.6): L = 10 ** (top / 20); pk = np.abs(m).max(0); k = int(.004 * SR); g = np.minimum(1, L / np.maximum(uniform_filter1d(maximum_filter1d(pk, 2 * k + 1), k), maximum_filter1d(pk, k) * .999)); return np.clip(m * np.minimum(g, L / np.maximum(pk, L)), -L, L)
def verb(x, d, cut, g): n = int(d * SR); h = [lp(rng.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n), cut) for _ in range(2)]; x = np.atleast_2d(x); return np.stack([fftconvolve(x[i % len(x)], c / np.sqrt((c ** 2).sum()))[:N] for i, c in enumerate(h)]) * g

# ---- the music ----
def compose():
    global put_
    BAR = 240 / C.get("bpm", 120); S = BAR / 16; up = C.get("key", 0); END = C.get("end", CUTS[-1]["at"]); sc = np.ones(N + SR * 8); at = lambda b, s=0: b * BAR + s * S
    ROOT = [38, 33, 35, 31]; CH = [[62, 66, 69, 74], [61, 64, 69, 73], [62, 66, 71, 74], [62, 67, 71, 74]]                                                              # D  A  Bm  G
    TUNE = [[(0, 81), (2, 78), (3, 81), (6, 86), (8, 85), (10, 81), (12, 78), (14, 76)], [(0, 76), (2, 73), (3, 76), (6, 81), (8, 85), (11, 83), (12, 81), (14, 76)], [(0, 78), (2, 74), (3, 78), (6, 83), (8, 86), (10, 83), (12, 81), (14, 78)], [(0, 79), (2, 83), (3, 86), (6, 83), (8, 81), (10, 79), (12, 76), (14, 78)]]
    energy = lambda t: [c.get("energy", 2) for c in CUTS if c["at"] <= t + .01][-1]
    def play(b, t, *a):                                                                                  # nothing of the beat starts after the title has begun
        if t < END - .01: put(b, t, *a)
    def kick_(t, g):
        if t < END - .01: put("drum", t, kick(), .86 * g); i = int(t * SR); k = int(.34 * SR); sc[i:i + k] = np.minimum(sc[i:i + k], 1 - .66 * g * np.exp(-np.arange(k) / SR / .085))
    for b in range(int(np.ceil(END / BAR))):
        e, c = energy(at(b)), b % 4; v, r = [m + up for m in CH[c]], ROOT[c] + up; g = (.0, .55, .85, 1.08)[e]
        for m in v[:3]: play("pump", at(b), pad(m, BAR * .95, .03, .12, 1700), .06)
        for s, m in TUNE[c]: play("dry", at(b, s), ranat(m + up - 12 * (e == 1 and b % 2), 1., .6), .32 * min(1, g + .1), .12); play("rev", at(b, s), ranat(m + up, .7, .6), .10, -.3); (play("pump", at(b, s), stab(m + up + 12, .10, 5000), .045) if e == 3 else 0)
        for i in range(16): play("drum", at(b, i), hat(.045 if i % 4 == 2 else .017), (.18 if i % 4 == 2 else .085) * g, .28 * (-1) ** i)
        for s, d in ((0, 2.6), (3, 2.4), (6, 1.8), (8, 2.6), (11, 2.4), (14, 1.8)): play("sub", at(b, s), bass(r + (12 if s in (6, 14) else 0), d * S), .54 * min(1, g + .15))
        if e == 1: kick_(at(b), .6); kick_(at(b, 8), .5); [play("drum", at(b, s), clap(.10), .16, -.1) for s in (4, 12)]; continue
        for s in (0, 4, 8, 12) + ((10,) if e == 3 else ()): kick_(at(b, s), g * (.55 if s == 10 else 1))
        for s in (4, 12): play("drum", at(b, s), snare(), .42 * g); play("drum", at(b, s), clap(), .26 * g, -.1); play("rev", at(b, s), snare(), .04)
        for s in (3, 6, 11, 14): [(play("pump", at(b, s), stab(m, .16, 2500 + 500 * g), .115 * g), play("pumprev", at(b, s), stab(m, .16, 2500), .07 * g)) for m in v]
        for s in (2, 6, 10, 14): play("fx", at(b, s), ching(s % 8 == 2), .075 * g, .35)
    for p, c in zip(CUTS, CUTS[1:]):                                                                     # a rise and a hit into the full part, a flick for the other cuts
        t = c["at"]
        if t < END and c.get("energy", 2) == 3 > p.get("energy", 2): put("fx", t - 1.4, whoosh(1.39, 260, 9000, 2.6), .36); [put("drum", t - .5 + i * .0625, snare(.13), .08 + .03 * i) for i in range(8)]; put("drum", t, boom(2., 44), .4); put("fxrev", t, clap(.2), .5); put("fx", t, whoosh(1.1, 8500, 600, 1.7, False), .2); put("fx", t, ching(), .13)
        elif t < END: put("fx", t - .16, whoosh(.17, 900, 8000, 1.6), .26); put("fxrev", t, clap(.12), .2)
    d = T - END; put("fx", max(0, END - 1.1), whoosh(min(END, 1.09), 260, 8000, 2.6), .28); put("drum", END, boom(3., 40), .5); put("fxrev", END, clap(.25), .55)
    for t, ms in ((END, (31, 43, 50, 59, 62, 67, 71, 74)), (END + d * .42, (38, 45, 50, 57, 62, 66, 69, 74))):
        for m, w in zip(ms, (1.3, 1., 1., .85, .85, .75, .6, .45)): put("dry", t, pad(m + up, d * .5, .02, 1.2, 2300), .11 * w); put("rev", t, pad(m + up, d * .5, .04, 1.2, 2700), .08 * w)
        for i, m in enumerate((74, 78, 81, 86)): put("dry", t + i * .06, ranat(m + up), .28, -.3 + .2 * i); put("rev", t + i * .06, bell(m + up, 3.), .08, .3 - .2 * i)
    m = bus["dry"][:, :N] + bus["pump"][:, :N] * sc[:N] + bus["drum"][:, :N] + bus["sub"][:, :N] * (1 - (1 - sc[:N]) * .6) + bus["fx"][:, :N] * .8 + verb(bus["rev"][:, :N], 2.6, 5200, .85) + verb(bus["pumprev"][:, :N], 1., 7500, .6) * sc[:N] + verb(bus["fxrev"][:, :N], 2.6, 5200, .7)
    m = np.stack([hp(c, 28) + .25 * hp(c, 5000) for c in m]); m /= np.sqrt((m[:, :int(END * SR)] ** 2).mean()) / .2; return np.tanh(m * 1.1)
if C.get("music"):
    music = read(f"{P}/{C['music']}", 2, "-ss", str(C.get("music_from", 0))); music = np.pad(music, ((0, 0), (0, max(0, N - music.shape[1]))))[:, :N]; music *= .17 / max(1e-6, np.sqrt((music ** 2).mean()))
else: music = compose()
t_ = np.arange(N) / SR; music *= np.interp(t_, [0, .05, T - 1.3, T - .05], [0, 1, 1, 0])

# ---- the game: sounds it asked for while filming, and the sound of recorded clips ----
def note(f, d, k): t = tt(d); return np.sin(2 * np.pi * f * t) * np.exp(-t * k) * np.minimum(t / .003, 1)
def slide(a, b, d): t = tt(d); return np.sin(2 * np.pi * np.cumsum(a * (b / a) ** (t / d)) / SR) * np.exp(-t * 6 / d * .5) * np.minimum(t / .004, 1)
def line(*fs): x = np.zeros(int((len(fs) * .085 + .7) * SR)); [np.add.at(x, slice(int(i * .085 * SR), int(i * .085 * SR) + int(.7 * SR)), note(f, .7, 5)) for i, f in enumerate(fs)]; return x
def coin(): a, b = note(988, .3, 15), note(1319, .4, 12); x = np.zeros(int(.5 * SR)); x[:len(a)] += a; i = int(.055 * SR); x[i:i + len(b)] += b; return x
MAKE = {"tap": lambda: .9 * note(1450, .05, 80), "coin": lambda: .8 * coin(), "jump": lambda: .7 * slide(300, 760, .2), "hit": lambda: 1.6 * lp(rng.standard_normal(12000), 420) * np.exp(-tt(.25) * 18), "boom": lambda: .8 * boom(1.6, 46), "whoosh": lambda: .8 * whoosh(.6, 500, 4200, .9, True)[0], "win": lambda: .6 * line(523, 659, 784, 1047), "beep": lambda: .5 * note(880, .18, 9), "pop": lambda: .8 * slide(900, 300, .09)}
own = {os.path.splitext(os.path.basename(f))[0]: f for f in glob.glob(f"{P}/sounds/*")}; game = np.zeros((2, N)); quiet = set(); heard = set()
def lay(t, x, g):
    i = int(t * SR); x = np.atleast_2d(x); n = min(x.shape[1], N - i)
    if n > 0: game[:, i:i + n] += x[:, :n] * g
for c, nxt in zip(CUTS, CUTS[1:] + [{"at": T}]):
    d = nxt["at"] - c["at"]; off = c.get("from", 0)
    if c.get("video") and c.get("sound", .8):
        try: x = read(f"{P}/{c['video']}", 2, "-ss", str(off), "-t", str(d))
        except subprocess.CalledProcessError: continue                                                    # a clip without sound
        n = x.shape[1]; lay(c["at"], x * np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / (.03 * SR)) * .12 / max(.02, np.sqrt((x ** 2).mean())), c.get("sound", .8))
    if c.get("shot"):
        for t, name, g in json.load(open(f"{P}/frames/{c['shot']}.json")):
            if not off <= t < off + d: continue
            if name in own: x = read(own[name], 2)
            elif name in MAKE: x = MAKE[name]()
            else: quiet.add(name); continue
            heard.add(name); lay(c["at"] + t - off, x, .3 * g)
if quiet: print("no sound made for:", ", ".join(sorted(quiet)), "(put a file of that name in sounds/, or use", " ".join(MAKE), ")")

# ---- the voice, every line equally loud, the music stepping back ----
def dress(x):
    x = hp(x, 95); x = x + .22 * bp(x, 130, 260) + .42 * bp(x, 2600, 6500); e = np.sqrt(np.maximum(uniform_filter1d(x ** 2, 960), 0)) + 1e-6; x = x * np.minimum(1, np.percentile(e, 85) * .5 / e) ** .45; e = np.sqrt(np.maximum(uniform_filter1d(x ** 2, 2400), 0)); return x * .16 / np.sqrt((x[e > e.max() * .3] ** 2).mean())
dry, talk, spans = np.zeros(N), np.zeros(N), []; said = [(i, l) for i, l in enumerate(LINES) if l.get("say")]
for (i, l), (_, nxt) in zip(said, said[1:] + [(0, {"at": T - .3})]):
    f = [q for q in glob.glob(f"{P}/voice/{i}.*") if not q.endswith(".txt")]
    if not f: sys.exit(f"voice/{i}.* is missing: run speak.py first")
    def cut(*a): x = read(f[0], 1, *a)[0]; e = np.sqrt(np.maximum(uniform_filter1d(x ** 2, 480), 0)); on = np.where(e > .02 * e.max() + .002)[0]; x = x[max(0, on[0] - 700):on[-1] + 2600].copy(); x[:300] *= np.linspace(0, 1, 300); x[-2000:] *= np.linspace(1, 0, 2000); return x
    x = cut(); room = nxt["at"] - l["at"] - .05; fast = max(1, len(x) / SR / room)
    if fast > 1: y = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"atempo={min(2, fast):.3f}", "-f", "f32le", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout; x = np.frombuffer(y, np.float32).astype(np.float64)
    x = dress(x); a = int(l["at"] * SR); n = min(len(x), N - a); dry[a:a + n] += x[:n]; talk[a:a + n] = 1; spans.append((i, a, a + n, fast))
g = maximum_filter1d(talk, int(.16 * SR)); s = np.empty(N // 48 + 1); v = 0.
for q in range(len(s)): y = g[min(q * 48, N - 1)]; v += (y - v) * (1 - np.exp(-1 / (45 if y > v else 260))); s[q] = v
s = np.interp(np.arange(N), np.arange(len(s)) * 48, s); full = music * .88 + game * C.get("game", 1.); mid = np.stack([bp(c, 700, 4200) for c in full]); voice = np.stack([dry, dry]) + (verb(dry, .5, 6000, .10) if said else 0); V = bp(voice.mean(0), 300, 4000)
def under(deep): bed = (full - mid * .38 * s) * 10 ** (-deep * s / 20); U = bp(bed.mean(0), 300, 4000); return bed, [db(V[a:b]) - db(U[a:b]) for _, a, b, _ in spans]
bed, over = under(6.5)
if over and min(over) < 7: bed, over = under(min(15, 6.5 + 7 - min(over)))                              # a dense song steps back further
mix = limit(bed + voice); w = wave.open(f"{P}/mix.wav", "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes()); w.close()
for (i, a, b, f), o in zip(spans, over): print(f"line {i}: {a / SR:5.2f}-{b / SR:5.2f} s, voice {o:4.1f} dB over the music" + (f", said {f:.2f}x faster to fit" if f > 1 else "") + ("   <- too fast, shorten the words or move the next line" if f > 1.2 else "") + ("   <- hard to hear" if o < 6 else ""))
print("game sounds:", " ".join(sorted(heard)) or "none")
