import React, { useMemo } from "react";
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "./styles.css";
import { SONG_DATA, type CodeLineV2, type CodeTokenV2 } from "./songData";
import {
  charAppearFrameV2,
  CODE_FONT_SIZE,
  computeLineTopsV2,
  EDITOR_TOP_PAD,
  GUTTER_PX,
  INDENT_PX,
  LINE_HEIGHT,
  measureTextPxV2,
  simulateCameraTrackV2,
  tokenColorV2,
  visibleCharsForTokenV2,
} from "./cameraMathV2";

/**
 * Tight, pixel-sharp VS Code zigzag sawtooth squiggle using repeating data-URI SVG!
 * Never stretches wide on long words (keeps exact crisp ~11px zigzag cadence just like the reference!),
 * and works cleanly in both main text AND its upside-down floor mirror reflection!
 */
const SquiggleWaveV2: React.FC<{ color: "red" | "amber" }> = ({ color }) => {
  const stroke = color === "red" ? "%23f43f5e" : "%23eab308";
  const glow = color === "red" ? "#f43f5e" : "#eab308";
  const svgTile = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M0 6.5 L6 1.5 L12 6.5' fill='none' stroke='${stroke}' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`;
  return (
    <span
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: -5,
        height: 9,
        backgroundImage: svgTile,
        backgroundRepeat: "repeat-x",
        backgroundSize: "12px 8px",
        pointerEvents: "none",
        filter: `drop-shadow(0 0 5px ${glow})`,
      }}
    />
  );
};

/**
 * Splits text into Thai-safe grapheme clusters!
 * CRITICAL: Includes 0x0E33 (สระอำ `ำ`) along with combining vowels & tone marks so words like
 * `ย้ำ` (`ย + ้ + ำ`), `ร่ำ`, `จำ` ALWAYS stay inside ONE single <span> for proper HarfBuzz tone stacking!
 */
function splitGraphemes(text: string): string[] {
  const clusters: string[] = [];
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    const isCombining =
      (code >= 0x0e31 && code <= 0x0e3a && code !== 0x0e32) || // includes 0x0E33 (ำ)!
      (code >= 0x0e47 && code <= 0x0e4e);
    if (isCombining && clusters.length > 0) {
      clusters[clusters.length - 1] += ch;
    } else {
      clusters.push(ch);
    }
  }
  return clusters;
}

/** Deterministic pseudo-random [0..1) from integer seed for reproducible Remotion spark particles */
function hash01(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface SparkParticle {
  key: string;
  x: number;
  y: number;
  size: number;
  opacity: number;
  color: string;
}

/**
 * Computes freshly-spawned floating micro-spark particles directly from recently typed characters!
 * Each newly typed glyph emits 2–3 tiny crisp pinpoints of light that drift upward & fade out over ~1.0s
 * (just like the tiny floating golden/white spark dust above `"about you"` in the reference!).
 */
function collectTypingSparks(
  lines: CodeLineV2[],
  lineTops: number[],
  frame: number,
  fps: number,
  pullbackT: number
): SparkParticle[] {
  if (pullbackT > 0.75) return [];
  const lifeFrames = Math.round(fps * 1.15); // ~69 frames @ 60fps
  const sparks: SparkParticle[] = [];

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (frame < line.startFrame || frame > line.endFrame + lifeFrames) continue;

    let xCursor = GUTTER_PX + line.indent * INDENT_PX;
    const baseY = lineTops[li] + LINE_HEIGHT * 0.5;

    for (let ti = 0; ti < line.tokens.length; ti++) {
      const tok = line.tokens[ti];
      const clusters = splitGraphemes(tok.text);
      const col = tok.kind === "punct" ? "#e2e8f0" : tokenColorV2(tok.kind);

      let charOffset = 0;
      for (let ci = 0; ci < clusters.length; ci++) {
        const cl = clusters[ci];
        const clW = measureTextPxV2(cl);
        const appearF = charAppearFrameV2(tok, charOffset, fps);
        const age = frame - appearF;

        if (age >= 0 && age <= lifeFrames && cl.trim().length > 0) {
          const seedBase = li * 1009 + ti * 131 + ci * 17;
          // Emit 2-3 crisp luminous micro-sparks per freshly typed glyph
          const count = ci % 2 === 0 ? 3 : 2;
          for (let p = 0; p < count; p++) {
            const s = seedBase + p * 53;
            const pLife = lifeFrames * (0.70 + 0.45 * hash01(s + 1));
            if (age > pLife) continue;
            const u = age / pLife; // 0..1
            const easeOut = 1 - Math.pow(1 - u, 2.1);
            const dx = (hash01(s + 2) - 0.5) * 44 * easeOut + Math.sin(u * 4.5 + s) * 6;
            const startOy = (hash01(s + 3) - 0.5) * 26 - 10;
            const dy = startOy - (22 + hash01(s + 4) * 58) * easeOut;
            const twinkle = 0.72 + 0.28 * Math.sin(age * 0.35 + s);
            const alpha = Math.sin(Math.min(1, u * 5.0) * Math.PI * 0.5) * Math.pow(1 - u, 1.2) * twinkle * (1 - pullbackT);

            if (alpha > 0.06) {
              sparks.push({
                key: `${li}-${ti}-${ci}-${p}`,
                x: xCursor + clW * 0.5 + dx,
                y: baseY + dy,
                size: 3.0 + hash01(s + 5) * 2.6,
                opacity: Math.min(1, alpha * 1.15),
                color: p === 0 ? "#ffffff" : col,
              });
            }
          }
        }

        xCursor += clW;
        charOffset += cl.length;
      }
    }
  }

  return sparks;
}

/**
 * Renders One Dark / Tokyo Night pastel tokens with:
 * - Rich soft OLED phosphor bloom glow around EVERY letter (even resting lines glow softly like a real dark-room OLED!)
 * - Fresh-typed per-character luminous ignition
 * - Auto-closing quotes/brackets dimmed ahead of caret
 * - Proper Thai `ย้ำ`/`ำ` cluster shaping (zero sunken tone marks!)
 * - Crisp tight VS Code red/amber zigzag squiggle (also reflected in the mirror!)
 */
const LineTokensV2: React.FC<{
  line: CodeLineV2;
  frame: number;
  fps: number;
  isActive: boolean;
  isReflection?: boolean;
}> = ({ line, frame, fps, isActive, isReflection = false }) => {
  const igniteFrames = Math.round(fps * 0.32);

  return (
    <>
      {line.tokens.map((tok: CodeTokenV2, ti: number) => {
        const { typed, ghost, justAccepted } = visibleCharsForTokenV2(tok, frame, fps);
        if (typed <= 0 && !ghost) return null;

        const slice = tok.text.slice(0, typed);
        const isDone = frame >= tok.ef;
        const baseCol = tokenColorV2(tok.kind);
        const isComment = tok.kind === "comment";

        const showAutoClose = Boolean(tok.autoClose && !isDone && typed > 0);

        const isBracketBox =
          !isReflection &&
          isActive &&
          tok.kind === "punct" &&
          (slice.includes(")") || slice.includes("}")) &&
          frame - tok.sf >= 0 &&
          frame - tok.sf <= Math.round(fps * 0.4);

        const clusters = splitGraphemes(slice);

        return (
          <span
            key={ti}
            style={{
              position: "relative",
              display: "inline-flex",
              alignItems: "center",
              fontStyle: isComment ? "italic" : "normal",
              ...(isBracketBox
                ? {
                    border: "1.5px solid rgba(229, 192, 123, 0.62)",
                    background: "rgba(229, 192, 123, 0.14)",
                    borderRadius: 6,
                    padding: "0 3px",
                    boxShadow: "0 0 16px rgba(229, 192, 123, 0.30)",
                  }
                : {}),
            }}
          >
            {clusters.map((cluster, ci) => {
              const approxIdx = Math.round(
                (ci / Math.max(1, clusters.length)) * Math.max(1, slice.length)
              );
              const appearF = charAppearFrameV2(tok, approxIdx, fps);
              const age = frame - appearF;
              const heat = justAccepted
                ? Math.max(0, 1 - (frame - (tok.tabSuggest?.acceptFrame ?? frame)) / igniteFrames)
                : isActive
                  ? Math.max(0, Math.min(1, 1 - age / igniteFrames))
                  : 0;

              // Rich OLED phosphor glow + subtle 3D extruded bevel & micro chromatic fringe!
              const style: React.CSSProperties =
                heat > 0.04
                  ? {
                      color: heat > 0.52 ? "#ffffff" : baseCol,
                      textShadow: [
                        `0 1.5px 0 rgba(0,0,0,0.45)`,
                        `-0.6px 0 2px rgba(255,70,130,0.22)`,
                        `0.6px 0 2px rgba(70,210,255,0.22)`,
                        `0 0 ${Math.round(7 + heat * 10)}px rgba(255,255,255,${(heat * 0.82).toFixed(2)})`,
                        `0 0 ${Math.round(18 + heat * 18)}px ${baseCol}`,
                        `0 0 ${Math.round(34 + heat * 24)}px ${baseCol}80`,
                      ].join(", "),
                    }
                  : {
                      color: baseCol,
                      textShadow: isActive
                        ? `0 1.5px 0 rgba(0,0,0,0.48), 0 3px 7px rgba(0,0,0,0.65), -0.5px 0 2px rgba(255,70,130,0.18), 0.5px 0 2px rgba(70,210,255,0.18), 0 0 10px ${baseCol}99, 0 0 24px ${baseCol}50`
                        : `0 1.5px 0 rgba(0,0,0,0.42), 0 3px 6px rgba(0,0,0,0.55), 0 0 8px ${baseCol}77, 0 0 20px ${baseCol}38`,
                    };

              return (
                <span key={ci} style={style}>
                  {cluster}
                </span>
              );
            })}

            {showAutoClose && (
              <span
                style={{
                  color: baseCol,
                  opacity: 0.36,
                  marginLeft: 6,
                  textShadow: `0 0 10px ${baseCol}44`,
                }}
              >
                {tok.autoClose}
              </span>
            )}

            {ghost && (
              <span
                style={{
                  color: "rgba(203, 213, 225, 0.34)",
                  fontWeight: 600,
                  textShadow: "none",
                }}
              >
                {ghost}
              </span>
            )}

            {/* Tight repeating zigzag squiggle — ALSO rendered in reflection like the reference! */}
            {tok.squiggle && isDone && <SquiggleWaveV2 color={tok.squiggle} />}
          </span>
        );
      })}

      {/* Sleek VS Code Inline Diagnostic Pill right after `;` */}
      {line.inlineDiag && frame >= line.endFrame && (
        <span
          style={{
            marginLeft: 24,
            padding: "5px 18px",
            borderRadius: 8,
            background:
              line.inlineDiag.level === "error"
                ? "rgba(225, 29, 72, 0.16)"
                : "rgba(234, 179, 8, 0.15)",
            border: `1.5px solid ${
              line.inlineDiag.level === "error"
                ? "rgba(244, 63, 94, 0.50)"
                : "rgba(250, 204, 21, 0.45)"
            }`,
            color: line.inlineDiag.level === "error" ? "#fda4af" : "#fde68a",
            fontFamily: "'Cascadia Mono', Consolas, Kanit, monospace",
            fontWeight: 600,
            fontSize: 28,
            letterSpacing: 0.2,
            boxShadow: isReflection
              ? "none"
              : `0 0 18px ${
                  line.inlineDiag.level === "error"
                    ? "rgba(225, 29, 72, 0.24)"
                    : "rgba(234, 179, 8, 0.18)"
                }`,
          }}
        >
          ! {line.inlineDiag.text}
        </span>
      )}
    </>
  );
};

export const CodeLyricMV_V2: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  const lineTops = useMemo(() => computeLineTopsV2(SONG_DATA.lines), []);
  const track = useMemo(() => simulateCameraTrackV2(SONG_DATA), []);
  const cam = track[Math.min(track.length - 1, f)];
  const energy = SONG_DATA.energy[Math.min(SONG_DATA.energy.length - 1, f)] ?? 0.22;

  const activeLine = SONG_DATA.lines[cam.activeLineIdx];
  const activeLineTop = lineTops[cam.activeLineIdx] ?? EDITOR_TOP_PAD;
  const lastLineTop = lineTops.length > 0 ? lineTops[lineTops.length - 1] : EDITOR_TOP_PAD;
  const terminalY = lastLineTop + LINE_HEIGHT + 92;

  const term = SONG_DATA.terminal;
  const termLocal = f - term.startFrame;
  const termReveal =
    termLocal >= 0 ? spring({ frame: termLocal, fps, config: { damping: 18, stiffness: 110 } }) : 0;

  const introFade = interpolate(f, [0, Math.round(fps * 0.45)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const outroFade = interpolate(
    f,
    [SONG_DATA.totalFrames - Math.round(fps * 0.65), SONG_DATA.totalFrames - 1],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const speed = Math.hypot(cam.vx, cam.vy);
  const softMotionBlur = speed > 24 ? Math.min(1.3, (speed - 24) * 0.024) : 0;

  const showAutocomplete =
    !cam.inTerminal &&
    cam.pullbackT < 0.35 &&
    activeLine?.autocomplete &&
    f >= activeLine.autocomplete.triggerFrame &&
    f <= activeLine.autocomplete.endFrame;

  const activeTabToken = !cam.inTerminal
    ? activeLine?.tokens.find(
        (t) =>
          t.tabSuggest &&
          f >= t.sf + Math.round(fps * 0.08) &&
          f <= t.tabSuggest.acceptFrame + Math.round(fps * 0.32)
      )
    : undefined;
  const tabPressed =
    activeTabToken?.tabSuggest !== undefined && f >= activeTabToken.tabSuggest.acceptFrame;

  // True per-character spawned floating spark particles!
  const sparks = !cam.inTerminal
    ? collectTypingSparks(SONG_DATA.lines, lineTops, f, fps, cam.pullbackT)
    : [];

  const caretOpacity = 0.90 + 0.10 * Math.sin((f / fps) * 7.0);

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 48% 45%, #0c101a 0%, #05070c 62%, #020306 100%)",
        overflow: "hidden",
        opacity: introFade * outroFade,
      }}
    >
      <Audio src={staticFile("song.mp3")} />
      <Audio src={staticFile("typing_sfx.wav")} />

      {/* 3D Perspective Stage (tighter 780px macro-lens perspective for authentic 3D text foreshortening!) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          perspective: 780,
          perspectiveOrigin: "50% 52%",
          filter: softMotionBlur > 0.08 ? `blur(${softMotionBlur.toFixed(2)}px)` : undefined,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 540,
            top: 960,
            width: 0,
            height: 0,
            transformStyle: "preserve-3d",
            transform: [
              `scale(${cam.zoom.toFixed(4)})`,
              `rotateX(${cam.rotX.toFixed(2)}deg)`,
              `rotateY(${cam.rotY.toFixed(2)}deg)`,
              `rotateZ(${cam.rotZ.toFixed(2)}deg)`,
              `translate3d(${(-cam.camX).toFixed(1)}px, ${(-cam.camY).toFixed(1)}px, 0px)`,
            ].join(" "),
          }}
        >
          {/* Full VS Code / One Dark OLED IDE Window (preserve-3d so active text floats with subtle 3D parallax!) */}
          <div
            style={{
              position: "relative",
              width: 3100,
              height: terminalY + 760,
              background: "rgba(8, 11, 19, 0.90)",
              border: "1.5px solid rgba(148, 163, 184, 0.14)",
              borderRadius: 20,
              boxShadow: "0 40px 140px rgba(0, 0, 0, 0.92)",
              transformStyle: "preserve-3d",
            }}
          >
            {/* Top IDE Titlebar */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 58,
                background: "rgba(13, 17, 27, 0.95)",
                borderBottom: "1px solid rgba(148, 163, 184, 0.12)",
                display: "flex",
                alignItems: "center",
                padding: "0 28px",
                gap: 16,
              }}
            >
              <div style={{ display: "flex", gap: 10 }}>
                <div style={{ width: 14, height: 14, borderRadius: "50%", background: "#ef4444", opacity: 0.85 }} />
                <div style={{ width: 14, height: 14, borderRadius: "50%", background: "#eab308", opacity: 0.85 }} />
                <div style={{ width: 14, height: 14, borderRadius: "50%", background: "#22c55e", opacity: 0.85 }} />
              </div>
              <div
                style={{
                  marginLeft: 260,
                  padding: "6px 46px",
                  borderRadius: 8,
                  background: "rgba(30, 41, 59, 0.45)",
                  border: "1px solid rgba(148, 163, 184, 0.14)",
                  fontFamily: "'Cascadia Mono', Consolas, Kanit, monospace",
                  fontWeight: 600,
                  fontSize: 22,
                  color: "#94a3b8",
                }}
              >
                {SONG_DATA.fileTab} — {SONG_DATA.studioName}
              </div>
            </div>

            {/* File Tab Strip */}
            <div
              style={{
                position: "absolute",
                top: 58,
                left: 0,
                right: 0,
                height: 60,
                background: "rgba(11, 14, 23, 0.92)",
                borderBottom: "1px solid rgba(148, 163, 184, 0.10)",
                display: "flex",
                alignItems: "stretch",
              }}
            >
              <div
                style={{
                  padding: "0 30px",
                  background: "rgba(17, 22, 36, 0.96)",
                  borderTop: "2.5px solid #61afef",
                  borderRight: "1px solid rgba(148, 163, 184, 0.10)",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  fontFamily: "'Cascadia Mono', Consolas, Kanit, monospace",
                  fontWeight: 700,
                  fontSize: 24,
                  color: "#e2e8f0",
                }}
              >
                <span style={{ color: "#38bdf8", fontSize: 20 }}>TS</span>
                {SONG_DATA.fileTab}
                <span style={{ color: "#e5c07b", fontSize: 16, marginLeft: 4 }}>●</span>
              </div>
              <div
                style={{
                  padding: "0 28px",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  fontFamily: "'Cascadia Mono', Consolas, Kanit, monospace",
                  fontWeight: 600,
                  fontSize: 23,
                  color: "#64748b",
                  borderRight: "1px solid rgba(148, 163, 184, 0.08)",
                }}
              >
                <span style={{ color: "#38bdf8", opacity: 0.6, fontSize: 19 }}>TS</span>
                {SONG_DATA.secondaryTab}
                <span style={{ opacity: 0.45, marginLeft: 6 }}>×</span>
              </div>
            </div>

            {/* Breadcrumb Strip */}
            <div
              style={{
                position: "absolute",
                top: 128,
                left: 34,
                fontFamily: "'Cascadia Mono', Consolas, Kanit, monospace",
                fontWeight: 600,
                fontSize: 23,
                color: "#64748b",
                letterSpacing: 0.3,
              }}
            >
              {SONG_DATA.breadcrumb}
            </div>

            {/* Whisper-Subtle Active Line Dark Glass Highlight Strip */}
            {!cam.inTerminal && (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: activeLineTop + 6,
                  width: 3100,
                  height: LINE_HEIGHT - 12,
                  background: "rgba(148, 163, 184, 0.065)",
                  borderTop: "1px solid rgba(148, 163, 184, 0.16)",
                  borderBottom: "1px solid rgba(148, 163, 184, 0.16)",
                  pointerEvents: "none",
                }}
              />
            )}

            {/* Code Lines */}
            {SONG_DATA.lines.map((line, idx) => {
              if (f < line.startFrame - 2) return null;
              const isActive = !cam.inTerminal && idx === cam.activeLineIdx;
              const yTop = lineTops[idx];
              const dist = Math.abs(idx - cam.activeLineIdx);
              const lineOpacity =
                cam.inTerminal || cam.pullbackT > 0.35
                  ? Math.max(0.75, 1 - dist * 0.04)
                  : isActive
                    ? 1
                    : Math.max(0.56, 0.94 - dist * 0.08);

              // Shallow macro lens DOF: ONLY the active typing line is razor-sharp; all other lines softly blur!
              // Smoothly clears back to sharp during full-window Pull-Back Reveals and Terminal Finale.
              const dofBlur =
                !cam.inTerminal && dist >= 1
                  ? Math.min(4.2, dist === 1 ? 1.45 : dist === 2 ? 2.45 : 2.45 + (dist - 2) * 0.85) *
                    Math.max(0, 1 - cam.pullbackT * 2.2)
                  : 0;

              // Subtle physical 3D parallax elevation (active & nearby text floats slightly off the dark glass!)
              const liftZ =
                !cam.inTerminal && cam.pullbackT < 0.5
                  ? (isActive ? 14 : Math.max(0, 10 - dist * 3)) * (1 - cam.pullbackT * 2)
                  : 0;

              const gitColor =
                line.gitStatus === "modified"
                  ? "#eab308"
                  : line.gitStatus === "added"
                    ? "#4ade80"
                    : "transparent";

              return (
                <div
                  key={line.lineNum}
                  style={{
                    position: "absolute",
                    left: 0,
                    top: yTop,
                    width: 3100,
                    height: LINE_HEIGHT,
                    display: "flex",
                    alignItems: "center",
                    opacity: lineOpacity,
                    whiteSpace: "pre",
                    transform: liftZ > 0.2 ? `translateZ(${liftZ.toFixed(1)}px)` : undefined,
                    filter: dofBlur > 0.05 ? `blur(${dofBlur.toFixed(2)}px)` : undefined,
                  }}
                >
                  {/* Line number gutter */}
                  <div
                    style={{
                      width: GUTTER_PX - 38,
                      display: "flex",
                      justifyContent: "flex-end",
                      paddingRight: 18,
                      fontFamily: "'Cascadia Mono', Consolas, monospace",
                      fontWeight: 600,
                      fontSize: 28,
                      color: isActive ? "#cbd5e1" : "#475569",
                    }}
                  >
                    <span
                      style={
                        isActive
                          ? {
                              padding: "2px 10px",
                              borderRadius: 6,
                              border: "1px solid rgba(148, 163, 184, 0.32)",
                              background: "rgba(30, 41, 59, 0.45)",
                            }
                          : undefined
                      }
                    >
                      {String(line.lineNum).padStart(2, "0")}
                    </span>
                  </div>

                  {/* Slim Git Diff Gutter Bar */}
                  <div
                    style={{
                      width: 4,
                      height: LINE_HEIGHT - 16,
                      borderRadius: 2,
                      background: gitColor,
                      opacity: line.gitStatus ? 0.72 : 0,
                      boxShadow: line.gitStatus ? `0 0 10px ${gitColor}88` : "none",
                      marginRight: 30,
                    }}
                  />

                  {/* Subtle vertical indent guides */}
                  {Array.from({ length: line.indent }).map((_, gi) => (
                    <div
                      key={gi}
                      style={{
                        position: "absolute",
                        left: GUTTER_PX + gi * INDENT_PX + 2,
                        top: 0,
                        bottom: 0,
                        width: 1.5,
                        background: "rgba(148, 163, 184, 0.14)",
                        pointerEvents: "none",
                      }}
                    />
                  ))}

                  {/* One Dark Pastel Syntax Tokens (SemiBold 600 so OLED pixel grid shines cleanly inside strokes!) */}
                  <div
                    style={{
                      marginLeft: line.indent * INDENT_PX,
                      display: "flex",
                      alignItems: "center",
                      fontFamily: "'Cascadia Mono', 'JetBrains Mono', Consolas, Kanit, monospace",
                      fontWeight: 600,
                      fontSize: CODE_FONT_SIZE,
                      letterSpacing: -0.2,
                    }}
                  >
                    <LineTokensV2 line={line} frame={f} fps={fps} isActive={isActive} />
                  </div>
                </div>
              );
            })}

            {/* RAZOR-CRISP GLOSSY FLOOR MIRROR REFLECTION directly beneath the active line! */}
            {!cam.inTerminal && activeLine && (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: activeLineTop + LINE_HEIGHT - 18,
                  width: 3100,
                  height: LINE_HEIGHT,
                  display: "flex",
                  alignItems: "center",
                  whiteSpace: "pre",
                  pointerEvents: "none",
                  transform: "scaleY(-0.72)",
                  transformOrigin: "center center",
                  opacity: 0.40 * (1 - cam.pullbackT * 0.45),
                  filter: "blur(1.1px)",
                  WebkitMaskImage:
                    "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.36) 48%, rgba(0,0,0,0) 82%)",
                  maskImage:
                    "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.36) 48%, rgba(0,0,0,0) 82%)",
                  zIndex: 18,
                }}
              >
                <div style={{ width: GUTTER_PX }} />
                <div
                  style={{
                    marginLeft: activeLine.indent * INDENT_PX,
                    display: "flex",
                    alignItems: "center",
                    fontFamily: "'Cascadia Mono', 'JetBrains Mono', Consolas, Kanit, monospace",
                    fontWeight: 600,
                    fontSize: CODE_FONT_SIZE,
                    letterSpacing: -0.2,
                  }}
                >
                  <LineTokensV2
                    line={activeLine}
                    frame={f}
                    fps={fps}
                    isActive={true}
                    isReflection={true}
                  />
                </div>
              </div>
            )}

            {/* Authentic VS Code Intellisense Autocomplete Dropdown */}
            {showAutocomplete && activeLine?.autocomplete && (
              <div
                style={{
                  position: "absolute",
                  left: Math.max(GUTTER_PX, cam.cursorX - 160),
                  top: cam.cursorY + 60,
                  minWidth: 410,
                  padding: "8px 0",
                  borderRadius: 10,
                  background: "rgba(15, 20, 32, 0.96)",
                  border: "1.5px solid rgba(100, 116, 139, 0.36)",
                  boxShadow: "0 18px 46px rgba(0, 0, 0, 0.90)",
                  zIndex: 42,
                }}
              >
                {activeLine.autocomplete.items.map((item, k) => {
                  const iconColor =
                    item.icon === "str"
                      ? "#98c379"
                      : item.icon === "var"
                        ? "#e5c07b"
                        : "#61afef";
                  return (
                    <div
                      key={item.label}
                      style={{
                        padding: "9px 18px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 28,
                        background: k === 0 ? "rgba(37, 99, 235, 0.55)" : "transparent",
                        fontFamily: "'Cascadia Mono', Consolas, Kanit, monospace",
                        fontWeight: 600,
                        fontSize: 24,
                        color: k === 0 ? "#ffffff" : "#94a3b8",
                      }}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
                        <span
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 5,
                            border: `1.5px solid ${iconColor}`,
                            color: iconColor,
                            fontSize: 13,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {item.icon === "str" ? "s" : item.icon === "var" ? "v" : "ƒ"}
                        </span>
                        {item.label}
                      </span>
                      <span style={{ fontSize: 20, opacity: k === 0 ? 0.85 : 0.45 }}>
                        {item.meta}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Subtle Copilot [Tab] Keycap Badge */}
            {activeTabToken && (
              <div
                style={{
                  position: "absolute",
                  left: cam.cursorX - 28,
                  top: cam.cursorY + 56,
                  padding: "4px 18px",
                  borderRadius: 8,
                  background: tabPressed
                    ? "rgba(97, 175, 239, 0.92)"
                    : "rgba(15, 20, 32, 0.92)",
                  border: `1.5px solid ${tabPressed ? "#ffffff" : "rgba(148, 163, 184, 0.48)"}`,
                  boxShadow: tabPressed
                    ? "0 0 24px rgba(97, 175, 239, 0.85)"
                    : "0 8px 20px rgba(0, 0, 0, 0.85)",
                  fontFamily: "'Cascadia Mono', Consolas, monospace",
                  fontWeight: 700,
                  fontSize: 24,
                  color: tabPressed ? "#05070c" : "#e2e8f0",
                  transform: `scale(${tabPressed ? 0.92 : 1.0})`,
                  zIndex: 44,
                }}
              >
                Tab
              </div>
            )}

            {/* PER-CHARACTER SPAWNED FLOATING SPARK PARTICLES (emitted on every newly typed glyph!) */}
            {sparks.map((sp) => (
              <div
                key={sp.key}
                style={{
                  position: "absolute",
                  left: sp.x - sp.size * 0.5,
                  top: sp.y - sp.size * 0.5,
                  width: sp.size,
                  height: sp.size,
                  borderRadius: "50%",
                  background: "#ffffff",
                  opacity: sp.opacity,
                  transform: "translateZ(20px)",
                  boxShadow: `0 0 8px #ffffff, 0 0 16px ${sp.color}`,
                  pointerEvents: "none",
                  zIndex: 62,
                }}
              />
            ))}

            {/* Slender Color-Matched Glowing Caret (smoothly glides across line wraps!) */}
            {!cam.inTerminal && (
              <div
                style={{
                  position: "absolute",
                  left: cam.caretX,
                  top: cam.caretY,
                  transform: !cam.inTerminal && cam.pullbackT < 0.5 ? `translateZ(${(15 * (1 - cam.pullbackT * 2)).toFixed(1)}px)` : undefined,
                  pointerEvents: "none",
                  zIndex: 50,
                }}
              >
                {/* Tight soft optical bloom matched to active token color */}
                <div
                  style={{
                    position: "absolute",
                    left: -62,
                    top: -62,
                    width: 124,
                    height: 124,
                    background: `radial-gradient(ellipse closest-side, ${cam.caretColor}55 0%, ${cam.caretColor}1c 48%, transparent 100%)`,
                    mixBlendMode: "screen",
                    transform: `scale(${(0.95 + cam.beatPulse * 0.16 + energy * 0.08).toFixed(3)})`,
                  }}
                />
                {/* Crisp slender vertical glowing caret bar (slightly wider 7px so OLED grid shows inside!) */}
                <div
                  style={{
                    position: "absolute",
                    left: -3.5,
                    top: -40,
                    width: 7,
                    height: 80,
                    borderRadius: 3,
                    background: cam.caretColor,
                    opacity: caretOpacity,
                    boxShadow: `inset 0 0 3px #ffffff, 0 0 10px ${cam.caretColor}, 0 0 24px ${cam.caretColor}bb, 0 0 44px ${cam.caretColor}66`,
                  }}
                />
              </div>
            )}

            {/* Bottom Bun / Node IDE Terminal Panel */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: terminalY,
                padding: "22px 46px 86px 46px",
                background: "rgba(7, 10, 17, 0.96)",
                borderTop: "1.5px solid rgba(148, 163, 184, 0.16)",
                opacity: cam.inTerminal ? Math.max(0.35, termReveal) : 0.42,
              }}
            >
              <div
                style={{
                  display: "flex",
                  gap: 38,
                  fontFamily: "'Cascadia Mono', Consolas, monospace",
                  fontWeight: 700,
                  fontSize: 22,
                  letterSpacing: 1.1,
                  marginBottom: 24,
                }}
              >
                <span style={{ color: "#64748b" }}>PROBLEMS</span>
                <span style={{ color: "#64748b" }}>OUTPUT</span>
                <span
                  style={{
                    color: "#e2e8f0",
                    borderBottom: "2.5px solid #61afef",
                    paddingBottom: 6,
                  }}
                >
                  TERMINAL
                </span>
                <span style={{ color: "#64748b" }}>DEBUG CONSOLE</span>
              </div>

              <div
                style={{
                  fontFamily: "'Cascadia Mono', Consolas, Kanit, monospace",
                  fontWeight: 600,
                  fontSize: 28,
                  marginBottom: 16,
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                }}
              >
                <span style={{ color: "#98c379" }}>{term.promptUser}</span>
                <span style={{ color: "#61afef" }}>{term.promptPath}</span>
                <span style={{ color: "#64748b" }}>$</span>
                <span style={{ color: "#e2e8f0" }}>
                  {termLocal >= 0
                    ? term.command.slice(
                        0,
                        Math.min(
                          term.command.length,
                          Math.ceil((termLocal / Math.max(1, fps * 0.65)) * term.command.length)
                        )
                      )
                    : term.command}
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
                {term.logs.map((lg, li) => {
                  const appearFrame = Math.round(fps * (0.62 + li * 0.22));
                  const shown = termLocal >= appearFrame;
                  const badgeBg =
                    lg.kind === "warn"
                      ? "rgba(234, 179, 8, 0.16)"
                      : lg.kind === "err"
                        ? "rgba(244, 63, 94, 0.16)"
                        : lg.kind === "info"
                          ? "rgba(97, 175, 239, 0.16)"
                          : "transparent";
                  const badgeCol =
                    lg.kind === "warn"
                      ? "#e5c07b"
                      : lg.kind === "err"
                        ? "#e06c75"
                        : lg.kind === "info"
                          ? "#61afef"
                          : "#98c379";

                  return (
                    <div
                      key={li}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 16,
                        fontFamily: "'Cascadia Mono', Consolas, Kanit, monospace",
                        fontWeight: 600,
                        fontSize: 26,
                        opacity: shown ? 0.96 : 0.1,
                      }}
                    >
                      {lg.badge && (
                        <span
                          style={{
                            padding: lg.kind === "ok" ? "0 4px" : "2px 10px",
                            borderRadius: 5,
                            background: badgeBg,
                            color: badgeCol,
                            minWidth: lg.kind === "ok" ? 26 : 74,
                            textAlign: "center",
                          }}
                        >
                          {lg.badge}
                        </span>
                      )}
                      <span style={{ color: lg.kind === "ok" ? "#98c379" : "#cbd5e1" }}>
                        {lg.text}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom VS Code Status Bar */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: 46,
                background: "rgba(12, 16, 28, 0.98)",
                borderTop: "1px solid rgba(148, 163, 184, 0.14)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 36px",
                fontFamily: "'Cascadia Mono', Consolas, monospace",
                fontWeight: 600,
                fontSize: 20,
                color: "#64748b",
              }}
            >
              <div style={{ display: "flex", gap: 28 }}>
                <span style={{ color: "#61afef" }}>{SONG_DATA.handle}</span>
                <span style={{ color: "#e5c07b" }}>● {Math.round(SONG_DATA.bpm)} BPM</span>
                <span>{SONG_DATA.fps} FPS</span>
              </div>
              <div style={{ display: "flex", gap: 28 }}>
                <span>TypeScript</span>
                <span>UTF-8</span>
              </div>
            </div>

            {/* Clean glass OLED surface (no pixel grid lines) */}
          </div>
        </div>
      </div>

      {/* Soft Cinema Optical Vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 50% 50%, transparent 50%, rgba(2, 3, 7, 0.82) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
