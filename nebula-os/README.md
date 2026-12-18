# Nebula OS

An original operating system that runs in the browser: one file, `index.html`, with no build step. Open it in any modern browser.

## Ideas that make it its own
- **Core**: the glowing orb at the bottom. Tap it to fan out every app as a ring of planets.
- **Pods**: apps open in pods. You drag a pod by the vertical **spine** on its left, which holds close, fold and expand. Double-tap the spine to expand the pod.
- **Moons**: each running app circles the Core as a moon. Tap a moon to fold its pod or bring it back.
- **Signal** (Ctrl/Cmd + K): search for any app or action.
- **Rest**: a dimmed clock screen.

## Apps
| App | What it does |
|---|---|
| Shell | Command line over a virtual file system: `ls cd pwd cat echo > >> mkdir touch rm mv tree open apps accent history`, with Tab completion and ↑/↓ history |
| Files | Browse, preview, create, rename and delete files and folders |
| Notes | Notes that save as you type, in `/home/notes` |
| Calc | Calculator with `^`, brackets and keyboard input. It parses expressions itself and never uses `eval` |
| Stardust | Paint with brush, glow, star stamps and eraser. Has undo and saves PNGs to `/home/pictures` |
| Chrono | Clock with day progress, a stopwatch with laps, and a timer with presets and a chime |
| Tune | Accent colour, star density, motion, your name, and a reset |
| Nova | Offline helper that follows simple rules: opens apps, does maths, saves notes |
| Orbit | Original lane-switching orbit game: catch sparks and dodge rocks |
| Pulse | Shows uptime, storage use and open pods |

Files and settings are kept in `localStorage`, under keys that start with `nebula.`.
