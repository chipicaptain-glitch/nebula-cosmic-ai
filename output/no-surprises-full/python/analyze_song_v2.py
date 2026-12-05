"""
analyze_song_v2.py — 60fps Silky-Smooth Audio-to-OneDark-IDE Analyzer (skill_code_lyric_mv_v2)

Given ANY song (.mp3 / .wav / .m4a / .mp4):
1. Trims optional --start / --end and prepares clean public/song.mp3.
2. Isolates vocals via UVR MDX-Net (via rea_video.stems if installed) for crisp word-level ASR.
3. Transcribes exact word timestamps with faster-whisper (supports en, th, ja, ko, auto + optional --lyrics).
4. Detects BPM, beat frames, and silky 60fps bass energy envelope via pure NumPy FFT.
5. Auto-detects stanza pauses (> 1.15s) to schedule Cinematic Breathing Pull-Back Reveals (`pullbacks[]`)!
6. Formats lyrics into One Dark Pastel TypeScript code (`async function`, `obj.fn()`, `"quoted"` with auto-closing pairs,
   italic emotional comments, Git diff gutter status, sleek `! ...` inline diagnostic pill, VS Code Intellisense popup,
   and Bun Terminal + Status Bar finale).
7. Auto-generates delicate V2 tactile typing SFX (`public/typing_sfx.wav`).
"""
import argparse
import json
import os
import re
import subprocess
import tempfile
import numpy as np


def to_camel(text: str, fallback: str = "aboutYou") -> str:
    clean = re.sub(r"[^a-zA-Z0-9\s]", " ", text or "").strip()
    parts = [p for p in clean.split() if p]
    if not parts:
        return fallback
    return parts[0].lower() + "".join(p.capitalize() for p in parts[1:])


def clean_word(w: str) -> str:
    w = w.strip()
    w = re.sub(r"^[.,!?;:\"()\[\]{}\-_]+|[.,!?;:\"()\[\]{}\-_]+$", "", w)
    w = w.replace("'", "").replace("’", "")
    return w


def run_ffmpeg_prep(src: str, out_mp3: str, wav_48k: str, wav_16k: str, start: float | None, end: float | None):
    trim_args = []
    if start is not None and start > 0:
        trim_args += ["-ss", f"{start:.3f}"]
    if end is not None and end > 0:
        if start is not None and start > 0:
            trim_args += ["-t", f"{max(1.0, end - start):.3f}"]
        else:
            trim_args += ["-t", f"{end:.3f}"]

    os.makedirs(os.path.dirname(os.path.abspath(out_mp3)), exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *trim_args, "-i", src,
         "-vn", "-ar", "48000", "-ac", "2", "-b:a", "192k", out_mp3],
        check=True,
    )
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", out_mp3,
         "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", wav_48k],
        check=True,
    )
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", out_mp3,
         "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wav_16k],
        check=True,
    )


def get_duration(path: str) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
        text=True,
    ).strip()
    return float(out)


def analyze_beats_and_energy(wav_48k: str, total_frames: int, fps: int):
    raw = subprocess.check_output(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", wav_48k,
         "-f", "f32le", "-acodec", "pcm_f32le", "-ar", "22050", "-ac", "1", "-"]
    )
    y = np.frombuffer(raw, dtype=np.float32)
    sr = 22050
    hop = sr / float(fps)
    win = 1024
    hann = np.hanning(win).astype(np.float32)
    freqs = np.fft.rfftfreq(win, d=1.0 / sr)
    bass_mask = (freqs >= 30) & (freqs <= 190)

    bass = np.zeros(total_frames, dtype=np.float32)
    flux = np.zeros(total_frames, dtype=np.float32)
    prev_mag = None

    for f in range(total_frames):
        i0 = int(round(f * hop))
        seg = y[i0:i0 + win]
        if len(seg) < win:
            seg = np.pad(seg, (0, win - len(seg)))
        mag = np.abs(np.fft.rfft(seg * hann))
        bass[f] = float(np.sqrt(np.mean(mag[bass_mask] ** 2)))
        if prev_mag is not None:
            flux[f] = float(np.sum(np.maximum(0.0, mag - prev_mag)))
        prev_mag = mag

    p95 = float(np.percentile(bass, 95)) + 1e-6
    energy = np.clip(bass / p95, 0.0, 1.0)
    decay = 0.88 if fps >= 50 else 0.78
    smooth_e = np.zeros_like(energy)
    cur = 0.0
    for f in range(total_frames):
        cur = energy[f] if energy[f] > cur else cur * decay + energy[f] * (1.0 - decay)
        smooth_e[f] = cur

    f_norm = flux - np.mean(flux)
    ac = np.correlate(f_norm, f_norm, mode="full")[len(f_norm) - 1:]
    min_lag = max(6, int(round(fps * 60.0 / 175.0)))
    max_lag = min(len(ac) - 1, int(round(fps * 60.0 / 68.0)))
    best_lag = min_lag + int(np.argmax(ac[min_lag:max_lag + 1])) if max_lag > min_lag else int(fps * 0.5)
    bpm = round(fps * 60.0 / max(1, best_lag), 1)

    med_flux = np.median(flux) + 0.65 * np.std(flux)
    min_gap = max(6, int(best_lag * 0.65))
    beats = []
    last_b = -min_gap
    for f in range(2, total_frames - 2):
        if f - last_b >= min_gap and flux[f] >= med_flux:
            if flux[f] >= flux[f - 1] and flux[f] >= flux[f + 1]:
                beats.append(int(f))
                last_b = f

    if len(beats) < max(4, total_frames // int(fps * 1.5)):
        beats = list(range(0, total_frames, max(10, best_lag)))

    return bpm, beats, [round(float(v), 3) for v in smooth_e]


def try_isolate_vocals(wav_48k: str, work_dir: str) -> str | None:
    try:
        from pathlib import Path
        from rea_video.stems import load_stereo, separate, save_wav
        mix = load_stereo(wav_48k)
        if mix is None:
            return None
        voc, _inst = separate(mix)
        voc_wav = Path(work_dir) / "vocals_44k.wav"
        save_wav(voc, voc_wav)
        voc_16k = os.path.join(work_dir, "vocals_16k.wav")
        subprocess.run(
            ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(voc_wav),
             "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", voc_16k],
            check=True,
        )
        print("Isolated clean vocals via UVR MDX-Net!")
        return voc_16k
    except Exception as ex:
        print(f"Skipping vocal isolation ({ex}); using full mix for ASR.")
    return None


def transcribe_words(wav_16k: str, lang: str = "auto"):
    from faster_whisper import WhisperModel
    raw = subprocess.check_output(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", wav_16k,
         "-f", "f32le", "-acodec", "pcm_f32le", "-ar", "16000", "-ac", "1", "-"]
    )
    pcm = np.frombuffer(raw, dtype=np.float32)
    model = WhisperModel("small", device="cpu", compute_type="int8")
    kw = {"word_timestamps": True, "beam_size": 4, "vad_filter": False, "condition_on_previous_text": False}
    if lang and lang != "auto":
        kw["language"] = lang
    segs, info = model.transcribe(pcm, **kw)
    detected_lang = getattr(info, "language", lang or "en")
    words = []
    for seg in segs:
        for w in (seg.words or []):
            tok = clean_word(w.word)
            if tok:
                words.append({
                    "word": tok,
                    "s": round(float(w.start), 3),
                    "e": round(float(max(w.end, w.start + 0.08)), 3),
                })
    print(f"Transcribed {len(words)} words (lang={detected_lang})")
    return words, detected_lang


def align_user_lyrics(words: list[dict], lyrics_path: str, total_dur: float):
    raw_lines = [ln.strip() for ln in open(lyrics_path, encoding="utf-8") if ln.strip()]
    if not raw_lines:
        return None
    line_words = [[clean_word(t) for t in ln.split() if clean_word(t)] for ln in raw_lines]
    line_words = [lw for lw in line_words if lw]
    if not line_words:
        return None

    total_target = sum(len(lw) for lw in line_words)
    t_start = words[0]["s"] if words else 1.0
    t_end = words[-1]["e"] if words else max(4.0, total_dur - 4.0)
    phrases = []
    if words and len(words) >= max(4, total_target // 3):
        cursor = 0.0
        step = len(words) / float(total_target)
        for lw in line_words:
            p_words = []
            for tok in lw:
                idx = min(len(words) - 1, int(round(cursor)))
                nxt = min(len(words) - 1, int(round(cursor + step)))
                ws = words[idx]["s"]
                we = max(ws + 0.14, words[nxt]["e"] if nxt == idx else words[min(len(words) - 1, idx + 1)]["s"])
                p_words.append({"word": tok, "s": round(ws, 3), "e": round(we, 3)})
                cursor += step
            phrases.append(p_words)
    else:
        span = max(2.0, t_end - t_start)
        per_w = span / float(total_target)
        cur = t_start
        for lw in line_words:
            p_words = []
            for tok in lw:
                p_words.append({"word": tok, "s": round(cur, 3), "e": round(cur + per_w * 0.85, 3)})
                cur += per_w
            phrases.append(p_words)
    return phrases


def group_into_phrases(words: list[dict], total_dur: float, title: str):
    if len(words) < 3:
        fallback_lines = [
            ["do", "you", "think"],
            ["i", "have", "forgotten"],
            ["about", "you"],
            ["and", "i", "miss", "you"],
            ["so", "dont", "let", "go"],
        ]
        usable = max(6.0, total_dur - 4.5)
        per_line = usable / len(fallback_lines)
        phrases = []
        t = 1.0
        for lw in fallback_lines:
            pw = []
            dt = (per_line * 0.78) / len(lw)
            for k, tok in enumerate(lw):
                pw.append({"word": tok, "s": round(t + k * dt, 3), "e": round(t + (k + 0.85) * dt, 3)})
            phrases.append(pw)
            t += per_line
        return phrases

    phrases = []
    cur = []
    for w in words:
        if cur:
            gap = w["s"] - cur[-1]["e"]
            if gap > 0.45 or len(cur) >= 5 or (len(cur) >= 3 and gap > 0.26):
                phrases.append(cur)
                cur = []
        cur.append(w)
    if cur:
        phrases.append(cur)
    return phrases


def build_v2_code_lines(phrases: list[list[dict]], title: str, bpm: float, total_frames: int, fps: int):
    fn_name = to_camel(title, "aboutYou")
    lines = []
    pullbacks = []
    line_num = 1

    first_s = phrases[0][0]["s"] if phrases else 0.8
    h_start = max(2, min(int(round(max(0.05, first_s - 0.6) * fps)), int(fps * 0.4)))
    h_end = max(h_start + int(fps * 0.35), min(int(round(first_s * fps)) - 4, h_start + int(fps * 1.1)))

    lines.append({
        "lineNum": line_num,
        "indent": 0,
        "gitStatus": "added",
        "startFrame": h_start,
        "endFrame": h_end,
        "tokens": [
            {"text": "async function ", "kind": "keyword", "sf": h_start, "ef": h_start + int((h_end - h_start) * 0.45)},
            {"text": fn_name, "kind": "fn", "sf": h_start + int((h_end - h_start) * 0.45), "ef": h_start + int((h_end - h_start) * 0.78)},
            {"text": "(", "kind": "punct", "sf": h_start + int((h_end - h_start) * 0.78), "ef": h_start + int((h_end - h_start) * 0.82)},
            {"text": "memory", "kind": "var", "sf": h_start + int((h_end - h_start) * 0.82), "ef": h_end - 2},
            {"text": ") {", "kind": "punct", "sf": h_end - 2, "ef": h_end},
        ],
    })
    line_num += 1

    n = len(phrases)
    prev_end_sec = h_end / float(fps)
    diag_line_idx = max(1, min(n - 2, n // 3))
    auto_line_idx = max(2, min(n - 2, (n * 2) // 3))
    comment_line_idx = n - 1 if n >= 4 else -1

    for idx, ph in enumerate(phrases):
        sf_sec = ph[0]["s"]
        ef_sec = ph[-1]["e"]
        gap_sec = sf_sec - prev_end_sec

        sf_line = max(lines[-1]["startFrame"] + 4, int(round(sf_sec * fps)))
        ef_line = max(sf_line + int(fps * 0.35), int(round(ef_sec * fps)))

        # Auto-schedule a silky breathing Pull-Back Reveal whenever there is a musical pause >= 1.15s!
        gap_before = False
        if idx > 0 and gap_sec >= 1.15 and len(pullbacks) < 2:
            gap_before = True
            pb_start = lines[-1]["endFrame"] + int(fps * 0.12)
            pb_end = sf_line - int(fps * 0.08)
            if pb_end - pb_start >= int(fps * 0.8):
                pullbacks.append({
                    "startFrame": pb_start,
                    "peakFrame": int((pb_start + pb_end) * 0.5),
                    "endFrame": pb_end,
                    "zoom": 0.62,
                })
        elif idx > 0 and gap_sec >= 0.75:
            gap_before = True

        m = len(ph)
        indent = 1 if (idx % 3 == 0 or idx == n - 1) else 2
        tokens = []

        # Emotional italic comment on penultimate/final stanza line (just like `// so don't let go`!)
        if idx == comment_line_idx:
            comment_txt = "// " + " ".join(w["word"] for w in ph)
            tokens.append({"text": comment_txt, "kind": "comment", "sf": sf_line, "ef": ef_line})
        else:
            # Clean One Dark TS expression: w0.w1(w2, "w3") or w0.w1("w2");
            use_quote_last = (m >= 2 and (idx == diag_line_idx or idx == auto_line_idx or idx % 3 == 1))
            for wi, w in enumerate(ph):
                ws = max(sf_line, int(round(w["s"] * fps)))
                we = max(ws + max(4, int(fps * 0.1)), int(round(w["e"] * fps)))
                txt = w["word"]

                if wi == 1:
                    tokens.append({"text": ".", "kind": "punct", "sf": ws, "ef": ws + 2})
                elif wi == 2:
                    tokens.append({"text": "(", "kind": "punct", "sf": ws, "ef": ws + 2})
                elif wi == 3:
                    tokens.append({"text": ", ", "kind": "punct", "sf": ws, "ef": ws + 2})
                elif wi == 4:
                    tokens.append({"text": ").", "kind": "punct", "sf": ws, "ef": ws + 2})
                elif wi > 4:
                    tokens.append({"text": ", ", "kind": "punct", "sf": ws, "ef": ws + 2})

                is_last_w = (wi == m - 1)
                if use_quote_last and is_last_w:
                    str_kind = "strGold" if idx == diag_line_idx else "str"
                    tok_obj = {
                        "text": f'"{txt}',
                        "kind": str_kind,
                        "sf": ws,
                        "ef": max(ws + 4, we - 2),
                        "autoClose": '"',
                    }
                    if idx == diag_line_idx:
                        tok_obj["squiggle"] = "red"
                    tokens.append(tok_obj)
                    tokens.append({"text": '"', "kind": str_kind, "sf": max(ws + 4, we - 2), "ef": we})
                else:
                    if wi == 0:
                        kind = "keyword" if idx == 0 else ("obj" if idx % 2 == 0 else "var")
                    elif wi == 1:
                        kind = "fn"
                    elif wi == 2:
                        kind = "obj"
                    else:
                        kind = "var"
                    tok_obj = {"text": txt, "kind": kind, "sf": ws, "ef": we}
                    if wi == m - 1 and idx == max(1, n // 2) and len(txt) >= 5:
                        tok_obj["tabSuggest"] = {
                            "prefixLen": max(2, len(txt) // 3),
                            "acceptFrame": max(ws + int(fps * 0.35), int((ws + we) * 0.6)),
                        }
                    tokens.append(tok_obj)

            # Closing punctuation
            close_txt = "();" if m <= 2 else (");" if m <= 4 else "();")
            tokens.append({"text": close_txt, "kind": "punct", "sf": max(sf_line + 2, ef_line - 4), "ef": ef_line})

        line_obj = {
            "lineNum": line_num,
            "indent": indent,
            "gitStatus": "modified" if gap_before else "added",
            "startFrame": sf_line,
            "endFrame": ef_line,
            "tokens": tokens,
        }
        if gap_before:
            line_obj["gapBefore"] = True

        if idx == diag_line_idx:
            line_obj["inlineDiag"] = {"level": "error", "text": "memory still retained"}
        elif idx == auto_line_idx and m >= 2:
            last_w = ph[-1]
            line_obj["autocomplete"] = {
                "triggerFrame": int(round(last_w["s"] * fps)),
                "endFrame": ef_line,
                "items": [
                    {"label": f'"{last_w["word"]}"', "meta": "now", "icon": "str"},
                    {"label": '"the quiet"', "meta": "03:00 AM", "icon": "str"},
                    {"label": '"everywhere"', "meta": "always", "icon": "var"},
                ],
            }

        lines.append(line_obj)
        line_num += 1
        prev_end_sec = ef_sec

    # Closing brace
    last_ef = lines[-1]["endFrame"]
    close_f = min(total_frames - int(fps * 1.4), last_ef + int(fps * 0.15))
    lines.append({
        "lineNum": line_num,
        "indent": 0,
        "gitStatus": "added",
        "startFrame": close_f,
        "endFrame": close_f + int(fps * 0.25),
        "tokens": [{"text": "}", "kind": "keyword", "sf": close_f, "ef": close_f + int(fps * 0.25)}],
    })

    term_start = max(close_f + int(fps * 0.25), total_frames - int(fps * 3.0))
    if term_start > total_frames - int(fps * 1.6):
        term_start = max(close_f, total_frames - int(fps * 2.0))

    snippet_a = "".join(t["text"] for t in lines[min(2, len(lines) - 2)]["tokens"])[:36]
    terminal = {
        "startFrame": term_start,
        "endFrame": total_frames,
        "promptUser": "dev@studio",
        "promptPath": f"~/{fn_name} (main*)",
        "command": f"bun run {fn_name}.ts",
        "logs": [
            {"kind": "warn", "badge": "warn", "text": f'memory reference "{title}" cannot be freed'},
            {"kind": "err", "badge": "err", "text": f"ReferenceError: {snippet_a}"},
            {"kind": "info", "badge": "info", "text": f"resolved → {fn_name}() synced at {int(round(bpm))} BPM"},
            {"kind": "ok", "badge": "✓", "text": f"compiled in {int(round(bpm))}ms · 1 eternity"},
        ],
    }
    return fn_name, lines, pullbacks, terminal


def main():
    ap = argparse.ArgumentParser(description="Analyze a song and generate V2 60fps src/songData.ts")
    ap.add_argument("--audio", required=True)
    ap.add_argument("--out-mp3", required=True)
    ap.add_argument("--out-ts", required=True)
    ap.add_argument("--title", default="About You")
    ap.add_argument("--artist", default="Studio")
    ap.add_argument("--handle", default="@AI_CUT")
    ap.add_argument("--lang", default="auto")
    ap.add_argument("--fps", type=int, default=60)
    ap.add_argument("--lyrics", default="")
    ap.add_argument("--start", type=float, default=None)
    ap.add_argument("--end", type=float, default=None)
    ap.add_argument("--no-separate", action="store_true")
    args = ap.parse_args()

    fps = max(24, min(120, int(args.fps)))

    with tempfile.TemporaryDirectory(prefix="code_lyric_v2_") as tmp:
        wav_48k = os.path.join(tmp, "song_48k.wav")
        wav_16k = os.path.join(tmp, "song_16k.wav")
        run_ffmpeg_prep(args.audio, args.out_mp3, wav_48k, wav_16k, args.start, args.end)

        dur = get_duration(args.out_mp3)
        total_frames = max(fps * 3, int(round(dur * fps)))
        print(f"Prepared audio: {dur:.2f}s ({total_frames} frames @ {fps}fps)")

        bpm, beat_frames, energy = analyze_beats_and_energy(wav_48k, total_frames, fps)
        print(f"Detected BPM: {bpm} | Beats: {len(beat_frames)}")

        asr_wav = wav_16k
        if not args.no_separate:
            voc = try_isolate_vocals(wav_48k, tmp)
            if voc:
                asr_wav = voc

        words, detected_lang = transcribe_words(asr_wav, args.lang)

        phrases = None
        if args.lyrics and os.path.exists(args.lyrics):
            phrases = align_user_lyrics(words, args.lyrics, dur)
        if not phrases:
            phrases = group_into_phrases(words, dur, args.title)

        fn_name, code_lines, pullbacks, terminal = build_v2_code_lines(phrases, args.title, bpm, total_frames, fps)
        artist_slug = to_camel(args.artist, "studio")

        data = {
            "fps": fps,
            "durationSec": round(dur, 3),
            "totalFrames": total_frames,
            "bpm": bpm,
            "detectedLang": detected_lang,
            "title": args.title,
            "artist": args.artist,
            "studioName": (args.artist or "STUDIO").upper()[:16],
            "handle": args.handle,
            "fileTab": f"{fn_name}.ts",
            "secondaryTab": f"{artist_slug}.ts",
            "breadcrumb": f"src  ›  {fn_name}.ts  ›  ƒ {fn_name}",
            "beatFrames": beat_frames,
            "energy": energy,
            "pullbacks": pullbacks,
            "lines": code_lines,
            "terminal": terminal,
        }

        ts = f"""// Auto-generated by analyze_song_v2.py — skill_code_lyric_mv_v2
export type TokenKindV2 =
  | "keyword"
  | "fn"
  | "obj"
  | "var"
  | "str"
  | "strGold"
  | "comment"
  | "punct";

export interface CodeTokenV2 {{
  text: string;
  kind: TokenKindV2;
  sf: number;
  ef: number;
  autoClose?: string;
  squiggle?: "red" | "amber";
  tabSuggest?: {{ prefixLen: number; acceptFrame: number }};
}}

export interface AutocompleteItemV2 {{
  label: string;
  meta: string;
  icon?: "str" | "fn" | "var";
}}

export interface CodeLineV2 {{
  lineNum: number;
  indent: number;
  startFrame: number;
  endFrame: number;
  gitStatus?: "added" | "modified";
  gapBefore?: boolean;
  tokens: CodeTokenV2[];
  inlineDiag?: {{ level: "error" | "warn"; text: string }};
  autocomplete?: {{
    triggerFrame: number;
    endFrame: number;
    items: AutocompleteItemV2[];
  }};
}}

export interface PullbackEventV2 {{
  startFrame: number;
  peakFrame: number;
  endFrame: number;
  zoom?: number;
}}

export interface TerminalLogV2 {{
  kind: "cmd" | "warn" | "err" | "info" | "ok";
  badge?: string;
  text: string;
}}

export interface TerminalFinaleV2 {{
  startFrame: number;
  endFrame: number;
  promptUser: string;
  promptPath: string;
  command: string;
  logs: TerminalLogV2[];
}}

export interface SongDataV2 {{
  fps: number;
  durationSec: number;
  totalFrames: number;
  bpm: number;
  detectedLang: string;
  title: string;
  artist: string;
  studioName: string;
  handle: string;
  fileTab: string;
  secondaryTab: string;
  breadcrumb: string;
  beatFrames: number[];
  energy: number[];
  pullbacks: PullbackEventV2[];
  lines: CodeLineV2[];
  terminal: TerminalFinaleV2;
}}

export const SONG_DATA: SongDataV2 = {json.dumps(data, ensure_ascii=False, indent=2)};
"""
        os.makedirs(os.path.dirname(os.path.abspath(args.out_ts)), exist_ok=True)
        with open(args.out_ts, "w", encoding="utf-8") as fp:
            fp.write(ts)
        print(
            f"Wrote {args.out_ts} ({len(code_lines)} lines, {len(pullbacks)} pull-back reveals, "
            f"terminal @ f={terminal['startFrame']})"
        )

        sfx_wav = os.path.join(os.path.dirname(os.path.abspath(args.out_mp3)), "typing_sfx.wav")
        try:
            from generate_typing_sfx_v2 import generate_typing_sfx_v2
            generate_typing_sfx_v2(args.out_ts, sfx_wav, args.out_mp3)
        except Exception as ex:
            print(f"Warning: could not generate V2 typing_sfx.wav ({ex})")


if __name__ == "__main__":
    main()
