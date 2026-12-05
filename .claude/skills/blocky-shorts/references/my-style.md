# My style (the user's own rules)

Claude reads this file before every video. Anything written here beats the defaults in SKILL.md.
Lines that start with "(example)" are only examples: ignore them, and replace them with real rules.
Add a line every time you fix something you never want to fix again. Ask Claude: "save this to my style".

## Look
- (example) Always use close camera angles for the main character.
- (example) Perfect lighting: faces bright, no muddy night shots.

## Characters
- (example) My main character: kid preset, red cap, green striped shirt. Same look in every video.

## Captions
- (example) Highlight color #ffdc1f, captions a little bigger (size 56).

## Story
- (example) My endings always cut back to the first character with a deadpan face.

## Fixes I don't want to repeat
- (example) Check that every character has both hands before rendering.

- Main character: Captain Story (renamed from Vyrse Zcript on 2026-12-05; never use the old name). Purple hoodie printed CAPTAIN / STORY (shirtDesign hoodname:CAPTAIN|STORY), black beanie, white headphones, shades. Lighting: faceFill 6, sunScale 0.8, contrast 1.0.

- Sky: use the painted golden-hour skybox (assets/vyrse-skybox.jpg) on every video. Put it in story.json style as skyData (base64 data URI), skyHorizon 0.2, skySpan 2.4. Engine supports style.skyData. Do not render until the user says to generate.

- Engine: cast entry 'scale' (e.g. 0.6) shrinks a character; camera framing adapts. Silent Town: people at 0.6, monsters at 1.0.

- Silent Town: people scale 0.38 (about door height); monsters 1.0. Engine fix: cast 'scale' now persists (poses.js baseScale).

- Street set now has 8 different house styles (cottage, shop, victorian, townhouse, modern, tower, bungalow, aframe). Roof heights changed: re-place rooftop monsters.

- Bodies: women use the woman body (automatic from hair), men and boys use the Robloxian 2.0 body (style.maleBody = robloxian).

- Bodies: women = woman body (automatic from hair), men/boys = style.maleBody "mix" (mostly Robloxian 2.0, some blocky). People scale 0.40 (just under door height). Houses: different colors, cars: different styles, colors, sizes.

## Learned on "Bye Town" (Dec 2026)
- Default length for this channel: about 1:50. Use top-level `"speed": 0.76` and a per-shot `"hold": 0.3` to reach it with ~45 shots; add story beats rather than slowing further.
- Street set: people at scale 0.4. Never put walkers/extras in the street (they are full size); place named cast instead.
- Anyone who launches/flies away: point the camera at a FIXED point (`"on": [x, headY, z]`), not at the flyer, or the camera follows them into the sky. In the street, a fixed point with `shot: "medium"` and `look: [0,0.7,0]` frames scale-0.4 people well.
- Night interiors render muddy: use `mood: "sunset"` for evening scenes.
- Close-ups of grandma-sized characters crop the head: use `medium`.
- Music: shorts/music.mp3 (roblox-story-bg, free to use) on EVERY clip.
- Delivery: compress to ~14 MB (libx264 crf 27, aac 128k 48 kHz, +faststart) and add it to the "Blocky Shorts Studio" gallery artifact (see shorts/AUTOPILOT.md).
- Creative Claw voice: "Captain Story" is spoken as written. Pad 0.12 s into each pause to keep ~1:50, then align with ElevenLabs word timings (split hyphenated words like "Bye-bye" into two).

## Variety (user request, 2026-12-05)
- Don't repeat the same skeleton every clip (business → mayor bans it → grandma). Mix in other shapes: costume montages, chaos chains, role swaps, a twist where the rule hits someone unexpected.
- Change costumes: hats (`police` `chef` `crown` `cowboy` `bunny` `party` `top` `hard`), shirtDesigns (`police` `chef` `suit` `coat` `overalls`), `cape`, a grandma outfit on Captain with his yellow skin + shades so he still reads as Captain, Captain's hoodie+beanie on someone else.
- Use more places: farm, clinic, office, bedroom, studio with a colored backdrop for "TV"/"space"/"stage", night and sunset moods.

## Gallery (user request, 2026-12-05)
- Keep every clip in the Blocky Shorts Studio gallery. Never remove old clips from clips.json or the artifact.
- The gallery artifact holds at most 256 MiB in total, so encode gallery copies with `-preset medium -crf 31 -b:a 96k` (about 7.5 MB per clip). When it nears the limit, start a second gallery page and tell the user; do not delete clips.
