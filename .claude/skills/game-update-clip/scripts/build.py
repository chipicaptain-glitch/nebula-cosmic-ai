"""Puts pictures, captions and sound together:
     python3 build.py <project> 1.5,4,9     a few stills to look at (stills/)
     python3 build.py <project>             clip.mp4 (full size) and clip-small.mp4 (720p, starts playing before it has all arrived)"""
import json, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageFilter
P = sys.argv[1]; C = json.load(open(f"{P}/clip.json", encoding="utf8")); (X, Y), FPS, T, CUTS, LINES = C["size"], C.get("fps", 30), C["seconds"], C["cuts"], C["lines"]; TOTAL = round(T * FPS); TALL = Y > X; ends = [c["at"] for c in CUTS[1:]] + [T]
out3 = lambda u: 1 - (1 - min(1, max(0, u))) ** 3
def folder(i): return f"{P}/frames/{CUTS[i]['shot']}" if CUTS[i].get("shot") else f"{P}/frames/_{i}"
def first(i): return round(CUTS[i].get("from", 0) * FPS) if CUTS[i].get("shot") else 0
def place(l): return l.get("x", .5) * X, l.get("y", .5 if l.get("style") == "title" else .74 if TALL else .82) * Y
def whole(im):
    """the whole picture, on a soft copy of itself where the shapes differ: a tablet's buttons sit at the very edge, so nothing is cut off"""
    s = min(X / im.width, Y / im.height); a = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    if a.size == (X, Y): return a
    z = max(X / im.width, Y / im.height) / 8; b = im.resize((max(1, round(im.width * z)), max(1, round(im.height * z)))).filter(ImageFilter.GaussianBlur(5)).point(lambda v: v * .55); b = b.crop(((b.width - X // 8) // 2, (b.height - Y // 8) // 2, (b.width + X // 8) // 2, (b.height + Y // 8) // 2)).resize((X, Y), Image.BICUBIC); b.paste(a, ((X - a.width) // 2, (Y - a.height) // 2)); return b
def recorded(i):
    """frames of a supplied clip, once"""
    c, d = CUTS[i], folder(i); key = json.dumps([c["video"], c.get("from", 0), c.get("crop"), ends[i] - c["at"], FPS, os.path.getmtime(f"{P}/{c['video']}")]); note = d + ".txt"
    if os.path.exists(note) and open(note).read() == key: return
    os.makedirs(d, exist_ok=True); [os.remove(f"{d}/{f}") for f in os.listdir(d)]; crop = "crop=iw*{2}:ih*{3}:iw*{0}:ih*{1},".format(*c["crop"]) if c.get("crop") else ""
    subprocess.run(["ffmpeg", "-v", "error", "-ss", str(c.get("from", 0)), "-t", str(ends[i] - c["at"] + .1), "-i", f"{P}/{c['video']}", "-vf", f"{crop}fps={FPS}", "-q:v", "2", "-start_number", "0", f"{d}/%04d.jpg"], check=True); open(note, "w").write(key)
def problems():
    bad = []
    if CUTS[0]["at"] != 0 or any(a["at"] >= b["at"] for a, b in zip(CUTS, CUTS[1:])): bad.append("cuts must start at 0 and go forward in time")
    for i, c in enumerate(CUTS):
        if c.get("image"): continue
        have, need = len([f for f in os.listdir(folder(i)) if f.endswith(".jpg")]) if os.path.isdir(folder(i)) else 0, first(i) + round((ends[i] - c["at"]) * FPS)
        if have < need: bad.append(f"cut {i} ({c.get('shot') or c.get('video')}) has {have} frames and needs {need}: film it longer, start it earlier, or cut sooner")
        if have and c.get("shot") and Image.open(f"{folder(i)}/0000.jpg").width < X - 4: bad.append(f"shot {c['shot']} was filmed smaller than {X}x{Y} and would look soft: film it again")
    boxes = []
    for i, l in enumerate(LINES):
        if not l.get("cap"): continue
        if not 0 <= l["at"] < l["until"] <= T: bad.append(f"line {i} is outside the clip")
        w, h = Image.open(f"{P}/words/{i}.png").size; x, y = place(l); pad = 48 * min(X, Y) / 1080
        if x - w / 2 + pad < 0 or x + w / 2 - pad > X: bad.append(f"caption {i} is wider than the picture: {l['cap']!r}")
        for j, a, b, (x0, y0, w0, h0) in boxes:
            if a < l["until"] - .05 and l["at"] < b - .05 and abs(x - x0) < (w + w0) / 2 - 2 * pad and abs(y - y0) < (h + h0) / 2 - 2 * pad: bad.append(f"captions {j} and {i} lie on top of each other")
        boxes.append((i, l["at"], l["until"], (x, y, w, h)))
    return bad
def frame(n):
    t = n / FPS; i = [j for j, c in enumerate(CUTS) if round(c["at"] * FPS) <= n][-1]; c = CUTS[i]; k = n - round(c["at"] * FPS)
    if c.get("image"): im = whole(Image.open(f"{P}/{c['image']}").convert("RGB")); z = 1 + .06 * k / max(1, (ends[i] - c["at"]) * FPS)
    else: im = whole(Image.open(f"{folder(i)}/{first(i) + k:04d}.jpg").convert("RGB")); z = 1 + (.035 * (1 - out3((k + 1) / 5)) if i and k < 5 else 0)
    if z > 1: im = im.transform((X, Y), Image.AFFINE, (1 / z, 0, (X - X / z) / 2, 0, 1 / z, (Y - Y / z) / 2), Image.BICUBIC)
    title = [l["at"] for l in LINES if l.get("style") == "title" and l["at"] <= t]
    if title: im = Image.fromarray((np.asarray(im, np.float32) * (1 - C.get("dark", .45) * min(1, (t - title[0]) / .6))).astype(np.uint8))        # the picture steps back behind the name
    for j, l in enumerate(LINES):
        if not l.get("cap") or not l["at"] <= t < l["until"]: continue
        w = Image.open(f"{P}/words/{j}.png"); e = out3((t - l["at"] + 1 / FPS) / .3); q = min(1, (l["until"] - t) / .16); x, y = place(l); im.paste(w.convert("RGB"), (round(x - w.width / 2), round(y - w.height / 2 + (1 - e) * 20)), w.getchannel("A").point(lambda v, g=e * q: int(v * g)))
    f = min(1, (t + .05) / .3) * min(1, max(0, (T - .07 - t) / .7)); return im if f == 1 else im.point(lambda v: int(v * f))
def raw(n): return frame(n).tobytes()
if __name__ == "__main__":
    [recorded(i) for i, c in enumerate(CUTS) if c.get("video")]; bad = problems()
    if len(sys.argv) > 2:
        os.makedirs(f"{P}/stills", exist_ok=True); print("\n".join(bad))
        for s in sys.argv[2].split(","): frame(round(float(s) * FPS)).save(f"{P}/stills/{float(s):05.1f}.jpg", quality=90)
        sys.exit()
    if bad: sys.exit("\n".join(bad))
    BT = ["-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]; big, small = f"{P}/clip.mp4", f"{P}/clip-small.mp4"
    enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{X}x{Y}", "-r", str(FPS), "-i", "-", "-i", f"{P}/mix.wav", "-vf", "scale=out_color_matrix=bt709", "-c:v", "libx264", "-preset", "medium", "-crf", "18", *BT, "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", big], stdin=subprocess.PIPE)
    with Pool() as pool:
        for b in pool.imap(raw, range(TOTAL), 4): enc.stdin.write(b)
    enc.stdin.close()
    if enc.wait(): sys.exit("ffmpeg stopped")
    size = "scale=720:-2" if TALL or X == Y else "scale=-2:720"; two = ["ffmpeg", "-y", "-v", "error", "-i", big, "-vf", size + ":flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-b:v", "1100k", "-maxrate", "2600k", "-bufsize", "5200k", *BT, "-passlogfile", f"{P}/pass"]
    subprocess.run([*two, "-pass", "1", "-an", "-f", "null", os.devnull], check=True); subprocess.run([*two, "-pass", "2", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", small], check=True); [os.remove(f"{P}/{f}") for f in os.listdir(P) if f.startswith("pass-")]
    for f in (big, small): print(f, f"{os.path.getsize(f) / 1e6:.1f} MB")
