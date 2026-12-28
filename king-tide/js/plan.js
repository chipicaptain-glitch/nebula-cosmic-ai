// The city of Tamarind as pure data: no rendering here, so it can be tested in Node.
//
// Everything is laid out on a straight "logical" grid (u east, v south) and then bent
// by two exact shears into world space (x, z). That gives curving streets while every
// question ("is this point on a road?") stays a simple rectangle check.
import { PI, clamp, lerp, sat, smooth, rng, hash2 } from './util.js';

/* ---------------- warp between logical and world space ---------------- */
const F = v => 42 * Math.sin(v / 150 + .5), dF = v => .28 * Math.cos(v / 150 + .5);
const Gz = x => 18 * Math.sin(x / 180 + 1.1), dG = x => .1 * Math.cos(x / 180 + 1.1);
export function toWorld(u, v) { const x = u + F(v); return [x, v + Gz(x)]; }
export function toLogic(x, z) { const v = z - Gz(x); return [x - F(v), v]; }
// Headings: forward = (sin yaw, cos yaw). yawU points along +u (east), yawV along +v (south).
export function yawU(u, v) { return Math.atan2(1, dG(u + F(v))); }
export function yawV(u, v) { const f = dF(v); return Math.atan2(f, 1 + dG(u + F(v)) * f); }

/* ---------------- street grid ---------------- */
export const UL = [-470, -385, -305, -225, -160, -98, 98, 170, 250, 335, 415, 490];
export const VL = [-430, -345, -260, -180, -105, -30, 45, 120, 200, 285, 370];
export const NU = UL.length, NV = VL.length;
export const AVE = 8.5, ST = 6, SIDE = 4, CURB = .16;
export const uhw = i => (i === 0 || i === 2 || i === 8 || i === 11 ? AVE : ST);
export const vhw = j => (j === 0 || j === 5 || j === 10 ? AVE : ST);
export const UNAME = ['West Ring', 'Pottery Lane', 'Tamarind Avenue', 'Eel Canal', 'Lantern Street', 'West Embankment',
  'East Embankment', 'Ginger Street', 'Skyline Avenue', 'Mint Street', 'Foundry Road', 'East Ring'];
export const VNAME = ['North Ring', 'Kite Street', 'Old Bridge Road', 'Saffron Street', 'Banyan Street', 'Grand Crossing',
  'Quay Canal', 'Cinnamon Street', 'Iron Bridge Road', 'Gantry Street', 'Barrier Road'];

// Segment kinds: 0 nothing, 1 road, 2 canal, 3 bridge over the river.
export const BRIDGES = [
  { j: 0, rise: 8, style: 'arch' }, { j: 2, rise: 7, style: 'stone' }, { j: 5, rise: 9, style: 'cable' },
  { j: 8, rise: 6.5, style: 'truss' }, { j: 10, rise: 5, style: 'barrier' },
].map(b => ({ ...b, v: VL[b.j], rw: vhw(b.j), hw: vhw(b.j) + 2.6 }));
export function hE(i, j) {
  if (i < 0 || i >= NU - 1 || j < 0 || j >= NV) return 0;
  if (i === 5) return j === 0 || j === 2 || j === 5 || j === 8 || j === 10 ? 3 : 0;
  if (j === 6 && i >= 1 && i <= 4) return 2;
  if (j === 4 && (i === 6 || i === 7)) return 0;
  if ((j === 8 || j === 9) && (i === 9 || i === 10)) return 0;
  if (j === 9 && i <= 1) return 0;
  return 1;
}
export function vE(i, j) {
  if (i < 0 || i >= NU || j < 0 || j >= NV - 1) return 0;
  if (i === 3 && j >= 5 && j <= 7) return 2;
  if (i === 7 && (j === 3 || j === 4)) return 0;
  if (i === 10 && j >= 7) return 0;
  if (i === 1 && j >= 8) return 0;
  return 1;
}
// Places where a street humps over a canal. axis 1 = street runs north-south.
export const HUMPS = [{ ax: 1, i: 2, j: 6 }, { ax: 1, i: 4, j: 6 }, { ax: 1, i: 5, j: 6 }, { ax: 0, i: 3, j: 7 }];
const HUMP_R = 18.5, HUMP_H = 3.3;
const hump = d => (d >= HUMP_R ? 0 : HUMP_H * (.5 + .5 * Math.cos(PI * d / HUMP_R)));
export const isCross = (i, j) => HUMPS.some(h => h.i === i && h.j === j);

export const NODES = [];
for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
  const E = hE(i, j), W = hE(i - 1, j), S = vE(i, j), N = vE(i, j - 1);
  const road = x => x === 1 || x === 3;
  const deg = road(E) + road(W) + road(S) + road(N);
  const cross = isCross(i, j);
  const type = deg ? 1 : (E === 2 || W === 2 || S === 2 || N === 2) ? 2 : 0;
  NODES.push({ id: i * NV + j, i, j, u: UL[i], v: VL[j], deg, type, cross, E: road(E), W: road(W), S: road(S), N: road(N), signal: deg >= 3 && !cross });
}
export const node = (i, j) => NODES[i * NV + j];

/* ---------------- ground heights ---------------- */
export const SEA = -1.7;                       // normal water level
export const KING = -.18;                      // water level at king tide
const U0 = UL[0] - AVE - SIDE, U1 = UL[NU - 1] + AVE + SIDE, V0 = VL[0] - AVE - SIDE, V1 = VL[NV - 1] + AVE + SIDE;
export const RECT = { u0: U0, u1: U1, v0: V0, v1: V1 };
// The sea goes on for ever, the game does not: beyond this line the current carries everything back to town.
const ROADS = { u0: U0 - 130, u1: U1 + 230, v0: V0 - 150, v1: V1 + 150 };
/** Metres beyond that line, negative inside it. */
export function offshore(x, z) { const [u, v] = toLogic(x, z), a = Math.max(ROADS.u0 - u, u - ROADS.u1), b = Math.max(ROADS.v0 - v, v - ROADS.v1); return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); }
/** The direction the current runs out there. */
export function homeward(x, z) { const [u, v] = toLogic(x, z), [a, b] = toWorld(clamp(u, U0 + 60, U1 - 60), clamp(v, V0 + 60, V1 - 60)), l = Math.hypot(a - x, b - z) || 1; return [(a - x) / l, (b - z) / l]; }
export const HILL = { u: -350, v: -335 };

export function H(u, v) {
  const lowW = smooth(-425, -372, u) * (1 - smooth(-50, 20, u)) * smooth(-128, -78, v) * (1 - smooth(186, 236, v));
  const lowE = smooth(40, 90, u) * (1 - smooth(238, 278, u)) * smooth(52, 104, v) * (1 - smooth(332, 366, v)) * .8;
  const low = Math.max(lowW, lowE);
  const d = Math.hypot((u - HILL.u) / 165, (v - HILL.v) / 150);
  const e = Math.hypot((u - 400) / 210, (v + 410) / 170);
  return .5 - 1.35 * low + 28 * (1 - smooth(.04, 1, d)) + 5 * (1 - smooth(0, 1, e))
    + .3 * Math.sin(u / 61 + 1) * Math.sin(v / 73) * (1 - low) * smooth(92, 150, Math.abs(u));
}
export const riverC = v => 9 * Math.sin(v / 63 + 1);
export const riverW = v => 47 + 6 * Math.sin(v / 88);
/** Where the bank meets the river. s is -1 for the west bank, 1 for the east. */
export const riverEdge = (v, s) => riverC(v) + s * riverW(v);
export const DOCK = { u0: U1, u1: U1 + 80, v0: 112, v1: V1 };
// Untouched land outside the streets: river banks, coast, sea bed.
export function terrain(u, v) {
  const cu = clamp(u, U0, U1), cv = clamp(v, V0, V1);
  let h = H(cu, cv);
  const du = Math.max(U0 - u, u - U1, 0), dv = Math.max(V0 - v, v - V1, 0), out = Math.hypot(du, dv);
  if (out > 0) {
    const beach = smooth(330, 392, v) * smooth(-70, -150, u);
    const a = lerp(11 + 5 * Math.sin(u / 37) + 4 * Math.sin(v / 29 + 1), 30, beach);
    const b = lerp(50 + 9 * Math.sin(u / 53 + 2) + 8 * Math.sin(v / 47), 128, beach);
    h = lerp(h, -7, smooth(a, b, out));
  }
  const ov = Math.max(V0 - v, v - V1, 0);
  const d = Math.abs(u - riverC(v)) - (riverW(v) + ov * .9);
  h = lerp(h, -6.5, smooth(1, -12, d));
  if (u < -30 && u > -93) h = Math.min(h, lerp(h, -3.8, smooth(1.2, -1.2, Math.abs(v - 45) - 6)));
  return h;
}
export const soil = (u, v) => terrain(u, v) + CURB;
export function deckY(b, u) {
  return lerp(H(-92, b.v), H(92, b.v), (u + 92) / 184) + b.rise * (.5 + .5 * Math.cos(PI * u / 92));
}
// Flat platforms you can stand on: jetties and the container quay (logical coords).
export const PLATS = [
  { u0: DOCK.u0, u1: DOCK.u1, v0: DOCK.v0, v1: DOCK.v1, y: .66, t: 'quay' },
  ...[[3.8, -1, 1.6, 21], [75.6, -1, 1.6, 20], [97.6, 1, 1.6, 22], [-118.4, 1, 1.6, 22], [-208.4, -1, 1.6, 22]].map(([v, s, hw, out]) => {
    const e = Math.round(riverEdge(v, s)), a = e + s * 6, b = e - s * out;
    return { u0: Math.min(a, b), u1: Math.max(a, b), v0: v - hw, v1: v + hw, y: -.62, t: 'jetty' };
  }),
  { u0: -24.4, u1: -18.4, v0: -13, v1: 2.2, y: -.62, t: 'jetty' },
];

export const K = { ROAD: 0, WALK: 1, DECK: 2, BANK: 3, CANAL: 4, PLAT: 5, COAST: 6 };
function slot(L, hw, x) {                      // line index when on a road line, else -(cell+2)
  let k = 0;
  while (k < L.length - 1 && x > (L[k] + L[k + 1]) / 2) k++;
  if (Math.abs(x - L[k]) <= hw(k)) return k;
  return -((x < L[k] ? k - 1 : k) + 2);
}
// Wooden stunt ramps. dir: 0 south, 1 east, 2 north, 3 west (the way you drive up them).
export const RAMPS = [
  { u: -74, v: 27, dir: 0, w: 5, l: 9, h: 2.3, name: 'Canal Mouth' }, { u: -64, v: 64, dir: 2, w: 5, l: 9, h: 2.3, name: 'Canal Return' },
  { u: -262, v: 397, dir: 1, w: 5.4, l: 10, h: 2.6, name: 'Beach Run' }, { u: 541, v: 158, dir: 0, w: 5.4, l: 10, h: 2.6, name: 'Quayside' },
  { u: -346, v: -276, dir: 0, w: 5, l: 9, h: 3.9, name: 'Kite Hill' }, { u: 172.8, v: -76, dir: 0, w: 5, l: 9, h: 2.4, name: 'Banyan Flyer' },
];
const RMAP = new Map(), rkey = (u, v) => Math.floor(u / 16) * 4096 + Math.floor(v / 16);
for (const r of RAMPS) { const n = r.dir % 2 ? [r.l / 2, r.w / 2] : [r.w / 2, r.l / 2]; r.hu = n[0]; r.hv = n[1]; for (let a = Math.floor((r.u - r.hu) / 16); a <= Math.floor((r.u + r.hu) / 16); a++) for (let b = Math.floor((r.v - r.hv) / 16); b <= Math.floor((r.v + r.hv) / 16); b++) RMAP.set(a * 4096 + b, r); }
const rampAt = (u, v) => { const r = RMAP.get(rkey(u, v)); if (!r || Math.abs(u - r.u) > r.hu || Math.abs(v - r.v) > r.hv) return 0; gi.ramp = 1; const t = r.dir === 0 ? v - r.v + r.hv : r.dir === 2 ? r.v + r.hv - v : r.dir === 1 ? u - r.u + r.hu : r.u + r.hu - u; return .02 + t / r.l * r.h; };
const gi = { h: 0, base: 0, kind: 0, si: 0, sj: 0, ramp: 0 };
/** Height and kind of the ground at world x,z for something whose feet are at height y. Returns a shared object. */
export function ground(x, z, y = 1e9) {
  const v = z - Gz(x), u = x - F(v);
  gi.si = gi.sj = -99; gi.ramp = 0;
  for (let k = 0; k < PLATS.length; k++) {
    const p = PLATS[k];
    if (u > p.u0 && u < p.u1 && v > p.v0 && v < p.v1 && y > p.y - .9) { if (k && soil(u, v) > p.y) break; gi.h = gi.base = p.y; if (!k) gi.h += rampAt(u, v); gi.kind = K.PLAT; return gi; }
  }
  if (u > U0 && u < U1 && v > V0 && v < V1) {
    if (u > -92 && u < 92) {
      for (let k = 0; k < BRIDGES.length; k++) {
        const b = BRIDGES[k];
        if (Math.abs(v - b.v) < b.hw) {
          const d = deckY(b, u);
          if (y > d - 1.8) { gi.h = d + (Math.abs(v - b.v) > b.rw ? CURB : 0); gi.base = d; gi.kind = K.DECK; return gi; }
          gi.h = gi.base = Math.min(soil(u, v), d - 1); gi.kind = K.BANK; return gi;
        }
      }
      gi.h = gi.base = soil(u, v); gi.h += rampAt(u, v); gi.kind = K.BANK; return gi;
    }
    const si = slot(UL, uhw, u), sj = slot(VL, vhw, v);
    gi.si = si; gi.sj = sj;
    let t;
    if (si >= 0 && sj >= 0) t = NODES[si * NV + sj].type;
    else if (si >= 0) t = vE(si, -sj - 2);
    else if (sj >= 0) t = hE(-si - 2, sj);
    else t = 0;
    if (t === 2) { gi.h = gi.base = -3.8; gi.kind = K.CANAL; return gi; }
    let h = H(u, v);
    if (t) {
      let span = 99; if (si === 2 || si === 4 || si === 5) { span = Math.abs(v - 45); h += hump(span); }
      if (sj === 7) { const q = Math.abs(u + 225); h += hump(q); span = Math.min(span, q); }
      if (span < 6 && y < h - 1.25) { gi.h = gi.base = -3.8; gi.kind = K.CANAL; return gi; } // under a canal bridge
      gi.h = gi.base = h; gi.kind = K.ROAD; return gi;
    }
    gi.base = h; gi.h = h + CURB + rampAt(u, v); gi.kind = K.WALK; return gi;
  }
  gi.h = gi.base = soil(u, v); gi.h += rampAt(u, v); gi.kind = K.COAST; return gi;
}
export const groundH = (x, z, y) => ground(x, z, y).h;
/** What a boat floats over. The road of a canal bridge is always overhead, never something to run aground on. */
export function bedH(x, z, y) { const g = ground(x, z, y), h = g.h; return g.kind === K.ROAD && ground(x, z, -2).kind === K.CANAL ? gi.h : h; }
/** Height used when drawing roads (logical coords, includes canal humps). */
export function roadY(u, v, si, sj) {
  let h = H(u, v);
  if (si === 2 || si === 4 || si === 5) h += hump(Math.abs(v - 45));
  if (sj === 7) h += hump(Math.abs(u + 225));
  return h;
}

/* ---------------- districts and blocks ---------------- */
export const DIST = {
  H: 'Kite Hill', s: 'Saffron Row', S: 'Saffron Heights', G: 'Glasswater', P: 'Banyan Park', Q: 'Old Quay',
  E: 'Eel Market', D: 'Gantry', K: 'The Kilns', R: 'The Crook', C: 'Tamarind Coast',
};
const MAP = ['HHHHsSSSSS', 'HHHHsSSSGS', 'HHHssGGGGS', 'HsQQQPPGGG', 'sQQQQPPGGG',
  'QQQQQGGGGG', 'QQQQQEEGGD', 'QQQQQEEEDD', 'KKKQQEEDDD', 'KKKKKEDDDD'];
export const cellDist = (i, j) => (i === 5 ? 'R' : i < 0 || j < 0 || i > 10 || j > 9 ? 'C' : MAP[j][i > 5 ? i - 1 : i]);
export function districtAt(x, z) {
  const [u, v] = toLogic(x, z);
  if (u < U0 || u > U1 || v < V0 || v > V1) return 'C';
  if (Math.abs(u) < 90) return 'R';
  let i = 0, j = 0;
  while (i < NU - 2 && u > UL[i + 1]) i++;
  while (j < NV - 2 && v > VL[j + 1]) j++;
  return cellDist(i, j);
}
export function streetAt(x, z) {
  const [u, v] = toLogic(x, z);
  if (u < U0 || u > U1 || v < V0 || v > V1) return '';
  const si = slot(UL, uhw, u), sj = slot(VL, vhw, v);
  if (sj >= 0) return VNAME[sj];
  if (si >= 0) return UNAME[si];
  return '';
}
const SUPER = [{ i0: 6, i1: 7, j0: 3, j1: 4 }, { i0: 9, i1: 10, j0: 7, j1: 9 }, { i0: 0, i1: 1, j0: 8, j1: 9 }];
export const BLOCKS = [];
{
  const done = new Set();
  for (let i = 0; i < NU - 1; i++) for (let j = 0; j < NV - 1; j++) {
    if (i === 5 || done.has(i * 100 + j)) continue;
    const s = SUPER.find(q => q.i0 === i && q.j0 === j) || { i0: i, i1: i, j0: j, j1: j };
    for (let a = s.i0; a <= s.i1; a++) for (let b = s.j0; b <= s.j1; b++) done.add(a * 100 + b);
    BLOCKS.push({ ...s, u0: UL[s.i0] + uhw(s.i0), u1: UL[s.i1 + 1] - uhw(s.i1 + 1), v0: VL[s.j0] + vhw(s.j0), v1: VL[s.j1 + 1] - vhw(s.j1 + 1), d: cellDist(i, j), id: BLOCKS.length, key: i + ',' + j });
  }
}

/* ---------------- static colliders in a spatial hash ---------------- */
export const COL = [];
const CELL = 20, HASH = new Map();
const hk = (a, b) => (a + 500) * 1000 + b + 500;
function hashAdd(id, x0, z0, x1, z1) {
  for (let a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++) for (let b = Math.floor(z0 / CELL); b <= Math.floor(z1 / CELL); b++) {
    const k = hk(a, b); let l = HASH.get(k); if (!l) HASH.set(k, l = []); l.push(id);
  }
}
/** Box collider: centre x,z, three.js style rotation th about y, half sizes, vertical span. */
export function addBox(x, z, th, hx, hz, y0, y1, o) {
  const c = Math.cos(th), s = Math.sin(th), ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz;
  const b = { id: COL.length, box: 1, x, z, th, c, s, hx, hz, y0, y1, off: 0, st: 0, r: Math.hypot(hx, hz), ...o };
  COL.push(b); hashAdd(b.id, x - ex, z - ez, x + ex, z + ez); return b;
}
export function addCyl(x, z, r, y0, y1, o) {
  const b = { id: COL.length, box: 0, x, z, r, y0, y1, off: 0, st: 0, ...o };
  COL.push(b); hashAdd(b.id, x - r, z - r, x + r, z + r); return b;
}
let stamp = 1;
const found = [];
/** Colliders whose hash cells touch the circle. Returns a shared array: use it before the next call. */
export function near(x, z, r) {
  found.length = 0; stamp++;
  for (let a = Math.floor((x - r) / CELL); a <= Math.floor((x + r) / CELL); a++) for (let b = Math.floor((z - r) / CELL); b <= Math.floor((z + r) / CELL); b++) {
    const l = HASH.get(hk(a, b)); if (!l) continue;
    for (let k = 0; k < l.length; k++) { const c = COL[l[k]]; if (c.st !== stamp && !c.off) { c.st = stamp; found.push(c); } }
  }
  return found;
}
/** Distance along a ray (0..max) to the first solid thing, or max. pad widens the obstacles. */
export function raycast(x, y, z, dx, dy, dz, max, pad = 0, skipThin = false) {
  let best = max; stamp++;
  const test = l => {
    for (let k = 0; k < l.length; k++) {
      const c = COL[l[k]]; if (c.st === stamp || c.off) continue; c.st = stamp;
      if (skipThin && (c.thin && skipThin !== 2 || !c.box)) continue;
      let t0 = 0, t1 = best;
      if (c.box) {
        const rx = x - c.x, rz = z - c.z;
        const lx = rx * c.c - rz * c.s, lz = rx * c.s + rz * c.c, ldx = dx * c.c - dz * c.s, ldz = dx * c.s + dz * c.c;
        let hit = true;
        for (let a = 0; a < 2 && hit; a++) {
          const o = a ? lz : lx, d = a ? ldz : ldx, h = (a ? c.hz : c.hx) + pad;
          if (Math.abs(d) < 1e-7) { if (Math.abs(o) > h) hit = false; continue; }
          let p = (-h - o) / d, q = (h - o) / d; if (p > q) { const w = p; p = q; q = w; }
          if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) hit = false;
        }
        if (!hit) continue;
      } else {
        const rx = x - c.x, rz = z - c.z, A = dx * dx + dz * dz, B = rx * dx + rz * dz, C = rx * rx + rz * rz - (c.r + pad) ** 2;
        if (A < 1e-9) { if (C > 0) continue; } else {
          const D = B * B - A * C; if (D < 0) continue; const q = Math.sqrt(D);
          t0 = Math.max(0, (-B - q) / A); t1 = Math.min(best, (-B + q) / A); if (t0 > t1) continue;
        }
      }
      // vertical span
      if (Math.abs(dy) < 1e-7) { if (y < c.y0 - pad || y > c.y1 + pad) continue; } else {
        let p = (c.y0 - pad - y) / dy, q = (c.y1 + pad - y) / dy; if (p > q) { const w = p; p = q; q = w; }
        if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) continue;
      }
      if (t0 < best) best = t0;
    }
  };
  // walk the hash grid along the ray
  let a = Math.floor(x / CELL), b = Math.floor(z / CELL);
  const sa = dx > 0 ? 1 : -1, sb = dz > 0 ? 1 : -1;
  const da = Math.abs(dx) < 1e-9 ? 1e9 : CELL / Math.abs(dx), db = Math.abs(dz) < 1e-9 ? 1e9 : CELL / Math.abs(dz);
  let ta = Math.abs(dx) < 1e-9 ? 1e9 : ((dx > 0 ? (a + 1) * CELL - x : x - a * CELL) / Math.abs(dx));
  let tb = Math.abs(dz) < 1e-9 ? 1e9 : ((dz > 0 ? (b + 1) * CELL - z : z - b * CELL) / Math.abs(dz));
  for (let g = 0; g < 200; g++) {
    const l = HASH.get(hk(a, b)); if (l) test(l);
    const t = Math.min(ta, tb); if (t > best) break;
    if (ta < tb) { ta += da; a += sa; } else { tb += db; b += sb; }
  }
  return best;
}
export const clearLine = (x, y, z, X, Y, Z) => { const d = Math.hypot(X - x, Y - y, Z - z); return d < .01 || raycast(x, y, z, (X - x) / d, (Y - y) / d, (Z - z) / d, d, 0, true) >= d - .05; };

/* ---------------- buildings ---------------- */
// Facade texture layers, drawn in textures.js.
export const L = { SHA: 0, SHB: 1, SHC: 2, APT: 3, STRIP: 4, GLASS: 5, BAND: 6, GRID: 7, BALC: 8, METAL: 9, BRICK: 10, STUCCO: 11, SHOP1: 12, SHOP2: 13, LOBBY: 14, PLAIN: 15 };
export const FLOOR = 3.3, GF = 4, MOD = 3.2;
export const B = [], PROPS = [], PARKS = [], STALLS = [], SITES = {}, EXTRA = [];
const C_SHOP = [0x5f9c93, 0x3f7f7d, 0xd9a441, 0xc9743f, 0xe6d9b8, 0xb9b08c, 0x8a3f35, 0x7c9a6a, 0xd8c39a, 0x4d6f86, 0xcfae7c, 0xa9c0b0, 0xe8e2d0, 0xb65a3c];
const C_APT = [0xe3c07a, 0xd99b52, 0xe9dcc0, 0xc8b18a, 0xb7c4b1, 0xdfe0d6, 0xcf8a58, 0x9fb3b0];
const C_TOWER = [0xd7dcd6, 0xb8c4c2, 0x9fb0b0, 0xe6e1d2, 0x8b9a9b, 0xc9b99a];
const C_BRICK = [0xa5523a, 0x8f4632, 0xb7644a, 0x9c5a44];
const C_VILLA = [0xf2ead8, 0xe9e2cf, 0xf0dcc0, 0xdfe6da, 0xf4efe4];

const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];  // 0 south, 1 east, 2 north, 3 west
// Face squarely onto the street that runs past, even where it bends.
function dirYaw(u, v, dir) { return dir === 0 ? yawU(u, v) - PI / 2 : dir === 1 ? yawV(u, v) + PI / 2 : dir === 2 ? yawU(u, v) + PI / 2 : yawV(u, v) - PI / 2; }
function bld(u, v, w, d, h, dir, o) {
  const [x, z] = toWorld(u, v), th = dirYaw(u, v, dir), c = Math.cos(th), s = Math.sin(th);
  // streets bend, so shrink long buildings until every corner keeps off the kerb
  for (let t = 0; t < 14; t++) {
    let on = false;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const lx = a * (w / 2 + 1.3), lz = b * (d / 2 + 1.3), k = ground(x + lx * c + lz * s, z - lx * s + lz * c).kind;
      if (k === K.ROAD || k === K.CANAL) on = true;
    }
    if (!on) break; w *= .96; d *= .975;
  }
  let lo = 1e9, hi = -1e9;
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1]]) {
    const lx = a * w / 2, lz = b * d / 2, X = x + lx * c + lz * s, Z = z - lx * s + lz * c, [p, q] = toLogic(X, Z), y = H(p, q);
    lo = Math.min(lo, y); hi = Math.max(hi, y);
  }
  const y = o.y !== undefined ? o.y : lerp(lo, hi, .75) + CURB, yb = o.y !== undefined ? o.y : lo - .5;
  const b = { x, z, u, v, th, w, d, h, y, yb, dir, seed: (hash2(u * 1.7, v * 2.3) * 255) | 0, roof: 'flat', fl: Math.max(1, Math.round(h / FLOOR)), gl: -1, kind: 'x', aw: 0, ...o, y, yb };
  b.id = B.length; B.push(b);
  if (!o.ghost) addBox(x, z, th, w / 2, d / 2, yb, y + h, { bid: b.id });
  return b;
}
function prop(t, u, v, dir = 0, s = 1, o) {
  const [x, z] = toWorld(u, v), g = ground(x, z);
  const p = { t, x, z, y: g.h, th: typeof dir === 'number' && dir < 4 && Number.isInteger(dir) ? dirYaw(u, v, dir) : dir, s, ...o };
  PROPS.push(p); return p;
}
const solid = { tree: .32, tree2: .3, palm: .22, banyan: 2.4, lamp: .16, signal: .18, planter: .6, hydrant: .22, bin: .32, bench: .55, crate: .55, stool: .25, kiosk: 1.1, bollard: .14, mailbox: .3, cone: .22, sign: .1 };
const breaks = new Set(['lamp', 'signal', 'hydrant', 'bin', 'bench', 'crate', 'stool', 'mailbox', 'cone', 'sign', 'planter', 'bollard']);

function rowHouses(q, side, depth, R, o) {
  const a0 = side % 2 ? q.v0 + depth : q.u0, a1 = side % 2 ? q.v1 - depth : q.u1;
  let p = a0, col = R.pick(o.cols), lay = R.pick(o.lays), run = 0, fl = R.int(o.f0, o.f1);
  while (a1 - p > 4.2) {
    if (p > a0 + 9 && a1 - p > 15 && R.chance(o.gap)) { p += 3.4; continue; }
    let w = R.range(5.4, 7.8); if (a1 - p - w < 4.6) w = a1 - p; if (w > 10) w = (a1 - p) / 2;
    if (run-- <= 0) { col = R.pick(o.cols); lay = R.pick(o.lays); run = R.int(0, 3); fl = R.int(o.f0, o.f1); }
    const c = p + w / 2; p += w;
    const dd = depth + (R.chance(.3) ? R.range(-1.2, .2) : 0);
    const u = side === 1 ? q.u1 - dd / 2 : side === 3 ? q.u0 + dd / 2 : c, v = side === 0 ? q.v1 - dd / 2 : side === 2 ? q.v0 + dd / 2 : c;
    bld(u, v, w + .02, dd, GF + (fl + (R.chance(.25) ? R.pick([-1, 1]) : 0)) * FLOOR, side, {
      kind: 'shop', lay, gl: R.chance(.5) ? L.SHOP1 : L.SHOP2, col, aw: R.chance(.72) ? R.int(1, 7) : 0, dist: o.d,
      sg: R.chance(o.sign), tk: R.chance(.4), roof: 'flat',
    });
  }
}
const inset = (b, m) => ({ u0: b.u0 + m, u1: b.u1 - m, v0: b.v0 + m, v1: b.v1 - m });
const mid = q => [(q.u0 + q.u1) / 2, (q.v0 + q.v1) / 2];

const gen = {
  Q(b, R) {
    const q = inset(b, SIDE), o = { cols: C_SHOP, lays: [L.SHA, L.SHB, L.SHC, L.SHA], f0: 1, f1: 3, gap: .16, sign: .75, d: 'Q' };
    for (let s = 0; s < 4; s++) rowHouses(q, s, 11.5, R, o);
    const [cu, cv] = mid(q);
    for (let k = 0; k < 3; k++) prop(R.chance(.6) ? 'tree' : 'tree2', cu + R.range(-9, 9), cv + R.range(-9, 9), 0, R.range(.7, 1.05));
    for (let k = 0; k < 6; k++) prop(R.pick(['crate', 'crate', 'stool', 'bin', 'planter']), cu + R.range(-13, 13), cv + R.range(-13, 13), R.range(4, 9));
  },
  E(b, R) {
    const q = inset(b, SIDE), o = { cols: C_SHOP, lays: [L.SHB, L.SHC, L.GRID, L.STRIP], f0: 2, f1: 5, gap: .13, sign: .95, d: 'E' };
    for (let s = 0; s < 4; s++) rowHouses(q, s, 13, R, o);
    const [cu, cv] = mid(q);
    for (let k = 0; k < 2; k++) prop('tree', cu + R.range(-8, 8), cv + R.range(-8, 8), 0, R.range(.7, 1));
    for (let k = 0; k < 7; k++) prop(R.pick(['crate', 'crate', 'bin', 'stool', 'planter']), cu + R.range(-11, 11), cv + R.range(-11, 11), R.range(4, 9));
  },
  s(b, R) {
    const q = inset(b, SIDE), o = { cols: C_APT, lays: [L.APT, L.SHB, L.STRIP, L.BALC], f0: 3, f1: 6, gap: .2, sign: .4, d: 's' };
    for (const s of [0, 2]) rowHouses(q, s, 14, R, o);
    const [cu, cv] = mid(q);
    for (let k = 0; k < 7; k++) prop(R.pick(['tree', 'tree2', 'planter']), cu + R.range(-22, 22), cv + R.range(-8, 8), 0, R.range(.8, 1.2));
    prop('bench', cu, cv, 0); prop('bench', cu + 8, cv, 0);
  },
  S(b, R) {
    const q = inset(b, SIDE), [cu, cv] = mid(q), W = q.u1 - q.u0, D = q.v1 - q.v0, ns = D > 58 ? 3 : 2;
    for (let k = 0; k < ns; k++) {
      const v = q.v0 + 8 + (D - 16) * (ns === 1 ? .5 : k / (ns - 1)), w = Math.min(W - 2, R.range(36, 56)), fl = R.int(6, 13);
      bld(cu + R.range(-1, 1) * (W - w) / 2, v, w, 13.5, GF + fl * FLOOR, k === 0 ? 2 : 0, { kind: 'apt', lay: R.pick([L.APT, L.APT, L.BALC, L.STRIP]), gl: k === 0 || k === ns - 1 ? L.SHOP2 : L.LOBBY, col: R.pick(C_APT), dist: 'S', sg: R.chance(.5), tk: true });
    }
    for (let k = 0; k < 9; k++) {
      const v = cv + (R.chance(.5) ? -1 : 1) * (ns === 3 ? D * .25 : 0) + R.range(-4, 4);
      prop(R.pick(['tree', 'tree2', 'tree', 'planter']), q.u0 + R.range(3, W - 3), v, 0, R.range(.8, 1.25));
    }
  },
  G(b, R) {
    const q = inset(b, SIDE), [cu, cv] = mid(q), W = q.u1 - q.u0, D = q.v1 - q.v0, m = R();
    const tall = () => Math.round(R.range(14, 40)) * FLOOR;
    const skin = () => R.pick([{ lay: L.GLASS }, { lay: L.GLASS }, { lay: L.BAND }, { lay: L.GRID }, { lay: L.BALC }, { lay: L.STRIP }]);
    const tower = (u, v, w, d, h, y0, o) => {
      const dir = R.int(0, 3), sk = skin(), col = R.pick(C_TOWER);
      const base = bld(u, v, dir % 2 ? d : w, dir % 2 ? w : d, h, dir, { kind: 'tower', ...sk, gl: y0 === undefined ? L.LOBBY : -1, col, dist: 'G', y: y0, ...o });
      if (h > 60 && R.chance(.7)) bld(u, v, base.w * .72, base.d * .72, Math.round(R.range(3, 9)) * FLOOR, dir, { kind: 'tower', ...sk, gl: -1, col, dist: 'G', y: base.y + h, crown: 1 });
      else base.crown = 1;
      return base;
    };
    if (m < .45) {
      const fl = R.int(1, 3), p = bld(cu, cv, W - 1, D - 1, GF + fl * FLOOR, 0, { kind: 'podium', lay: R.pick([L.GRID, L.STRIP, L.BAND]), gl: L.LOBBY, col: R.pick(C_TOWER), dist: 'G', sg: true });
      const n = W > 60 && R.chance(.6) ? 2 : 1;
      for (let k = 0; k < n; k++) tower(cu + (n === 2 ? (k ? 1 : -1) * W * .25 : R.range(-6, 6)), cv + R.range(-6, 6), n === 2 ? W * .36 : R.range(24, 34), R.range(24, 34), tall(), p.y + p.h);
    } else if (m < .8) {
      const s = R.chance(.5) ? 1 : -1;
      tower(cu - s * W * .22, cv - D * .14, W * .44, D * .6, tall());
      tower(cu + s * W * .27, cv + D * .18, W * .36, D * .5, tall() * .7 | 0);
      for (let k = 0; k < 7; k++) prop(R.pick(['tree2', 'planter', 'bench']), cu + s * (W * .3 + R.range(-8, 8)), cv - D * .33 + R.range(-6, 6), 0, R.range(.7, 1));
    } else {
      const o = { cols: C_TOWER, lays: [L.GRID, L.STRIP, L.BAND], f0: 4, f1: 9, gap: .05, sign: .9, d: 'G' };
      for (let s = 0; s < 4; s++) rowHouses(q, s, 15, R, o);
      prop('tree', cu, cv, 0, 1.1);
    }
  },
  H(b, R) {
    const q = inset(b, SIDE), [cu, cv] = mid(q), W = q.u1 - q.u0, D = q.v1 - q.v0;
    for (const a of [-1, 1]) for (const c of [-1, 1]) {
      if (R.chance(.12)) { for (let k = 0; k < 4; k++) prop('tree', cu + a * W * .25 + R.range(-9, 9), cv + c * D * .25 + R.range(-9, 9), 0, R.range(.9, 1.5)); continue; }
      const w = R.range(12, 17), d = R.range(9, 12), u = cu + a * W * .26 + R.range(-2, 2), v = cv + c * D * .27 + R.range(-1.5, 1.5);
      const vb = bld(u, v, w, d, 3.2 * 2 + .4, c > 0 ? 0 : 2, { kind: 'villa', lay: L.STUCCO, gl: -1, col: R.pick(C_VILLA), roof: 'hip', dist: 'H', rc: R.pick([0x3e6b57, 0x7a4a36, 0x4a5f6e, 0x8c5a3c]) });
      if (R.chance(.45)) EXTRA.push({ t: 'pool', u: u - a * 1, v: v - c * (d / 2 + 5.5), w: 8, d: 4, y: 0 });
      prop('tree', u + a * (w / 2 + 3.5), v + R.range(-4, 4), 0, R.range(.8, 1.4)); prop(R.pick(['tree', 'tree2']), u - a * (w / 2 + 3), v + c * 3, 0, R.range(.7, 1.2));
      vb.y += 0;
    }
    // low garden walls with gaps for gates
    for (let s = 0; s < 4; s++) {
      const L0 = s % 2 ? D : W;
      for (const k of [-1, 1]) {
        const len = L0 / 2 - 5, c = k * (L0 / 4 + 1.6), u = s % 2 ? cu + (s === 1 ? W / 2 : -W / 2) : cu + c, v = s % 2 ? cv + c : cv + (s === 0 ? D / 2 : -D / 2);
        const n = Math.ceil(len / 6);
        for (let t = 0; t < n; t++) {
          const o = (t + .5) / n * len - len / 2, uu = s % 2 ? u : u + o, vv = s % 2 ? v + o : v;
          EXTRA.push({ t: 'wall', u: uu, v: vv, len: len / n + .1, ax: s % 2, h: 1.25 });
        }
      }
    }
  },
  K(b, R) {
    const q = inset(b, SIDE), [cu, cv] = mid(q), W = q.u1 - q.u0, D = q.v1 - q.v0;
    const n = 2; let k = 0;
    for (let a = 0; a < n; a++) {
      const w = W - R.range(2, 10), d = D * .34, v = cv + (a ? 1 : -1) * D * .31;
      bld(cu + R.range(-1, 1), v, w, d, R.range(7, 10), a ? 0 : 2, { kind: 'ware', lay: R.chance(.7) ? L.BRICK : L.METAL, gl: L.SHOP1, col: R.pick(C_BRICK), roof: 'gable', dist: 'K', sg: R.chance(.7) });
      if (R.chance(.8)) EXTRA.push({ t: 'chimney', u: cu + R.range(-.3, .3) * W, v: v + (a ? -1 : 1) * (d / 2 + 2.4), h: R.range(18, 30), r: 1.3 });
    }
    for (k = 0; k < 8; k++) prop(R.pick(['crate', 'crate', 'bin', 'cone', 'tree2']), cu + R.range(-.4, .4) * W, cv + R.range(-.08, .08) * D, R.range(4, 9));
  },
  D(b, R) {
    const q = inset(b, SIDE), [cu, cv] = mid(q), W = q.u1 - q.u0, D = q.v1 - q.v0;
    for (let a = 0; a < 2; a++) {
      const w = W - R.range(3, 8), d = D * .36;
      bld(cu, cv + (a ? 1 : -1) * D * .3, w, d, R.range(8, 12), a ? 0 : 2, { kind: 'ware', lay: L.METAL, gl: L.SHOP1, col: R.pick([0x6f8f93, 0x9aa39a, 0xb0603c, 0x4f7480, 0xc2a35a]), roof: 'gable', dist: 'D', sg: true });
    }
    for (let k = 0; k < 8; k++) prop(R.pick(['crate', 'crate', 'cone', 'bin']), cu + R.range(-.45, .45) * W, cv + R.range(-.09, .09) * D, R.range(4, 9));
  },
};
export const CONTAINERS = [];
function stack(u, v, ax, n, R) {
  const [x, z] = toWorld(u, v), th = ax ? yawV(u, v) : yawU(u, v), g = H(u, v) + CURB;
  for (let k = 0; k < n; k++) CONTAINERS.push({ x, z, y: g + 1.3 + k * 2.6, th, c: R.int(0, 7), s: R() });
  addBox(x, z, th, 1.22, 6.05, g - .5, g + n * 2.6, { cont: 1 });
}

const special = {
  '6,3'(b, R) {                                 // Banyan Park
    const q = inset(b, 3), [cu, cv] = mid(q), W = q.u1 - q.u0, D = q.v1 - q.v0;
    b.surf = 'grass'; b.park = 1;
    const [bx, bz] = toWorld(cu, cv); SITES.banyan = { x: bx, z: bz };
    prop('banyan', cu, cv, 0, 1); addCyl(bx, bz, 2.4, -2, 12);
    EXTRA.push({ t: 'pond', u: cu - W * .27, v: cv + D * .22, r: 15 });
    EXTRA.push({ t: 'pavilion', u: cu + W * .27, v: cv - D * .24 });
    for (let k = 0; k < 46; k++) {
      const u = R.range(q.u0 + 3, q.u1 - 3), v = R.range(q.v0 + 3, q.v1 - 3);
      if (Math.hypot(u - cu, v - cv) < 21 || Math.hypot(u - (cu - W * .27), v - (cv + D * .22)) < 19 || Math.hypot(u - (cu + W * .27), v - (cv - D * .24)) < 11 || Math.abs(u - cu) < 3.6 || Math.abs(v - cv) < 3.6) continue;
      prop(R.pick(['tree', 'tree', 'tree2']), u, v, 0, R.range(.9, 1.7));
    }
    for (let a = 0; a < 8; a++) prop('bench', cu + Math.cos(a * PI / 4 + .4) * 15, cv + Math.sin(a * PI / 4 + .4) * 15, a % 4);
    for (let t = -4; t <= 4; t++) if (Math.abs(t) > 1) { prop('lamp', cu + t * 14, cv + 3.2, 0, .8); prop('lamp', cu + 3.2, cv + t * 14, 1, .8); }
  },
  '9,7'(b, R) {                                 // container yard
    b.surf = 'apron'; const q = inset(b, SIDE);
    for (let r = 0; r < 8; r++) {
      const v = q.v0 + 20 + r * 25; if (v > q.v1 - 14) break;
      for (let c = 0; c < 8; c++) {
        const u = q.u0 + 17 + c * 14; if (u > q.u1 - 12 || c === 3) continue;
        if (r >= 3 && r <= 4 && c >= 4 && c <= 6) continue;      // open court used by missions
        for (const s of [-1, 1]) if (R.chance(.93)) stack(u, v + s * 1.35, 0, R.int(1, 4), R);
      }
    }
    const [x, z] = toWorld(q.u0 + 17 + 5 * 14, q.v0 + 20 + 3.5 * 25); SITES.court = { x, z };
    for (let k = 0; k < 14; k++) prop(R.pick(['crate', 'cone', 'crate']), R.range(q.u0 + 4, q.u1 - 4), q.v0 + 8 + R.int(0, 7) * 25 + R.range(-3, 3), R.range(4, 9));
  },
  '0,8'(b, R) {                                 // kiln yard: the Bailiffs' base
    b.surf = 'dirt'; const q = inset(b, SIDE), [cu, cv] = mid(q), W = q.u1 - q.u0, D = q.v1 - q.v0;
    for (let a = 0; a < 4; a++) for (let c = 0; c < 2; c++) {
      const u = q.u0 + 20 + a * 28, v = cv - 22 + c * 26, [x, z] = toWorld(u, v);
      EXTRA.push({ t: 'dome', u, v, r: 6.4 }); addCyl(x, z, 6.3, -3, 8);
    }
    for (const [u, v] of [[cu - 46, cv + 38], [cu + 2, cv + 40], [cu + 44, cv + 37]]) EXTRA.push({ t: 'chimney', u, v, h: R.range(34, 44), r: 2 });
    bld(cu - 6, q.v0 + 9, W * .8, 14, 8.5, 0, { kind: 'ware', lay: L.BRICK, gl: L.SHOP1, col: 0xa5523a, roof: 'gable', dist: 'K' });
    bld(q.u0 + 8, cv + 20, 40, 12, 7, 1, { kind: 'ware', lay: L.BRICK, gl: L.SHOP1, col: 0x8f4632, roof: 'gable', dist: 'K' });
    bld(cu + 24, q.v1 - 9, 62, 13, 8, 2, { kind: 'ware', lay: L.METAL, gl: L.SHOP1, col: 0x7d6a5c, roof: 'gable', dist: 'K' });
    for (let k = 0; k < 16; k++) { const u = cu + R.range(-40, 55), v = cv + R.range(18, 30); EXTRA.push({ t: 'bricks', u, v, th: R.range(0, 3), h: R.range(.9, 1.6) }); }
    const [x, z] = toWorld(cu + 6, cv + 24); SITES.kiln = { x, z };
  },
  '8,5'(b) {                                    // King Tower
    b.surf = 'plaza'; const q = inset(b, SIDE), [cu, cv] = mid(q);
    let y, h = 0; const tiers = [[42, 42, 34], [34, 34, 66], [27, 27, 66], [20, 20, 40]];
    tiers.forEach(([w, d, hh], k) => {
      const t = bld(cu, cv - 3, w, d, hh, 0, { kind: 'king', lay: k ? L.GLASS : L.BAND, gl: k ? -1 : L.LOBBY, col: 0xe7d7a8, dist: 'G', y, crown: k === 3 ? 2 : 0 });
      if (!k) y = t.y; y += hh; h += hh;
    });
    const [x, z] = toWorld(cu, cv - 3); SITES.king = { x, z, h: y };
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) prop('tree2', cu + s * 26, cv - 20 + k * 13, 0, .9);
    for (let k = -2; k <= 2; k++) prop('planter', cu + k * 7, cv + 24, 0);
  },
  '9,4'(b, R) {                                 // police headquarters
    b.surf = 'plaza'; const q = inset(b, SIDE), [cu, cv] = mid(q);
    bld(cu, cv - 12, 52, 20, GF + 4 * FLOOR, 0, { kind: 'police', lay: L.STRIP, gl: L.LOBBY, col: 0xdfe6e4, dist: 'G', name: 'police' });
    const [x, z] = toWorld(cu, cv + 6); SITES.police = { x, z, yaw: yawV(cu, cv) };
    for (let k = -3; k <= 3; k++) { const u = cu + k * 6.5, v = cv + 17, [px, pz] = toWorld(u, v); PARKS.push({ x: px, z: pz, y: H(u, v) + CURB, yaw: yawV(u, v) + PI, cop: 1 }); }
    for (const s of [-1, 1]) prop('tree', cu + s * 28, cv + 3, 0, 1.1);
  },
  '8,3'(b) {                                    // clinic
    b.surf = 'plaza'; const q = inset(b, SIDE), [cu, cv] = mid(q);
    bld(cu, cv - 12, 50, 22, GF + 5 * FLOOR, 0, { kind: 'clinic', lay: L.GRID, gl: L.LOBBY, col: 0xf0efe6, dist: 'G', name: 'clinic' });
    const [x, z] = toWorld(cu, cv + 8); SITES.clinic = { x, z, yaw: yawV(cu, cv) };
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) prop('tree2', cu + s * (12 + k * 8), cv + 20, 0, .9);
  },
  '7,7'(b, R) {                                 // night market
    b.surf = 'plaza'; b.market = 1; const q = inset(b, 3), [cu, cv] = mid(q);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
      const u = q.u0 + 6 + c * 9, v = q.v0 + 8 + r * 12.5; if (u > q.u1 - 4 || (c === 3) || v > q.v1 - 4) continue;
      const [x, z] = toWorld(u, v), th = yawV(u, v) + (r % 2 ? PI : 0), y = H(u, v) + CURB;
      STALLS.push({ x, z, y, th, c: R.int(0, 6), k: R.int(0, 3) }); addBox(x, z, th, 1.7, 1, y - 1, y + 1.1, { thin: 1 });
      for (let k = 0; k < 2; k++) prop('stool', u + R.range(-1.6, 1.6), v + (r % 2 ? -2.4 : 2.4) + R.range(-.4, .4), R.range(4, 9));
    }
    const [x, z] = toWorld(cu, cv); SITES.market = { x, z };
    EXTRA.push({ t: 'arch', u: cu, v: q.v0 + 1, txt: 1 }, { t: 'arch', u: cu, v: q.v1 - 1, txt: 1 });
  },
  '1,1'(b, R) {                                 // Kite Hill lookout
    b.surf = 'grass'; b.park = 1; const q = inset(b, 3), [cu, cv] = mid(q);
    EXTRA.push({ t: 'mast', u: cu + 14, v: cv + 10, h: 46 }, { t: 'pavilion', u: cu - 12, v: cv - 8 }, { t: 'kites', u: cu, v: cv });
    for (let k = 0; k < 16; k++) { const u = R.range(q.u0 + 2, q.u1 - 2), v = R.range(q.v0 + 2, q.v1 - 2); if (Math.hypot(u - cu, v - cv) < 20) continue; prop(R.pick(['tree', 'tree2']), u, v, 0, R.range(.8, 1.3)); }
    const [x, z] = toWorld(cu, cv); SITES.lookout = { x, z };
    for (let k = -1; k < 2; k++) prop('bench', cu + k * 6, cv + 16, 0);
  },
  '3,8'(b, R) {                                 // Dez's garage
    const q = inset(b, SIDE), [cu, cv] = mid(q);
    b.surf = 'apron';
    bld(cu + 6, q.v0 + 13, 40, 18, 8.5, 0, { kind: 'garage', lay: L.METAL, gl: L.SHOP1, col: 0x3f8f86, roof: 'gable', dist: 'Q', name: 'garage' });
    rowHouses({ ...q, v0: q.v0 + 30 }, 3, 11, R, { cols: C_SHOP, lays: [L.SHA, L.SHB], f0: 1, f1: 2, gap: 0, sign: .8, d: 'Q' });
    const [x, z] = toWorld(cu + 6, q.v0 + 28); SITES.dez = { x, z, yaw: yawV(cu, cv) };
    const [x2, z2] = toWorld(cu + 14, q.v0 + 40); SITES.dezLot = { x: x2, z: z2, yaw: yawV(cu, cv) };
    for (let k = 0; k < 5; k++) prop(R.pick(['crate', 'cone', 'bin']), q.u1 - 4, q.v0 + 26 + k * 5, R.range(4, 9));
  },
  '2,5'(b, R) {                                 // little square with a ball court in Old Quay
    const q = inset(b, SIDE), [cu, cv] = mid(q); b.surf = 'plaza';
    rowHouses(q, 2, 11.5, R, { cols: C_SHOP, lays: [L.SHA, L.SHC], f0: 1, f1: 3, gap: 0, sign: .8, d: 'Q' });
    rowHouses({ ...q, v0: q.v0, v1: q.v1 + 11.5 }, 3, 11.5, R, { cols: C_SHOP, lays: [L.SHB, L.SHA], f0: 1, f1: 3, gap: 0, sign: .8, d: 'Q' });
    EXTRA.push({ t: 'court', u: cu + 9, v: cv + 8 });
    for (let k = 0; k < 6; k++) prop('tree', q.u0 + 18 + k * 7, q.v1 - 2.5, 0, .85);
    const [x, z] = toWorld(cu + 9, cv + 8); SITES.square = { x, z };
    for (let k = 0; k < 6; k++) prop(R.pick(['bench', 'stool', 'planter']), q.u1 - 4, q.v0 + 18 + k * 6, 1);
  },
};

BLOCKS.forEach(b => {
  const R = rng(9173 + b.i0 * 131 + b.j0 * 977);
  if (special[b.key]) special[b.key](b, R); else gen[b.d](b, R);
});

// The barrier gatehouse on the west bank.
{ const g = bld(-66, 349, 9, 8, GF + FLOOR, 3, { kind: 'gate', lay: L.BRICK, gl: L.SHOP1, col: 0xb7644a, dist: 'K', name: 'gate' }), f = g.d / 2 + 1.5; SITES.gate = { x: g.x + Math.sin(g.th) * f, z: g.z + Math.cos(g.th) * f, yaw: g.th }; }
// Named shops take over an ordinary corner building.
function claim(key, name, dir) {
  const [i, j] = key.split(',').map(Number), b = BLOCKS.find(q => q.i0 === i && q.j0 === j);
  let best = null, bd = 1e9; const [cu, cv] = mid(b);
  for (const h of B) if (h.u > b.u0 && h.u < b.u1 && h.v > b.v0 && h.v < b.v1 && h.dir === dir && h.gl >= 0) { const d = Math.abs(dir % 2 ? h.v - cv : h.u - cu); if (d < bd) { bd = d; best = h; } }
  if (!best) throw new Error('no shopfront for ' + name + ' at ' + key);
  best.name = name; best.sg = true; best.aw = 0;
  const f = best.d / 2 + 2.1, x = best.x + Math.sin(best.th) * f, z = best.z + Math.cos(best.th) * f;
  const r = best.d / 2 + SIDE + (dir % 2 ? ST : ST) * .5 + .4;
  return { x, z, yaw: best.th, bid: best.id, rx: best.x + Math.sin(best.th) * r, rz: best.z + Math.cos(best.th) * r };
}
SITES.tackle = claim('1,5', 'tackle', 1); SITES.tackle2 = claim('7,8', 'tackle', 3);
SITES.coat = claim('2,8', 'coat', 2); SITES.coat2 = claim('8,0', 'coat', 0); SITES.coat3 = claim('8,7', 'coat', 2);
SITES.threads = claim('6,6', 'threads', 1); SITES.threads2 = claim('4,3', 'threads', 0);
SITES.noodle = claim('4,5', 'noodle', 3); SITES.noodle2 = claim('6,8', 'noodle', 1); SITES.noodle3 = claim('8,1', 'noodle', 0);
SITES.clinic2 = claim('2,7', 'clinic', 0);
{
  const at = (u, v) => { const [x, z] = toWorld(u, v); return { x, z, yaw: yawV(u, v) }; };
  SITES.home = at(-20.6, -6.5); SITES.pier = at(-47, 3.8); SITES.start = { ...at(-24, 3.8), yaw: yawU(-24, 3.8) - PI }; SITES.kwanSpot = at(-28.5, 75.6); SITES.boat = at(-15.6, -5); SITES.kwan = at(-55, 75.6); SITES.kwanBoat = at(PLATS[2].u1 + 2.5, 75.6);
  SITES.barrier = at(-88, 356); SITES.barrierE = at(88, 356);
  SITES.beach = at(-300, 402); SITES.ship = at(DOCK.u1 + 16, 262);
}

/* ---------------- things along the streets ---------------- */
{
  const R = rng(4411);
  const green = { H: .8, s: .7, S: .75, G: .55, P: .9, Q: .32, E: .22, D: .06, K: .14 };
  const line = (ax, k, a0, a1, hw, dl, dr) => {
    const len = a1 - a0, put = (t, a, o, dir, s) => prop(t, ax ? k + o : a, ax ? a : k + o, dir, s);
    for (const s of [-1, 1]) {
      const d = s < 0 ? dl : dr; if (d === 'R' || d === 'C') continue;
      const out = ax ? (s > 0 ? 3 : 1) : (s > 0 ? 2 : 0);      // face the road
      let n = Math.max(1, Math.round(len / 27));
      for (let q = 0; q < n; q++) put('lamp', a0 + (q + (s > 0 ? .3 : .8)) * len / n, s * (hw + .7), out);
      for (let a = a0 + 9; a < a1 - 7; a += R.range(7.5, 12)) {
        if (R() < green[d]) put(R.pick(['tree', 'tree', 'tree2']), a, s * (hw + 1.1), 0, R.range(.72, 1.1));
        else if (R.chance(.3)) put(R.pick(['bin', 'bench', 'hydrant', 'mailbox', 'planter', 'sign', 'stool']), a, s * (hw + (R.chance(.5) ? .9 : 3.4)), out);
      }
      // kerbside parking on narrow streets
      if (hw === ST) for (let a = a0 + 11; a < a1 - 11; a += 7.2) if (R.chance(d === 'D' || d === 'K' ? .25 : .42)) {
        const u = ax ? k + s * 4.85 : a, v = ax ? a : k + s * 4.85, [x, z] = toWorld(u, v);
        if (ax && [2, 4, 5].includes(UL.indexOf(k)) && Math.abs(a - 45) < 22) continue;
        if (!ax && k === 120 && Math.abs(a + 225) < 22) continue;
        // drive on the left: the left kerb faces along the direction of travel
        const yaw = ax ? yawV(u, v) + (s > 0 ? 0 : PI) : yawU(u, v) + (s < 0 ? 0 : PI);
        PARKS.push({ x, z, y: H(u, v), yaw, cop: 0 });
      }
    }
  };
  for (let i = 0; i < NU - 1; i++) for (let j = 0; j < NV; j++) if (hE(i, j) === 1) line(0, VL[j], UL[i] + uhw(i) + 2, UL[i + 1] - uhw(i + 1) - 2, vhw(j), cellDist(i, j - 1), cellDist(i, j));
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV - 1; j++) if (vE(i, j) === 1) line(1, UL[i], VL[j] + vhw(j) + 2, VL[j + 1] - vhw(j + 1) - 2, uhw(i), cellDist(i - 1, j), cellDist(i, j));
  // canal railings and lanterns
  for (let i = 1; i <= 4; i++) for (let a = UL[i] + 12; a < UL[i + 1] - 10; a += 11) for (const s of [-1, 1]) if (Math.abs(a + 225) > 9) prop('lamp', a, 45 + s * 7.2, s > 0 ? 0 : 2, .7);
  for (let a = -14; a < 190; a += 13) for (const s of [-1, 1]) if (Math.abs(a - 45) > 10 && Math.abs(a - 120) > 19) prop('lamp', -225 + s * 7.2, a, s > 0 ? 1 : 3, .7);
  // promenade: trees, benches, lamps along both banks
  for (const s of [-1, 1]) for (let v = V0 + 20; v < V1 - 16; v += 13) {
    if (BRIDGES.some(b => Math.abs(v - b.v) < b.hw + 5) || (s < 0 && Math.abs(v - 45) < 14)) continue;
    const bank = Math.abs(s * riverW(v) + riverC(v));
    prop('lamp', s * 88, v, s < 0 ? 3 : 1);
    if (R.chance(.85)) prop(R.pick(['tree', 'tree', 'tree2']), s * R.range(bank + 9, 84), v + R.range(-4, 4), 0, R.range(.9, 1.5));
    if (R.chance(.5)) prop('bench', s * (bank + 4.5), v, s < 0 ? 1 : 3);
  }
  // traffic lights: one post on the near left of every approach
  for (const n of NODES) if (n.signal) {
    const a = uhw(n.i) + .9, b = vhw(n.j) + .9;
    if (n.N) prop('signal', n.u + a, n.v - b, 2, 1, { n: n.id, ax: 1 });
    if (n.S) prop('signal', n.u - a, n.v + b, 0, 1, { n: n.id, ax: 1 });
    if (n.W) prop('signal', n.u - a, n.v - b, 3, 1, { n: n.id, ax: 0 });
    if (n.E) prop('signal', n.u + a, n.v + b, 1, 1, { n: n.id, ax: 0 });
  }
  // coast: palms on the beach only, trees on the hills
  for (let k = 0; k < 330; k++) {
    const t = R(), side = R.int(0, 3), o = R.range(6, 34);
    const u = side === 0 || side === 2 ? lerp(U0, U1, t) : side === 1 ? U1 + o : U0 - o, v = side === 1 || side === 3 ? lerp(V0, V1, t) : side === 0 ? V1 + o : V0 - o;
    if (Math.abs(u) < 100 || (u > U1 - 4 && v > DOCK.v0 - 6) || soil(u, v) < -.5) continue;
    const beach = v > V1 && u < -110; if (beach && R.chance(.45)) continue;
    prop(beach ? 'palm' : R.pick(['tree', 'tree2', 'tree']), u, v, 0, R.range(.9, 1.6));
  }
}

// Keep only props with room around them, then make them solid.
{
  const kept = [];
  for (const p of PROPS) {
    const r = (solid[p.t] || .3) * (p.t.startsWith('tree') ? p.s : 1);
    if (p.t !== 'banyan') {
      let bad = false; { const [pu, pv] = toLogic(p.x, p.z); for (const q of RAMPS) { const f = q.dir % 2 ? [q.hu + 20, q.hv + 2] : [q.hu + 2, q.hv + 20]; if (Math.abs(pu - q.u) < f[0] && Math.abs(pv - q.v) < f[1]) bad = true; } }
      for (const c of near(p.x, p.z, r + .3)) {
        if (c.box) { const dx = p.x - c.x, dz = p.z - c.z, lx = Math.abs(dx * c.c - dz * c.s) - c.hx, lz = Math.abs(dx * c.s + dz * c.c) - c.hz; if (lx < r + .15 && lz < r + .15) { bad = true; break; } } else if (Math.hypot(p.x - c.x, p.z - c.z) < c.r + r + .25) { bad = true; break; }
      }
      if (bad) continue;
      p.col = addCyl(p.x, p.z, r, p.y - 1, p.y + (p.t === 'lamp' || p.t === 'signal' ? 6 : p.t.startsWith('tree') || p.t === 'palm' ? 4 : 1), { brk: breaks.has(p.t) ? 1 : 0, thin: 1 });
      p.col.prop = p;
    }
    p.brk = breaks.has(p.t); kept.push(p);
  }
  PROPS.length = 0; PROPS.push(...kept);
}
for (const r of RAMPS) {
  const F = [[0, 1], [1, 0], [0, -1], [-1, 0]][r.dir]; r.yaw = r.dir % 2 ? yawU(r.u, r.v) + (r.dir === 3 ? PI : 0) : yawV(r.u, r.v) + (r.dir === 2 ? PI : 0); const pt = (a, b) => toWorld(r.u + F[0] * b + F[1] * a, r.v + F[1] * b - F[0] * a); [r.x, r.z] = toWorld(r.u, r.v); r.y = ground(...pt(0, -r.l / 2 - .3)).h;
  { const [x, z] = pt(0, r.l / 2 + .1); addBox(x, z, r.yaw, r.w / 2, .1, Math.min(r.y, ground(x, z).h) - 1, ground(...pt(0, r.l / 2 - .2)).h - .1, { thin: 1, ramp: 1 }); }
  for (let k = 1; k < 4; k++) for (const s of [-1, 1]) { const [x, z] = pt(s * (r.w / 2 - .05), -r.l / 2 + (k + .5) * r.l / 4); addBox(x, z, r.yaw, .08, r.l / 8, ground(...pt(s * (r.w / 2 + .3), -r.l / 2 + (k + .5) * r.l / 4)).h - 1, ground(...pt(s * (r.w / 2 - .05), -r.l / 2 + k * r.l / 4)).h - .05, { thin: 1, ramp: 1 }); }
}
// Paper boats hidden round the city (logical coordinates).
export const PAPER = [[-21, -12], [-48, 75.6], [38, 97.6], [15, -118.4], [-52, -208.4], [-346, -318], [172.8, -128], [-255, 30], [208.8, 178], [432, 224], [560, 300], [-300, 412], [-395, 333], [293.8, 32], [375, -38], [-84, 352], [84, 384], [-60, -420], [62, -300], [-186, 226], [-440, -20], [505, -400], [575, 122], [-150, 396]].map(([u, v]) => { const [x, z] = toWorld(u, v); return { x, z, u, v }; });
for (const b of PAPER) { for (let k = 0; k < 40; k++) { const g = ground(b.x, b.z), bad = g.kind === K.ROAD || g.h < SEA + .3 || near(b.x, b.z, .7).some(c => c.box ? Math.abs((b.x - c.x) * c.c - (b.z - c.z) * c.s) < c.hx + .7 && Math.abs((b.x - c.x) * c.s + (b.z - c.z) * c.c) < c.hz + .7 : Math.hypot(b.x - c.x, b.z - c.z) < c.r + .7); if (!bad) break; const a = k * 2.4, r = 1 + k * .45; [b.x, b.z] = toWorld(b.u + Math.cos(a) * r, b.v + Math.sin(a) * r); } b.y = ground(b.x, b.z).h; }
// Solid parts of the extra scenery.
// Moored boats, the ship and the legs of the quay cranes are solid as well. The houseboat has a deck to stand on and a roof to climb.
{
  const put = (u, v, th, l) => { const [x, z] = toWorld(u, v), c = Math.cos(th), s = Math.sin(th); for (const [a, b, hx, hz, y0, y1] of l) addBox(x + a * c + b * s, z - a * s + b * c, th, hx, hz, y0, y1); };
  put(-29, 9.6, yawV(-29, 9.6) - PI / 2, [[0, -2.1, 2.72, 6.3, -4, .02], [0, 5.4, 1.6, 1.2, -4, .02], [0, 7.4, .7, .8, -4, .02], [0, 0, 2.36, 5.05, -.5, 2.42]]);
  addBox(SITES.kwanBoat.x, SITES.kwanBoat.z, SITES.kwanBoat.yaw, 1.9, 6.4, -4, 1.9); put(DOCK.u1 + 19, 240, yawV(DOCK.u1 + 19, 240), [[0, 0, 12.5, 73, -8, 9]]);
  for (const v of [165, 235, 310]) { const u = DOCK.u1 - 9, [x, z] = toWorld(u, v), th = yawU(u, v), c = Math.cos(th), s = Math.sin(th); for (const a of [-7, 7]) for (const b of [-6, 6]) addCyl(x + a * c + b * s, z - a * s + b * c, .9, -2, 27); }
}
for (const e of EXTRA) {
  const [x, z] = toWorld(e.u, e.v), y = H(e.u, e.v) + CURB; e.x = x; e.z = z; e.gy = y;
  if (e.t === 'wall') { e.yaw = e.ax ? yawV(e.u, e.v) : yawU(e.u, e.v); addBox(x, z, e.yaw, .14, e.len / 2, y - 2, y + e.h, { thin: 1 }); }
  if (e.t === 'chimney') addCyl(x, z, e.r * 1.3, y - 2, y + e.h);
  if (e.t === 'mast') addCyl(x, z, 1.2, y - 2, y + e.h);
  if (e.t === 'bricks') addBox(x, z, e.th, 1.1, .7, y - 1, y + e.h, { thin: 1 });
  if (e.t === 'pavilion') for (const a of [-1, 1]) for (const b of [-1, 1]) addCyl(x + a * 3.4, z + b * 3.4, .22, y - 1, y + 4);
  if (e.t === 'arch') for (const a of [-1, 1]) { const w = toWorld(e.u + a * 5, e.v); addCyl(w[0], w[1], .4, y - 1, y + 6); }
}
// Bridge rails and piers, canal walls, hump parapets.
for (const b of BRIDGES) {
  for (const s of [-1, 1]) for (let k = 0; k < 23; k++) {
    const uu = -88 + k * 8, vv = b.v + s * (b.hw - .15), [x, z] = toWorld(uu, vv), d = deckY(b, uu);
    addBox(x, z, yawU(uu, vv), .16, 4.08, d - 1.2, d + 1.15, { thin: 1 });
  }
  if (b.style !== 'cable') for (const u of b.style === 'barrier' ? [-48, -24, 0, 24, 48] : [-34, 0, 34]) {
    const [x, z] = toWorld(u, b.v); addBox(x, z, yawV(u, b.v), 1.6, b.hw - .5, -9, deckY(b, u) - 1);
  } else for (const u of [-46, 46]) for (const s of [-1, 1]) { const [x, z] = toWorld(u, b.v + s * (b.hw + 1.1)); addBox(x, z, yawV(u, b.v), 1.3, 1.1, -9, 48); }
}
// Stone parapets either side of each canal bridge. Over the water they stop just below the deck, so boats fit underneath.
export const HUMP_T = [-18.5, -15.4, -12.3, -9.2, -6, -3, 0, 3, 6, 9.2, 12.3, 15.4, 18.5];
for (const h of HUMPS) for (const s of [-1, 1]) for (let k = 0; k < HUMP_T.length - 1; k++) {
  const hw = h.ax ? uhw(h.i) : vhw(h.j), a = (HUMP_T[k] + HUMP_T[k + 1]) / 2, u = h.ax ? UL[h.i] + s * (hw + .2) : UL[h.i] + a, v = h.ax ? VL[h.j] + a : VL[h.j] + s * (hw + .2), [x, z] = toWorld(u, v), y = H(u, v), d = hump(Math.abs(a));
  addBox(x, z, h.ax ? yawV(u, v) : yawU(u, v), .2, (HUMP_T[k + 1] - HUMP_T[k]) / 2 + .03, Math.abs(a) < 6 ? y + d - .6 : y - .3, y + d + .78, { thin: 1 });
}
// Elevated rail line above Skyline Avenue.
export const RAIL = { i: 8, y: 9.4, u: UL[8], v0: V0 + 6, v1: V1 - 4, piers: [], stations: [-142, 82] };
for (let v = VL[0] + 20; v < VL[NV - 1] - 12; v += 24) {
  if (VL.some((q, j) => Math.abs(v - q) < vhw(j) + 4)) continue;
  const [x, z] = toWorld(RAIL.u, v); RAIL.piers.push({ x, z, v, y: H(RAIL.u, v) }); addCyl(x, z, .75, -2, 9);
}

/* ---------------- road network ---------------- */
// Edge: a straight logical segment between two nodes. We drive on the left in Tamarind.
export const EDGES = [];
const ADJ = NODES.map(() => []);
{
  const add = (a, b, ax, k, t) => {
    const hw = ax ? uhw(a.i) : vhw(a.j), ta = ax ? vhw(a.j) : uhw(a.i), tb = ax ? vhw(b.j) : uhw(b.i);
    const e = { id: EDGES.length, a: a.id, b: b.id, ax, k, c0: ax ? a.v : a.u, c1: ax ? b.v : b.u, hw, lanes: hw > 7 ? 2 : 1, ta, tb, bridge: t === 3 };
    e.len = e.c1 - e.c0; EDGES.push(e); ADJ[a.id].push({ n: b.id, e, f: 1 }); ADJ[b.id].push({ n: a.id, e, f: 0 });
  };
  for (let i = 0; i < NU - 1; i++) for (let j = 0; j < NV; j++) { const t = hE(i, j); if (t === 1 || t === 3) add(node(i, j), node(i + 1, j), 0, VL[j], t); }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV - 1; j++) { const t = vE(i, j); if (t === 1) add(node(i, j), node(i, j + 1), 1, UL[i], t); }
}
export const links = id => ADJ[id];
export const laneOff = (e, lane) => (e.lanes === 2 ? (lane ? 6.05 : 2.75) : 1.95);
/** Logical point on a lane. f=1 travels a->b. c is the coordinate along the street. */
export function lanePt(e, f, lane, c) {
  const o = laneOff(e, lane) * (e.ax ? (f ? 1 : -1) : (f ? -1 : 1));
  return e.ax ? [e.k + o, c] : [c, e.k + o];
}
export const laneStart = (e, f) => (f ? e.c0 + e.ta + 1.5 : e.c1 - e.tb - 1.5);
export const laneEnd = (e, f) => (f ? e.c1 - e.tb - 4.6 : e.c0 + e.ta + 4.6);
export const laneYaw = (e, f, c) => { const u = e.ax ? e.k : c, v = e.ax ? c : e.k; return (e.ax ? yawV(u, v) : yawU(u, v)) + (f ? 0 : PI); };

export const CYCLE = 24;
/** Traffic light: 0 red, 1 amber, 2 green, for traffic running along axis ax. */
export function signal(id, ax, t) {
  const n = NODES[id]; let p = (t + n.i * 5 + n.j * 7) % CYCLE; if (ax) p = (p + CYCLE / 2) % CYCLE;
  return p < 9 ? 2 : p < 11 ? 1 : 0;
}
/** Closest street to a world point: {e, c (coordinate along it), d (distance)}. */
export function nearestEdge(x, z, drivable = true) {
  const [u, v] = toLogic(x, z); let best = null, bd = 1e9;
  for (const e of EDGES) {
    const p = e.ax ? v : u, q = e.ax ? u : v, c = clamp(p, e.c0, e.c1), d = Math.hypot(p - c, q - e.k);
    if (d < bd) { bd = d; best = { e, c, d }; }
  }
  return best;
}
/** Is the way between two points free of walls and railings at bumper height? Posts and trees do not count. r: half the width needed. */
export function clear(x, y, z, qx, qz, r = 0) { const X = qx - x, Y = ground(qx, qz, 50).h - y, Z = qz - z, d = Math.hypot(X, Y, Z) || 1; return raycast(x, y + .7, z, X / d, Y / d, Z / d, d, r, 2) >= d - .1 - r; }
/** Follow the ground in a straight line: no quay wall, bridge deck overhead or other big step on the way? Water counts as level. */
function level(x, y, z, qx, qz) {
  const n = Math.ceil(Math.hypot(qx - x, qz - z) / 2), at = (X, Z, top) => Math.max(SEA, ground(X, Z, top).h); let h = Math.max(SEA, y);
  for (let k = 1; k <= n; k++) { const g = at(lerp(x, qx, k / n), lerp(z, qz, k / n), h + 1.3); if (h - g > 1.3) return false; h = g; }
  return Math.abs(h - at(qx, qz, 50)) < 1.3;
}
/** The closest street that can be reached in a straight line. Beside or below a bridge that is not the bridge itself. */
function edgeFrom(x, z, y = ground(x, z, 50).h) { const l = edgesNear(x, z); return l.find(q => clear(x, y, z, q.x, q.z) && level(x, y, z, q.x, q.z)) || l[0] || nearestEdge(x, z); }
/** The streets around a world point, closest first: {e, c, d, x, z}. */
function edgesNear(x, z, r = 90) {
  const [u, v] = toLogic(x, z), o = [];
  for (const e of EDGES) {
    const p = e.ax ? v : u, q = e.ax ? u : v, c = clamp(p, e.c0, e.c1), d = Math.hypot(p - c, q - e.k);
    if (d < r) { const w = e.ax ? toWorld(e.k, c) : toWorld(c, e.k); o.push({ e, c, d, x: w[0], z: w[1] }); }
  }
  return o.sort((a, b) => a.d - b.d);
}
/** Street route between two world points. Returns world points [[x,z],...] along street centres. y0: height of the start, for a place under a bridge. */
export function route(x0, z0, x1, z1, y0) {
  const A = edgeFrom(x0, z0, y0), Z = edgeFrom(x1, z1); if (!A || !Z) return [];
  const pt = (e, c) => (e.ax ? toWorld(e.k, c) : toWorld(c, e.k));
  const seg = (e, c0, c1, out) => { const n = Math.max(1, Math.ceil(Math.abs(c1 - c0) / 12)); for (let k = 0; k <= n; k++) out.push(pt(e, lerp(c0, c1, k / n))); };
  const out = [];
  if (A.e === Z.e) { seg(A.e, A.c, Z.c, out); return out; }
  const g = new Float64Array(NODES.length).fill(1e9), from = new Array(NODES.length).fill(null), open = [];
  const [gu, gv] = toLogic(x1, z1), h = n => Math.abs(NODES[n].u - gu) + Math.abs(NODES[n].v - gv);
  const push = (n, c, f) => { if (c < g[n]) { g[n] = c; from[n] = f; open.push([c + h(n), n]); } };
  push(A.e.a, Math.abs(A.c - A.e.c0), null); push(A.e.b, Math.abs(A.c - A.e.c1), null);
  let end = -1, endC = 1e9;
  while (open.length) {
    let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
    const [f, n] = open.splice(bi, 1)[0]; if (f >= endC) break;
    if (n === Z.e.a || n === Z.e.b) { const c = g[n] + Math.abs(Z.c - (n === Z.e.a ? Z.e.c0 : Z.e.c1)); if (c < endC) { endC = c; end = n; } }
    for (const l of ADJ[n]) push(l.n, g[n] + l.e.len, n);
  }
  if (end < 0) return [];
  const ns = [end]; while (from[ns[0]] !== null) ns.unshift(from[ns[0]]);
  seg(A.e, A.c, ns[0] === A.e.a ? A.e.c0 : A.e.c1, out);
  for (let k = 1; k < ns.length; k++) { const l = ADJ[ns[k - 1]].find(q => q.n === ns[k]); seg(l.e, l.f ? l.e.c0 : l.e.c1, l.f ? l.e.c1 : l.e.c0, out); }
  seg(Z.e, end === Z.e.a ? Z.e.c0 : Z.e.c1, Z.c, out);
  return out;
}
export const blockLoop = b => ({ u0: b.u0 + 2.5, u1: b.u1 - 2.5, v0: b.v0 + 2.5, v1: b.v1 - 2.5 });
