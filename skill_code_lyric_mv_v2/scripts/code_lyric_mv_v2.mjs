#!/usr/bin/env node
/**
 * Code-Lyric 3D Music Video V2 (60fps Silky-Smooth Clean OLED IDE) — Portable Cross-Platform CLI
 * Drop any song (.mp3 / .wav / .m4a) -> Get a 60fps 9:16 3D IDE Kinetic Typography Video!
 *
 * Usage:
 *   node scripts/code_lyric_mv_v2.mjs new <slug> --audio "<song.mp3>" [--dir <outputDir>]
 *     [--title "Song Title"] [--artist "Artist"] [--handle "@handle"] [--lang auto|en|th|ja|ko]
 *     [--fps 60] [--lyrics "<lyrics.txt>"] [--start <sec>] [--end <sec>] [--no-separate]
 *   node scripts/code_lyric_mv_v2.mjs sfx <projectDir> [--level 1.0]
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, "..");
const TEMPLATE_REMOTION = path.join(SKILL_ROOT, "template", "remotion");
const TEMPLATE_PYTHON = path.join(SKILL_ROOT, "template", "python");
const BUNDLED_FONTS = path.join(SKILL_ROOT, "assets", "fonts");

function detectPython() {
  if (process.env.PYTHON_BIN) return { cmd: process.env.PYTHON_BIN, prefixArgs: [] };
  const candidates =
    process.platform === "win32"
      ? [
          { cmd: "py", prefixArgs: ["-3.12"] },
          { cmd: "py", prefixArgs: ["-3.11"] },
          { cmd: "py", prefixArgs: ["-3"] },
          { cmd: "python", prefixArgs: [] },
        ]
      : [
          { cmd: "python3", prefixArgs: [] },
          { cmd: "python", prefixArgs: [] },
        ];
  for (const c of candidates) {
    const res = spawnSync(c.cmd, [...c.prefixArgs, "-c", "import numpy, faster_whisper"], { stdio: "ignore" });
    if (res.status === 0) return c;
  }
  for (const c of candidates) {
    const res = spawnSync(c.cmd, [...c.prefixArgs, "--version"], { stdio: "ignore" });
    if (res.status === 0) return c;
  }
  throw new Error("Python 3.10–3.12 not found. Install Python and run: pip install -r requirements.txt");
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      if (eq !== -1) out[a.slice(2, eq)] = a.slice(eq + 1);
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith("--")) out[a.slice(2)] = argv[++i];
      else out[a.slice(2)] = true;
    } else {
      out._.push(a);
    }
  }
  return out;
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

const [cmd, ...rest] = process.argv.slice(2);
if (!cmd || cmd === "help" || cmd === "--help") {
  console.log(`code-lyric-mv-v2 CLI (60fps Silky-Smooth Clean OLED Edition)
Usage:
  node scripts/code_lyric_mv_v2.mjs new <slug> --audio "<song.mp3>" [--dir <outputDir>]
    [--title "Song Title"] [--artist "Artist"] [--handle "@Fukuiz"] [--lang auto|en|th|ja|ko]
    [--fps 60] [--lyrics "<lyrics.txt>"] [--start <sec>] [--end <sec>] [--no-separate]
  node scripts/code_lyric_mv_v2.mjs sfx <projectDir> [--level 1.0]
    (Re-synthesize public/typing_sfx.wav after editing src/songData.ts)`);
  process.exit(0);
}

if (cmd === "sfx") {
  const py = detectPython();
  const sfxArgs = parseArgs(rest);
  const targetDir = path.resolve(String(sfxArgs._[0] || "."));
  const sfxPy = path.join(TEMPLATE_PYTHON, "generate_typing_sfx_v2.py");
  const pyArgs = [
    ...py.prefixArgs,
    sfxPy,
    "--ts", path.join(targetDir, "src", "songData.ts"),
    "--out", path.join(targetDir, "public", "typing_sfx.wav"),
    "--song", path.join(targetDir, "public", "song.mp3"),
  ];
  if (sfxArgs.level !== undefined) pyArgs.push("--level", String(sfxArgs.level));
  execFileSync(py.cmd, pyArgs, { stdio: "inherit" });
  process.exit(0);
}

if (cmd !== "new") {
  console.error(`Unknown command: ${cmd}. Use "new" or "sfx".`);
  process.exit(1);
}

const args = parseArgs(rest);
const slug = String(args._[0] || "code-lyric-mv-v2")
  .toLowerCase()
  .replace(/[^a-z0-9-]+/g, "-")
  .replace(/^-|-$/g, "");
const outParent = path.resolve(String(args.dir || "output"));
const projectDir = path.join(outParent, slug);

if (fs.existsSync(projectDir)) {
  console.error(`Target directory already exists: ${projectDir}`);
  process.exit(1);
}

copyDir(TEMPLATE_REMOTION, projectDir);
copyDir(TEMPLATE_PYTHON, path.join(projectDir, "python"));

// Copy bundled Kanit OFL fonts for crisp Thai + English code rendering
const fontsDst = path.join(projectDir, "public", "fonts");
fs.mkdirSync(fontsDst, { recursive: true });
fs.mkdirSync(path.join(projectDir, "out"), { recursive: true });
if (fs.existsSync(BUNDLED_FONTS)) {
  for (const f of fs.readdirSync(BUNDLED_FONTS)) {
    if (f.endsWith(".ttf") || f.endsWith(".otf") || f.endsWith(".woff2")) {
      fs.copyFileSync(path.join(BUNDLED_FONTS, f), path.join(fontsDst, f));
    }
  }
}

const pkgPath = path.join(projectDir, "package.json");
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
pkg.name = slug;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");

console.log(`✓ Scaffolded Code-Lyric 3D MV V2 project -> ${projectDir}`);

if (args.audio) {
  const py = detectPython();
  const audioPath = path.resolve(String(args.audio));
  const outMp3 = path.join(projectDir, "public", "song.mp3");
  const outTs = path.join(projectDir, "src", "songData.ts");
  const pyScript = path.join(projectDir, "python", "analyze_song_v2.py");

  const pyArgs = [
    ...py.prefixArgs,
    pyScript,
    "--audio", audioPath,
    "--out-mp3", outMp3,
    "--out-ts", outTs,
    "--title", String(args.title || path.basename(audioPath, path.extname(audioPath))),
    "--artist", String(args.artist || "STUDIO"),
    "--handle", String(args.handle || "@Fukuiz"),
    "--lang", String(args.lang || "auto"),
    "--fps", String(args.fps || "60"),
  ];
  if (args.lyrics) pyArgs.push("--lyrics", path.resolve(String(args.lyrics)));
  if (args.start !== undefined) pyArgs.push("--start", String(args.start));
  if (args.end !== undefined) pyArgs.push("--end", String(args.end));
  if (args["no-separate"]) pyArgs.push("--no-separate");

  console.log(`Running V2 60fps song analyzer via ${py.cmd} ${py.prefixArgs.join(" ")}...`);
  execFileSync(py.cmd, pyArgs, { stdio: "inherit" });
}

console.log(`\nNext steps:`);
console.log(`  1. cd "${projectDir}" && npm install`);
console.log(`  2. Review src/songData.ts (re-sync SFX if edited: node scripts/code_lyric_mv_v2.mjs sfx "${projectDir}")`);
console.log(`  3. npm run typecheck && npm run preview`);
console.log(`  4. npm run render   (outputs 1080x1920 60fps MP4 to out/final_video.mp4)`);
