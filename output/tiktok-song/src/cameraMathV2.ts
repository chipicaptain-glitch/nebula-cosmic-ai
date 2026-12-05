import type { CodeLineV2, CodeTokenV2, SongDataV2, TokenKindV2 } from "./songData";

export const CODE_FONT_SIZE = 72;
export const CHAR_ADVANCE = 39.8; // Crisp monospace advance at 72px
export const LINE_HEIGHT = 122;   // Generous spacing so Thai stacked tones + squiggles never touch!
export const STANZA_GAP_PX = 48;
export const INDENT_PX = 54;
export const GUTTER_PX = 146;
export const EDITOR_TOP_PAD = 220;

export interface FrameCameraStateV2 {
  camX: number;
  camY: number;
  vx: number;
  vy: number;
  /** Smoothly interpolated caret visual position (glides cleanly across line wraps!) */
  caretX: number;
  caretY: number;
  /** Exact logical cursor target position */
  cursorX: number;
  cursorY: number;
  activeLineIdx: number;
  caretColor: string;
  zoom: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  beatPulse: number;
  pullbackT: number;
  inTerminal: boolean;
}

/** One Dark / Tokyo Night pastel token color mapping */
export function tokenColorV2(kind: TokenKindV2): string {
  switch (kind) {
    case "keyword":
      return "#c678dd"; // Soft orchid purple
    case "fn":
      return "#61afef"; // Sky cyan-blue
    case "obj":
      return "#e06c75"; // Warm coral-rose
    case "var":
      return "#e5c07b"; // Warm honey amber
    case "str":
      return "#98c379"; // Soft sage-mint green
    case "strGold":
      return "#e5c07b"; // Warm glowing honey string
    case "comment":
      return "#e879a9"; // Emotional italic rose-magenta
    case "punct":
      return "#94a3b8"; // Cool muted slate
  }
}

/** Measure visual width (Thai combining marks take 0 horizontal advance; ำ counts as 0.72 advance) */
export function measureTextPxV2(text: string): number {
  let units = 0;
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (
      (code >= 0x0e31 && code <= 0x0e3a && code !== 0x0e32 && code !== 0x0e33) ||
      (code >= 0x0e47 && code <= 0x0e4e)
    ) {
      continue;
    }
    if (code === 0x0e33) {
      units += 0.78; // สระอำ (ำ) visual width
    } else {
      units += code > 0x0e00 && code < 0x0e7f ? 1.04 : 1.0;
    }
  }
  return units * CHAR_ADVANCE;
}

/** Compute cumulative top Y of each line (accounting for poetic stanza blank gaps!) */
export function computeLineTopsV2(lines: CodeLineV2[]): number[] {
  const tops: number[] = [];
  let y = EDITOR_TOP_PAD;
  for (let i = 0; i < lines.length; i++) {
    if (i > 0 && lines[i].gapBefore) {
      y += STANZA_GAP_PX;
    }
    tops.push(y);
    y += LINE_HEIGHT;
  }
  return tops;
}

/**
 * Visible typed characters for a token at frame `f`.
 * Smooth character progression + optional Copilot Ghost-Text `tabSuggest` + `autoClose` support!
 */
export function visibleCharsForTokenV2(
  tok: CodeTokenV2,
  f: number,
  fps: number
): { typed: number; ghost: string; justAccepted: boolean } {
  if (f < tok.sf) return { typed: 0, ghost: "", justAccepted: false };

  if (tok.tabSuggest) {
    const { prefixLen, acceptFrame } = tok.tabSuggest;
    const pLen = Math.max(1, Math.min(tok.text.length - 1, prefixLen));
    const holdFrames = Math.round(fps * 0.25);
    if (f < acceptFrame) {
      const prefixEnd = Math.max(tok.sf + 2, acceptFrame - holdFrames);
      const u = Math.min(1, (f - tok.sf) / Math.max(1, prefixEnd - tok.sf));
      const typed = Math.max(1, Math.min(pLen, Math.ceil(u * pLen)));
      return { typed, ghost: tok.text.slice(typed), justAccepted: false };
    }
    return {
      typed: tok.text.length,
      ghost: "",
      justAccepted: f - acceptFrame <= Math.round(fps * 0.35),
    };
  }

  if (f >= tok.ef) return { typed: tok.text.length, ghost: "", justAccepted: false };
  const u = (f - tok.sf) / Math.max(1, tok.ef - tok.sf);
  return {
    typed: Math.max(1, Math.min(tok.text.length, Math.ceil(u * tok.text.length))),
    ghost: "",
    justAccepted: false,
  };
}

export function charAppearFrameV2(tok: CodeTokenV2, charIdx: number, fps: number): number {
  if (tok.tabSuggest) {
    const { prefixLen, acceptFrame } = tok.tabSuggest;
    const pLen = Math.max(1, Math.min(tok.text.length - 1, prefixLen));
    if (charIdx >= pLen) return acceptFrame;
    const holdFrames = Math.round(fps * 0.25);
    const prefixEnd = Math.max(tok.sf + 2, acceptFrame - holdFrames);
    return tok.sf + (charIdx / Math.max(1, pLen)) * (prefixEnd - tok.sf);
  }
  return tok.sf + (charIdx / Math.max(1, tok.text.length)) * Math.max(1, tok.ef - tok.sf);
}

/** Smooth cosine bell in [0..1] for breathing pull-back reveals */
function evalPullbackEnvelope(data: SongDataV2, f: number): { t: number; zoom: number } {
  let maxT = 0;
  let targetZoom = 0.60;
  for (const pb of data.pullbacks || []) {
    if (f < pb.startFrame || f > pb.endFrame) continue;
    let t = 0;
    if (f <= pb.peakFrame) {
      const u = (f - pb.startFrame) / Math.max(1, pb.peakFrame - pb.startFrame);
      t = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u)));
    } else {
      const u = (f - pb.peakFrame) / Math.max(1, pb.endFrame - pb.peakFrame);
      t = 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u)));
    }
    if (t > maxT) {
      maxT = t;
      targetZoom = pb.zoom ?? 0.60;
    }
  }
  return { t: maxT, zoom: targetZoom };
}

/** Exact cursor coordinates and color-matched caret at frame `f` */
export function getCursorAtFrameV2(
  data: SongDataV2,
  lineTops: number[],
  f: number
): {
  x: number;
  y: number;
  lineIdx: number;
  lineProgress: number;
  caretColor: string;
  inTerminal: boolean;
} {
  const term = data.terminal;
  const lastTop = lineTops.length > 0 ? lineTops[lineTops.length - 1] : EDITOR_TOP_PAD;
  const terminalY = lastTop + LINE_HEIGHT + 92;

  if (f >= term.startFrame) {
    return {
      x: 680,
      y: terminalY + 140,
      lineIdx: Math.max(0, data.lines.length - 1),
      lineProgress: 1,
      caretColor: "#61afef",
      inTerminal: true,
    };
  }

  let activeIdx = 0;
  for (let i = 0; i < data.lines.length; i++) {
    if (f >= data.lines[i].startFrame) {
      activeIdx = i;
    }
  }

  const line = data.lines[activeIdx];
  let x = GUTTER_PX + line.indent * INDENT_PX;
  let caretColor = "#e2e8f0";

  for (const tok of line.tokens) {
    const { typed } = visibleCharsForTokenV2(tok, f, data.fps);
    if (typed > 0) {
      x += measureTextPxV2(tok.text.slice(0, typed));
      caretColor =
        tok.kind === "punct"
          ? "#cbd5e1"
          : tok.squiggle === "red"
            ? "#fb7185"
            : tokenColorV2(tok.kind);
    }
    if (f < tok.ef) break;
  }

  const lineProgress = Math.max(
    0,
    Math.min(1, (f - line.startFrame) / Math.max(1, line.endFrame - line.startFrame))
  );
  const y = lineTops[activeIdx] + LINE_HEIGHT * 0.5;
  return { x, y, lineIdx: activeIdx, lineProgress, caretColor, inTerminal: false };
}

/**
 * Silky-Smooth 60fps Gimbal-Banking Camera Simulator (matched to 120fps reference choreography!)
 * - Intimate macro framing (zoom ~1.46) so the 3D OLED pixel grid & floating sparks pop dramatically
 * - Dynamic Gimbal Banking: rotZ smoothly banks across opposite diagonals (-7° .. +7.5°) & rotY swings
 *   (-13° .. +12°) as the camera glides rightward across lines and sweeps back left on new lines!
 * - Smooth caret glide across line wraps (no jarring teleport)
 * - Cinematic Breathing Pull-Back Reveals between stanzas
 */
export function simulateCameraTrackV2(data: SongDataV2): FrameCameraStateV2[] {
  const N = data.totalFrames;
  const fps = Math.max(24, data.fps);
  const dt = 1 / fps;
  const lineTops = computeLineTopsV2(data.lines);
  const states: FrameCameraStateV2[] = new Array(N);

  const beatPulseArr = new Float32Array(N);
  const decayFrames = fps * 0.24;
  for (const bf of data.beatFrames) {
    const span = Math.ceil(fps * 0.55);
    for (let d = 0; d < span; d++) {
      const idx = bf + d;
      if (idx >= 0 && idx < N) {
        const val = Math.exp(-d / decayFrames);
        if (val > beatPulseArr[idx]) beatPulseArr[idx] = val;
      }
    }
  }

  const c0 = getCursorAtFrameV2(data, lineTops, 0);
  let camX = c0.x + 60;
  let camY = c0.y - 80;
  let caretX = c0.x;
  let caretY = c0.y;
  let prevCamX = camX;
  let prevCamY = camY;
  let vx = 0;
  let vy = 0;

  let rotX = 15.0;
  let rotY = -12.5;
  let rotZ = -5.0;
  let zoom = 1.46;

  // Silky dt-invariant exponential glide rates
  const alphaPos = 1 - Math.exp(-dt * 5.2);
  const alphaCaret = 1 - Math.exp(-dt * 26.0); // Fast silky caret glide across line wraps!
  const alphaRot = 1 - Math.exp(-dt * 2.4);    // Dreamy gimbal banking inertia!
  const alphaZoom = 1 - Math.exp(-dt * 3.8);

  const lastLineTop = lineTops.length > 0 ? lineTops[lineTops.length - 1] : EDITOR_TOP_PAD;
  const terminalY = lastLineTop + LINE_HEIGHT + 92;

  for (let f = 0; f < N; f++) {
    const cur = getCursorAtFrameV2(data, lineTops, f);
    const energy = data.energy[f] ?? 0.25;
    const bp = beatPulseArr[f];
    const pb = evalPullbackEnvelope(data, f);
    const tSec = f * dt;

    // Smoothly glide visual caret position (so wrapping to a new line glides fluidly!)
    caretX += (cur.x - caretX) * alphaCaret;
    caretY += (cur.y - caretY) * alphaCaret;

    // Intimate close-up target frames 2-3 lines above & glassy floor reflection below
    const closeX = cur.x - 35;
    const closeY = cur.y - 115;

    // Pull-back reveal target centers nicely on the full IDE window
    const windowMidY = (EDITOR_TOP_PAD + cur.y) * 0.5 - 30;
    const pullX = 770;
    const pullY = windowMidY;

    const termTargetX = 735;
    const termTargetY = terminalY - 75;

    const targetX = cur.inTerminal
      ? termTargetX
      : closeX * (1 - pb.t) + pullX * pb.t;
    const targetY = cur.inTerminal
      ? termTargetY
      : closeY * (1 - pb.t) + pullY * pb.t;

    camX += (targetX - camX) * alphaPos;
    camY += (targetY - camY) * alphaPos;

    const rawVx = (camX - prevCamX) * (fps / 60);
    const rawVy = (camY - prevCamY) * (fps / 60);
    vx += (rawVx - vx) * (1 - Math.exp(-dt * 10));
    vy += (rawVy - vy) * (1 - Math.exp(-dt * 10));
    prevCamX = camX;
    prevCamY = camY;

    // Reference-style Dynamic Gimbal Banking with true 3D macro foreshortening!
    // Deeper rotX (14..19°) + dynamic rotY (-17..+16°) + banking rotZ (-7.5..+7.5°)
    // makes text visibly recede in 3D depth as the macro lens glides & tilts!
    const bankDir = cur.lineIdx % 2 === 0 ? -1 : 1;
    const swayA = Math.sin(tSec * 0.65);
    const swayB = Math.cos(tSec * 0.48);

    const closeRotX = 16.5 + swayB * 3.2;
    const closeRotY = Math.max(
      -17.5,
      Math.min(16.5, bankDir * 8.2 + (cur.lineProgress - 0.45) * 11.5 + vx * 0.38 + swayA * 3.8)
    );
    const closeRotZ = Math.max(
      -7.8,
      Math.min(7.8, bankDir * 4.8 + (cur.lineProgress - 0.4) * 5.2 * -bankDir + vx * 0.08 + swayA * 1.4)
    );

    const pullRotX = 7.5 + swayB * 1.4;
    const pullRotY = -8.5 + swayA * 1.8;
    const pullRotZ = -4.2;

    const targetRotX = cur.inTerminal ? 5.2 : closeRotX * (1 - pb.t) + pullRotX * pb.t;
    const targetRotY = cur.inTerminal ? -6.8 : closeRotY * (1 - pb.t) + pullRotY * pb.t;
    const targetRotZ = cur.inTerminal ? -3.4 : closeRotZ * (1 - pb.t) + pullRotZ * pb.t;

    // Intimate macro close-up zoom (~1.46) with gentle breathing on beats!
    const closeZoom = 1.44 + bp * 0.026 + energy * 0.02 + Math.sin(tSec * 0.55) * 0.03;
    const targetZoom = cur.inTerminal
      ? 0.66
      : closeZoom * (1 - pb.t) + pb.zoom * pb.t;

    rotX += (targetRotX - rotX) * alphaRot;
    rotY += (targetRotY - rotY) * alphaRot;
    rotZ += (targetRotZ - rotZ) * alphaRot;
    zoom += (targetZoom - zoom) * alphaZoom;

    states[f] = {
      camX,
      camY,
      vx,
      vy,
      caretX,
      caretY,
      cursorX: cur.x,
      cursorY: cur.y,
      activeLineIdx: cur.lineIdx,
      caretColor: cur.caretColor,
      zoom,
      rotX,
      rotY,
      rotZ,
      beatPulse: bp,
      pullbackT: pb.t,
      inTerminal: cur.inTerminal,
    };
  }

  return states;
}
