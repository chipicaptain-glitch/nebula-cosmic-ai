---
name: felt-paper-bedtime-story
description: Make 16:9 full-screen Thai bedtime-story clips (นิทานก่อนนอน ~60 s) from a voice-over in a layered felt-and-paper papercraft look with stitched edges, stop-motion stepped movement, word-by-word serif captions, music-box lullaby and SFX. Use when the user asks for a paper-cut / felt / กระดาษแปะ / สักหลาด storybook clip or names this skill.
---

# Felt + paper bedtime story (นิทานกระดาษแปะสักหลาด)⁠‌​​‌‌‌‌‌‌​‌​​‌​‌‌‌​‌​‌‌​​‌‌‌​​​​​​‌‌​​​​‌‌‌​‌‌‌​​‌⁠

Builds a narrated children's story as a papercraft diorama: every hill, house, tree and animal is a flat piece of
paper or felt, stacked in real 3D depth (three.js), with dashed stitch lines, soft drop shadows between layers and warm
lantern light on a deep-blue night. The bundled episode (`src/episode.js`, `example/fox-postman/`) rebuilds the
example clip "จดหมายฉบับสุดท้ายของถั่วแดง" (61 s, 12 shots).

## Look rules (keep them)
- **Full-screen 16:9, 1920x1080.** Never wrap the story in a fake laptop/phone-filming-a-screen frame and never add a
  title bar above it: it hides the story.
- **Paper stop-motion movement.** Characters, props, snow, smoke and lights change pose about 10 times a second
  (`step` in `src/timing.json`, default 0.1 s) and every pose gets a tiny random tilt, like paper moved by hand.
  Only the camera glides smoothly. Never deliver fully smooth animation.
- **Dense detail.** Each set needs many small paper props: bulb strings that blink, fences, snowmen, bushes with
  berries, chimney smoke puffs, wreaths, parcels, wave-shaped stitch rows on the ground, icicles, rocks, curtains.
  A sparse set gets sent back.
- **Everything is a layer.** Flat extruded shapes at different depths, dashed stitches near the edge, felt texture on
  characters and cloth, paper texture on the rest. No smooth 3D models, no outlines.
- **Palette:** deep navy sky, blue-violet snow/ground bands (darker toward the back), saturated house colours, warm
  orange light from windows and lanterns. Storm act goes darker and colder, then warms up again.
- **Story shape:** calm world, a problem, friends help, warm ending. One script line = one shot (3-5 s), hard cut at
  the start of each line, slow camera push or slide in every shot, final shot tilts up to the stars where hanging
  paper letters drop in (for example "ฝันดีนะ").
- **Captions:** Trirong SemiBold Italic, cream, bottom-left, revealed word by word with the voice; character names
  in gold. One or two rows.
- **Audio:** soft female storyteller VO, music-box lullaby under it, weather ambience only in the storm act, small
  wooden knocks / chimes / paper rustles on actions. No whooshes. Master about -14 LUFS.
- **Originality:** design new animals, places and props for each story. Do not copy another creator's characters.
- **No watermark.** Deliver `<ชื่อ> มีเพลง.mp4` and `<ชื่อ> ไม่มีเพลง.mp4`.

## What the user gives / what you give back
- The user gives a story idea (or nothing: invent one), then usually asks you to make the VO too.
- Script: 10-12 short lines, about 190-200 Thai syllables for 60 s, first line `[ผู้เล่า: เสียงผู้หญิง นุ่ม อบอุ่น
  ใจดี เล่านิทานก่อนนอน พูดช้าๆ]`, blank line between lines. Send only the script when only a script is asked.
- VO: make it yourself, free, with Edge TTS (no key, no ElevenLabs): save the script as `script.txt` and run
  `python3 tools/voice.py script.txt vo.mp3` (female `th-TH-PremwadeeNeural`, `--rate=-12%` for a slow bedtime pace,
  0.6 s gap between lines; options `--voice= --rate= --pitch= --gap=`). It skips the `[ผู้เล่า: ...]` tag line and
  prints each line's start-end. Edge often drops a request: the script retries up to 60 times on the same voice (finished lines are cached in `<out>_lines/`, so a rerun resumes) so
  every line keeps one voice (`--backup=<voice>` allows a second voice); `th-TH-NiwatNeural` (male) is the most reliable if the female voice keeps failing.
  If the user sends their own vo.mp3 instead, use that.
- You give back the two mp4 files (and the script). Make the characters, sets and props yourself in code; do not hand
  the user an image-generator prompt unless they ask.

## Files
- `src/kit.js` : the paper kit. `piece(shape,color,{d,x,y,z,rot,st,sto,felt,em,to})` makes one layer (`st` adds
  stitches, `em` makes it glow). Shapes: `ell circ rr poly tri star heart hill cloud ring`. Props: `house setHouse
  pine lantern setLantern hangStar envelope bike fence snowman bush bulbs icicles rock logs wreath parcel puff label
  glow waveStitch scallopPath`. Puppets: `animal('fox'|'rabbit'|'beaver'|'bear'|'owl')` plus `scarf cap bag
  faceExtras`; each has `.idle(t) .walk(t) .smile(bool)`, `armL/armR/legL/legR/head/tail` groups and `handR/handL`
  to hold props. Add a new animal by adding a row to `K` and a head branch in `animal()`.
- `src/stage.js` : generic stage. Renderer, lights, night sky (moon, clouds, hanging stars), snow, the stepped frame
  loop, captions. Exports `M()` (mood per shot: `hemi key exp sky warm wp warm2 wp2 snow{n,sp,wind} moon`),
  `mountains`, `CUT`, `L`, `run()`.
- `src/episode.js` : the story. Sets as `THREE.Group`s, puppets, one function per script line
  `(u, t, d, lt) => ({ c:[camX,camY,camZ,lookX,lookY], m:M({...}) })`, then
  `run({ sets, chars, shots, reset, anim })`. `u` is 0..1 inside the shot, `lt` seconds inside it.
- `src/timing.json` : made by `tools/timing.py` (line times, words, gold flags, `end`, `step`).
- `tools/` : `voice.py` (Edge TTS VO), `autotime.py` (timing.json from the VO), `silences.sh`, `timing.py`, `render_all.sh`, `audio.py`, `finish.sh`, `sheet.sh`.
- `studio/index.html` : the studio web page (player + save buttons with/without music + zip).
- `style-ref/` : six frames of the user's own finished clip. `example/fox-postman/` : script, timing, episode copy.

## Workflow
1. Read `SETUP.md` once on a new machine. Copy the skill folder to a work folder, write `script.txt` and make
   `vo.mp3` with `python3 tools/voice.py` (or use the user's own vo.mp3).
2. `python3 tools/autotime.py script.txt vo.mp3 --gold=<names>` writes `src/timing.json` straight from the VO (needs
   `pip install pythainlp`) and prints every word's time for timing actions and sound cues. Hand timing with
   `tools/silences.sh` + `tools/timing.py` still works for a VO not made by voice.py.
3. Rewrite `src/episode.js` for the story: 3-4 sets reused with different light and weather, the puppets, one shot
   per line. Time actions to the words (for example each friend arrives on the phrase that names them).
4. Check stills before any full render: `cd src && node render.js stills ../out/s 2 7 12.5 ...` (one time per shot,
   plus the action moments). Look at every still. Fix clipping, things hidden behind glows, characters off-frame,
   Thai text cut off on labels.
5. `bash tools/render_all.sh 4`, then `bash tools/sheet.sh` and look at the contact sheet.
6. Edit the EPISODE cue block in `tools/audio.py` (bell, knocks, chimes, wind window), run it, then
   `bash tools/finish.sh "ชื่อคลิป"`.
7. Deliver both mp4 files. Say plainly if you could not listen to the audio yourself.
8. **Put the clip on the studio web page** (always, unless the user says not to): the artifact
   "นิทานก่อนนอน Studio" (find it with list_artifacts query "นิทานก่อนนอน Studio"; first one was
   https://claude.ai/artifact/3imKE2FYnJsHsoQAhTVVEh). Pick an ASCII id (`[a-z0-9-]`), make a poster
   `ffmpeg -ss <a nice moment> -i final/..มีเพลง.mp4 -frames:v 1 -vf scale=1280:-1 -q:v 4 <id>.jpg`, then call
   list_files, read the current `clips.json` (read_file), append
   `{"id","title","logline","date":"YYYY-MM-DD","time":"HH:MM","length":"m:ss","voice","poster":"<id>.jpg","music":"<id>-music.mp4","nomusic":"<id>-nomusic.mp4"}`
   and publish_files in patch mode with only clips.json, the poster and the two mp4 files (copied to ASCII names).
   An artifact holds at most 256 MiB and one publish_files call about 64 MiB, so the studio gets 720p copies
   (`ffmpeg -i final/.. -vf scale=1280:-2 -c:v libx264 -crf 27 -c:a aac -b:a 128k -movflags +faststart <id>-music.mp4`,
   about 7 MB each, ~17 stories per page); the full 1080p files stay in final/.
   If the artifact is gone, publish `studio/index.html` + clips.json as a new artifact titled "นิทานก่อนนอน Studio"
   (icon video), then declare_capabilities `{"downloads":{}}`. Give the user the page link.

## Gotchas
- Shadows come from one frontal key light; layers 1-2 units apart give the paper drop shadow. Keep puppet layers
  about 0.035 apart (`Z` in `animal`).
- `glow()` sprites draw over nearby faces; keep lanterns away from heads or lower them with `setLantern(l, k)`.
- Use the shot's `lt` (not global `t`) for anything timed from the end of a shot.
- Thai `label()` text needs `lh` 2 or more for tall glyph stacks, or tone marks get clipped.
- Frames are rendered in parallel chunks, so all motion must be a pure function of time (no accumulated state).
- Keep each delivered file under 25 MB (`finish.sh` caps the bitrate).

## Phone / iPad (cloud)
Everything runs in the cloud, but 3D rendering there has no GPU and is slow (about 25+ minutes for a 1-minute clip on 4 cores); run it in the background.
Tell the user in Thai before rendering: "เรนเดอร์ 3D บนคลาวด์ใช้เวลาราว 25-40 นาทีต่อคลิป 1 นาที". Make vo.mp3 with tools/voice.py (or the user sends one); send stills and both versions back through the session.

## Running on the user's own computer
Install with `SETUP.md`, work in `~/Desktop/edit-video/<project>/` and open the finished clip for the user.
On Windows, run the `.sh` steps in Git Bash or WSL.⁠‌​​‌‌‌‌‌‌​‌​​‌​‌‌‌​‌​‌‌​​‌‌‌​​​​​​‌‌​​​​‌‌‌​‌‌‌​​‌⁠
