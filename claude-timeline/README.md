# Claude, 2023 to 2026

A 33-second fan-made film, drawn entirely in code at 60 fps and cut to a 90 BPM song.
Model names land over pages of papers that studied or trained them, then launches, then four things people did with Claude.
It is not an official video. Everything marked "ภาพจำลอง" is a new drawing of an event, not footage of it.

    SONG=song.m4a ./render.sh film.mp4                          # 1080 x 1080
    SONG=song.m4a DRAFT=1 ./render.sh draft.mp4 1080 1080 2

The song is not included. The cuts expect bars of 2.667 s, a drop at 18.667 s and a last note at 32.0 s; the shot list is in `film/film.py`.

Needs ispc, g++, ffmpeg, node/npm (fonts) and `pip install skia-python uharfbuzz pymupdf opencv-python-headless fonttools pillow`.
Build data goes to `build/`, or to `$CT_BUILD`. The jigsaw picture is `picture.rgb` from `../sandfilm/tools/assets.py`; copy it into the build folder.

| File | What it makes |
|---|---|
| `film/core.py` | time, easing, Thai text shaping, paper pages, motion blur, points of light |
| `film/papers.py` | 0-13.3 s: Claude to Claude 3.7, computer use, Claude Code |
| `film/launch.py` | 13.3-19.3 s: Opus 4 to 4.8, the ad, Claude 5, 5.5 to 5.6 |
| `film/work.py` | 19.3-33.2 s: jigsaw, Mars, compiler, bridge, ending |
| `world/` | ISPC ray marcher for Mars and the Golden Gate |

## Sources

Release dates: the announcement pages on anthropic.com/news.

| On screen | Source |
|---|---|
| Constitutional AI (2022) | arXiv 2212.08073 |
| Sycophancy in Language Models (2023), tests Claude 2 | arXiv 2310.13548 |
| Alignment Faking (2024), tests Claude 3 Opus | arXiv 2412.14093 |
| Reasoning Models Don't Always Say What They Think (2025), tests Claude 3.7 Sonnet | arXiv 2505.05410 |
| Computer use, October 2024 | anthropic.com/news/3-5-models-and-computer-use |
| "Ads are coming to AI. But not to Claude." | anthropic.com/news/claude-is-a-space-to-think, axios.com/2026/02/04/anthropic-ads-openai-super-bowl |
| Jigsaw, five of five in 13-17 minutes; the bridge made in Blender | anthropic.com/news/claude-opus-5-6 |
| Mars route, 8 and 10 December 2025, about 400 m | anthropic.com/features/claude-on-mars |
| C compiler, 16 agents, 100,000 lines, builds Linux 6.9 | anthropic.com/engineering/building-c-compiler |

Typefaces: Inter, Source Serif 4, JetBrains Mono and Anuphan (SIL OFL). The Claude mark's outline is from Simple Icons; the name and mark belong to Anthropic.
