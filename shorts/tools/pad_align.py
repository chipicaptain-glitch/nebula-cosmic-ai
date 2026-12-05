"""Fit a voice-over to ~target seconds by stretching or shrinking the pauses, and write
caption timings for `bs.py align --alignment`.
usage: python3 pad_align.py <project_dir> <raw.mp3> <words.json> [target_seconds=111]
words.json: {"words":[{"text","start","end"}]} (Edge TTS or Creative Claw wordTimings
renamed startSeconds->start, endSeconds->end). Word texts are replaced by the tokens of
build/vo_script.txt (must be the same count). Writes audio/vo.mp3 and audio/el_align.json."""
import json, subprocess, sys, os, re
proj, raw, wj = sys.argv[1:4]
target = float(sys.argv[4]) if len(sys.argv) > 4 else 111.0
w = json.load(open(wj))['words']
toks = open(os.path.join(proj, 'build/vo_script.txt')).read().split()
import re, difflib
norm = lambda t: re.sub(r'[^a-z0-9]', '', t.lower())
if len(toks) == len(w) and all(norm(a['text']) == norm(b) for a, b in zip(w, toks)):
    st = [x['start'] for x in w]; en = [x['end'] for x in w]
else:
    # match spoken words to script tokens by text, interpolate the rest
    A = [norm(x['text']) for x in w]; B = [norm(t) for t in toks]
    st = [None] * len(toks); en = [None] * len(toks)
    for blk in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            st[blk.b + k] = w[blk.a + k]['start']; en[blk.b + k] = w[blk.a + k]['end']
    # glue: a script token that is several spoken words, or one spoken word split in the script
    i = 0
    while i < len(toks):
        if st[i] is None:
            j = i
            while j < len(toks) and st[j] is None: j += 1
            a0 = en[i - 1] if i > 0 else 0.0
            b0 = st[j] if j < len(toks) else w[-1]['end']
            n = j - i; step = (b0 - a0) / n
            for k in range(n):
                st[i + k] = a0 + step * k + 0.02; en[i + k] = a0 + step * (k + 1) - 0.02
            i = j
        else:
            i += 1
    print('matched by text:', sum(1 for _ in toks), 'tokens,', len(w), 'spoken words')
pts = [i for i, t in enumerate(toks[:-1]) if t.rstrip('"\'')[-1:] in '.?,!:;' and st[i + 1] > en[i]]
tail = 1.2
delta = target - (en[-1] + tail)
cuts = [(en[i] + st[i + 1]) / 2 for i in pts]
half = [(st[i + 1] - en[i]) / 2 - 0.06 for i in pts]
pad = delta / max(1, len(pts))
adj = [pad if pad >= 0 else -min(-pad, max(0, h)) for h in half]
fc, lab, prev = [], [], 0.0
for k, (c, a) in enumerate(zip(cuts, adj)):
    end = c + min(0, a)
    f = f'[0:a]atrim=start={prev:.3f}:end={end:.3f},asetpts=PTS-STARTPTS'
    if a > 0: f += f',apad=pad_dur={a:.3f}'
    fc.append(f + f'[s{k}]'); lab.append(f'[s{k}]'); prev = c
k = len(cuts)
fc.append(f'[0:a]atrim=start={prev:.3f},asetpts=PTS-STARTPTS,apad=pad_dur={tail}[s{k}]'); lab.append(f'[s{k}]')
fc.append(''.join(lab) + f'concat=n={k + 1}:v=0:a=1[o]')
script = os.path.join(proj, 'build/pad_fc.txt'); open(script, 'w').write(';\n'.join(fc))
os.makedirs(os.path.join(proj, 'audio'), exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-filter_complex_script', script, '-map', '[o]',
                '-ar', '44100', '-ac', '1', os.path.join(proj, 'audio/vo.mp3')], check=True)
out = []
for i, t in enumerate(toks):
    sh = sum(a for c, a in zip(cuts, adj) if c < st[i])
    a, b = st[i] + sh, en[i] + sh
    parts = [x for x in re.split(r'(?<=[^\W_])-(?=\w)', t) if x]  # story captions split hyphenated words
    step = (b - a) / len(parts)
    for k, part in enumerate(parts):
        out.append({'text': part, 'start': round(a + step * k, 3), 'end': round(a + step * (k + 1), 3)})
json.dump({'words': out}, open(os.path.join(proj, 'audio/el_align.json'), 'w'))
print(f'{len(pts)} pauses, {pad:+.3f}s each, voice ends {out[-1]["end"]:.2f}s')
