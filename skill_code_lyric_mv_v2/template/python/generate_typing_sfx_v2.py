"""
generate_typing_sfx_v2.py — Delicate Low-Profile Tactile Keyboard SFX Synthesizer (skill_code_lyric_mv_v2)

Reads a V2 project's `src/songData.ts` (60fps or 30fps) and synthesizes a sample-accurate 48kHz stereo
`public/typing_sfx.wav` tailored to V2's smooth, dreamy aesthetic:
- Softer, silkier low-profile tactile switch clicks (MacBook / creamy silent tactile feel)
- Distinct subtle [Tab] snap and Enter key thock
- Auto-leveled delicately beneath `public/song.mp3` (default ~0.62x gentle mix so vocals shine!)
"""
import argparse
import json
import math
import os
import re
import subprocess
import wave
import numpy as np

SR = 48000


def parse_song_data_ts(ts_path: str) -> dict:
    txt = open(ts_path, "r", encoding="utf-8").read()
    m = re.search(r"export\s+const\s+SONG_DATA\s*:\s*SongDataV2\s*=\s*(\{[\s\S]*\})\s*;\s*$", txt)
    if not m:
        raise ValueError(f"Could not locate SONG_DATA object in {ts_path}")
    body = m.group(1)
    try:
        return json.loads(body)
    except json.JSONDecodeError:
        # Fallback: evaluate standard JS object literal safely via node (handles comments/unquoted keys!)
        out = subprocess.check_output(
            ["node", "-e", f"const d = ({body}); process.stdout.write(JSON.stringify(d));"],
            text=True,
            encoding="utf-8",
        )
        return json.loads(out)


def measure_song_rms(mp3_path: str) -> float:
    if not mp3_path or not os.path.exists(mp3_path):
        return 0.16
    try:
        raw = subprocess.check_output(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", mp3_path,
             "-f", "f32le", "-acodec", "pcm_f32le", "-ar", "22050", "-ac", "1", "-"]
        )
        y = np.frombuffer(raw, dtype=np.float32)
        return float(np.sqrt(np.mean(y ** 2))) if len(y) > 0 else 0.16
    except Exception:
        return 0.16


def bandpass_noise(rng: np.random.Generator, n: int, f_lo: float, f_hi: float) -> np.ndarray:
    white = rng.standard_normal(n).astype(np.float32)
    spec = np.fft.rfft(white)
    freqs = np.fft.rfftfreq(n, d=1.0 / SR)
    center = (f_lo + f_hi) * 0.5
    sigma = max(80.0, (f_hi - f_lo) * 0.36)
    mask = np.exp(-0.5 * ((freqs - center) / sigma) ** 2)
    mask[freqs < f_lo * 0.45] = 0.0
    out = np.fft.irfft(spec * mask, n=n).astype(np.float32)
    pk = float(np.max(np.abs(out))) + 1e-7
    return out / pk


def synth_soft_key(rng: np.random.Generator, kind: str = "normal") -> np.ndarray:
    """Crisp yet silky silent-tactile low-profile keystroke (~22ms, zero harsh ringing)."""
    dur = 0.028 if kind in ("tab", "enter") else 0.022
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    shift = float(rng.uniform(0.92, 1.09))

    if kind == "enter":
        thump = bandpass_noise(rng, n, 150 * shift, 440 * shift) * np.exp(-t / 0.0052) * 0.72
        body = bandpass_noise(rng, n, 850 * shift, 2100 * shift) * np.exp(-t / 0.0028) * 0.48
        snap = bandpass_noise(rng, n, 2600 * shift, 6200 * shift) * np.exp(-t / 0.0012) * 0.65
        sig = thump + body + snap
    elif kind == "tab":
        thump = bandpass_noise(rng, n, 180 * shift, 480 * shift) * np.exp(-t / 0.0042) * 0.58
        snap1 = bandpass_noise(rng, n, 2400 * shift, 6000 * shift) * np.exp(-t / 0.0012) * 0.78
        t2 = np.maximum(0.0, t - 0.0045)
        snap2 = bandpass_noise(rng, n, 3100 * shift, 7200 * shift) * np.exp(-t2 / 0.0014) * (t >= 0.0045) * 0.42
        sig = thump + snap1 + snap2
    else:
        thump = bandpass_noise(rng, n, 220 * shift, 560 * shift) * np.exp(-t / 0.0036) * 0.52
        clack = bandpass_noise(rng, n, 1200 * shift, 2900 * shift) * np.exp(-t / 0.0020) * 0.55
        tick = bandpass_noise(rng, n, 3200 * shift, 7400 * shift) * np.exp(-t / 0.0009) * 0.78
        sig = thump + clack + tick

    fi = min(10, n)
    sig[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)
    fo = min(72, n)
    sig[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)
    pk = float(np.max(np.abs(sig))) + 1e-7
    return sig / pk


def is_thai_combining(ch: str) -> bool:
    code = ord(ch)
    return (0x0E31 <= code <= 0x0E3A and code not in (0x0E32, 0x0E33)) or (0x0E47 <= code <= 0x0E4E)


def collect_events_v2(data: dict) -> list[tuple[float, str, float, float]]:
    fps = float(data.get("fps", 60))
    events: list[tuple[float, str, float, float]] = []

    for line in data.get("lines", []):
        for tok in line.get("tokens", []):
            text = tok.get("text", "")
            sf = float(tok.get("sf", 0))
            ef = float(tok.get("ef", sf + 1))
            tab = tok.get("tabSuggest")
            if not text:
                continue

            if tab:
                p_len = max(1, min(len(text) - 1, int(tab.get("prefixLen", 2))))
                acc_f = float(tab.get("acceptFrame", ef))
                prefix_end = max(sf + 2.0, acc_f - fps * 0.25)
                for ci in range(p_len):
                    ch = text[ci]
                    if ch.isspace() or is_thai_combining(ch):
                        continue
                    f_at = sf + (ci / max(1, p_len)) * (prefix_end - sf)
                    pan = ((ord(ch) % 11) - 5) / 15.0
                    events.append((f_at / fps, "normal", 0.85, pan))
                events.append((acc_f / fps, "tab", 1.20, -0.30))
            else:
                n_chars = len(text)
                for ci, ch in enumerate(text):
                    if ch.isspace() or is_thai_combining(ch):
                        continue
                    f_at = sf + (ci / max(1, n_chars)) * max(1.0, ef - sf)
                    pan = ((ord(ch) % 11) - 5) / 15.0
                    gain = 0.68 if tok.get("kind") == "punct" else 0.88
                    events.append((f_at / fps, "normal", gain, pan))

        ef_line = float(line.get("endFrame", 0))
        if ef_line > 0:
            events.append(((ef_line + 1.0) / fps, "enter", 1.10, 0.30))

    term = data.get("terminal")
    if term and term.get("command"):
        t_start = float(term.get("startFrame", 0))
        cmd = term["command"]
        for ci, ch in enumerate(cmd):
            if ch.isspace():
                continue
            f_at = t_start + (ci / max(1, len(cmd))) * (fps * 0.65)
            pan = ((ord(ch) % 11) - 5) / 15.0
            events.append((f_at / fps, "normal", 0.72, pan))
        events.append(((t_start + fps * 0.68) / fps, "enter", 1.05, 0.30))

    events.sort(key=lambda e: e[0])
    filtered: list[tuple[float, str, float, float]] = []
    last_t = -1.0
    for ev in events:
        t_sec, kind, _, _ = ev
        if kind in ("tab", "enter") or (t_sec - last_t >= 0.052):
            filtered.append(ev)
            last_t = t_sec
    return filtered


def generate_typing_sfx_v2(ts_path: str, out_wav: str, song_mp3: str = "", level_scale: float = 1.0):
    data = parse_song_data_ts(ts_path)
    dur_sec = float(data.get("durationSec", data.get("totalFrames", 600) / float(data.get("fps", 60))))
    total_samples = int(math.ceil(dur_sec * SR)) + SR // 4
    stereo = np.zeros((total_samples, 2), dtype=np.float32)

    events = collect_events_v2(data)
    rng = np.random.default_rng(77)

    song_rms = measure_song_rms(song_mp3)
    # Delicate, silky volume sitting subtly beneath dreamy/smooth songs
    base_amp = float(np.clip(song_rms * 0.62, 0.08, 0.20)) * level_scale

    for t_sec, kind, gain, pan in events:
        i0 = int(round(t_sec * SR))
        if i0 < 0 or i0 >= total_samples:
            continue
        ks = synth_soft_key(rng, kind)
        vel = float(rng.uniform(0.84, 1.12)) * gain * base_amp
        ks = ks * vel
        end = min(total_samples, i0 + len(ks))
        seg = ks[:end - i0]
        l_gain = math.cos((pan + 0.5) * math.pi * 0.5) * 1.15
        r_gain = math.sin((pan + 0.5) * math.pi * 0.5) * 1.15
        stereo[i0:end, 0] += seg * l_gain
        stereo[i0:end, 1] += seg * r_gain

    stereo = np.tanh(stereo * 1.1) / 1.1
    pcm16 = np.clip(stereo * 32767.0, -32767.0, 32767.0).astype(np.int16)

    os.makedirs(os.path.dirname(os.path.abspath(out_wav)), exist_ok=True)
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    print(
        f"Generated V2 silky typing SFX -> {out_wav} "
        f"({len(events)} keystrokes, song_rms={song_rms:.3f}, base_amp={base_amp:.3f})"
    )


def main():
    ap = argparse.ArgumentParser(description="Synthesize V2 delicate tactile typing SFX from src/songData.ts")
    ap.add_argument("--ts", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--song", default="")
    ap.add_argument("--level", type=float, default=1.0)
    args = ap.parse_args()
    generate_typing_sfx_v2(args.ts, args.out, args.song, args.level)


if __name__ == "__main__":
    main()
