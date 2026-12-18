---
name: blocky-shorts
description: Makes vertical 9:16 3D comedy shorts with blocky toy-like characters, the "In this town, when you hiccup… you float" Roblox-style storytime format from YouTube Shorts, TikTok and Reels. Built to work from a phone on the free Claude plan (also works on paid plans, desktop and Claude Code). Takes the user from a one-line idea to a finished MP4. Claude writes the script, plans every shot, shows test pictures, renders with code (Three.js in headless Chrome + ffmpeg), adds captions, sound effects, optional voice-over and music. Use it whenever someone wants an animated short or storytime video from an idea, a Roblox-style or blocky-character animation, or attaches the Blocky Shorts zip, even if they don't name the skill.
---

# Blocky Shorts (phone + free plan edition)

Turns an idea into a finished vertical comedy short: an absurd rule, a character exploiting it, chaos, and a deadpan button line. Blocky characters, fast cuts on every phrase, constant camera motion, bold word-by-word captions, pop-in graphics and punchy sound effects.

Everything is code: a data-driven 3D engine (`engine/`) renders a `story.json` storyboard frame by frame, and Python scripts handle timing, sound and the final encode. The same `story.json` always produces the same video, so every piece of feedback becomes a precise edit followed by a re-render.

```
idea ─► script + choices ─► story.json ─► test pictures ─► render ─► finish ─► final.mp4
         (message 1)                       (message 2)       (message 3, one go)
```

Most users are on a **phone, on the free plan**. Every message they send costs part of a limited budget, and the cloud workspace can reset while they wait for the limit to come back. This file is written around that. Follow it even on paid plans: it is also the fastest way.

## Ground rules
- **Show the script before you build, and test pictures before you render.** Rewriting text is cheap; re-rendering is slow.
- **Look at your own output.** Open the preview sheet with the Read tool and check it against the list in "Test pictures". Don't report success on a video you haven't looked at.
- **Ask, but ask in bundles.** If the user wants to be asked before decisions, put every question into the same message as the script, each with your suggested default. Never spend a whole message on one question.
- **Original content.** Copy a reference video's format, never its script, characters or jokes. No real brands, logos or real people.
- **Read `references/my-style.md` every time** if it has content. It holds the user's own rules and beats anything here.

## Saving the free-plan budget (do all of these)
1. **Aim for 3 messages to a finished video:** (1) script + choices, (2) test pictures + save file, (3) final video. Fix rounds come after.
2. **Read only what you need:** this file, `references/story-formula.md`, `references/quick.md`, `examples/clap-town/story.json` and `references/my-style.md`. Open `library.md`, `audio.md`, `storyboard.md` or engine source only when a specific need comes up.
3. **Keep tool output short.** Don't print story.json or other big files back; pipe long commands through `tail -5`. Scripts here already print compact summaries.
4. **Look at images sparingly:** one preview sheet per round, one final check sheet.
5. **Chain the work inside one reply.** Once the user approves the test pictures, render (repeat the command until it prints DONE), finish and deliver, all in the same reply. Don't stop to report progress.
6. **On "continue", run `bs.py status` first** instead of redoing earlier steps.

## Setup (once per conversation)
The skill arrives in one of two ways:
- **Attached zip** (most phone users): unzip the attached file into a writable folder, then work from it:
  `mkdir -p ~/bsk && cd ~/bsk && unzip -oq "<path to the uploaded zip>"`. The skill folder is then `~/bsk/blocky-shorts`.
- **Installed skill** (read-only folder): copy it once: `cp -r <skill folder> ~/bsk/blocky-shorts`.

Then, from the skill folder (`SKILL` below), with `PROJ=~/blocky/<slug>`:
```bash
bash scripts/setup.sh | tail -8      # node, ffmpeg, numpy, Chrome; installs what it can
python3 scripts/bs.py init $PROJ
```
If setup reports something missing that it couldn't install, tell the user in one line what to change (usually: Settings → Capabilities → turn on code execution and file creation, and allow internet access for package managers, then start a new chat).

## Workflow

### 1. Message 1 — script + choices
Read `references/story-formula.md`. Pick a strong rule (physical, triggered by an everyday action, exploitable, contagious). Write the narration as caption chunks of 1–3 words with `*highlights*`, grouped into shots, with a one-line visual note per shot. **Phone default: 15–20 seconds, one rule, one twist** (the user can ask for longer).

In the same message, list the choices you made so the user can change any of them in one reply. Keep it to about five short lines:
- length · main character look · settings/moods · voice-over or captions only · music (they attach a licensed MP3) or sound effects only

End with: "Reply OK to go, or tell me what to change." If the user already said "just go", skip the choices and say which defaults you took.

### 2. Script → story.json
Read `references/quick.md` and copy patterns from `examples/clap-town/story.json`. Write `$PROJ/story.json` (`"fps": 30`, 720×1280). Style DNA:
- **Cut every 0.5–1.5 s**, on the words: 1–3 lines per shot.
- **Every shot moves.** Default slow `push`; mix in `crane-up`, `track`, `orbit`, a `whip` between subjects, a `crash` zoom at the end.
- **Close angles do the work.** Mostly `medium` and `close`; `full`/`wide`/`establishing` only for the opening, chaos and payoff. Low angle for authority, high angle for crowds.
- **Punch-in** (`punch`) and/or `shake` on every punchline word; a `mood` flip when the rule fires.
- **Pop-in graphics** for results: `sign`, `stamp`, `bulb`, `icon`, `title`.
- **A different set per rule-of-three beat.**
- The ending is a callback: a `crash` into a deadpan face, plus a `glint`.

Timing: captions-only → `python3 scripts/bs.py estimate $PROJ`. Voice-over → see "Voice-over and music". Then `node scripts/render.mjs check $PROJ | tail -15` and fix every warning.

### 3. Message 2 — test pictures + save file
```bash
node scripts/render.mjs preview $PROJ          # build/preview/sheet.jpg: 3 frames per shot, seconds
```
Open the sheet and check every shot **before** the user sees it. Fix what you find, re-preview, then check again:
- **Lighting:** faces clearly lit, nothing muddy. Night shots: closer framing, lamps in frame, `style.brightness` about 1.1 if dark.
- **Shadows:** characters stand on the ground with a contact shadow; nobody floats unless the story says so.
- **Hands and arms:** every visible character has both arms and hands. A missing hand usually means it is inside a prop, the podium, another actor, or a `pose`: change the angle, the spot, or drop the `hold`.
- **Framing:** faces not cut off at the top, not hidden; caption (72.5% height) not over a face; 2–3 people side by side use `full`.
- **Variety:** shot sizes change (wide → medium → close), every shot has a move.
- **Nothing pokes through anything**; signs and stamps don't cover faces.

Then send the sheet image and a save file in the same message:
```bash
python3 scripts/bs.py save $PROJ               # -> /mnt/user-data/outputs/<slug>-save.zip (small)
```
Share both files with the user (use the file-sharing tool). Ask: "Look at the test pictures. Tell me what to fix (shot number + what you want), or reply OK to render." Tell them to keep the save file: if the workspace resets, they attach it and say "continue".

### 4. Message 3 — render, finish, deliver (one reply)
```bash
node scripts/render.mjs frames $PROJ --budget 240   # repeat the same command until it prints DONE
python3 scripts/bs.py finish $PROJ                  # check + sound mix + encode + verify + copy to outputs
```
- Rendering is resumable and uses one Chrome per CPU core automatically. It is capped at 30 fps; 60 fps doubles render time for no visible gain on Shorts.
- Keep calling `frames` back to back in the same reply. Only if you must end the reply before DONE: run `bs.py save $PROJ`, share the updated save file, and tell the user to say "continue".
- `finish` writes `build/check/final_sheet.jpg`: open it once to confirm the video looks right, then share the MP4 (already copied to `/mnt/user-data/outputs/`).

In the reply: one line on what was made, then the 2–3 most useful things they could ask to change next.

### 5. Fix rounds
Map feedback to edits with the table in `references/qa-and-iteration.md`. Batch all of the user's notes into one round. Visual changes: re-preview first and only show the sheet if the change was big; otherwise go straight to the re-render. Re-render only what changed: if timing didn't change, delete just the affected frames (by time × 30) and run `frames` again; if lines or timing changed, `frames` clears the old frames by itself.

## After a limit reset or "continue"
```bash
python3 scripts/bs.py status $PROJ     # what exists and the exact next command
```
- **Project still there:** carry on from the next step `status` names.
- **Workspace was reset** (no skill folder or no project): redo Setup, then restore the save file the user attaches: `python3 scripts/bs.py load <save.zip> $PROJ`. Rendered frames come back too, so the render resumes where it stopped.
- **Reset and no save file:** say so plainly, rebuild `story.json` from the approved script in the chat, re-preview briefly and render.

## Voice-over and music (optional)
Captions-only is the phone default and works well. For a voice:
- `python3 scripts/bs.py script $PROJ` → give the user the text from `build/vo_script.txt` and short ElevenLabs steps (works in the phone browser: Text to Speech, a warm deadpan storyteller voice, speed about 1.1, download MP3, attach it here). Details: `references/audio.md`.
- Save the MP3 as `$PROJ/audio/vo.mp3` → `python3 scripts/bs.py align $PROJ`. The voice must say the lines exactly; if a word differs, edit the line and align again.
- Music: the user attaches a licensed MP3 → `$PROJ/audio/music.mp3`. `finish` loops it, ducks it under the voice and fades it out.
- The ElevenLabs API path (`scripts/elevenlabs.py`) usually can't reach the internet on the free plan; use the upload path.

## Improving the skill (the user's own version)
This skill is meant to be changed. When the user gives feedback that should apply to every future video ("always use close angles", "my channel's caption color", "a beach set"):
- Rules and taste → add them to `references/my-style.md` (create sections as needed).
- New sets, props, actions, expressions, overlays → extend the engine (`references/library.md` §9), check and preview.
- When they ask for the updated skill: `cd ~/bsk && rm -f blocky-shorts.zip && zip -qr blocky-shorts.zip blocky-shorts -x '*/__pycache__/*'`, copy it to `/mnt/user-data/outputs/` and share it. They download it and use the new zip from then on.

## Commands
- `node scripts/render.mjs check|preview|frames|eval $PROJ …`: the 3D side (needs Chrome)
- `python3 scripts/bs.py init|script|estimate|align|mix|encode|finish|status|save|load …`: timing, audio, encoding, save files
- `python3 scripts/elevenlabs.py …`: optional ElevenLabs API helper
- Claude Code / a computer with a GPU: add `--gpu` to `frames` for several times faster renders.

## Files
- `engine/`: renderer (`js/engine.js` timeline + camera + compositor; `characters.js`, `faces.js`, `poses.js`, `sets.js`, `props.js`, `overlays.js`); vendored three.js; fonts (OFL)
- `scripts/`: `render.mjs`, `bs.py`, `elevenlabs.py`, `sfx_synth.py`, `setup.sh`
- `assets/sfx/`: 27 original synthesized sound effects
- `references/`: `quick.md` (start here), `story-formula.md`, `my-style.md` (the user's rules), `qa-and-iteration.md`, `storyboard.md`, `library.md`, `audio.md`
- `examples/clap-town/`: complete working story


## Body types
Characters can use `classic`, `robloxian` (Robloxian 2.0) or `woman` bodies. See references/library.md, section Body types. The user wants women on the woman body and men/boys on the Robloxian 2.0 body (`"maleBody": "robloxian"` in style).
