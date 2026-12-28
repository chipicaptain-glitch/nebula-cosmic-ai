"""What the player hears, made from the notes the filming took, laid under the music:  python3 play_sound.py <frames> music.wav out.wav
   CUT=update_cut.json or update2_cut.json does the same for the update films."""
import sys, os, json, wave
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(here, "score.py"), encoding="utf8").read()
F, MUS, OUT = sys.argv[1:4]; P = json.load(open(os.path.join(here, os.environ.get("CUT", "play_cut.json")))); FPS = P["fps"]; exec(src[:src.index("# ---- 0-4.8 first light")].replace("T = 31.2;", f"T = {P['frames'] / FPS};")); C = P["cuts"] + [[P["frames"], "", 0]]; S = np.zeros((2, N + SR * 4)); nz = rng.standard_normal(SR * 3)
def add(t, x, g, pan=0.):
    i = int(t * SR); n = min(len(x), S.shape[1] - i)
    if i >= 0 and n > 0: S[0, i:i + n] += x[:n] * g * np.cos((pan + 1) * np.pi / 4) * 1.4; S[1, i:i + n] += x[:n] * g * np.sin((pan + 1) * np.pi / 4) * 1.4
def tone(f, d, k=9., sq=0): t = tt(d); x = np.sin(2 * np.pi * f * t); return (np.sign(x) * .5 if sq else x) * np.exp(-t * k) * np.minimum(t / .003, 1)
def motor(f, gas, small):
    """a steady engine: the pitch follows the speed, the throat opens with the pedal"""
    ph = np.cumsum(f) / SR; n = len(f); x = np.exp(-((ph % 1) * 5)) + .5 * np.exp(-((ph * .5 % 1) * 6)); x = x - lp(x, 25) + .3 * nz[np.arange(n) % len(nz)] * np.exp(-((ph % 1) * 7)); lo, hi = bp(x, 60, 520), bp(x, 400, 2600); return lo * (1.2 if small else 1.7) + hi * (.35 + .75 * gas) * (1.2 if small else .8)
seen = {}
for (a, name, off), (b, *_) in zip(C, C[1:]):
    if not os.path.exists(f"{F}/{name}.json"): print("no notes for", name); continue
    L = [e for e in json.load(open(f"{F}/{name}.json")) if off <= e[0] < off + b - a]; at_ = lambda k: (a + k - off) / FPS; seen[name] = {}
    for e in L: seen[name][e[1]] = seen[name].get(e[1], 0) + 1
    E = {e[0]: e[2:] for e in L if e[1] == "engine" and e[2]}
    if E:
        ks = sorted(E); kind = E[ks[0]][0]; small = kind in ("bike", "tuktuk", "rider"); t = np.arange(int((b - a) / FPS * SR)) / SR; v = np.interp(t, [(k - off) / FPS for k in ks], [abs(E[k][1]) for k in ks]); g = np.interp(t, [(k - off) / FPS for k in ks], [float(E[k][2] or 0) for k in ks]); g = lp(g, 5)
        gear = v if small else v % 11.5 + v * .42; f = (46 + gear * 5.2) if small else (34 + gear * (7.4 if kind == "gt" else 5.4)); x = motor(lp(f - f[0], 9) + f[0], np.clip(g, 0, 1), small) * np.minimum(np.minimum(t / .05, (t[-1] - t) / .08), 1); add(a / FPS, x, (.085 if name in ("count", "final", "gt", "jump") else .05) * (.6 + .6 * g))
    on = [k for k in (e[0] for e in L if e[1] == "siren" and e[2])]
    if len(on) > 5: t0, d = at_(min(on)), (max(on) - min(on)) / FPS; t = tt(d); f = 720 + 260 * np.sign(np.sin(2 * np.pi * 1.1 * t)); x = np.sin(2 * np.pi * np.cumsum(lp(f - 720, 30) + 720) / SR); x = x + .3 * np.sin(4 * np.pi * np.cumsum(lp(f - 720, 30) + 720) / SR); add(t0, x * np.minimum(np.minimum(t / .1, (d - t) / .1), 1), .028, .3)
    for e in L:
        k, m, *q = e; t = at_(k)
        if m == "tap": add(t, tone(1450, .05, 80) + .5 * tone(2900, .05, 120), .16)
        elif m == "chime": [add(t + i * .085, tone(h, .7, 5) + .3 * tone(h * 2, .7, 8), .085) for i, h in enumerate((523, 659, 784, 1047)[:4 if q[:1] != [0] else 2])]
        elif m == "beep": add(t, lp(tone(q[0], max(.16, q[1]), 5, 1), 3800), .16)
        elif m == "coin": f = 988 * 2 ** ((0, 2, 4, 7, 9, 12, 14, 16, 19)[min(8, int(q[0]))] / 12); [add(t + d, tone(f * h, .3, 15) + .11 * tone(f * h * 3, .3, 22), .13) for h, d in ((1, 0), (1.335, .055))]
        elif m == "whoosh": add(t, whoosh(.8, 500, 4200, .9, True)[0] * np.linspace(1, .1, int(.8 * SR)), .14)
        elif m == "step": add(t, bp(nz[k * 911:k * 911 + 5000], 160, 900) * np.exp(-tt(5000 / SR)[:5000] * 42), .15, .12 * (-1) ** k)
        elif m == "hit" and len(q) > 3: d = max(.03, q[3]); n = int(d * 2 * SR); add(t, bp(nz[k * 577 % 90000:][:n], max(60, q[0] * .6), min(16000, q[0] * 1.5)) * np.exp(-tt(d * 2)[:n] * 3 / d), min(.3, q[2] * 1.2))
        elif m == "bump": add(t, lp(nz[:12000], 260) * np.exp(-tt(.25) * 18), .3)
        elif m == "rocket": d = tt(1.1); add(t + .1, np.sin(2 * np.pi * np.cumsum(620 * (1500 / 620) ** (d / 1.1)) / SR) * np.sin(np.pi * d / 1.1) ** .7, min(.035, 6 / (q[0] + 60)), .5 * (-1) ** k)
        elif m == "burst":                                                                                              # a thump from far off, then sparks
            g, late, r_ = min(.6, 110 / (q[0] + 90)), min(.5, q[0] / 343), .55 * (-1) ** k; add(t + late, lp(nz[k * 733 % 60000:][:SR], 240) * np.exp(-tt(1.)[:SR] * 5.5), 2.6 * g, r_ * .4); add(t + late, tone(58, .7, 7), .5 * g, r_ * .4)
            if len(q) > 1 and q[1]: [add(t + late + .4 + j * .07 + .03 * (j * 7 % 5), bp(nz[(k + j) * 997 % 90000:][:2200], 2600, 9000) * np.exp(-tt(2200 / SR)[:2200] * 90), .22 * g, r_ + .05 * (j % 7 - 3)) for j in range(14)]
        elif m == "horn": add(t, horn(390, .3), .07, .2)
# the bends of the racing game: tyres, then the boost let go
for i0 in [c[0] / FPS for c in C if c[1] == "drift"]:
    t = tt(3.0); sl = np.interp(t, [0, .25, 1.75, 2.0, 3], [.5, 1, 1, .12, 0]); f = 1080 + 130 * np.sin(2 * np.pi * 5.1 * t) + 60 * np.sin(2 * np.pi * 13 * t); sq = np.sin(2 * np.pi * np.cumsum(f) / SR + 2.2 * lp(nz[:len(t)], 90) * 6); add(i0, bp(sq + .5 * nz[:len(t)], 700, 3400) * sl, .055)
    rv = np.interp(t, [0, .5, 1.6, 2.2, 3], [92, 70, 78, 105, 142]); add(i0, motor(rv, np.interp(t, [0, 1.6, 1.8, 3], [.8, .7, 1, 1]), False) * np.minimum(np.minimum(t / .04, (3 - t) / .08), 1), .10); w_ = whoosh(.9, 500, 5200, .8, True)[0] * np.linspace(1, .2, int(.9 * SR)); add(i0 + 1.75, w_, .12)
S = S[:, :N]; w = wave.open(MUS); M = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, 2).T / 32768.; M = M[:, :N]; lvl = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); mix = M * .88 + S * P.get("game", 1.5); LIM = 10 ** (-1.6 / 20)
pk = np.abs(mix).max(0); k = int(.004 * SR); gr = np.minimum(1, LIM / np.maximum(uniform_filter1d(maximum_filter1d(pk, 2 * k + 1), k), maximum_filter1d(pk, k) * .999)); mix = np.clip(mix * np.minimum(gr, LIM / np.maximum(pk, LIM)), -LIM, LIM)
w = wave.open(OUT, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes()); w.close()
for (a, n, _), (b, *_) in zip(C, C[1:]): print(f"{n:7s} game {lvl(S[:, int(a / FPS * SR):int(b / FPS * SR)]):6.1f} dB  music {lvl(M[:, int(a / FPS * SR):int(b / FPS * SR)]):6.1f} dB ", seen.get(n, {}))
