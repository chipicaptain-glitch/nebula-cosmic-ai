// V2 Schema & Demo Data — skill_code_lyric_mv_v2 (60fps Silky-Smooth One Dark OLED IDE)
export type TokenKindV2 =
  | "keyword" // Soft orchid purple (#c678dd) — async, function, const, return, =>
  | "fn"      // Sky cyan-blue (#61afef) — .think, .forgotten, .miss
  | "obj"     // Coral rose (#e06c75) — doYou, my, heart, you, i
  | "var"     // Warm honey amber (#e5c07b) — memory, sameDamnThing, surrender
  | "str"     // Sage mint green (#98c379) — "on a train", "the morning"
  | "strGold" // Warm golden string (#e5c07b) — "about you"
  | "comment" // Italic rose-magenta (#e879a9) — // so don't let go
  | "punct";  // Cool slate (#8b95a7) — (), ., ;, =

export interface CodeTokenV2 {
  text: string;
  kind: TokenKindV2;
  sf: number;
  ef: number;
  /** Auto-closing pair shown dimmed ahead of the caret while typing inside this token (e.g. '"', '")') */
  autoClose?: string;
  /** Optional wavy underline squiggle (subtle red or amber) */
  squiggle?: "red" | "amber";
  /** Optional Copilot ghost-text + [Tab] accept */
  tabSuggest?: { prefixLen: number; acceptFrame: number };
}

export interface AutocompleteItemV2 {
  label: string;
  meta: string;
  icon?: "str" | "fn" | "var";
}

export interface CodeLineV2 {
  lineNum: number;
  indent: number;
  startFrame: number;
  endFrame: number;
  gitStatus?: "added" | "modified";
  /** Blank visual spacer before this line (stanza separation like real code!) */
  gapBefore?: boolean;
  tokens: CodeTokenV2[];
  inlineDiag?: { level: "error" | "warn"; text: string };
  autocomplete?: {
    triggerFrame: number;
    endFrame: number;
    items: AutocompleteItemV2[];
  };
}

export interface PullbackEventV2 {
  startFrame: number;
  peakFrame: number;
  endFrame: number;
  /** Target zoom at peak pull-back (default ~0.62 to show whole IDE window!) */
  zoom?: number;
}

export interface TerminalLogV2 {
  kind: "cmd" | "warn" | "err" | "info" | "ok";
  badge?: string;
  text: string;
}

export interface TerminalFinaleV2 {
  startFrame: number;
  endFrame: number;
  promptUser: string;
  promptPath: string;
  command: string;
  logs: TerminalLogV2[];
}

export interface SongDataV2 {
  fps: number;
  durationSec: number;
  totalFrames: number;
  bpm: number;
  detectedLang: string;
  title: string;
  artist: string;
  studioName: string;
  handle: string;
  fileTab: string;
  secondaryTab: string;
  breadcrumb: string;
  beatFrames: number[];
  energy: number[];
  pullbacks: PullbackEventV2[];
  lines: CodeLineV2[];
  terminal: TerminalFinaleV2;
}

export const SONG_DATA: SongDataV2 = {
  fps: 60,
  durationSec: 18.0,
  totalFrames: 1080,
  bpm: 96,
  detectedLang: "en",
  title: "About You",
  artist: "Studio",
  studioName: "STUDIO",
  handle: "@AI_CUT",
  fileTab: "aboutYou.ts",
  secondaryTab: "memory.ts",
  breadcrumb: "src  ›  aboutYou.ts  ›  ƒ aboutYou",
  beatFrames: Array.from({ length: 28 }, (_, i) => Math.round(i * 37.5)),
  energy: Array.from({ length: 1080 }, (_, i) =>
    Number((0.22 + 0.38 * Math.abs(Math.sin(i * 0.084))).toFixed(3))
  ),
  pullbacks: [
    { startFrame: 430, peakFrame: 495, endFrame: 565, zoom: 0.62 },
  ],
  lines: [
    {
      lineNum: 1,
      indent: 0,
      gitStatus: "added",
      startFrame: 12,
      endFrame: 96,
      tokens: [
        { text: "async function ", kind: "keyword", sf: 12, ef: 44 },
        { text: "aboutYou", kind: "fn", sf: 44, ef: 68 },
        { text: "(", kind: "punct", sf: 68, ef: 72 },
        { text: "memory", kind: "var", sf: 72, ef: 90 },
        { text: ") {", kind: "punct", sf: 90, ef: 96 },
      ],
    },
    {
      lineNum: 2,
      indent: 1,
      gitStatus: "added",
      startFrame: 102,
      endFrame: 196,
      tokens: [
        { text: "doYou", kind: "obj", sf: 102, ef: 134 },
        { text: ".", kind: "punct", sf: 134, ef: 138 },
        { text: "think", kind: "fn", sf: 138, ef: 186 },
        { text: "(", kind: "punct", sf: 186, ef: 196 },
      ],
    },
    {
      lineNum: 3,
      indent: 2,
      gitStatus: "added",
      startFrame: 202,
      endFrame: 312,
      tokens: [
        { text: "i", kind: "obj", sf: 202, ef: 214 },
        { text: ".", kind: "punct", sf: 214, ef: 218 },
        { text: "have", kind: "keyword", sf: 218, ef: 242 },
        { text: ".", kind: "punct", sf: 242, ef: 246 },
        { text: "forgotten", kind: "fn", sf: 246, ef: 302 },
        { text: "(", kind: "punct", sf: 302, ef: 312 },
      ],
    },
    {
      lineNum: 4,
      indent: 3,
      gitStatus: "added",
      startFrame: 320,
      endFrame: 424,
      inlineDiag: { level: "error", text: "memory still retained" },
      tokens: [
        { text: '"about you', kind: "strGold", sf: 320, ef: 404, autoClose: '"', squiggle: "red" },
        { text: '"', kind: "strGold", sf: 404, ef: 408 },
        { text: "));", kind: "punct", sf: 408, ef: 424 },
      ],
    },
    {
      lineNum: 5,
      indent: 1,
      gapBefore: true,
      gitStatus: "modified",
      startFrame: 575,
      endFrame: 730,
      autocomplete: {
        triggerFrame: 660,
        endFrame: 722,
        items: [
          { label: '"the morning"', meta: "06:15 AM", icon: "str" },
          { label: '"the quiet"', meta: "03:00 AM", icon: "str" },
          { label: '"everywhere"', meta: "always", icon: "var" },
        ],
      },
      tokens: [
        { text: "andI", kind: "keyword", sf: 575, ef: 602 },
        { text: ".", kind: "punct", sf: 602, ef: 606 },
        { text: "miss", kind: "fn", sf: 606, ef: 632 },
        { text: "(", kind: "punct", sf: 632, ef: 636 },
        { text: "you", kind: "obj", sf: 636, ef: 656 },
        { text: ", ", kind: "punct", sf: 656, ef: 660 },
        { text: '"the morning', kind: "str", sf: 660, ef: 716, autoClose: '"' },
        { text: '"', kind: "str", sf: 716, ef: 720 },
        { text: ");", kind: "punct", sf: 720, ef: 730 },
      ],
    },
    {
      lineNum: 6,
      indent: 1,
      gitStatus: "added",
      startFrame: 742,
      endFrame: 856,
      tokens: [
        { text: "// so don't let go", kind: "comment", sf: 742, ef: 856 },
      ],
    },
    {
      lineNum: 7,
      indent: 0,
      gitStatus: "added",
      startFrame: 866,
      endFrame: 884,
      tokens: [
        { text: "}", kind: "keyword", sf: 866, ef: 884 },
      ],
    },
  ],
  terminal: {
    startFrame: 888,
    endFrame: 1080,
    promptUser: "dev@studio",
    promptPath: "~/aboutYou (main*)",
    command: "bun run aboutYou.ts",
    logs: [
      { kind: "warn", badge: "warn", text: 'memory reference "about you" cannot be freed' },
      { kind: "err", badge: "err", text: "ReferenceError: detail undefined, feeling persistent" },
      { kind: "info", badge: "info", text: 'resolved → return i.thinkAbout("you")' },
      { kind: "ok", badge: "✓", text: "compiled in 96ms · 1 eternity" },
    ],
  },
};
