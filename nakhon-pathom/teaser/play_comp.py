"""Cuts the second trailer together:  python3 play_comp.py <frames> <words> <sound.wav> <out.mp4> [still seconds,...]
   CUT=update_cut.json or update2_cut.json does the same for the update films."""
import sys, os, json, subprocess
import numpy as np
from multiprocessing import Pool
from PIL import Image
F, W, WAV, OUT = sys.argv[1:5]; P = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), os.environ.get("CUT", "play_cut.json")))); FPS, TOTAL, CUTS = P["fps"], P["frames"], P["cuts"]; X, Y = 1920, 1080
AT, FLASH, DIM = P["at"], P.get("flash", 1e9), P["dim"]                                      # centres (beside an open menu, clear of the dial, or for the closing words); everything else is a line under the player
out3 = lambda u: 1 - (1 - min(1, max(0, u))) ** 3
pics = {w[0]: Image.open(f"{W}/{P["pre"]}{w[0]}.png").copy() for w in P["words"]}
yy, xx = np.mgrid[0:Y, 0:X].astype(np.float32); LEFT = np.clip(1.25 - xx / 1330, 0, 1)[..., None] ** 1.2
def frame(n):
    t = n / FPS; a0, name, off = [c for c in CUTS if c[0] <= n][-1]; k = n - a0; im = Image.open(f"{F}/{name}-{max(0, k + off):04d}.jpg").convert("RGB")
    if a0 and k < 5: z = 1 + .035 * (1 - out3((k + 1) / 5)); w, h = X / z, Y / z; im = im.transform((X, Y), Image.AFFINE, (1 / z, 0, (X - w) / 2, 0, 1 / z, (Y - h) / 2), Image.BICUBIC)
    a = np.asarray(im, np.float32)
    if FLASH <= n < FLASH + 8: a = a + (255 - a) * .5 * (1 - (n - FLASH) / 8) ** 2                                                # green light
    if t > DIM: a = a * (1 - P.get('dark', .62) * LEFT * min(1, (t - DIM) / .8))
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    for w, t0, t1 in P["words"]:
        if not t0 <= t < t1: continue
        p = pics[w]; big = w in ("title", "date", "open", "web", "credit"); e = out3((t - t0 + 1 / FPS) / (.7 if w == "title" else .3)); q = min(1, (t1 - t) / .16); x, y = AT.get(w, (X / 2, 878)); x0 = 46 if w == "credit" else x - p.width / 2
        al = p.getchannel("A").point(lambda v, g=e * q: int(v * g)); im.paste(p.convert("RGB"), (round(x0), round(y - p.height / 2 + (1 - e) * (30 if big else 18))), al)
    f = min(1, (t + .05) / .35) * min(1, max(0, (TOTAL / FPS - .07 - t) / .75)); return np.clip(np.asarray(im, np.float32) * f, 0, 255).astype(np.uint8).tobytes()
if __name__ == "__main__":
    if len(sys.argv) > 5:
        for s in sys.argv[5].split(","): n = round(float(s) * FPS); Image.frombytes("RGB", (X, Y), frame(n)).save(f"{OUT}-{n:04d}.jpg", quality=92)
        sys.exit()
    enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{X}x{Y}", "-r", str(FPS), "-i", "-", "-i", WAV, "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-vf", "scale=out_color_matrix=bt709", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for b in pool.imap(frame, range(TOTAL), 4): enc.stdin.write(b)
    enc.stdin.close(); sys.exit(enc.wait())
