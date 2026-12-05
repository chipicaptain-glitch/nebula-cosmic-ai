"""Fit a voice-over to ~target seconds by stretching or shrinking the pauses, and write
caption timings for `bs.py align --alignment`.
usage: python3 pad_align.py <project_dir> <raw.mp3> <words.json> [target_seconds=111]
words.json: {"words":[{"text","start","end"}]} (Edge TTS or Creative Claw wordTimings
renamed startSeconds->start, endSeconds->end). Word texts are replaced by the tokens of
build/vo_script.txt (must be the same count). Writes audio/vo.mp3 and audio/el_align.json."""
import json, subprocess, sys, os
proj, raw, wj = sys.argv[1:4]
target = float(sys.argv[4]) if len(sys.argv) > 4 else 111.0
w = json.load(open(wj))['words']
toks = open(os.path.join(proj, 'build/vo_script.txt')).read().split()
assert len(toks) == len(w), f'{len(toks)} script tokens vs {len(w)} timed words'
st = [x['start'] for x in w]; en = [x['end'] for x in w]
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
    out.append({'text': t, 'start': round(st[i] + sh, 3), 'end': round(en[i] + sh, 3)})
json.dump({'words': out}, open(os.path.join(proj, 'audio/el_align.json'), 'w'))
print(f'{len(pts)} pauses, {pad:+.3f}s each, voice ends {out[-1]["end"]:.2f}s')
