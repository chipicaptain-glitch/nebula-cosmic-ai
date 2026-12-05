---
name: code-lyric-mv-v2
description: Turn any song (.mp3/.wav/.m4a) into a silky-smooth 60fps 9:16 One Dark Clean OLED IDE 3D Coding Lyric Music Video for TikTok/Reels/Shorts — auto-transcribes word-level lyrics (Thai/English/Auto via faster-whisper), detects BPM & beats, formats lyrics as One Dark Pastel TypeScript code with a 60fps Gimbal-Banking 3D Macro Camera (`perspective: 780px` + `translateZ` parallax + Shallow Macro DOF blurring non-active lines), Breathing Pull-Back IDE Window Reveals between stanzas, Auto-Closing quotes/brackets, slender color-matched glowing caret, per-character floating spark particles, crisp VS Code zigzag squiggle + `! ...` inline diagnostic, Intellisense dropdown with right-aligned metadata, Git Diff gutter, silky low-profile typing SFX, and Bun Terminal + Status Bar finale. 100% free & local via Remotion + Python DSP.
---

# 🌌 Code-Lyric 3D Music Video V2 — Silky-Smooth 60fps Clean OLED (`code-lyric-mv-v2`)

> **Drop any song → Get a buttery 60fps, shallow-focus 3D OLED Coding Lyric Video ready for TikTok / Reels / Shorts!**
> 100% local & free — powered by **Remotion 3D (60fps) + Python DSP + faster-whisper**. Zero paid API keys required.

## What Makes V2 Special

1. **Silky 60fps Gimbal-Banking 3D Macro Camera (`src/cameraMathV2.ts`):**
   - Tight `perspective: 780px` macro lens with smooth dt-invariant exponential glide, dynamic diagonal gimbal banking (`rotZ -7.5° ↔ +7.5°`, `rotY -17° ↔ +16°`), and subtle `translateZ` 3D floating text parallax.
   - **Shallow Macro Depth-of-Field:** ONLY the active typing line is razor-sharp (`0px`); every other line softly blurs away into cinema bokeh (`1.45px → 2.45px → 4.2px`), then smoothly clears back to sharp during full-window **Breathing Pull-Back Reveals** (`pullbacks[]`) between stanzas!
   - Smooth visual caret glide across line wraps (never teleports harshly).
2. **One Dark / Tokyo Night Clean OLED Aesthetics (`src/CodeLyricMV_V2.tsx`):**
   - **Zero Grid Lines — Pure Silky Glass OLED:** Soft multi-layer pastel phosphor glow (`#c678dd` orchid keywords, `#61afef` cyan methods, `#e06c75` coral objects, `#98c379` sage strings, `#e5c07b` warm honey, `#e879a9` italic rose comments) + subtle 3D bevel & chromatic edge.
   - **Per-Character Floating Spark Particles:** Every freshly typed glyph emits 2–3 tiny pinpoint sparks floating gracefully upward before fading out.
   - **Real VS Code Micro-Details:** Auto-closing dimmed quotes/brackets ahead of the slender token-colored caret, Thai `สระอำ` (`ย้ำ`/`ร่ำ`/`จำ`) safe cluster shaping, crisp repeating VS Code zigzag red/amber squiggle, sleek `! ...` inline diagnostic pill, Git Diff green/amber gutter bars, boxed active line number, glassy upside-down floor mirror reflection, Intellisense dropdown with right-aligned metadata, and a **Bun Terminal + Status Bar** finale!
3. **Standard Lyric Spelling Only (Strict):**
   - Always spell lyrics accurately as sung — **never artificially stretch or repeat letters** unless the user explicitly asks for an elongated word.
4. **Silky Low-Profile Tactile Typing SFX (`template/python/generate_typing_sfx_v2.py`):**
   - Synthesizes soft, dreamy low-profile tactile clicks + `[Tab]` double-snap + `Enter` thock synced to every character and auto-leveled delicately beneath `public/song.mp3`.

---

## Prerequisites (One-Time Setup)

- **Node.js 18+** & **npm**
- **FFmpeg** & **FFprobe** in `PATH`
- **Python 3.10–3.12** with packages from `requirements.txt`:
  ```bash
  pip install -r "<SKILL_DIR>/requirements.txt"
  ```

---

## Execution Workflow (Step-by-Step)

Let `<SKILL_DIR>` be the folder containing this `SKILL.md`.

### Step 1 — Generate V2 Project & Analyze Song at 60fps (One Command)
```bash
node "<SKILL_DIR>/scripts/code_lyric_mv_v2.mjs" new <slug> \
  --audio "<path/to/song.mp3>" \
  --dir "<output_parent_dir>" \
  --title "<Song Title>" \
  --artist "<Artist Name>" \
  --handle "@YourHandle" \
  --lang auto \
  --fps 60
```
Optional flags:
- `--start <sec> --end <sec>` — trim to a 20–35s chorus/hook for TikTok.
- `--lyrics "<path/to/lyrics.txt>"` — supply official lyrics (one phrase per line).
- `--fps 30` — optional faster render mode (default is silky `60` fps).
- `--no-separate` — skip optional vocal separation for faster analysis.

### Step 2 — Review & Polish `src/songData.ts`
1. Open `<output_parent_dir>/<slug>/src/songData.ts` and check every transcribed line & timing (especially for Thai, combine syllable fragments into natural poetic phrases with 100% accurate standard spelling).
2. Curate `pullbacks[]` on instrumental pauses (> 1.0s), `autoClose: '"'`, `inlineDiag`, `autocomplete` (with poetic right-aligned `meta` tags), italic `comment` lines (`// ...`), and `terminal.logs`.
3. If you edited `src/songData.ts`, re-sync the V2 silky typing SFX:
   ```bash
   node "<SKILL_DIR>/scripts/code_lyric_mv_v2.mjs" sfx "<output_parent_dir>/<slug>"
   ```

### Step 3 — Install Remotion & Visually Verify Key Frames
```bash
cd "<output_parent_dir>/<slug>"
npm install
npm run typecheck
node scripts/render-stills.mjs out/preview_ <f_typing,f_pullback,f_autocomplete,f_terminal> 0.75
```
Inspect the generated `out/preview_*.jpg` stills to verify shallow DOF focus, caret alignment, Thai tone stacking, and clean Pull-Back / Terminal framing.

### Step 4 — Render Final 9:16 60fps Video (1080×1920 @ 60fps)
```bash
npm run render
```
- Outputs ready-to-post 60fps MP4 (`h264`, `1080×1920`, `60fps`, `aac 48kHz stereo`) at `out/final_video.mp4`.
- Optionally extract a TikTok cover from your favorite highlight frame:
  ```bash
  ffmpeg -y -i out/final_video.mp4 -vf "select=eq(n\,<best_frame>)" -vframes 1 -q:v 2 out/cover.jpg
  ```
