import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
import { detectBrowserExecutable } from "./browser-detect.mjs";

const [prefix = "out/preview_", framesArg = "45,150,270,450", scaleArg = "0.5"] = process.argv.slice(2);
const browserExecutable = detectBrowserExecutable();

fs.mkdirSync(path.dirname(path.resolve(prefix)), { recursive: true });

const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
});

const composition = await selectComposition({
  serveUrl,
  id: "CodeLyricMV",
  ...(browserExecutable ? { browserExecutable } : {}),
});

for (const f of framesArg.split(",").map(Number).filter((n) => !Number.isNaN(n))) {
  const clamped = Math.max(0, Math.min(composition.durationInFrames - 1, f));
  const t0 = Date.now();
  await renderStill({
    composition,
    serveUrl,
    frame: clamped,
    output: `${prefix}${clamped}.jpg`,
    imageFormat: "jpeg",
    jpegQuality: 88,
    scale: Number(scaleArg),
    ...(browserExecutable ? { browserExecutable } : {}),
    timeoutInMilliseconds: 120000,
  });
  console.log("still", clamped, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
