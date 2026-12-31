"""Looks at and listens to the finished clip:  python3 check.py <project> [--listen]   ->  sheet.jpg and a list of what is wrong
--listen writes down what the voice says in the finished mix (pip install faster-whisper), to compare with what it should say."""
import json, os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
P = sys.argv[1]; C = json.load(open(f"{P}/clip.json", encoding="utf8")); T, V, bad = C["seconds"], f"{P}/clip.mp4", []; run = lambda *a: subprocess.run(a, capture_output=True, text=True)
ends = [c["at"] for c in C["cuts"][1:]] + [T]; ts = sorted({round(c["at"] + (e - c["at"]) * u, 2) for c, e in zip(C["cuts"], ends) for u in (.15, .85)} | {round((l["at"] + l["until"]) / 2, 2) for l in C["lines"] if l.get("cap")}); W = 480; H = round(W * C["size"][1] / C["size"][0]); COL = 4 if W > H else 6; sheet = Image.new("RGB", (W * COL, (H + 26) * -(-len(ts) // COL)))
with tempfile.TemporaryDirectory() as d:
    for i, t in enumerate(ts): run("ffmpeg", "-y", "-v", "error", "-ss", str(min(t, T - .2)), "-i", V, "-frames:v", "1", "-vf", f"scale={W}:{H}", f"{d}/a.jpg"); x, y = i % COL * W, i // COL * (H + 26); sheet.paste(Image.open(f"{d}/a.jpg"), (x, y + 26)); ImageDraw.Draw(sheet).text((x + 8, y + 7), f"{t:.2f} s", fill="white")
sheet.save(f"{P}/sheet.jpg", quality=88)
for f in (V, f"{P}/clip-small.mp4"):
    q = json.loads(run("ffprobe", "-v", "error", "-show_entries", "format=duration,size:stream=codec_type,width,height", "-of", "json", f).stdout); s = q["streams"]; print(os.path.basename(f), f"{s[0]['width']}x{s[0]['height']}", f"{float(q['format']['duration']):.2f} s", f"{int(q['format']['size']) / 1e6:.1f} MB")
    if len(s) < 2: bad.append(f"{f} has no sound")
    if abs(float(q["format"]["duration"]) - T) > .15: bad.append(f"{f} is not {T} s long")
    head = open(f, "rb").read(200000)
    if b"moov" not in head: bad.append(f"{f} has to arrive completely before it plays")
log = run("ffmpeg", "-i", V, "-af", "ebur128=peak=true", "-vf", "freezedetect=n=-60dB:d=1.2,blackdetect=d=0.4:pix_th=0.06", "-f", "null", "-").stderr
loud, peak = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", log)[-1]); print(f"loudness {loud} LUFS, peak {peak} dB")
if not -18 <= loud <= -10: bad.append(f"loudness {loud} LUFS (phones and social apps like about -14)")
if peak > -.5: bad.append("the sound clips")
bad += [f"the picture stands still from {float(a):.1f} s" for a in re.findall(r"freeze_start: ([\d.]+)", log)] + [f"black from {a} s to {b} s" for a, b in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", log) if float(b) < T - .3]
if "--listen" in sys.argv:
    from faster_whisper import WhisperModel
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", V, "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout, np.float32); M = WhisperModel(os.environ.get("WHISPER", "small"), device="cpu", compute_type="int8"); L = [l for l in C["lines"] if l.get("say")]
    for l, n in zip(L, L[1:] + [{"at": T}]): s, _ = M.transcribe(x[int(max(0, l["at"] - .1) * 16000):int(n["at"] * 16000)], language=C.get("language", "th"), beam_size=4, without_timestamps=True); print("  should say:", l["say"], "\n  is heard as:", " ".join(q.text.strip() for q in s))
print("\n".join(["PROBLEMS:"] + bad) if bad else "no problems found; now look at sheet.jpg"); sys.exit(bool(bad))
