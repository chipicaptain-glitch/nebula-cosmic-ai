# tools/voice.py : free Thai storyteller VO with Edge TTS (no key, no ElevenLabs).
# Usage: python3 tools/voice.py [script.txt] [vo.mp3] [--voice=th-TH-PremwadeeNeural] [--rate=-12%] [--pitch=+0Hz] [--gap=0.6]
# Reads the script (first line "[ผู้เล่า: ...]" is skipped, blank lines separate shots), speaks each line, joins them
# with --gap seconds of silence and writes vo.mp3. Prints each line's start-end so you can fill P in tools/timing.py
# (still run tools/silences.sh to split phrases inside a line). Needs: pip install edge-tts, ffmpeg.
import asyncio, hashlib, os, subprocess, sys, tempfile, time
# Cloud sessions re-sign TLS behind a proxy: trust its CA and route through it (no effect on a normal computer).
CA = os.environ.get('SSL_CERT_FILE') or ('/root/.ccr/ca-bundle.crt' if os.path.exists('/root/.ccr/ca-bundle.crt') else None)
if CA:
    import certifi; certifi.where = lambda: CA
PROXY = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
import edge_tts

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
opt = {a[2:].split('=', 1)[0]: a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--') and '=' in a}
pos = [a for a in sys.argv[1:] if not a.startswith('--')]
SRC = pos[0] if pos else 'script.txt'
OUT = pos[1] if len(pos) > 1 else 'vo.mp3'
VOICE = opt.get('voice', 'th-TH-PremwadeeNeural')   # Thai female; th-TH-NiwatNeural is male
BACKUP = opt.get('backup')  # optional second voice (e.g. en-US-AvaMultilingualNeural); off by default so one voice reads every line
RATE = opt.get('rate', '-12%')                       # slower = bedtime pace
PITCH = opt.get('pitch', '+0Hz')                     # Edge refuses negative pitch
GAP = float(opt.get('gap', '0.6'))

lines = [l.strip() for l in open(SRC, encoding='utf-8') if l.strip() and not l.strip().startswith('[')]
tmp = tempfile.mkdtemp()
CACHE = os.path.splitext(OUT)[0] + '_lines'; os.makedirs(CACHE, exist_ok=True)

async def speak(text, path):
    for v in [x for x in (VOICE, BACKUP) if x]:
        for k in range(60):  # Edge often drops a request: retry with a pause (finished lines are cached, so a rerun resumes)
            if k: time.sleep(min(3 + k // 5, 12))
            try:
                await edge_tts.Communicate(text, v, rate=RATE, pitch=PITCH, proxy=PROXY).save(path + '.part')
                if os.path.getsize(path + '.part') > 0:
                    os.replace(path + '.part', path)
                    if v != VOICE: print(f'  ! used backup voice {v}')
                    return
            except Exception as e:
                err = e
    raise SystemExit(f'Edge TTS failed on: {text}\n{err}')

def dur(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]))

parts, t = [], 0.3
sil = os.path.join(tmp, 'sil.wav')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', str(GAP), sil], check=True)
head = os.path.join(tmp, 'head.wav')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', '0.3', head], check=True)
parts.append(head)
for i, text in enumerate(lines):
    key = hashlib.md5(f'{text}|{VOICE}|{RATE}|{PITCH}'.encode()).hexdigest()[:10]
    mp3 = os.path.join(CACHE, f'l{i:02d}-{key}.mp3'); wav = os.path.join(tmp, f'l{i:02d}.wav')
    if not (os.path.exists(mp3) and os.path.getsize(mp3) > 0): asyncio.run(speak(text, mp3))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ar', '44100', '-ac', '1', wav], check=True)
    d = dur(wav); print(f'{i+1:2d}  {t:6.2f}-{t+d:6.2f}  {text}'); t += d + GAP
    parts += [wav, sil]
lst = os.path.join(tmp, 'list.txt')
open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c:a', 'libmp3lame', '-b:a', '128k', OUT], check=True)
print(f'wrote {OUT}  {dur(OUT):.2f}s  ({VOICE}, rate {RATE})')
