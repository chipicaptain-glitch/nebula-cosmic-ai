// Mesh sculpting for vehicles: triangles tagged with a material slot, then smoothed with crease-aware normals.
import * as T from '../lib/three.module.min.js';
import { hex, PI, TAU, clamp, lerp, smooth } from './util.js';

// Material slots, decoded in the vehicle shader.
export const S = { PAINT: 0, TWO: 1, GLASS: 2, MATTE: 3, METAL: 4, HEAD: 5, TAIL: 6, AMBER: 7, RED: 8, BLUE: 9, GLOW: 10 };
const DARK = 0x15191b, WHITE = [1, 1, 1];

export class Sculpt {
  constructor() { this.t = []; }
  tri(a, b, c, s = S.PAINT, col = WHITE) { this.t.push({ p: [a, b, c], s, c: Array.isArray(col) ? col : hex(col) }); }
  quad(a, b, c, d, s, col) { this.tri(a, b, c, s, col); this.tri(a, c, d, s, col); }
  /** Skin a grid of points P[i][j]. slot(i, j) gives [slot, colour]. */
  skin(P, slot, flip = false) {
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < P[i].length - 1; j++) {
      const q = slot(i, j); if (!q) continue; const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1];
      flip ? this.quad(d, c, b, a, q[0], q[1]) : this.quad(a, b, c, d, q[0], q[1]);
    }
  }
  /** Skin a grid and its mirror image across x = 0. */
  both(P, slot, flip = false) { this.skin(P, slot, flip); this.skin(P.map(r => r.map(p => [-p[0], p[1], p[2]])), slot, !flip); }
  box(x, y, z, hx, hy, hz, s = S.MATTE, col = DARK, o = {}) {
    const { rx = 0, ry = 0, taper = 1 } = o, C = Math.cos(rx), N = Math.sin(rx), c = Math.cos(ry), n = Math.sin(ry);
    const p = (a, b, d) => { const k = b > 0 ? taper : 1, X = a * hx * k, Y = b * hy, Z = d * hz * k, y1 = Y * C - Z * N, z1 = Y * N + Z * C; return [x + X * c + z1 * n, y + y1, z - X * n + z1 * c]; };
    const f = (A, B, D, E) => this.quad(A, B, D, E, s, col);
    f(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)); f(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)); f(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1));
    f(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)); f(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)); f(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1));
  }
  boxes(x, ...r) { this.box(x, ...r); const o = { ...(r[7] || {}) }; if (o.ry) o.ry = -o.ry; this.box(-x, r[0], r[1], r[2], r[3], r[4], r[5], r[6], o); }
  /** Round bar from A to B. */
  tube(A, B, r0, r1, s = S.MATTE, col = DARK, n = 8, caps = true) {
    const d = B.map((v, i) => v - A[i]), L = Math.hypot(...d) || 1, f = d.map(v => v / L), up = Math.abs(f[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    let u = [up[1] * f[2] - up[2] * f[1], up[2] * f[0] - up[0] * f[2], up[0] * f[1] - up[1] * f[0]]; const q = Math.hypot(...u); u = u.map(v => v / q); const w = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]];
    const ring = (P, r) => Array.from({ length: n + 1 }, (_, k) => { const a = k / n * TAU, c = Math.cos(a) * r, g = Math.sin(a) * r; return [0, 1, 2].map(i => P[i] + u[i] * c + w[i] * g); });
    const a = ring(A, r0), b = ring(B, r1); for (let k = 0; k < n; k++) { this.quad(a[k], a[k + 1], b[k + 1], b[k], s, col); if (caps) { this.tri(A, a[k + 1], a[k], s, col); this.tri(B, b[k], b[k + 1], s, col); } }
  }
  ball(x, y, z, rx, ry, rz, s = S.PAINT, col = WHITE, n = 10, y0 = -1) {
    const P = []; for (let j = 0; j <= n / 2; j++) { const v = lerp(1, y0, j / (n / 2)), r = Math.sqrt(Math.max(0, 1 - v * v)), row = []; for (let k = 0; k <= n; k++) { const a = k / n * TAU; row.push([x + Math.sin(a) * r * rx, y + v * ry, z + Math.cos(a) * r * rz]); } P.push(row); }
    this.skin(P, () => [s, col]);
  }
  /** Bake to a BufferGeometry. Faces meeting at less than `crease` degrees share a normal. */
  bake(crease = 40) {
    const cos = Math.cos(crease * PI / 180), at = new Map(), key = p => `${Math.round(p[0] * 500)},${Math.round(p[1] * 500)},${Math.round(p[2] * 500)}`;
    const tr = this.t.filter(t => { const [a, b, c] = t.p, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l < 1e-8) return false; t.n = n.map(v => v / l); t.a = l; t.k = t.p.map(key); return true; });
    for (const t of tr) for (const k of t.k) { let l = at.get(k); if (!l) at.set(k, l = []); if (!l.includes(t)) l.push(t); }
    const P = [], N = [], C = [], I = [], seen = new Map();
    for (const t of tr) for (let v = 0; v < 3; v++) {
      const n = [0, 0, 0]; for (const o of at.get(t.k[v])) { if (o.n[0] * t.n[0] + o.n[1] * t.n[1] + o.n[2] * t.n[2] > cos) for (let i = 0; i < 3; i++) n[i] += o.n[i] * o.a; }
      const l = Math.hypot(...n) || 1, q = n.map(x => Math.round(x / l * 127)), id = t.k[v] + '|' + q + '|' + t.s + '|' + t.c; let i = seen.get(id);
      if (i === undefined) { i = P.length / 3; seen.set(id, i); P.push(...t.p[v]); N.push(q[0], q[1], q[2], 0); C.push(t.c[0] * 255, t.c[1] * 255, t.c[2] * 255, t.s); } I.push(i);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('aC', new T.BufferAttribute(new Uint8Array(C), 4, true)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
}

const FR = [0, .42, .76, 1];
const curve = pts => z => { let k = 0; while (k < pts.length - 2 && z < pts[k + 1][0]) k++; const [z0, y0] = pts[k], [z1, y1] = pts[k + 1]; return lerp(y0, y1, smooth(0, 1, clamp((z0 - z) / (z0 - z1 || 1), 0, 1)) * .5 + clamp((z0 - z) / (z0 - z1 || 1), 0, 1) * .5); };

/** Car body from a handful of dimensions. z runs forwards, the ground is y = 0. */
export function carBody(m, s) {
  const hl = s.L / 2, hw = s.W / 2, r = s.r, ra = r * 1.17, yb = s.gc, top = curve(s.deck), { y1, y2 } = s, zF = hl - .22, zR = -hl + .2;
  const wide = z => hw * (1 - s.tf * Math.max(0, (z - s.zf) / (hl - s.zf)) ** 2 - s.tr * Math.max(0, (s.zr - z) / (s.zr + hl)) ** 2);
  // stations down the side, following both wheel arches
  let st = [[zF, yb + .03]]; const arch = za => { st.push([za + ra + .012, yb]); for (let k = 0; k <= 6; k++) { const a = PI / 2 - k * PI / 6; st.push([za + ra * Math.sin(a), r + ra * Math.cos(a)]); } st.push([za - ra - .012, yb]); };
  arch(s.zf); for (const z of [.72, .36, 0]) st.push([lerp(s.zr + ra + .1, s.zf - ra - .1, z), yb]); arch(s.zr); st.push([zR, yb + .05]); st = st.filter((q, i) => i === 0 || i === st.length - 1 || (q[0] < zF - .03 && q[0] > zR + .03)); st.sort((a, b) => b[0] - a[0]);
  const row = (z, lo) => { const t = top(z), w = wide(z), fl = s.flare * (smooth(ra + .22, ra * .8, Math.abs(z - s.zf)) + smooth(ra + .22, ra * .8, Math.abs(z - s.zr))), h = [lo]; h[1] = Math.max(lo + .035, y1); h[2] = Math.max(h[1] + .02, y2); h[3] = Math.max(h[2] + .02, t - .1); h[4] = Math.max(h[3] + .02, t); return [[w - .045 + fl, h[0], z], [w + fl, h[1], z], [w + fl * .6 + .012, h[2], z], [w - .02 + fl * .2, h[3], z], [w - .11, h[4], z]]; };
  const side = st.map(q => row(q[0], q[1]));
  // front and rear faces
  const face = (z, dir, z0, prof) => { const w = wide(z0) - .13, t = top(z0) - (dir > 0 ? s.nose : s.tail || 0), h = [yb + (dir > 0 ? .02 : .06), y1, y2, Math.max(y2 + .04, t - .07), t]; return FR.map(f => h.map((y, k) => [f * (w + (k === 4 ? -.02 : k === 0 ? 0 : .03)), y, z - dir * (prof[k] + s.bow * f * f)])); };
  const F = face(hl, 1, zF, s.pf || [.06, 0, .02, .06, .13]), R = face(-hl, -1, zR, s.pr || [.07, 0, .01, .03, .06]);
  const fs = s.front || (() => null), rs = s.rear || (() => null), P = [S.PAINT, WHITE], low = [s.trim ? S.MATTE : S.PAINT, s.trim ? DARK : WHITE];
  const two = s.two ? [S.TWO, WHITE] : P;
  m.both([...F, side[0]], (i, j) => fs(i, j) || (j === 0 ? [S.MATTE, DARK] : P)); m.both([side[side.length - 1], ...[...R].reverse()], (i, j) => rs(3 - i, j) || (j === 0 ? [S.MATTE, DARK] : P));
  m.both(side, (i, j) => (j === 0 ? low : j === 1 ? two : P));
  // bonnet, scuttle and boot in one sheet, crowned in the middle
  const deck = [F.map(q => q[4]), ...side.map(q => FR.map(f => [f * q[4][0], q[4][1] + s.crown * (1 - f * f), q[4][2]])), R.map(q => q[4])];
  if (!s.bed) m.both(deck, () => P, true); else m.both(deck.filter(q => q[0][2] > s.bed + .05), () => P, true);
  // cabin
  if (s.cab) cabin(m, s, wide, top);
  // floor and wheel wells
  m.box(0, (yb + y2) / 2 + .05, 0, hw - .3, (y2 - yb) / 2 + .1, hl - .35, S.MATTE, 0x0b0d0e);
  // doors, handles, mirrors, plates
  const at = (z, y) => { const q = row(z, yb); let k = 0; while (k < 3 && y > q[k + 1][1]) k++; const t = clamp((y - q[k][1]) / (q[k + 1][1] - q[k][1]), 0, 1); return [lerp(q[k][0], q[k + 1][0], t) + .006, y, z]; };
  for (const z of s.doors || []) { const ys = [yb + .06, y1, y2, top(z) - .1, top(z) - .02], P2 = [-.007, .007].map(o => ys.map(y => at(z + o, y))); m.both([P2[1], P2[0]], () => [S.MATTE, 0x0c0e0f]); }
  for (const z of s.handles || []) { const q = at(z, top(z) - .17); m.boxes(q[0], q[1], q[2], .018, .02, .085, S.METAL, s.trimMetal || 0x3a4042); }
  if (s.mirror) { const q = at(s.mirror, top(s.mirror) - .02); m.boxes(q[0] + .02, q[1] + .1, q[2], .105, .065, .045, S.PAINT, WHITE); m.boxes(q[0] - .06, q[1] + .03, q[2], .05, .02, .03, S.MATTE, DARK); }
  m.box(0, y1 + .055, hl + .008, .25, .055, .006, S.MATTE, 0xf2ead2); m.box(0, s.plate || y2 - .05, -hl - .008, .25, .055, .006, S.MATTE, 0xf5cf55);
  return { wide, top, at };
}
function cabin(m, s, wide, top) {
  const c = s.cab, wt = s.W / 2 * c.t, P = [S.PAINT, WHITE], G = [S.GLASS, WHITE], roofP = c.two ? [S.TWO, WHITE] : c.blackRoof ? [S.MATTE, 0x101314] : P;
  const base = z => { const w = wide(z) - .1; return [w, top(z) - .015, z]; }, A0 = base(c.z0), A1 = [wt, c.y - .055, c.z1], B0 = base(c.z3), B1 = [wt * (c.tb || 1), c.y - .055 - (c.drop || 0), c.z2];
  const SX = [0, .5, .9, 1]; // half columns across a screen
  const screen = (b, t, bow) => SX.map(f => [[f * b[0], b[1] + s.crown * (1 - f * f), b[2] + bow * (1 - f * f)], [f * lerp(b[0], t[0], .06), lerp(b[1], t[1], .06), lerp(b[2], t[2], .06) + bow * (1 - f * f)], [f * lerp(b[0], t[0], .95), lerp(b[1], t[1], .95) + .02 * (1 - f * f), lerp(b[2], t[2], .95) + bow * .4 * (1 - f * f)], [f * t[0], t[1] + .03 * (1 - f * f), t[2] + bow * .35 * (1 - f * f)]]);
  m.both(screen(A0, A1, .1), (i, j) => (i < 2 && j === 1 ? G : j === 0 ? [S.MATTE, DARK] : P)); m.both(screen(B0, B1, -.06), (i, j) => (i < 2 && j === 1 && !c.noRear ? G : P), true);
  // sides: pillars and windows
  const zs = c.win, rows = [0, .09, .9, 1], pt = (u, v) => { const z0 = lerp(c.z0, c.z3, u), b = base(z0), t = [lerp(A1[0], B1[0], u), lerp(A1[1], B1[1], u) + Math.sin(u * PI) * (c.arc || .03), lerp(c.z1, c.z2, u)]; return [lerp(b[0], t[0], v) + Math.sin(v * PI) * .012, lerp(b[1], t[1], v), lerp(b[2], t[2], v)]; };
  m.both([0, ...zs.flat(), 1].map(u => rows.map(v => pt(u, v))), (i, j) => (j === 1 && i % 2 === 1 ? (c.blind && i > 1 ? P : G) : j === 1 && c.darkPillar && i > 0 && i < zs.length * 2 ? [S.MATTE, DARK] : P));
  // roof
  const RZ = [0, .12, .5, .88, 1], roof = RZ.map(u => [0, .55, .9, 1].map(f => { const e = pt(u, 1), k = 1 - f * f, end = u === 0 ? .035 * k * 1 : u === 1 ? -.02 * k : 0; return [f * e[0], e[1] + (.03 + .03 * Math.sin(u * PI)) * k + (f < 1 ? .012 : 0), e[2] + end]; }));
  m.both(roof, () => roofP, true);
}

/* ---------------- the fleet ---------------- */
const lamp = c => [S.HEAD, hex(c || 0xfff2d8)], tail = [S.TAIL, hex(0xd8261c)], black = [S.MATTE, DARK], chrome = [S.METAL, hex(0xc9cfd0)];
const grille = (o = {}) => (i, j) => (j === 2 && i >= (o.l || 2) ? lamp(o.c) : j === 2 && i < (o.g ?? 2) ? (o.chrome && i === 0 ? chrome : black) : j === 1 && o.mouth && i < 2 ? black : null);
const tails = (o = {}) => (i, j) => (j === 2 && (o.bar || i >= (o.l ?? 1)) ? tail : null);
/** Specs: sizes in metres. mass in tonnes. top speed in m/s. */
export const CARS = {
  pocket: { name: 'Pocket', L: 3.55, W: 1.62, r: .3, gc: .2, zf: 1.17, zr: -1.13, y1: .42, y2: .62, tf: .13, tr: .06, flare: .03, bow: .12, nose: .03, crown: .05, trim: 1,
    deck: [[1.78, .76], [1.0, .9], [.55, .96], [-1.3, .98], [-1.78, .96]], cab: { z0: .92, z1: .3, z2: -1.28, z3: -1.62, y: 1.5, t: .77, win: [[.1, .5], [.55, .9]], darkPillar: 1 }, doors: [.62, -.42], handles: [-.25], mirror: .6, front: grille({ l: 2, g: 0 }), rear: tails({ l: 2 }), rim: 0,
    mass: 1, top: 38, acc: 6.4, grip: 1.05, hp: 90, seats: 4, value: 1800 },
  meridian: { name: 'Meridian', L: 4.7, W: 1.82, r: .33, gc: .21, zf: 1.42, zr: -1.4, y1: .46, y2: .64, tf: .12, tr: .08, flare: .025, bow: .14, nose: .03, crown: .055, trim: 0,
    deck: [[2.35, .76], [1.3, .9], [.9, .95], [-1.5, .99], [-2.35, .95]], cab: { z0: 1.08, z1: .4, z2: -.95, z3: -1.62, y: 1.47, t: .76, win: [[.1, .47], [.51, .86]], darkPillar: 1 }, doors: [.78, -.3, -1.05], handles: [-.12, -.95], mirror: .75, front: grille({ chrome: 1 }), rear: tails({ l: 1 }), rim: 0,
    mass: 1.4, top: 44, acc: 6.6, grip: 1.06, hp: 110, seats: 4, value: 2600 },
  kestrel: { name: 'Kestrel', L: 4.35, W: 1.86, r: .34, gc: .15, zf: 1.32, zr: -1.3, y1: .4, y2: .55, tf: .16, tr: .08, flare: .05, bow: .2, nose: .06, crown: .05, trim: 1,
    deck: [[2.18, .6], [1.2, .8], [.6, .86], [-1.0, .92], [-1.7, .94], [-2.18, .9]], cab: { z0: .72, z1: -.1, z2: -.75, z3: -1.72, y: 1.24, t: .7, win: [[.1, .66]], drop: .03, arc: .02 }, doors: [.5, -.72], handles: [-.55], mirror: .5, front: grille({ l: 2, g: 0, mouth: 1 }), rear: tails({ bar: 1 }), rim: 1,
    mass: 1.25, top: 58, acc: 10.2, grip: 1.3, hp: 105, seats: 2, value: 7200 },
  vanta: { name: 'Vanta', L: 4.5, W: 1.98, r: .35, gc: .11, zf: 1.38, zr: -1.3, y1: .34, y2: .5, tf: .17, tr: .06, flare: .06, bow: .3, nose: .08, crown: .03, trim: 1,
    deck: [[2.25, .48], [1.3, .7], [.8, .76], [-.9, .86], [-1.6, .95], [-2.25, .93]], cab: { z0: 1.0, z1: .02, z2: -.62, z3: -1.85, y: 1.12, t: .64, win: [[.1, .58]], drop: .02, arc: .02, blackRoof: 1 }, doors: [.6, -.6], mirror: .66, front: grille({ l: 2, g: 0, mouth: 1, c: 0xeaf6ff }), rear: tails({ bar: 1 }), rim: 1, spoiler: 1,
    mass: 1.3, top: 68, acc: 13, grip: 1.42, hp: 105, seats: 2, value: 16000 },
  brawler: { name: 'Brawler', L: 4.85, W: 1.92, r: .35, gc: .19, zf: 1.5, zr: -1.42, y1: .46, y2: .64, tf: .08, tr: .06, flare: .05, bow: .1, nose: .02, crown: .06, trim: 0, two: 0,
    deck: [[2.42, .84], [1.3, .94], [.5, .97], [-1.2, 1.0], [-2.42, .98]], cab: { z0: .62, z1: -.02, z2: -.95, z3: -1.75, y: 1.36, t: .74, win: [[.1, .64]], drop: .03 }, doors: [.42, -.85], handles: [-.65], mirror: .42, front: grille({ l: 2, g: 2 }), rear: tails({ bar: 1 }), rim: 1, stripes: 1, scoop: 1,
    mass: 1.6, top: 53, acc: 9.4, grip: 1.04, hp: 130, seats: 2, value: 5400 },
  mule: { name: 'Mule', L: 5.05, W: 1.9, r: .38, gc: .3, zf: 1.62, zr: -1.52, y1: .56, y2: .78, tf: .08, tr: 0, flare: .05, bow: .1, nose: .02, crown: .05, trim: 1, bed: -.62,
    deck: [[2.52, .98], [1.6, 1.08], [1.2, 1.12], [-2.52, 1.12]], cab: { z0: 1.2, z1: .62, z2: -.42, z3: -.6, y: 1.72, t: .8, win: [[.12, .52], [.57, .9]] }, doors: [.95, -.05, -.6], handles: [.12, -.5], mirror: .92, front: grille({ chrome: 1 }), rear: tails({ l: 2 }), rim: 0,
    mass: 1.8, top: 42, acc: 6.8, grip: .98, hp: 150, seats: 4, value: 3400 },
  parcel: { name: 'Parcel', L: 5.2, W: 2.0, r: .36, gc: .26, zf: 1.72, zr: -1.6, y1: .52, y2: .78, tf: .1, tr: 0, flare: .02, bow: .1, nose: .03, crown: .04, trim: 1,
    deck: [[2.6, .92], [2.1, 1.1], [-2.6, 1.12]], cab: { z0: 2.12, z1: 1.35, z2: -2.5, z3: -2.56, y: 2.28, t: .88, win: [[.045, .2], [.26, .93]], blind: 1, arc: 0, noRear: 0 }, doors: [1.75, .72, -.75], handles: [.85, -.6], mirror: 1.72, front: grille({ l: 2, g: 2 }), rear: tails({ l: 3 }), rim: 0, stripe: 1,
    mass: 2.1, top: 37, acc: 5, grip: .94, hp: 160, seats: 2, value: 3000 },
};
CARS.taxi = { ...CARS.meridian, name: 'Meridian Cab', two: 1, cab: { ...CARS.meridian.cab, two: 1 }, sign: 1, value: 2400 };
CARS.warden = { ...CARS.meridian, name: 'Warden patrol car', two: 1, bar: 1, push: 1, mass: 1.6, top: 50, acc: 8.6, grip: 1.16, hp: 150, value: 0 };
CARS.bastion = { ...CARS.parcel, name: 'Bastion truck', two: 1, bar: 1, push: 1, stripe: 0, mass: 3, top: 45, acc: 7, grip: 1.05, hp: 320, value: 0 };
export const OTHER = {
  bus: { name: 'Cityline bus', L: 10.4, W: 2.5, H: 3.1, r: .48, zf: 3.3, zr: -2.9, mass: 9, top: 28, acc: 3.2, grip: .85, hp: 420, seats: 20, rim: 0, value: 0 },
  putter: { name: 'Putter', L: 2.85, W: 1.36, H: 1.9, r: .24, zf: 1.05, zr: -.85, three: 1, mass: .55, top: 27, acc: 5.4, grip: 1, hp: 60, seats: 3, open: 1, rim: 0, value: 900 },
  gnat: { name: 'Gnat', L: 1.85, W: .7, H: 1.12, r: .25, zf: .68, zr: -.62, two: 0, bike: 1, mass: .16, top: 36, acc: 8.2, grip: 1.15, hp: 45, seats: 1, open: 1, rim: 0, value: 700 },
  heron: { name: 'Heron longtail', L: 8.6, W: 1.7, H: 1.9, boat: 1, mass: .8, top: 21, acc: 7, grip: .5, hp: 120, open: 1, draft: .3, value: 0 },
  marlin: { name: 'Marlin', L: 6.4, W: 2.2, H: 1.5, boat: 1, mass: 1.3, top: 30, acc: 10, grip: .6, hp: 150, open: 1, draft: .4, value: 0 },
  harbor: { name: 'Harbour patrol', L: 6.4, W: 2.2, H: 2.2, boat: 1, mass: 1.5, top: 29, acc: 10.5, grip: .65, hp: 200, open: 1, draft: .4, bar: 1, value: 0 },
};
export const SPEC = { ...CARS, ...OTHER };
for (const [k, s] of Object.entries(SPEC)) { s.id = k; s.H ||= s.cab.y; }

function lightbar(m, y, z, w = .62) { m.box(0, y + .02, z, w, .03, .15, S.MATTE, DARK); for (const e of [-1, 1]) m.box(e * w * .58, y + .105, z, w * .4, .06, .13, e < 0 ? S.RED : S.BLUE, e < 0 ? 0xff3322 : 0x2f7bff); m.box(0, y + .1, z, w * .14, .05, .12, S.METAL, 0xdfe5e6); }

const extras = {
  taxi(m, s) { m.box(0, s.cab.y + .13, -.15, .34, .1, .13, S.GLOW, 0xffd45a, { taper: .86 }); m.box(0, s.cab.y + .03, -.15, .37, .02, .15, S.MATTE, DARK); for (let k = 0; k < 14; k++) m.boxes(s.W / 2 + .012, .7 - (k % 2) * .05, 1.05 - k * .155, .004, .025, .078, S.MATTE, k % 2 ? 0x15191b : 0xf7ecd0); },
  warden(m, s) { lightbar(m, s.cab.y, -.2); bullbar(m, s, .5); }, bastion(m, s) { lightbar(m, s.cab.y, .9, .8); bullbar(m, s, .62); for (let k = 0; k < 4; k++) m.boxes(s.W / 2 * .95, 1.75, .3 - k * .75, .02, .16, .22, S.GLASS); },
  kestrel(m, s) { m.boxes(.55, .25, -2.2, .07, .045, .05, S.METAL, 0xb9c0c2); m.box(0, .98, -2.02, .72, .02, .12, S.PAINT, WHITE, { rx: -.12 }); },
  vanta(m) { m.box(0, 1.17, -2.05, .86, .018, .17, S.MATTE, 0x0e1112, { rx: -.1 }); m.boxes(.55, 1.05, -2.02, .025, .11, .06, S.MATTE, 0x0e1112); m.boxes(.2, .3, -2.27, .08, .05, .05, S.METAL, 0xb9c0c2); m.boxes(.96, .56, -.5, .05, .1, .32, S.MATTE, 0x0b0d0e); },
  brawler(m, s) { for (const e of [-.26, .26]) { m.box(e, .975, 1.35, .12, .006, .98, S.TWO, WHITE, { rx: .062 }); m.box(e, 1.405, -.5, .12, .012, .5, S.TWO, WHITE); m.box(e, 1.045, -2.05, .12, .008, .3, S.TWO, WHITE); } m.box(0, 1.03, 1.1, .3, .05, .36, S.PAINT, WHITE, { taper: .8 }); m.box(0, 1.03, 1.44, .24, .03, .03, S.MATTE, 0x0b0d0e); m.boxes(.62, .27, -2.42, .06, .045, .05, S.METAL, 0xb9c0c2); m.box(0, 1.1, -2.22, .84, .02, .12, S.PAINT, WHITE); },
  mule(m, s) { const y = 1.12, w = s.W / 2 - .06; m.box(0, .72, -1.58, w - .02, .03, .92, S.MATTE, 0x24282a); m.boxes(w - .02, .92, -1.56, .05, .22, .95, S.PAINT, WHITE); m.box(0, .93, -2.46, w, .22, .05, S.PAINT, WHITE); m.box(0, .95, -.68, w, .24, .05, S.PAINT, WHITE); m.boxes(w - .02, y + .03, -1.56, .065, .02, .97, S.MATTE, DARK); for (const [x, z, c] of [[-.4, -1.2, 0xb58a56], [.35, -1.75, 0x2a8f86], [.3, -1.05, 0xd8a23f]]) m.box(x, .95, z, .3, .2, .26, S.MATTE, c); },
  parcel(m, s) { m.boxes(s.W / 2 + .004, 1.42, -.9, .008, .11, 1.62, S.TWO, WHITE); m.box(0, 2.36, -.4, .62, .03, 1.2, S.MATTE, 0x3a4244); },
};
function bullbar(m, s, y) { const z = s.L / 2 + .1; m.box(0, y, z, .5, .05, .045, S.MATTE, DARK); m.boxes(.38, y + .04, z, .045, .2, .05, S.MATTE, DARK); m.box(0, y + .22, z, .42, .03, .035, S.MATTE, DARK); }

/** Tuk-tuk: rounded nose, open sides, canvas roof. */
function putter(m) {
  const P = [S.PAINT, WHITE], w = .62, sec = (z, hw, y0, y1, r) => [[0, y0, z], [hw * .8, y0, z], [hw, y0 + .08, z], [hw, y1 - r, z], [hw - r * .5, y1 - r * .25, z], [hw * .5, y1 + .02, z], [0, y1 + .03, z]];
  const nose = [sec(1.36, .1, .42, .62, .06), sec(1.3, .24, .36, .78, .1), sec(1.12, .36, .33, .94, .12), sec(.86, .5, .28, 1.0, .1), sec(.68, .56, .26, 1.0, .08)]; m.both(nose, () => P); m.box(0, .62, .66, .56, .36, .02, S.MATTE, 0x20262a);
  m.box(0, .27, -.25, w, .05, 1.02, S.TWO, WHITE); m.boxes(w - .02, .42, -.72, .04, .2, .55, S.PAINT, WHITE); m.box(0, .62, -1.22, w, .36, .05, S.PAINT, WHITE); m.box(0, .5, -.78, w - .08, .09, .26, S.MATTE, 0xb33a2c); m.box(0, .78, -1.08, w - .08, .22, .06, S.MATTE, 0xb33a2c, { rx: -.12 }); m.box(0, .5, .18, .28, .1, .2, S.MATTE, 0x1c2123); m.box(0, .72, 0, .26, .15, .035, S.MATTE, 0x1c2123);
  m.quad([-.46, 1.0, .82], [.46, 1.0, .82], [.42, 1.66, .56], [-.42, 1.66, .56], S.GLASS); m.quad([.46, 1.0, .82], [-.46, 1.0, .82], [-.42, 1.66, .56], [.42, 1.66, .56], S.GLASS);
  for (const e of [-1, 1]) { m.tube([e * .5, .98, .82], [e * .5, 1.7, .54], .025, .025, S.METAL, 0xc9cfd0, 6); m.tube([e * w, .5, -1.2], [e * w, 1.7, -1.16], .025, .025, S.METAL, 0xc9cfd0, 6); m.tube([e * w, .3, -.2], [e * w, 1.7, -.28], .02, .02, S.METAL, 0xc9cfd0, 6); }
  const roof = [.72, .5, -.3, -1.1, -1.34].map((z, i) => [[0, i === 0 ? 1.74 : i === 4 ? 1.72 : 1.86, z], [.36, i === 0 ? 1.73 : i === 4 ? 1.71 : 1.84, z], [.62, i === 0 ? 1.7 : i === 4 ? 1.68 : 1.76, z], [.72, 1.66, z]]); m.both(roof, i => (i % 2 ? [S.TWO, WHITE] : P), true); m.both(roof.map(r => r.map(p => [p[0], p[1] - .03, p[2]])), () => [S.MATTE, 0x3a3029]); m.box(0, 1.8, .74, .3, .055, .02, S.GLOW, 0xffd45a);
  m.ball(0, .8, 1.31, .11, .11, .08, S.HEAD, hex(0xfff2d8), 8); m.boxes(.5, .62, -1.28, .06, .05, .015, S.TAIL, 0xd8261c); m.tube([-.27, 1.02, .62], [.27, 1.02, .62], .018, .018, S.MATTE, DARK, 6); m.tube([0, .7, .72], [0, 1.02, .62], .02, .02, S.MATTE, DARK, 6); m.boxes(.56, 1.18, .78, .06, .045, .015, S.METAL, 0x9aa3a5);
  for (let k = 0; k < 7; k++) m.ball(-.54 + k * .18, 1.64, .6, .035, .05, .035, S.MATTE, hex([0xf0b63c, 0xe8602f, 0xf5efdd][k % 3]), 6);
}
/** Scooter. */
function gnat(m) {
  const P = [S.PAINT, WHITE], sec = (z, w, y0, y1) => [[0, y0, z], [w * .7, y0, z], [w, lerp(y0, y1, .3), z], [w, lerp(y0, y1, .75), z], [w * .55, y1, z], [0, y1 + .01, z]];
  m.both([sec(-.1, .12, .3, .62), sec(-.3, .17, .28, .74), sec(-.6, .18, .34, .76), sec(-.84, .1, .5, .76), sec(-.92, .03, .62, .74)], () => P, false); m.both([sec(.5, .2, .3, .36), sec(-.12, .2, .28, .34)], () => [S.MATTE, DARK]); const sh = [[.4, .3, .22], [.46, .55, .22], [.44, .8, .18], [.4, .96, .1]].map(([z, y, w]) => [[0, y, z + .09], [w * .7, y, z + .05], [w, y, z - .03]]); m.both(sh, () => P, true); m.both(sh.map(r => r.map(p => [p[0], p[1], p[2] - .04])), () => [S.MATTE, 0x20262a]);
  m.box(0, .82, -.42, .13, .045, .36, S.MATTE, 0x2a2320); m.box(0, .44, -.1, .05, .1, .3, S.MATTE, DARK); m.tube([0, .25, .7], [0, .98, .42], .035, .035, S.METAL, 0x9aa3a5, 7); m.tube([-.3, 1.05, .34], [.3, 1.05, .34], .018, .018, S.MATTE, DARK, 6); m.ball(0, .98, .44, .1, .09, .09, S.PAINT, WHITE, 8); m.ball(0, .97, .5, .07, .065, .05, S.HEAD, hex(0xfff2d8), 8); m.box(0, .66, -.93, .06, .03, .015, S.TAIL, 0xd8261c); m.box(0, .5, -.95, .09, .06, .008, S.MATTE, 0xf5cf55);
  m.both([[[0, .53, .68], [.075, .52, .68]], [[0, .5, .45], [.075, .49, .45]], [[0, .36, .95], [.07, .35, .95]]].map(r => r), () => P, true); for (const e of [-1, 1]) { m.tube([e * .26, 1.05, .34], [e * .3, 1.24, .32], .008, .008, S.METAL, 0x9aa3a5, 5); m.box(e * .31, 1.27, .32, .05, .035, .01, S.METAL, 0x9aa3a5); m.tube([e * .1, .25, -.62], [e * .13, .6, -.5], .02, .02, S.METAL, 0x9aa3a5, 6); } m.tube([.14, .24, -.3], [.15, .3, -.9], .04, .05, S.METAL, 0x8a9294, 7); m.box(0, .92, -.86, .16, .1, .12, S.TWO, WHITE);
}
function bus(m, s) {
  const hw = s.W / 2, hl = s.L / 2, P = [S.PAINT, WHITE], q = (z, k) => [[hw - .06 - k * .08, .34, z], [hw - k * .06, .5, z], [hw - k * .06, 1.05, z], [hw - .02 - k * .06, 1.12, z], [hw - .05 - k * .07, 2.45, z], [hw - .06 - k * .07, 2.55, z], [hw - .14 - k * .1, 2.92, z], [hw * .6, 3.06, z], [0, 3.08, z]];
  const zs = [hl - .08, hl - .3]; for (let k = 0; k <= 7; k++) { const z = lerp(hl - .75, -hl + .6, k / 7); zs.push(z + .06, z - .06); } zs.push(-hl + .3, -hl + .08);
  m.both(zs.map((z, i) => q(z, i === 0 || i === zs.length - 1 ? 1 : 0)), (i, j) => (j === 3 || j === 4 ? (i > 1 && i < zs.length - 3 && i % 2 === 1 && j === 3 ? [S.GLASS, WHITE] : j === 3 ? [S.MATTE, DARK] : P) : j === 1 ? [S.TWO, WHITE] : j === 0 ? [S.MATTE, DARK] : P));
  const cap = (z, d) => { const a = q(z, 1); for (let k = 0; k < a.length - 1; k++) { const s2 = k === 1 ? [S.TWO, WHITE] : k === 3 ? [S.GLASS, WHITE] : k === 0 ? [S.MATTE, DARK] : P, A = [0, a[k][1], z + d * .05], B = [0, a[k + 1][1], z + d * .05], l = [-a[k][0], a[k][1], z], l2 = [-a[k + 1][0], a[k + 1][1], z]; if (d > 0) { m.quad(A, a[k], a[k + 1], B, ...s2); m.quad(l, A, B, l2, ...s2); } else { m.quad(a[k], A, B, a[k + 1], ...s2); m.quad(A, l, l2, B, ...s2); } } };
  cap(hl - .08, 1); cap(-hl + .08, -1); m.boxes(.95, .72, hl - .04, .17, .1, .05, S.HEAD, 0xfff2d8); m.boxes(1.02, .85, -hl + .04, .09, .2, .04, S.TAIL, 0xd8261c); m.box(0, 2.74, hl - .03, .8, .12, .05, S.GLOW, 0xffb84a); m.boxes(hw + .16, 2.1, hl - .2, .06, .2, .09, S.MATTE, DARK); for (const z of [2.1, -1.1]) m.box(-hw + .01, 1.35, z, .03, .98, .5, S.GLASS, WHITE); m.box(0, 3.14, -1.6, .8, .12, 1.3, S.MATTE, 0xdad5c4); m.box(0, .8, 0, hw - .3, .4, hl - .5, S.MATTE, 0x0b0d0e);
  for (const z of [s.zf, s.zr]) m.boxes(hw - .03, .56, z, .034, .5, .6, S.MATTE, 0x0b0d0e);
}
/** Boat hull lofted from the bow to the stern. st: [z, half width, keel depth, gunwale height]. */
function hull(m, st, o) {
  const P = st.map(([z, w, k, g]) => [[0, k, z], [w * .55, k + .05, z], [w * .93, lerp(k, g, .42), z], [w, lerp(k, g, .8), z], [w * 1.03, g, z], [w * .93, g + .015, z]]);
  m.both(P, (i, j) => (j >= 3 ? [S.TWO, WHITE] : [S.PAINT, WHITE])); const E = P[P.length - 1]; for (let j = 0; j < 5; j++) { const a = E[j], b = E[j + 1], A = [0, a[1], a[2]], B = [0, b[1], b[2]]; m.quad(a, A, B, b, S.PAINT); m.quad(A, [-a[0], a[1], a[2]], [-b[0], b[1], b[2]], B, S.PAINT); }
  m.both(st.filter(q => q[0] < o.d0 + .01).map(([z, w, k, g]) => [[w * .93, g + .015, z], [w * .86, o.floor, z], [0, o.floor, z]]), () => [S.MATTE, hex(o.wood)]); m.both(st.filter(q => q[0] > o.d0 - .01).map(([z, w, k, g]) => [[w * .93, g + .015, z], [0, g + .05, z]]), () => [S.MATTE, hex(o.deck || o.wood)]);
}
function heron(m) {
  hull(m, [[4.7, .02, 1.15, 1.42], [4.3, .1, .62, 1.12], [3.6, .34, .1, .78], [2.5, .62, -.2, .56], [1, .82, -.3, .46], [-1, .85, -.3, .44], [-2.8, .76, -.26, .46], [-3.9, .62, -.12, .54]], { d0: 2.5, floor: -.02, wood: 0xa9763f, deck: 0xc08a4a });
  for (let k = 0; k < 5; k++) m.box(0, .28, 1.9 - k * 1.15, .74 - Math.abs(k - 2) * .02, .025, .14, S.MATTE, 0xc89a5c); for (const e of [-1, 1]) for (const z of [1.7, -.2, -2.1]) m.tube([e * .78, .42, z], [e * .7, 1.75, z], .025, .025, S.MATTE, 0x7a5230, 6);
  const roof = [2, .8, -.6, -2.4].map((z, i) => [[0, 1.9, z], [.45, 1.87, z], [.86, 1.72, z]]); m.both(roof, i => [i % 2 ? S.TWO : S.PAINT, WHITE], true); m.both(roof.map(r => r.map(p => [p[0], p[1] - .03, p[2]])), () => [S.MATTE, 0x4a3524]);
  m.box(0, .82, -3.35, .2, .2, .36, S.METAL, 0x7d878a); m.box(0, 1.06, -3.3, .13, .08, .2, S.MATTE, 0xd8502a); m.tube([0, .8, -3.7], [0, -.35, -6.1], .035, .03, S.METAL, 0xb0b7b9, 6); m.tube([0, .9, -3], [.08, 1.1, -2.3], .02, .02, S.METAL, 0xb0b7b9, 6); m.ball(0, -.38, -6.14, .16, .16, .04, S.METAL, hex(0xb0b7b9), 6); for (const e of [-1, 1]) m.tube([e * .2, .95, -3.2], [e * .34, 1.35, -3.35], .035, .03, S.METAL, 0x9aa3a5, 6);
  [0xf0b63c, 0xe8472e, 0x2fae9d, 0xf5efdd].forEach((c, k) => m.tube([0, 1.12 - k * .09, 4.36 - k * .07], [0, 1.05 - k * .09, 4.34 - k * .07], .1 + k * .035, .11 + k * .035, S.MATTE, c, 8)); m.boxes(.05, 1.0, 4.42, .02, .3, .02, S.MATTE, 0xe8472e, { rx: .3 }); m.ball(0, .75, 3.95, .06, .06, .06, S.HEAD, hex(0xfff2d8), 6); m.box(0, .55, -3.92, .08, .04, .02, S.TAIL, 0xd8261c);
}
function speedboat(m, police) {
  hull(m, [[3.4, .03, .5, .86], [2.9, .42, .12, .82], [2, .84, -.14, .76], [.7, 1.06, -.3, .7], [-1, 1.1, -.36, .66], [-2.9, 1.02, -.36, .64]], { d0: .7, floor: .05, wood: 0xb89a72, deck: 0xf0ead9 });
  m.quad([-.86, .76, .95], [.86, .76, .95], [.7, 1.24, .5], [-.7, 1.24, .5], S.GLASS); m.quad([.86, .76, .95], [-.86, .76, .95], [-.7, 1.24, .5], [.7, 1.24, .5], S.GLASS); m.boxes(.92, .98, .3, .02, .16, .42, S.GLASS); m.box(0, .56, .52, .8, .22, .12, S.MATTE, 0x24292b); m.boxes(.42, .3, -.35, .26, .16, .26, S.MATTE, 0xf0ead9); m.boxes(.42, .62, -.6, .26, .22, .05, S.MATTE, 0xf0ead9); m.box(0, .3, -1.9, .86, .16, .3, S.MATTE, 0xf0ead9); m.box(0, .62, -3.05, .34, .3, .2, S.MATTE, 0x20272a, { taper: .8 }); m.box(0, .05, -3.15, .07, .42, .1, S.METAL, 0x9aa3a5); m.boxes(.22, .8, 2.72, .06, .025, .03, S.HEAD, 0xfff2d8); m.boxes(.86, .5, -2.93, .07, .035, .015, S.TAIL, 0xd8261c); m.tube([.18, .78, .38], [.62, .78, .38], .016, .016, S.MATTE, DARK, 6);
  if (police) { for (const e of [-1, 1]) for (const z of [.3, -1.2]) m.tube([e * .85, .66, z], [e * .78, 1.85, z * .95], .03, .03, S.METAL, 0xc9cfd0, 6); m.box(0, 1.88, -.42, .9, .04, .95, S.TWO, WHITE); lightbar(m, 1.92, -.1, .55); m.boxes(1.09, .42, -.6, .02, .1, .9, S.TWO, WHITE); }
}
/** Wheel of radius 1, lying along x. The outer face points to +x. */
function wheel(m, alloy) {
  const prof = [[-.34, .62], [-.36, .92], [-.28, 1], [.28, 1], [.36, .92], [.35, .7], [.3, .66]], n = 18, tyre = hex(0x17191a), ring = prof.map(([x, r]) => Array.from({ length: n + 1 }, (_, k) => { const a = k / n * TAU; return [x, Math.cos(a) * r, Math.sin(a) * r]; })); m.skin(ring, () => [S.MATTE, tyre], true);
  const rim = alloy ? hex(0xbfc6c8) : hex(0xaab1b3), disc = (x, r0, r1, c, s) => { const g = [r0, r1].map(r => Array.from({ length: n + 1 }, (_, k) => { const a = k / n * TAU; return [x, Math.cos(a) * r, Math.sin(a) * r]; })); m.skin(g, () => [s, c]); };
  disc(.3, .58, .66, rim, S.METAL); disc(.14, 0, .6, hex(0x0d0f10), S.MATTE); disc(-.3, 0, .62, hex(0x0d0f10), S.MATTE);
  if (alloy) for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, c = Math.cos(a), q = Math.sin(a), p = (r, w, x) => [x, c * r - q * w, q * r + c * w]; m.quad(p(.1, -.09, .27), p(.61, -.075, .28), p(.61, .075, .28), p(.1, .09, .27), S.METAL, rim); m.quad(p(.1, .09, .27), p(.61, .075, .28), p(.61, .075, .14), p(.1, .09, .14), S.METAL, hex(0x6d7577)); m.quad(p(.61, -.075, .28), p(.1, -.09, .27), p(.1, -.09, .14), p(.61, -.075, .14), S.METAL, hex(0x6d7577)); }
  else { disc(.24, 0, .52, rim, S.METAL); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, y = Math.cos(a) * .4, z = Math.sin(a) * .4; m.quad([.25, y - .06, z - .06], [.25, y + .06, z - .06], [.25, y + .06, z + .06], [.25, y - .06, z + .06], S.MATTE, hex(0x111415)); } }
  disc(.3, 0, .13, hex(alloy ? 0x23292b : 0x8e979a), S.METAL);
}
function copter(m) {
  const P = [S.PAINT, WHITE], G = [S.GLASS, WHITE], st = [[2.6, .12, 1.5, 1.75], [2.2, .6, 1.05, 2.15], [1.4, .98, .78, 2.62], [.3, 1.08, .7, 2.8], [-.9, .98, .8, 2.75], [-1.8, .55, 1.35, 2.6], [-2.4, .3, 1.7, 2.45]]; m.both(st.map(([z, w, a, b]) => [[0, a, z], [w * .75, lerp(a, b, .08), z], [w, lerp(a, b, .38), z], [w * .97, lerp(a, b, .6), z], [w * .62, lerp(a, b, .94), z], [0, b, z]]), (i, j) => (i < 3 && j >= 2 && j <= 3 ? G : i < 2 && j === 1 ? G : j < 2 ? [S.TWO, WHITE] : P));
  m.tube([0, 2.15, -2.2], [0, 2.45, -6.2], .3, .12, S.PAINT, WHITE, 10); m.box(0, 2.95, -6.2, .05, .65, .32, S.TWO, WHITE, { rx: -.35 }); m.box(0, 2.5, -5.4, .95, .03, .22, S.PAINT, WHITE); m.tube([0, 2.7, -.2], [0, 3.25, -.2], .16, .1, S.METAL, 0x7d878a, 8); for (const e of [-1, 1]) { m.tube([e * 1.15, .25, 1.6], [e * 1.15, .25, -1.7], .06, .06, S.METAL, 0x7d878a, 6); for (const z of [.9, -.9]) m.tube([e * .7, .85, z], [e * 1.15, .25, z], .045, .045, S.METAL, 0x7d878a, 6); } m.ball(0, .68, 1.6, .2, .16, .2, S.HEAD, hex(0xf2f8ff), 8); m.box(0, .66, .2, .16, .06, .16, S.RED, 0xff3322);
}
const rotor = m => { for (let k = 0; k < 4; k++) { const a = k * PI / 2, c = Math.cos(a), q = Math.sin(a), p = (r, w) => [c * r - q * w, 0, q * r + c * w]; m.quad(p(.3, .13), p(5, .13), p(5, -.13), p(.3, -.13), S.MATTE, hex(0x1b1f21)); m.quad(p(.3, -.13), p(5, -.13), p(5, .13), p(.3, .13), S.MATTE, hex(0x1b1f21)); } };
/** Elevated train carriage, 16 m long. */
function carriage(m) { const hw = 1.45, zs = [8, 7.6]; for (let k = 0; k <= 8; k++) { const z = lerp(7, -7, k / 8); zs.push(z + .22, z - .22); } zs.push(-7.6, -8); m.both(zs.map((z, i) => { const k = i === 0 || i === zs.length - 1 ? .2 : 0; return [[hw - .15 - k, .1, z], [hw - k, .3, z], [hw - k, 1.15, z], [hw - .03 - k, 2.35, z], [hw - .1 - k, 2.7, z], [hw * .6, 3, z], [0, 3.05, z]]; }), (i, j) => (j === 2 ? (i % 2 ? [S.GLOW, hex(0xffe2ad)] : [S.TWO, WHITE]) : j === 1 ? [S.PAINT, WHITE] : j === 0 ? [S.MATTE, DARK] : [S.TWO, WHITE])); for (const e of [-1, 1]) { m.box(0, 1.5, e * 7.98, 1.2, 1.35, .05, S.TWO, WHITE); m.box(0, 1.8, e * 8.03, .95, .5, .02, S.GLASS, WHITE); m.boxes(.85, .7, e * 8.04, .14, .08, .02, e > 0 ? S.HEAD : S.TAIL, e > 0 ? 0xfff2d8 : 0xd8261c); } m.box(0, .15, 0, 1.1, .2, 6.5, S.MATTE, 0x0b0d0e); }

/** Build every vehicle mesh once. */
export function buildModels() {
  const out = {}, mk = (k, f, c) => { const m = new Sculpt(); f(m); out[k] = m.bake(c); };
  for (const [k, s] of Object.entries(CARS)) mk(k, m => { carBody(m, s); extras[k]?.(m, s); });
  mk('bus', m => bus(m, SPEC.bus)); mk('putter', putter); mk('gnat', gnat, 50); mk('heron', heron, 34); mk('marlin', m => speedboat(m), 34); mk('harbor', m => speedboat(m, 1), 34); mk('wheel0', m => wheel(m, 0)); mk('wheel1', m => wheel(m, 1)); mk('copter', copter, 50); mk('rotor', rotor); mk('carriage', carriage);
  return out;
}
