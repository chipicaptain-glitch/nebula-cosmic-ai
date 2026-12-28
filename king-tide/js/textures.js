// Every texture in the game is painted here with canvas drawing. No image files.
import * as T from '../lib/three.module.min.js';
import { rng, noise2, clamp, TAU, PI } from './util.js';

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }
const R = rng(77);
const S = 512, M = 128;                         // facade layer size, one window module

/** A rectangle with round corners. Older browsers have no roundRect. */
const stone = (g, x, y, w, h, r) => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
function grime(g, w, h, n, a, dark = '40,36,30') {
  for (let k = 0; k < n; k++) { g.fillStyle = `rgba(${R.chance(.6) ? dark : '255,255,250'},${R() * a})`; const s = R.range(1, 9); g.fillRect(R() * w, R() * h, s * R.range(.5, 3), s); }
}
function streak(g, x, y, w, h, a) { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(48,44,36,${a})`); q.addColorStop(1, 'rgba(48,44,36,0)'); g.fillStyle = q; g.fillRect(x, y, w, h); }
const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;

// A window: the glass area shows the lit room behind it; the shader decides if the light is on.
function pane(g, m, x, y, w, h, o = {}) {
  g.fillStyle = 'rgba(20,20,22,.5)'; g.fillRect(x - 3, y - 4, w + 6, h + 7);
  g.fillStyle = o.frame || '#d8d4c8'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
  const q = g.createLinearGradient(0, y, 0, y + h), b = R.range(150, 235); q.addColorStop(0, grey(b | 0)); q.addColorStop(.55, grey(b * .72 | 0)); q.addColorStop(1, grey(b * .45 | 0));
  g.fillStyle = q; g.fillRect(x, y, w, h);
  const t = R();
  if (t < .35) { g.fillStyle = `rgba(${R.pick(['214,190,150', '190,120,90', '150,176,168', '222,214,196'])},.9)`; const c = w * R.range(.2, .42); g.fillRect(x, y, c, h); g.fillRect(x + w - c * .8, y, c * .8, h); g.fillStyle = 'rgba(0,0,0,.14)'; for (let k = 0; k < 6; k++) g.fillRect(x + k * c / 6, y, 1.5, h); }
  else if (t < .5) { g.fillStyle = 'rgba(236,228,206,.92)'; g.fillRect(x, y, w, h * R.range(.25, .7)); g.fillStyle = 'rgba(0,0,0,.12)'; for (let k = 0; k < h; k += 5) g.fillRect(x, y + k, w, 1); }
  else if (t < .72) { g.fillStyle = 'rgba(40,34,30,.75)'; const bx = x + R() * w * .6, bw = w * R.range(.15, .4), bh = h * R.range(.2, .55); g.fillRect(bx, y + h - bh, bw, bh); g.fillRect(x + R() * w * .8, y + h * .5, 5, h * .5); }
  m.fillStyle = '#fff'; m.fillRect(x, y, w, h);
  g.fillStyle = o.frame || '#d8d4c8'; m.fillStyle = '#000';
  const nx = o.nx ?? 1, ny = o.ny ?? 0, f = o.f ?? 3;
  for (let k = 1; k <= nx; k++) { g.fillRect(x + w * k / (nx + 1) - f / 2, y, f, h); m.fillRect(x + w * k / (nx + 1) - f / 2, y, f, h); }
  for (let k = 1; k <= ny; k++) { g.fillRect(x, y + h * k / (ny + 1) - f / 2, w, f); m.fillRect(x, y + h * k / (ny + 1) - f / 2, w, f); }
}
function acUnit(g, x, y) { g.fillStyle = '#c9c8c0'; g.fillRect(x, y, 26, 18); g.fillStyle = '#6d6f6c'; g.beginPath(); g.arc(x + 10, y + 9, 7, 0, TAU); g.fill(); g.fillStyle = '#8d8f8a'; g.fillRect(x + 20, y + 3, 4, 12); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y + 18, 26, 3); }

const FAC = [
  (g, m) => {                                   // 0 shuttered shophouse
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * M, y = j * M, sh = R.pick(['#6d8f82', '#8b6f4e', '#58757f', '#93a08c', '#7a5a46']);
      for (const a of [18, 72]) {
        pane(g, m, x + a, y + 30, 38, 72, { nx: 1, ny: 2, f: 2.5 });
        g.fillStyle = sh; const open = R.chance(.55);
        if (open) { g.fillRect(x + a - 11, y + 28, 10, 76); g.fillRect(x + a + 39, y + 28, 10, 76); g.fillStyle = 'rgba(0,0,0,.28)'; for (let k = 0; k < 74; k += 5) { g.fillRect(x + a - 10, y + 30 + k, 8, 2); g.fillRect(x + a + 40, y + 30 + k, 8, 2); } }
        else { g.fillRect(x + a, y + 30, 38, 72); m.fillStyle = '#000'; m.fillRect(x + a, y + 30, 38, 72); g.fillStyle = 'rgba(0,0,0,.28)'; for (let k = 0; k < 70; k += 5) g.fillRect(x + a + 2, y + 32 + k, 34, 2); g.fillRect(x + a + 18, y + 30, 2, 72); }
        g.fillStyle = '#f3efe4'; g.fillRect(x + a - 6, y + 22, 50, 5); g.fillRect(x + a - 5, y + 103, 48, 5); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + a - 5, y + 108, 48, 3); streak(g, x + a - 2, y + 110, 40, 18, .22);
      }
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, M, 6); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, y + 6, M, 3);
    }
  },
  (g, m) => {                                   // 1 wide windows and louvres
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * M, y = j * M;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 12, y + 20, 104, 12); g.fillStyle = '#efeadd'; for (let k = 0; k < 9; k++) g.fillRect(x + 14 + k * 11.4, y + 20, 6, 12);
      pane(g, m, x + 14, y + 38, 100, 54, { nx: 3, ny: 0, frame: R.pick(['#5a615e', '#e4dfd2', '#7b5a41']) });
      g.fillStyle = '#e9e3d4'; g.fillRect(x + 8, y + 95, 112, 6); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 8, y + 101, 112, 4);
      if (R.chance(.45)) acUnit(g, x + R.range(12, 86), y + 104);
      if (R.chance(.3)) { g.fillStyle = '#5f7f4a'; for (let k = 0; k < 14; k++) g.fillRect(x + 14 + R() * 96, y + 86 + R() * 9, 8, 6); }
      streak(g, x + 10, y, 14, 60, .12); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y, M, 3); g.fillRect(x, y, 3, M);
    }
  },
  (g, m) => {                                   // 2 deco fins with balconies
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * M, y = j * M;
      if (i % 2) {
        g.fillStyle = 'rgba(28,28,26,.72)'; g.fillRect(x + 10, y + 18, 108, 96); pane(g, m, x + 24, y + 26, 34, 84, { nx: 0, ny: 1 }); pane(g, m, x + 68, y + 34, 40, 50, { nx: 1 });
        g.fillStyle = '#efe9da'; g.fillRect(x + 6, y + 82, 116, 5); g.fillRect(x + 6, y + 110, 116, 8); for (let k = 0; k < 15; k++) g.fillRect(x + 8 + k * 8, y + 84, 2.5, 28);
      } else {
        pane(g, m, x + 40, y + 26, 48, 78, { nx: 1, ny: 3, f: 2.5 });
        for (const a of [10, 22, 98, 110]) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + a, y, 5, M); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + a + 5, y, 4, M); }
        g.fillStyle = '#efe9da'; g.fillRect(x + 34, y + 106, 60, 5);
      }
      g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, y, M, 2);
    }
  },
  (g, m) => {                                   // 3 apartment balconies
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * M, y = j * M;
      g.fillStyle = 'rgba(30,30,30,.55)'; g.fillRect(x + 8, y + 10, 112, 104); pane(g, m, x + 16, y + 20, 48, 92, { nx: 1, frame: '#b9bcb6' }); pane(g, m, x + 78, y + 30, 34, 44, { nx: 0, frame: '#b9bcb6' });
      if (R.chance(.5)) acUnit(g, x + 82, y + 84);
      if (R.chance(.45)) for (let k = 0; k < 6; k++) { g.fillStyle = R.pick(['#d8563f', '#e8e2d2', '#4b8fa0', '#e2b04a', '#7a9a62', '#b7a3c0']); g.fillRect(x + 14 + k * 17, y + 52, 13, R.range(14, 26)); }
      g.fillStyle = '#e9e6dc'; g.fillRect(x + 3, y + 78, 122, 5); g.fillStyle = 'rgba(220,222,214,.78)'; g.fillRect(x + 4, y + 88, 120, 28); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 3, y + 116, 122, 6);
      g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y, 5, M);
    }
  },
  (g, m) => {                                   // 4 ribbon windows
    for (let j = 0; j < 4; j++) { const y = j * M; for (let i = 0; i < 4; i++) pane(g, m, i * M + 1, y + 34, M - 2, 60, { nx: 3, frame: '#7d8684', f: 3 }); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y + 94, S, 4); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, y + 30, S, 3); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(i * 64, y + 98, 2, 64); } }
  },
  (g, m) => {                                   // 5 glass curtain wall
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * M, y = j * M; pane(g, m, x + 1, y + 26, M - 2, 100, { nx: 1, frame: '#4d5f63', f: 4 });
      g.fillStyle = '#5b767b'; g.fillRect(x, y, M, 26); m.fillStyle = '#9a9a9a'; m.fillRect(x, y + 3, M, 22); g.fillStyle = '#c3cfce'; g.fillRect(x, y, M, 3); g.fillRect(x, y, 3, M); m.fillStyle = '#000'; m.fillRect(x, y, 3, M);
    }
  },
  (g, m) => {                                   // 6 metal bands
    for (let j = 0; j < 4; j++) { const y = j * M; for (let i = 0; i < 4; i++) pane(g, m, i * M, y + 48, M, 68, { nx: 1, frame: '#3f4a4c', f: 3 }); for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.4)'; g.fillRect(0, y + 4 + k * 8, S, 5); } g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y + 44, S, 5); }
  },
  (g, m) => {                                   // 7 deep concrete grid
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * M, y = j * M; g.fillStyle = 'rgba(24,26,26,.6)'; g.fillRect(x + 16, y + 16, 96, 98); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(x + 112, y + 16); g.lineTo(x + 112, y + 114); g.lineTo(x + 104, y + 108); g.lineTo(x + 104, y + 26); g.fill(); g.fillRect(x + 16, y + 106, 96, 8);
      pane(g, m, x + 26, y + 28, 76, 76, { nx: 1, ny: 0, frame: '#515a59' }); streak(g, x + 12, y + 114, 100, 14, .2);
    }
  },
  (g, m) => {                                   // 8 glass balconies
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * M, y = j * M; if ((i + j) % 2) { g.fillStyle = 'rgba(26,28,28,.6)'; g.fillRect(x + 4, y + 12, 120, 104); pane(g, m, x + 10, y + 20, 108, 92, { nx: 2, frame: '#6a7270' }); g.fillStyle = 'rgba(150,190,188,.55)'; g.fillRect(x + 2, y + 80, 124, 36); g.fillStyle = '#e8ebe6'; g.fillRect(x + 2, y + 77, 124, 4); g.fillRect(x, y + 116, M, 7); }
      else { pane(g, m, x + 20, y + 26, 88, 72, { nx: 1, frame: '#6a7270' }); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x, y + 116, M, 4); }
    }
  },
  (g, m) => {                                   // 9 corrugated metal
    for (let x = 0; x < S; x += 8) { g.fillStyle = 'rgba(255,255,255,.32)'; g.fillRect(x, 0, 3, S); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 4, 0, 3, S); }
    for (let j = 0; j < 4; j++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, j * M, S, 3); }
    for (let k = 0; k < 46; k++) { const x = R() * S, y = R() * S, h = R.range(20, 120); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, 'rgba(132,72,32,.5)'); q.addColorStop(1, 'rgba(132,72,32,0)'); g.fillStyle = q; g.fillRect(x, y, R.range(3, 13), h); }
    for (const i of [0, 2]) pane(g, m, i * M + 18, 38, 92, 40, { nx: 3, ny: 1, frame: '#4b4f4d' });
  },
  (g, m) => {                                   // 10 brick with arched windows
    for (let y = 0; y < S; y += 9) for (let x = -20 + (y / 9 % 2) * 10; x < S; x += 20) { const v = R.range(-26, 26); g.fillStyle = v > 0 ? `rgba(255,236,210,${v / 100})` : `rgba(50,20,10,${-v / 80})`; g.fillRect(x, y, 19, 8); }
    g.fillStyle = 'rgba(210,190,165,.4)'; for (let y = 8; y < S; y += 9) g.fillRect(0, y, S, 1.2);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if ((i + j * 3) % 3 !== 2) {
      const x = i * M + 30, y = j * M + 34; pane(g, m, x, y, 68, 66, { nx: 3, ny: 3, frame: '#3e4442', f: 2.5 }); g.strokeStyle = 'rgba(70,30,18,.85)'; g.lineWidth = 9; g.beginPath(); g.arc(x + 34, y + 8, 40, PI * 1.08, PI * 1.92); g.stroke(); g.fillStyle = '#cdbfa6'; g.fillRect(x - 6, y + 68, 80, 6);
    }
  },
  (g, m) => {                                   // 11 villa stucco
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * M, y = j * M; if ((i + j) % 2 === 0) { pane(g, m, x + 26, y + 26, 76, 72, { nx: 1, ny: 1, frame: '#6b4a34', f: 4 }); g.fillStyle = '#6b4a34'; g.fillRect(x + 18, y + 100, 92, 6); } else if (R.chance(.6)) { pane(g, m, x + 46, y + 34, 36, 50, { nx: 1, frame: '#6b4a34' }); } g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(x, y, M, 3); }
  },
  (g, m) => shops(g, m, 0), (g, m) => shops(g, m, 1),
  (g, m) => {                                   // 14 lobby glass, two rows
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      const x = i * M, y = r * 256; g.fillStyle = '#d9c9a4'; g.fillRect(x + 12, y + 26, 104, 226); const q = g.createLinearGradient(0, y + 26, 0, y + 252); q.addColorStop(0, '#fff2d2'); q.addColorStop(.5, '#d9b984'); q.addColorStop(1, '#7d654a'); g.fillStyle = q; g.fillRect(x + 12, y + 26, 104, 226);
      g.fillStyle = 'rgba(70,52,38,.6)'; if (r) { g.fillRect(x + 30, y + 176, 60, 60); g.fillStyle = 'rgba(60,110,74,.8)'; g.beginPath(); g.arc(x + 88, y + 170, 18, 0, TAU); g.fill(); } else { g.fillRect(x + 40, y + 90, 46, 160); g.fillStyle = '#efe0bb'; g.fillRect(x + 46, y + 98, 34, 146); }
      m.fillStyle = '#fff'; m.fillRect(x + 12, y + 26, 104, 226); g.fillStyle = '#4c5553'; m.fillStyle = '#000'; for (const a of [12, 62, 112]) { g.fillRect(x + a, y + 26, 4, 226); m.fillRect(x + a, y + 26, 4, 226); } g.fillRect(x + 12, y + 84, 104, 4); m.fillRect(x + 12, y + 84, 104, 4);
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, y + 20, M, 6); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 10, y + 26, 2, 230);
    }
  },
  (g) => { for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(0, k * M, S, 2); g.fillRect(k * M, 0, 2, S); } for (let k = 0; k < 26; k++) streak(g, R() * S, R() * S, R.range(4, 26), R.range(40, 160), R.range(.04, .17)); },
];
function shops(g, m, kind) {                    // two rows of four shopfronts
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
    const x = i * M, y = r * 256, t = (i + r * 2 + kind * 3) % 4;
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, y, M, 34); g.fillStyle = '#8a8a80'; g.fillRect(x, y + 32, M, 4);
    if (t === 0) {                              // roller shutter
      const c = R.pick(['#8f9a98', '#7f8f86', '#a59a86', '#6f7f8a']); g.fillStyle = c; g.fillRect(x + 8, y + 38, 112, 216); for (let k = 0; k < 216; k += 9) { g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(x + 8, y + 38 + k, 112, 3); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 8, y + 42 + k, 112, 2); }
      g.strokeStyle = R.pick(['rgba(230,90,50,.75)', 'rgba(40,150,150,.8)', 'rgba(240,190,60,.8)']); g.lineWidth = 8; g.beginPath(); g.moveTo(x + 20, y + 190); g.bezierCurveTo(x + 40, y + 110, x + 60, y + 220, x + 76, y + 140); g.bezierCurveTo(x + 88, y + 90, x + 100, y + 200, x + 112, y + 130); g.stroke();
    } else {
      const q = g.createLinearGradient(0, y + 38, 0, y + 254); q.addColorStop(0, '#fff4d8'); q.addColorStop(.6, '#e2c08a'); q.addColorStop(1, '#8c6b48'); g.fillStyle = q; g.fillRect(x + 6, y + 38, 116, 216); m.fillStyle = '#fff'; m.fillRect(x + 6, y + 38, 116, 216);
      for (let s = 0; s < 4; s++) { const sy = y + 84 + s * 38; g.fillStyle = '#6d5138'; g.fillRect(x + 10, sy + 22, t === 2 ? 60 : 108, 4); for (let k = 0; k < (t === 2 ? 7 : 13); k++) { g.fillStyle = R.pick(['#d8472f', '#2f8f8a', '#f0b63c', '#f3ead6', '#4d7f46', '#3d6a94', '#e07a3a', '#8d4a6a']); const hh = R.range(9, 21); g.fillRect(x + 12 + k * 8.2, sy + 22 - hh, 6.5, hh); } }
      g.fillStyle = '#3f3a34'; m.fillStyle = '#000';
      if (t === 2) { g.fillRect(x + 72, y + 38, 5, 216); m.fillRect(x + 72, y + 38, 5, 216); g.fillStyle = '#7b5636'; g.fillRect(x + 78, y + 66, 44, 188); m.fillRect(x + 78, y + 66, 44, 188); g.fillStyle = '#f7e6bd'; g.fillRect(x + 86, y + 78, 28, 90); m.fillStyle = '#fff'; m.fillRect(x + 86, y + 78, 28, 90); }
      if (t === 1) { g.fillStyle = 'rgba(120,70,40,.95)'; g.fillRect(x + 8, y + 194, 112, 60); m.fillRect(x + 8, y + 194, 112, 60); g.fillStyle = '#e9ddc2'; g.fillRect(x + 6, y + 188, 116, 7); }
      g.fillStyle = '#3f3a34'; m.fillStyle = '#000'; for (const a of [4, 120]) { g.fillRect(x + a, y + 36, 5, 220); m.fillRect(x + a, y + 36, 5, 220); }
    }
    g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(x, y + 36, M, 8);
  }
}

const GR = {                                    // ground layers
  asphalt(g) { g.fillStyle = '#53585a'; g.fillRect(0, 0, S, S); for (let k = 0; k < 5200; k++) { const v = R.int(58, 118); g.fillStyle = `rgba(${v},${v + 2},${v + 2},.5)`; g.fillRect(R() * S, R() * S, R.range(1, 2.6), R.range(1, 2.6)); } for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(38,42,44,${R.range(.1, .3)})`; g.fillRect(R() * S, R() * S, R.range(30, 130), R.range(20, 90)); } g.strokeStyle = 'rgba(28,30,32,.5)'; for (let k = 0; k < 9; k++) { g.lineWidth = R.range(1, 2.4); let x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 7; q++) { x += R.range(-34, 34); y += R.range(-34, 34); g.lineTo(x, y); } g.stroke(); } },
  lines(g, w, wet) { const px = S / w; return (x, lw, col, dash) => { g.fillStyle = col; if (!dash) g.fillRect(x * px - lw * px / 2, 0, lw * px, S); else for (let y = 0; y < w; y += dash * 2) g.fillRect(x * px - lw * px / 2, y * px, lw * px, dash * px); }; },
};
function wear(g) { for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(74,79,81,${R() * .5})`; g.fillRect(R() * S, R() * S, R.range(1, 7), R.range(1, 7)); } }
const GROUND = [
  g => { GR.asphalt(g); const l = GR.lines(g, 17); for (const x of [4.4, 12.6]) l(x, .16, 'rgba(236,234,222,.85)', 17 / 8); l(8.32, .13, '#d9a63a'); l(8.68, .13, '#d9a63a'); l(.5, .14, 'rgba(236,234,222,.8)'); l(16.5, .14, 'rgba(236,234,222,.8)'); for (const x of [2.45, 6.1, 10.9, 14.55]) { const q = g.createLinearGradient((x - 1.3) * 30, 0, (x + 1.3) * 30, 0); q.addColorStop(0, 'rgba(34,37,39,0)'); q.addColorStop(.5, 'rgba(34,37,39,.3)'); q.addColorStop(1, 'rgba(34,37,39,0)'); g.fillStyle = q; g.fillRect((x - 1.3) * 30, 0, 78, S); } wear(g); },
  g => { GR.asphalt(g); const l = GR.lines(g, 12); l(6, .15, 'rgba(236,234,222,.85)', 1.5); for (const x of [2.15, 9.85]) l(x, .1, 'rgba(236,234,222,.45)', 3); for (const x of [.22, 11.78]) l(x, .16, 'rgba(214,166,58,.75)'); g.fillStyle = 'rgba(30,33,35,.85)'; g.beginPath(); g.arc(170, 300, 15, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,124,124,.7)'; g.lineWidth = 2; g.stroke(); wear(g); },
  g => { GR.asphalt(g); },
  g => zebra(g, 17), g => zebra(g, 12),
  g => {                                        // 5 pavement, u runs from kerb to wall
    g.fillStyle = '#b3aea1'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 32) for (let x = 40; x < S; x += 32) { const v = R.int(-14, 14); g.fillStyle = `rgb(${182 + v},${176 + v},${162 + v})`; g.fillRect(x + 1, y + 1, 30, 30); }
    g.fillStyle = '#d3a640'; g.fillRect(168, 0, 40, S); g.fillStyle = '#b98b2c'; for (let y = 4; y < S; y += 11) for (let x = 173; x < 206; x += 11) { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
    g.fillStyle = '#c9c6bb'; g.fillRect(0, 0, 36, S); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(36, 0, 3, S); for (let y = 0; y < S; y += 64) g.fillRect(0, y, 36, 2); grime(g, S, S, 260, .13);
  },
  g => { g.fillStyle = '#a9a69c'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 64) for (let x = 0; x < S; x += 64) { const v = R.int(-12, 12), w = (x / 64 + y / 64) % 4 === 0 ? -26 : 0; g.fillStyle = `rgb(${176 + v + w},${171 + v + w},${158 + v + w})`; g.fillRect(x + 1.5, y + 1.5, 61, 61); } grime(g, S, S, 240, .1); },
  g => { g.fillStyle = '#6c7748'; g.fillRect(0, 0, S, S); for (let k = 0; k < 9000; k++) { g.fillStyle = `rgba(${R.int(78, 142)},${R.int(98, 142)},${R.int(52, 84)},.55)`; g.fillRect(R() * S, R() * S, 1.6, R.range(2, 7)); } for (let k = 0; k < 26; k++) { g.fillStyle = 'rgba(134,122,70,.12)'; g.beginPath(); g.arc(R() * S, R() * S, R.range(14, 46), 0, TAU); g.fill(); } },
  g => { g.fillStyle = '#96765a'; g.fillRect(0, 0, S, S); for (let k = 0; k < 5200; k++) { const v = R.int(-30, 30); g.fillStyle = `rgba(${150 + v},${116 + v},${88 + v},.6)`; g.fillRect(R() * S, R() * S, R.range(1, 5), R.range(1, 4)); } grime(g, S, S, 160, .16); },
  g => { g.fillStyle = '#9b9a92'; g.fillRect(0, 0, S, S); grime(g, S, S, 1500, .1); g.fillStyle = 'rgba(40,40,38,.45)'; for (const a of [0, 256]) { g.fillRect(a, 0, 3, S); g.fillRect(0, a, S, 3); } for (let k = 0; k < 9; k++) { const x = R() * S, y = R() * S, r = R.range(14, 50), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(40,36,30,.3)'); q.addColorStop(1, 'rgba(40,36,30,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } },
  g => {                                        // 10 old brick pavement
    g.fillStyle = '#8b6c56'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 16) for (let x = 36 - (y / 16 % 2) * 16; x < S; x += 32) { const v = R.int(-22, 22); g.fillStyle = `rgb(${158 + v},${112 + v * .8 | 0},${86 + v * .7 | 0})`; g.fillRect(x + 1, y + 1, 30, 14); }
    g.fillStyle = '#b9ae98'; g.fillRect(0, 0, 36, S); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(36, 0, 3, S); for (let y = 0; y < S; y += 52) g.fillRect(0, y, 36, 2); grime(g, S, S, 300, .15);
  },
  g => { g.fillStyle = '#7d7a70'; g.fillRect(0, 0, S, S); for (let j = 0; j < 11; j++) { let x = -R() * 40; while (x < S) { const w = R.range(36, 78), v = R.int(-20, 20); g.fillStyle = `rgb(${142 + v},${138 + v},${124 + v})`; g.beginPath(); stone(g, x + 2, j * 46.5 + 2, w - 4, 42.5, 7); g.fill(); x += w; } } for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(70,98,58,.22)'; g.beginPath(); g.arc(R() * S, R() * S, R.range(6, 26), 0, TAU); g.fill(); } grime(g, S, S, 300, .14); },
  g => { for (let x = 0; x < S; x += 32) { const v = R.int(-22, 22); g.fillStyle = `rgb(${142 + v},${110 + v},${78 + v})`; g.fillRect(x, 0, 32, S); g.fillStyle = 'rgba(30,20,12,.6)'; g.fillRect(x, 0, 2.5, S); g.fillStyle = 'rgba(60,40,24,.25)'; for (let k = 0; k < 9; k++) g.fillRect(x + R() * 28, R() * S, 1.5, R.range(30, 160)); } },
  g => { g.fillStyle = '#d9c491'; g.fillRect(0, 0, S, S); for (let k = 0; k < 7000; k++) { const v = R.int(-24, 20); g.fillStyle = `rgba(${220 + v},${198 + v},${150 + v},.6)`; g.fillRect(R() * S, R() * S, R.range(1, 3), 1.5); } g.strokeStyle = 'rgba(180,152,100,.25)'; g.lineWidth = 4; for (let y = 10; y < S; y += 34) { g.beginPath(); for (let x = 0; x <= S; x += 16) g.lineTo(x, y + Math.sin(x / S * TAU * 2 + y) * 6); g.stroke(); } },
  g => { g.fillStyle = '#5b5743'; g.fillRect(0, 0, S, S); for (let k = 0; k < 2600; k++) { const v = R.int(-22, 22); g.fillStyle = `rgba(${92 + v},${88 + v},${66 + v},.6)`; g.fillRect(R() * S, R() * S, R.range(2, 9), R.range(2, 6)); } },
  g => { g.fillStyle = '#2f8a80'; g.fillRect(0, 0, S, S); g.strokeStyle = '#f1ead6'; g.lineWidth = 9; g.strokeRect(26, 26, S - 52, S - 52); g.beginPath(); g.moveTo(26, S / 2); g.lineTo(S - 26, S / 2); g.stroke(); g.beginPath(); g.arc(S / 2, S / 2, 52, 0, TAU); g.stroke(); g.fillStyle = 'rgba(217,118,60,.75)'; g.beginPath(); g.arc(S / 2, S / 2, 47, 0, TAU); g.fill(); grime(g, S, S, 500, .14); },
];
function zebra(g, w) {                          // v=0 at the junction, looking towards it: incoming lanes on the left
  GR.asphalt(g); const px = S / w, py = S / 5; g.fillStyle = 'rgba(238,236,226,.88)';
  for (let x = .7; x < w - .6; x += 1.15) g.fillRect(x * px, .7 * py, .62 * px, 2.5 * py);
  g.fillRect(.4 * px, 4.15 * py, (w / 2 - .6) * px, .42 * py); wear(g);
}
export const GL = { AVE: 0, ST: 1, ASPH: 2, XAVE: 3, XST: 4, WALK: 5, PLAZA: 6, GRASS: 7, DIRT: 8, APRON: 9, COBBLE: 10, STONE: 11, WOOD: 12, SAND: 13, MUD: 14, COURT: 15 };

function arrayTex(list, base, aniso) {
  const n = list.length, data = new Uint8Array(S * S * 4 * n);
  list.forEach((fn, k) => {
    const [c, g] = canvas(S, S), [c2, m] = canvas(S, S);
    if (base) { g.fillStyle = '#ece8de'; g.fillRect(0, 0, S, S); grime(g, S, S, 700, .1); }
    m.fillStyle = '#000'; m.fillRect(0, 0, S, S);
    fn(g, m);
    const a = g.getImageData(0, 0, S, S).data, b = m.getImageData(0, 0, S, S).data, o = k * S * S * 4;
    for (let i = 0; i < a.length; i += 4) { data[o + i] = a[i]; data[o + i + 1] = a[i + 1]; data[o + i + 2] = a[i + 2]; data[o + i + 3] = b[i]; }
    c.width = c2.width = 1;
  });
  const t = new T.DataArrayTexture(data, S, S, n);
  t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export const facadeArray = a => arrayTex(FAC, true, a);
export const groundArray = a => arrayTex(GROUND, false, a);

/* ---------- tileable noise and water ripples ---------- */
function tileNoise(n, per, seed) {
  const g = []; const r = rng(seed); for (let k = 0; k < per * per; k++) g.push(r());
  return (x, y) => { x = x / n * per; y = y / n * per; const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = (a, b) => g[((b % per + per) % per) * per + (a % per + per) % per]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
}
export function noiseTex() {                    // R fine grain, G medium, B broad blotches, A fbm clouds
  const n = 256, d = new Uint8Array(n * n * 4), a = tileNoise(n, 128, 1), b = tileNoise(n, 32, 2), c = tileNoise(n, 8, 3), e = tileNoise(n, 16, 4), f = tileNoise(n, 64, 5), h = tileNoise(n, 4, 6);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4; d[i] = 255 * (.6 * a(x, y) + .4 * R()); d[i + 1] = 255 * (.6 * b(x, y) + .4 * f(x, y)); d[i + 2] = 255 * (.65 * c(x, y) + .35 * e(x, y));
    d[i + 3] = 255 * clamp(.42 * h(x, y) + .28 * c(x, y) + .16 * e(x, y) + .09 * b(x, y) + .05 * f(x, y), 0, 1);
  }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function rippleTex() {
  const n = 256, d = new Uint8Array(n * n * 4), a = tileNoise(n, 12, 11), b = tileNoise(n, 26, 12), c = tileNoise(n, 54, 13), h = (x, y) => a(x, y) * .55 + b(x, y) * .3 + c(x, y) * .15;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, dx = (h(x + 1, y) - h(x - 1, y)) * 7, dy = (h(x, y + 1) - h(x, y - 1)) * 7; d[i] = 127 + 127 * clamp(dx, -1, 1); d[i + 1] = 127 + 127 * clamp(dy, -1, 1); d[i + 2] = 255 * h(x, y); d[i + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function toTex(c, o = {}) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = o.aniso || 4; return t; }

/* ---------- leaves: broad cluster, feathery cluster, palm frond, dense canopy ---------- */
export function leafTex() {
  const [c, g] = canvas(512, 512);
  const leaf = (x, y, l, w, a, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -w, l, 0); g.quadraticCurveTo(l * .5, w, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,255,220,.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(l, 0); g.stroke(); g.restore(); };
  const tone = () => { const v = R(); return `rgb(${70 + v * 70 | 0},${112 + v * 74 | 0},${46 + v * 40 | 0})`; };
  for (let k = 0; k < 210; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 92; leaf(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, R.range(18, 32), R.range(5, 9), a + R.range(-1.2, 1.2), tone()); }
  for (let k = 0; k < 30; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 60, x = 384 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, dir = a + R.range(-.9, .9); for (let q = 0; q < 9; q++) for (const s of [-1, 1]) leaf(x + Math.cos(dir) * q * 6, y + Math.sin(dir) * q * 6, 13, 2.8, dir + s * 1.0, tone()); }
  for (let q = 0; q < 46; q++) for (const s of [-1, 1]) leaf(10 + q * 5.2, 384, 58 * Math.sin((q + 6) / 52 * PI) + 8, 3.4, s * (.95 - q * .008), tone()); g.strokeStyle = '#8c8a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(4, 384); g.lineTo(250, 384); g.stroke();
  for (let k = 0; k < 420; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 108; leaf(384 + Math.cos(a) * r, 384 + Math.sin(a) * r, R.range(12, 22), R.range(4, 7), R() * TAU, tone()); }
  const t = toTex(c); return t;
}
/* ---------- soft particle shapes: puff, glow, ring, streak ---------- */
export function particleTex() {
  const [c, g] = canvas(256, 256), rad = (x, y, r, st) => { const q = g.createRadialGradient(x, y, 0, x, y, r); st.forEach(([o, a]) => q.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  for (let k = 0; k < 34; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 34; rad(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, R.range(12, 26), [[0, .2], [1, 0]]); }
  rad(192, 64, 62, [[0, 1], [.12, .8], [.4, .18], [1, 0]]);
  rad(64, 192, 62, [[0, 0], [.66, 0], [.8, .85], [.94, 0], [1, 0]]);
  for (let k = 0; k < 24; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 44; rad(192 + Math.cos(a) * r, 192 + Math.sin(a) * r, R.range(3, 9), [[0, .9], [1, 0]]); }
  const t = new T.CanvasTexture(c); return t;
}
export function glowTex() { const [c, g] = canvas(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.55)'); q.addColorStop(.6, 'rgba(255,255,255,.13)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }
export function beamTex() { const [c, g] = canvas(128, 256); const d = g.createImageData(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const v = y / 255, w = .16 + v * .8, e = Math.abs(x / 127 * 2 - 1) / w, a = Math.max(0, 1 - e * e) * Math.pow(1 - v, 1.4) * Math.min(1, v * 7); const i = (y * 128 + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * a; } g.putImageData(d, 0, 0); return new T.CanvasTexture(c); }

/* ---------- shop signs, blade signs, billboards ---------- */
const ICON = {
  fish(g) { g.beginPath(); g.ellipse(0, 0, 26, 14, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(20, 0); g.lineTo(40, -14); g.lineTo(40, 14); g.fill(); },
  bowl(g) { g.beginPath(); g.arc(0, -2, 28, 0, PI); g.fill(); g.fillRect(-12, 24, 24, 5); g.lineWidth = 4; for (const a of [-12, 0, 12]) { g.beginPath(); g.moveTo(a, -8); g.quadraticCurveTo(a + 7, -17, a, -26); g.stroke(); } },
  umbrella(g) { g.beginPath(); g.arc(0, 2, 30, PI, TAU); g.fill(); g.fillRect(-2, 0, 4, 26); g.lineWidth = 4; g.beginPath(); g.arc(6, 26, 6, 0, PI); g.stroke(); },
  gear(g) { for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * PI / 4); g.fillRect(-6, -30, 12, 14); g.restore(); } g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.arc(0, 0, 8, 0, TAU, true); g.fill(); },
  boat(g) { g.beginPath(); g.moveTo(-34, 4); g.quadraticCurveTo(-22, 24, 0, 24); g.quadraticCurveTo(26, 22, 38, -8); g.quadraticCurveTo(20, 8, -34, 4); g.fill(); g.fillRect(-10, -18, 24, 5); g.fillRect(-8, -14, 3, 18); g.fillRect(9, -14, 3, 18); },
  cat(g) { g.beginPath(); g.arc(0, 4, 21, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-20, -4); g.lineTo(-18, -28); g.lineTo(-3, -14); g.fill(); g.beginPath(); g.moveTo(20, -4); g.lineTo(18, -28); g.lineTo(3, -14); g.fill(); },
  leaf(g) { g.beginPath(); g.moveTo(-26, 22); g.quadraticCurveTo(-26, -26, 26, -26); g.quadraticCurveTo(28, 24, -26, 22); g.fill(); },
  moon(g) { g.beginPath(); g.arc(0, 0, 26, .7, TAU - .7); g.arc(12, 0, 20, TAU - .95, .95, true); g.fill(); },
  drop(g) { g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(26, 0, 22, 28, 0, 28); g.bezierCurveTo(-22, 28, -26, 0, 0, -30); g.fill(); },
  key(g) { g.beginPath(); g.arc(-16, 0, 14, 0, TAU); g.arc(-16, 0, 6, 0, TAU, true); g.fill(); g.fillRect(-4, -4, 38, 8); g.fillRect(20, 0, 6, 14); g.fillRect(29, 0, 5, 10); },
  cup(g) { g.beginPath(); g.moveTo(-20, -16); g.lineTo(16, -16); g.lineTo(11, 24); g.lineTo(-15, 24); g.fill(); g.lineWidth = 5; g.beginPath(); g.arc(17, 0, 10, -1.3, 1.5); g.stroke(); },
  heart(g) { g.beginPath(); g.moveTo(0, 26); g.bezierCurveTo(-42, -4, -24, -34, 0, -12); g.bezierCurveTo(24, -34, 42, -4, 0, 26); g.fill(); },
  gecko(g) { g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, -22); g.quadraticCurveTo(10, -4, 0, 12); g.quadraticCurveTo(-10, 26, 14, 30); g.stroke(); g.beginPath(); g.ellipse(-8, -26, 11, 8, .6, 0, TAU); g.fill(); g.lineWidth = 5; for (const [a, b, c, d] of [[0, -14, 20, -22], [0, -12, -20, -4], [4, 6, 22, 12], [0, 8, -20, 16]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } },
  crown(g) { g.beginPath(); g.moveTo(-28, 20); g.lineTo(-32, -16); g.lineTo(-14, 2); g.lineTo(0, -24); g.lineTo(14, 2); g.lineTo(32, -16); g.lineTo(28, 20); g.fill(); },
  star(g) { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 12 : 29, a = k * PI / 5 - PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); },
  wrench(g) { g.save(); g.rotate(.75); g.fillRect(-6, -14, 12, 44); g.beginPath(); g.arc(0, -20, 15, .3, PI - .3, true); g.arc(0, -26, 8, PI - .3, .3); g.fill(); g.restore(); },
};
const SIGNS = [   // text, icon, ground, ink. The first ones are the named shops.
  ['TACKLE & PAWN', 'fish', '#0f3d42', '#ffd36b'], ['FRESH COAT', 'drop', '#e8472e', '#fff6df'], ['THREADBARE', 'star', '#f3e6c6', '#b5341f'], ['NOODLE BOAT', 'bowl', '#b5281c', '#ffe9b0'],
  ['OLD QUAY CLINIC', 'heart', '#f4f3ea', '#17807a'], ['MONSOON MOTORS', 'wrench', '#0e5f63', '#ffe08a'], ['PORT AUTHORITY', 'crown', '#1c2b33', '#e4c67c'], ['HARBOUR POLICE', 'star', '#143a52', '#eaf4f2'],
  ['LUCKY EEL', 'fish', '#17323a', '#7ff0d0'], ['MANGO 24', 'leaf', '#f2a51e', '#53300a'], ['WET SOCKS LAUNDRY', 'drop', '#dff1ee', '#1d6d78'], ['UMBRELLA KING', 'umbrella', '#d63f2a', '#fff3d6'],
  ['ก๋วยเตี๋ยวเรือ', 'bowl', '#7d1f17', '#ffdf9a'], ['ซ่อมรถ', 'gear', '#f0c23c', '#2b2417'], ['กาแฟ', 'cup', '#3a2a20', '#f3d9a8'], ['โรงแรม', 'moon', '#123e4d', '#ffe6a6'],
  ['LOW TIDE BAR', 'moon', '#0b2c33', '#ff8a5c'], ['SANDBAG CAFE', 'cup', '#ead9b4', '#6a3d1f'], ['DRY FEET SHOES', 'star', '#1f7d77', '#fff1d2'], ['GECKO COLA', 'gecko', '#0f6b46', '#fff3c9'],
  ['HOTEL SAMPAN', 'boat', '#5a1f1a', '#ffd99a'], ['PAPER KITE BOOKS', 'leaf', '#f7eed8', '#1d5b66'], ['TWO CATS PHARMACY', 'cat', '#e9f4ef', '#0f7a5a'], ['KEYS CUT FAST', 'key', '#ffcf4a', '#3a2a12'],
  ['ร้านร่ม', 'umbrella', '#0f6b6b', '#ffe9b8'], ['ยาดี', 'heart', '#f7f5ea', '#1b8a5c'], ['ปลาไหลทอง', 'fish', '#c23a1f', '#ffe39a'], ['เปิด 24 ชม.', 'star', '#e0352b', '#fff7e0'],
  ['TAMARIND TELECOM', 'star', '#12707a', '#eafff8'], ['BANK OF THE CROOK', 'crown', '#24343b', '#dfc27e'], ['SLOW BOAT TRAVEL', 'boat', '#f4e3bd', '#a3391f'], ['STILT HOUSE TEA', 'leaf', '#2c5b3a', '#f6e8c0'],
  ['BIG CLAW KITCHEN', 'fish', '#e85d2c', '#fff4dc'], ['RAINCOATS & CO', 'umbrella', '#ffc531', '#173a40'], ['SPARE PARTS', 'gear', '#3a4a4e', '#ffb35c'], ['MIDNIGHT BARBER', 'moon', '#191f2b', '#ff7d6a'],
  ['ROOFTOP KARAOKE', 'star', '#40203a', '#8ff5e0'], ['FERRY TICKETS', 'boat', '#e7f0ea', '#c23b22'], ['PICKLE QUEEN', 'leaf', '#5b8a2e', '#fff6d0'], ['ICE BY THE BLOCK', 'drop', '#cdeaf0', '#145a78'],
  ['LANTERN & SON', 'moon', '#a3271c', '#ffe08a'], ['COPPER WOK', 'bowl', '#d9772c', '#2a150b'], ['FAST EDDY VIDEO', 'star', '#10222c', '#ffd34d'], ['GOOD ENOUGH TAILOR', 'star', '#efe2c8', '#50301c'],
  ['ELECTRIC FAN HOSPITAL', 'gear', '#187c86', '#fff2cc'], ['CROOKED TOOTH DENTAL', 'heart', '#f5f7f2', '#cc4b32'], ['NIGHT MARKET', 'moon', '#c2321f', '#ffe6a1'], ['HARDWARE', 'wrench', '#f0b92e', '#33240f'],
];
export const NAMED = { tackle: 0, coat: 1, threads: 2, noodle: 3, clinic: 4, garage: 5, king: 6, police: 7, market: 46 };
export const SIGN_N = SIGNS.length;
const BLADES = [['HOTEL', '#b5281c', '#ffe5a8'], ['NOODLES', '#0f4d52', '#ffd76a'], ['KARAOKE', '#3a1c36', '#83f2dc'], ['MASSAGE', '#1c6a58', '#ffeec2'], ['CAFE', '#ffc334', '#3b230d'], ['PAWN', '#17323a', '#ffb055'], ['TAILOR', '#ece0c4', '#a1331c'], ['ROOMS', '#d9482c', '#fff2d2'], ['OPEN', '#12303a', '#7df0c8'], ['EEL', '#c9301f', '#ffe08e'], ['TEA', '#2f5f3c', '#f8ebc4'], ['BAR', '#151d2a', '#ff7e62'], ['24 HR', '#e6a11f', '#2c1b08'], ['DENTIST', '#eef4ef', '#1a7f78'], ['BOATS', '#0f5f78', '#ffe9b5'], ['ICE', '#d7edf0', '#155f86']];
const ADS = [
  g => { bg(g, '#0f6b46', '#07402b'); g.fillStyle = '#fff3c9'; icon(g, 'gecko', 420, 128, 3); big(g, 'GECKO COLA', 24, 118, 62); small(g, 'Cold-blooded. Room temperature.', 26, 168); },
  g => { bg(g, '#1b2a31', '#0d1519'); g.fillStyle = '#e4c67c'; icon(g, 'crown', 424, 118, 2.4); big(g, 'KING HOLDINGS', 24, 112, 50); small(g, 'A higher class of waterfront.', 26, 160); small(g, 'Old Quay: now clearing.', 26, 194, .7); },
  g => { bg(g, '#ffb92e', '#f0922a'); g.fillStyle = '#3a2009'; icon(g, 'boat', 416, 130, 2.7); big(g, 'NIGHT FERRY', 24, 104, 54); big(g, '94.1 FM', 24, 172, 60); small(g, 'Slow songs for fast boats', 26, 214); },
  g => { bg(g, '#12707a', '#0a444c'); g.fillStyle = '#eafff8'; icon(g, 'umbrella', 420, 128, 2.7); big(g, 'IT WILL RAIN.', 24, 118, 54); small(g, 'Umbrella King, Lantern Street', 26, 168); },
  g => { bg(g, '#e8472e', '#b32b18'); g.fillStyle = '#fff6df'; icon(g, 'drop', 424, 124, 2.6); big(g, 'FRESH COAT', 24, 112, 60); small(g, 'New colour. No questions.', 26, 164); },
  g => { bg(g, '#f1e4c4', '#dcc592'); g.fillStyle = '#a3331d'; icon(g, 'bowl', 416, 134, 2.7); big(g, 'NOODLE BOAT', 24, 112, 52); g.fillStyle = '#5a3a20'; small(g, 'Look for the smoke on the canal', 26, 164); },
  g => { bg(g, '#173a4a', '#0b2028'); g.fillStyle = '#9fe8d8'; icon(g, 'fish', 414, 126, 2.7); big(g, 'EEL WEEK', 24, 118, 66); small(g, 'All month at the Night Market', 26, 170); },
  g => { bg(g, '#e9efe6', '#c4d4cc'); g.fillStyle = '#145a60'; icon(g, 'star', 424, 128, 2.5); big(g, 'TIDE TABLES', 24, 108, 52); small(g, 'Know before you park.', 26, 158); small(g, 'Tamarind Port Authority', 26, 192, .7); },
];
function bg(g, a, b) { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 512, 256); g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.arc(424, 128, 118, 0, TAU); g.fill(); }
function icon(g, n, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = g.fillStyle; ICON[n](g); g.restore(); }
function big(g, t, x, y, s) { g.font = `${s}px "Dela Gothic One", "Kanit", sans-serif`; const w = g.measureText(t).width; if (w > 330) g.font = `${s * 330 / w}px "Dela Gothic One", "Kanit", sans-serif`; g.textAlign = 'left'; g.fillText(t, x, y); }
function small(g, t, x, y, s = 1) { g.font = `500 ${23 * s}px "Kanit", sans-serif`; g.textAlign = 'left'; g.fillText(t, x, y); }
export const SIGN_UV = { sign: k => [(k % 8) / 8, 1 - ((k / 8 | 0) + 1) / 16, 1 / 8, 1 / 16], blade: k => [k / 16, 1 - 1184 / 2048, 1 / 16, 384 / 2048 * .999], ad: k => [(k % 4) / 4, 1 - (1184 + 256 * ((k / 4 | 0) + 1)) / 2048, 1 / 4, 1 / 8] };
export function signTex(aniso) {
  const [c, g] = canvas(2048, 2048); g.fillStyle = '#222'; g.fillRect(0, 0, 2048, 2048);
  SIGNS.forEach(([t, ic, a, b], k) => {
    g.save(); g.translate((k % 8) * 256, (k / 8 | 0) * 128); g.beginPath(); g.rect(0, 0, 256, 128); g.clip();
    g.fillStyle = a; g.fillRect(0, 0, 256, 128); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, 0, 256, 44); g.strokeStyle = b; g.globalAlpha = .75; g.lineWidth = 3; g.strokeRect(6, 6, 244, 116); g.globalAlpha = 1;
    g.fillStyle = b; icon(g, ic, 44, 64, .82); const thai = /[฀-๿]/.test(t); const words = t.split(' '); let lines = [t]; if (!thai && t.length > 9 && words.length > 1) { let best = 99; for (let q = 1; q < words.length; q++) { const l = [words.slice(0, q).join(' '), words.slice(q).join(' ')], m = Math.max(l[0].length, l[1].length); if (m < best) { best = m; lines = l; } } }
    let s = thai ? 52 : 40; const f = () => { g.font = `${thai ? '700 ' : ''}${s}px ${thai ? '"Kanit"' : '"Dela Gothic One", "Kanit"'}, sans-serif`; }; f(); while (Math.max(...lines.map(l => g.measureText(l).width)) > 156 && s > 12) { s -= 1; f(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, q) => g.fillText(l, 166, 66 + (q - (lines.length - 1) / 2) * s * 1.12)); g.restore();
  });
  BLADES.forEach(([t, a, b], k) => {
    g.save(); g.translate(k * 128, 800); g.fillStyle = a; g.fillRect(0, 0, 128, 384); g.strokeStyle = b; g.lineWidth = 5; g.strokeRect(9, 9, 110, 366); g.fillStyle = b; const n = t.length, s = Math.min(86, 340 / n); g.font = `${s}px "Dela Gothic One", "Kanit", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let q = 0; q < n; q++) g.fillText(t[q], 64, 192 + (q - (n - 1) / 2) * s * .98); g.restore();
  });
  ADS.forEach((f, k) => { g.save(); g.translate((k % 4) * 512, 1184 + (k / 4 | 0) * 256); g.beginPath(); g.rect(0, 0, 512, 256); g.clip(); g.textBaseline = 'alphabetic'; f(g); g.restore(); });
  return toTex(c, { aniso });
}
