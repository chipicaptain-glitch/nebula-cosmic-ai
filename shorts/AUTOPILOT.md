# Blocky Shorts autopilot

A scheduled session follows this file to make ONE new clip on its own and add it to the
"Blocky Shorts Studio" gallery. The owner approved this: invent the idea yourself, never ask
questions, never stop for approval, never send files in chat.

- Gallery artifact slug: `8b9b640d-aca9-4c51-9c81-5fd8d0b2c78a` (https://claude.ai/artifact/JEstrkjno7EYzRDJq9ch8V)
- Git branch: `claude/eager-galileo-2ppg9b` (commit and push there only)
- Skill: `.claude/skills/blocky-shorts/` (read its `SKILL.md`; `references/my-style.md` wins over everything)
- Background music for EVERY clip: `shorts/music.mp3`
- Ideas already used: `shorts/ideas.md` (never repeat a rule from it)

## Steps
1. `git fetch origin claude/eager-galileo-2ppg9b && git checkout claude/eager-galileo-2ppg9b && git pull --ff-only`.
2. Setup: `mkdir -p ~/bsk && cp -r .claude/skills/blocky-shorts ~/bsk/ && cd ~/bsk/blocky-shorts && bash scripts/setup.sh | tail -8`.
3. Read: SKILL.md, references/story-formula.md, references/quick.md, references/my-style.md, and
   `shorts/examples/bye_town_make_story.py` (a complete, proven ~1:50 story generator: copy its patterns).
4. Invent a NEW absurd town rule ("In this town, when you X... Y") not listed in shorts/ideas.md.
   Main character: Captain Story (look in my-style.md). Full 9-beat formula, about 45 shots, about 1:50.
   Original content only: no real brands, people or existing shows.
5. Pick a slug (lowercase-hyphens). Write `shorts/clips/<slug>/make_story.py` modelled on the example,
   run it to `~/blocky/<slug>/story.json` (after `python3 scripts/bs.py init ~/blocky/<slug>`),
   `bs.py estimate` (aim 108–120 s), `render.mjs check` (fix all warnings).
6. `render.mjs preview`, split the sheet into pages with ffmpeg crop (rows are 427 px, 2 shots per row),
   look at every page, fix framing problems listed in SKILL.md "Test pictures", re-preview. At most 3 rounds.
7. Voice-over (optional): only if Creative Claw tools are available AND the account has at least 24 credits.
   Follow the creativeclaw voiceover workflow (ElevenLabs v4, voice "Mark" UgBBYS2sOqTuMpoF3BR0, stability 0.5).
   Download the result URL with curl. If the download is refused (network) or anything fails, skip the voice:
   captions + music + sound effects is the approved fallback. With a voice, follow my-style.md (padding + alignment).
8. `cp shorts/music.mp3 ~/blocky/<slug>/audio/music.mp3`, then `render.mjs frames ... --budget 560`
   (repeat until DONE), then `bs.py finish`. Open build/check/final_sheet.jpg once.
9. Compress for the gallery:
   `ffmpeg -y -i ~/blocky/<slug>/out/*.mp4 -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -c:a aac -b:a 128k -ar 48000 -movflags +faststart shorts/site/<slug>.mp4`
   and a poster: `ffmpeg -y -ss 20 -i shorts/site/<slug>.mp4 -frames:v 1 -vf scale=360:-1 shorts/site/<slug>.jpg`.
10. Add an entry at the top of `shorts/site/clips.json`:
    `{"id","title","logline" (one Thai sentence),"date" (YYYY-MM-DD, Asia/Bangkok),"time" (HH:MM),"length" (m:ss),"voice" (bool),"file","poster","download" ("<Title>.mp4")}`.
    Keep the newest 12 entries; note the files of dropped entries.
11. Publish: `get_artifact` on the gallery slug for its version, then `publish_files` with slug, base_version,
    files `<slug>.mp4`, `<slug>.jpg`, `clips.json` (paths under shorts/site/), and `remove` for dropped files.
    Do not touch index.html. If refused with a conflict, re-read and retry once.
    **No artifact tools in this session** (no `publish_files`/`get_artifact`): skip publishing and instead
    `git add -f shorts/site/<slug>.mp4 shorts/site/<slug>.jpg` in step 12 and add `<slug>` to `shorts/pending-publish.txt`,
    so the next session that has the artifact tools publishes it (and removes the line).
    Any session that has the artifact tools first publishes every slug listed in shorts/pending-publish.txt.
12. Append `- YYYY-MM-DD <slug>: <rule in one line>` to `shorts/ideas.md`. Commit make_story.py, clips.json and
    ideas.md (videos are git-ignored) and push to the branch (retry network errors up to 4 times).
13. End with a two-line summary: the clip title and whether it has a voice-over.
