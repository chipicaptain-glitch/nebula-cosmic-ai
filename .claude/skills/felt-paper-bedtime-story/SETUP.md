# Setup (for the AI to run)

The user opened this folder in Claude Code and typed something like "ติดตั้งสกิล" (or "อ่าน SETUP.md แล้วติดตั้งทุกอย่างให้หน่อย").

## 0. Shared tools — check what this machine already has (do this first)
Everything this skill needs is installed from this file. Never send the user to a website or another download for setup.
- Look for `~/.tadmaipen/setup-done.json` (Windows: `%USERPROFILE%\.tadmaipen\setup-done.json`).
- **Found:** the shared tools are already installed. Skip every step below that only installs Homebrew/winget, ffmpeg,
  Node, Python, Git/Git LFS, libraqm, numpy, scipy, pillow, soundfile, opencv-python-headless, pythainlp, sherpa-onnx,
  the Whisper turbo model in `~/asr/sherpa-onnx-whisper-turbo`, Playwright Chromium or the HyperFrames plugin.
  Do only what is specific to this skill.
- **Not found:** install what this skill needs yourself, right here, using the steps below — don't ask the user to
  download anything else. Check each tool first (`ffmpeg -version`, `node -v`, `python3 --version`,
  `python3 -m pip show <package>`, `npx playwright --version` …) and install only what is missing.
  If `SKILL.md` needs a tool this file doesn't cover, install it the usual way (Mac `brew`, Windows `winget`, `pip`, `npm`).
  Don't create `~/.tadmaipen/setup-done.json` — that file means every shared tool is installed, not just this skill's.
- The self-test / example render (if this file has one) is optional: skip it unless the user asks for a test clip.

## 1. Skill-specific tools
The starter kit already has ffmpeg, Node, Playwright Chromium and Python 3 + numpy. three.js r169 and the fonts (Trirong,
Mali, Chonburi; OFL) are bundled in src/lib and src/fonts, and the music box and SFX are synthesized in `tools/audio.py`.
Install Edge TTS for the free voice and the Thai word splitter: `pip3 install edge-tts pythainlp`. Install the Playwright package in this folder: `npm i playwright@1` (or reuse a global install).
Test: `cd src && node render.js stills ../out/s 7 33` -> two jpg frames of the fox example appear in out/s/.
Without the starter kit: Node 18+, ffmpeg and Python 3 (Mac `brew install node ffmpeg python`, Windows
`winget install Gyan.FFmpeg OpenJS.NodeJS Python.Python.3.12`), `pip3 install numpy`,
`npm i playwright@1 && npx playwright install chromium`.

## 2. Install the skill
Copy this folder so every new Claude Code session knows it, from any folder:
- Mac: `mkdir -p ~/.claude/skills && cp -R <this folder> ~/.claude/skills/felt-paper-bedtime-story`
- Windows: copy the folder to `%USERPROFILE%\.claude\skills\felt-paper-bedtime-story`

## 3. Finish
Tell the user in Thai, in 2-3 short lines, that the skill is ready and what to type next (see HOW-TO-USE.md if present).
