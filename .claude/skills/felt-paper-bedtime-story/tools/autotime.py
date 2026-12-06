# tools/autotime.py : make src/timing.json straight from script.txt + vo.mp3 (made by tools/voice.py), no hand-typed times.
# Usage: python3 tools/autotime.py [script.txt] [vo.mp3] --gold=ชื่อ1,ชื่อ2 [--step=0.1] [--tail=4]
# Finds each line's speech with ffmpeg silencedetect (lines are separated by voice.py's 0.6 s gaps), splits the line
# into phrases at its internal pauses, splits words with pythainlp (pip install pythainlp) and spreads word times by
# length inside each phrase. Prints the word times so actions and sound cues can be timed to words.
import json, os, re, subprocess, sys, unicodedata
from pythainlp.tokenize import word_tokenize
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
opt = {a[2:].split('=', 1)[0]: a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--') and '=' in a}
pos = [a for a in sys.argv[1:] if not a.startswith('--')]
SRC = pos[0] if pos else 'script.txt'; VO = pos[1] if len(pos) > 1 else 'vo.mp3'
GOLD = [g for g in opt.get('gold', '').split(',') if g]; STEP = float(opt.get('step', .1)); TAIL = float(opt.get('tail', 4))
lines = [l.strip() for l in open(SRC, encoding='utf-8') if l.strip() and not l.strip().startswith('[')]
def sil(d, n=-35):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-i', VO, '-af', f'silencedetect=n={n}dB:d={d}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', o)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', o)]
    return list(zip(st, en + [1e9] * (len(st) - len(en))))
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', VO]))
def speech(gaps):  # speech spans between silences
    out, t = [], 0.0
    for a, b in gaps:
        if a - t > .05: out.append((t, a))
        t = b
    if dur - t > .05: out.append((t, dur))
    return out
big = [s for s in speech(sil(.45)) if s[1] - s[0] > .3]
if len(big) != len(lines):  # fall back to a finer threshold, then merge to the line count
    big = [s for s in speech(sil(.35)) if s[1] - s[0] > .3]
while len(big) > len(lines):  # merge across the smallest gap (a pause inside a line)
    k = min(range(len(big) - 1), key=lambda i: big[i + 1][0] - big[i][1]); big[k:k + 2] = [(big[k][0], big[k + 1][1])]
if len(big) != len(lines): raise SystemExit(f'found {len(big)} speech spans for {len(lines)} lines: check the VO (gaps between lines must be clear)')
fine = speech(sil(.12, -32))
def tok(c):
    parts = re.split('(' + '|'.join(map(re.escape, GOLD)) + ')', c) if GOLD else [c]
    ws = []
    for p in parts:
        if not p: continue
        ws += [p] if p in GOLD else [w for w in word_tokenize(p, engine='newmm') if w.strip()]
    out = []
    for w in ws:
        if out and (w[0] in 'ๆ”' or out[-1] in '“'): out[-1] += w
        else: out.append(w)
    return out
wt = lambda s: max(1, sum(1 for c in s if not unicodedata.combining(c) and c not in ' “”"' and unicodedata.category(c) != 'Mn'))
out = []
for (a, b), text in zip(big, lines):
    ph = [(max(a, x), min(b, y)) for x, y in fine if y > a + .05 and x < b - .05] or [(a, b)]
    chunks = [c for c in re.split(r'\s+', text.replace('"', '“', 1).replace('"', '”')) if c]
    # assign whole space-chunks to phrases by length share
    tot = sum(wt(c) for c in chunks); dt = sum(y - x for x, y in ph); acc = 0; groups = [[] for _ in ph]; k = 0; tacc = ph[0][1] - ph[0][0]
    for c in chunks:
        mid = (acc + wt(c) / 2) / tot * dt
        while k < len(ph) - 1 and mid > tacc: k += 1; tacc += ph[k][1] - ph[k][0]
        groups[k].append(c); acc += wt(c)
    ws = []
    for (x, y), grp in zip(ph, groups):
        if not grp: continue
        toks = []
        for ci, c in enumerate(grp):
            for ti, w in enumerate(tok(c)): toks.append((w, ci > 0 and ti == 0))
        T = sum(wt(w) for w, _ in toks); s = 0
        for j, (w, sp) in enumerate(toks):
            ws.append(dict(w=w, t=round(x + (y - x) * s / T, 3), sp=bool(sp or (j == 0 and ws)), gold=any(g in w for g in GOLD))); s += wt(w)
    out.append(dict(t0=round(a, 2), t1=round(b, 2), words=ws))
end = round(out[-1]['t1'] + TAIL, 2)
json.dump(dict(end=end, step=STEP, lines=out), open('src/timing.json', 'w'), ensure_ascii=False, indent=0)
for i, l in enumerate(out): print(f"{i+1:2d} {l['t0']:6.2f}-{l['t1']:6.2f} " + ' '.join(f"{w['w']}@{w['t']:.2f}" for w in l['words']))
print('end', end)
