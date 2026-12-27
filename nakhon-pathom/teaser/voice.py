"""Lays the spoken lines over the music, which steps back while someone speaks:
     python3 voice.py score.wav lines.json <folder>/<voice prefix> out.wav [names said in a wide room]      each line is <prefix>_<name>.mp3"""
import sys, json, subprocess, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.ndimage import maximum_filter1d, uniform_filter1d
SR = 48000; SCORE, LINES, PRE, OUT = sys.argv[1:5]; WIDE = (sys.argv[5:6] or [''])[0].split(','); rng = np.random.default_rng(7)
w = wave.open(SCORE); music = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, 2).T.astype(np.float64) / 32768; N = music.shape[1]
db = lambda x: 20 * np.log10(x + 1e-9); rms = lambda x: np.sqrt((x ** 2).mean())
def band(x, a, b): return sosfilt(butter(2, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x)
def load(f, tempo=1.):
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, *(["-af", f"atempo={tempo:.3f}"] if tempo != 1 else []), "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
    e = np.sqrt(np.maximum(uniform_filter1d(x ** 2, 480), 0)); on = np.where(e > .008)[0]; x = x[max(0, on[0] - 700):on[-1] + 2600].copy(); x[:300] *= np.linspace(0, 1, 300); x[-2200:] *= np.linspace(1, 0, 2200); return x
def dress(x):
    x = sosfilt(butter(2, 95 / (SR / 2), "high", output="sos"), x); x = x + .22 * band(x, 130, 260) + .42 * band(x, 2600, 6500); e = np.sqrt(np.maximum(uniform_filter1d(x ** 2, 960), 0)) + 1e-6; top = np.percentile(e, 85); x *= np.minimum(1, (top * .5 / e)) ** .45
    e = np.sqrt(np.maximum(uniform_filter1d(x ** 2, 2400), 0)); return x * .16 / rms(x[e > e.max() * .3])                                                                            # every line equally loud
def room(d, cut): n = int(d * SR); return np.stack([sosfilt(butter(2, cut / (SR / 2), output="sos"), rng.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n)) for _ in range(2)])
dry, small, big = np.zeros(N), np.zeros(N), np.zeros(N); talk = np.zeros(N); L = json.load(open(LINES)); spans = []
for i, (name, t0, t1, text, _) in enumerate(L):
    x = load(f"{PRE}_{name}.mp3"); room_ = (L[i + 1][1] if i + 1 < len(L) else 99) - t0 + .03; have = len(x) / SR - .05
    if have > room_: x = load(f"{PRE}_{name}.mp3", have / room_)                                                                                                       # a word that would run into the next is said a little faster
    x = dress(x) * {"title": 1.18, "date": 1.12}.get(name, 1.); a = int(t0 * SR); n = min(len(x), N - a); dry[a:a + n] += x[:n]; (big if (name in WIDE if WIDE[0] else t0 < 9 or t0 > 24) else small)[a:a + n] += x[:n]; talk[a:a + n] = 1; spans.append((name, a, a + n, have / room_ if have > room_ else 1))
def verb(x, h, g): return np.stack([fftconvolve(x, c / np.sqrt((c ** 2).sum()))[:N] for c in h]) * g
voice = np.stack([dry, dry]) + verb(small, room(.5, 6000), .10) + verb(big, room(1.9, 4200), .17)
g = maximum_filter1d(talk, int(.16 * SR)); s = np.empty(N // 48 + 1); v = 0.
for q in range(len(s)): y = g[min(q * 48, N - 1)]; v += (y - v) * (1 - np.exp(-1 / (45 if y > v else 260))); s[q] = v
s = np.interp(np.arange(N), np.arange(len(s)) * 48, s); mid = np.stack([band(c, 700, 4200) for c in music]); under = (music - mid * .38 * s) * 10 ** (-6.5 * s / 20)
mix = under + voice; LIM = 10 ** (-1.6 / 20); pk = np.abs(mix).max(0); k = int(.004 * SR); gr = np.minimum(1, LIM / np.maximum(uniform_filter1d(maximum_filter1d(pk, 2 * k + 1), k), maximum_filter1d(pk, k) * .999)); mix = np.clip(mix * np.minimum(gr, LIM / np.maximum(pk, LIM)), -LIM, LIM)
w = wave.open(OUT, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes()); w.close()
V, U = band(voice.mean(0), 300, 4000), band(under.mean(0), 300, 4000)
for n, a, b, f in spans: print(f"{n:9s} {a / SR:6.2f}-{b / SR:5.2f}  voice over music {db(rms(V[a:b])) - db(rms(U[a:b])):5.1f} dB" + (f"  x{f:.2f} faster" if f > 1 else ""))
