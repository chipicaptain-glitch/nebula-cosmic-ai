import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { detectBrowserExecutable } from "./browser-detect.mjs";

const outFile = path.resolve(process.argv[2] || "out/final_video.mp4");
const browserExecutable = detectBrowserExecutable();
const concurrency = Math.max(2, Math.min(6, Math.floor(os.cpus().length / 2) || 4));

fs.mkdirSync(path.dirname(outFile), { recursive: true });

console.log(`Bundling CodeLyricMV (concurrency=${concurrency}, browser=${browserExecutable || "remotion-default"})...`);
const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
});

const composition = await selectComposition({
  serveUrl,
  id: "CodeLyricMV",
  ...(browserExecutable ? { browserExecutable } : {}),
});

let lastPct = -1;
await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  crf: 17,
  pixelFormat: "yuv420p",
  outputLocation: outFile,
  concurrency,
  ...(browserExecutable ? { browserExecutable } : {}),
  timeoutInMilliseconds: 120000,
  onProgress: ({ progress }) => {
    const pct = Math.floor(progress * 100);
    if (pct >= lastPct + 5 || pct === 100) {
      lastPct = pct;
      console.log(`Rendering ${pct}%`);
    }
  },
});

console.log(`✓ Rendered -> ${outFile}`);
