// The city chart: drawn once like a printed ferry map, then reused by the round minimap and the full-screen map.
import * as P from './plan.js';
import { G } from './state.js';
import { ICON, iconPath } from './icons.js';
import { SHOPS } from './shops.js';
import { PI, TAU, clamp, lerp, wrapA, smooth } from './util.js';
import { tr } from './lang.js';
import { stage } from './stage.js';

export const INK = '#10292b', CREAM = '#f6ecd6', GOLD = '#f2ae2e', CORAL = '#e8563a', TEAL = '#1f8a80', SEA = '#98c6ba';
const X0 = -640, Z0 = -590, X1 = 680, Z1 = 540, W = P.toWorld;
const TINT = { H: '#dfe0b6', s: '#ecd9ac', S: '#e8dcbc', G: '#dcdccb', P: '#b7cc92', Q: '#eccf98', E: '#efc79a', D: '#d9d2bd', K: '#e3c3a4', C: '#efe2c0' };

/** Draws the whole city onto one canvas. s: pixels per metre. */
export class Chart {
  constructor(s = 1.6) {
    this.s = s; const cv = this.cv = document.createElement('canvas'); cv.width = Math.round((X1 - X0) * s); cv.height = Math.round((Z1 - Z0) * s); const c = cv.getContext('2d'), pt = (u, v) => { const [x, z] = W(u, v); return [(x - X0) * s, (z - Z0) * s]; };
    const poly = (l, close = true) => { c.beginPath(); l.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); if (close) c.closePath(); }, line = (u0, v0, u1, v1) => { const n = Math.max(1, Math.ceil(Math.hypot(u1 - u0, v1 - v0) / 14)), l = []; for (let k = 0; k <= n; k++) l.push(pt(lerp(u0, u1, k / n), lerp(v0, v1, k / n))); return l; };
    const rect = (u0, v0, u1, v1) => [...line(u0, v0, u1, v0), ...line(u1, v0, u1, v1), ...line(u1, v1, u0, v1), ...line(u0, v1, u0, v0)];
    c.fillStyle = SEA; c.fillRect(0, 0, cv.width, cv.height); c.lineJoin = c.lineCap = 'round';
    // coastline: walk outwards from the edge streets until the land dips under the water
    const R = P.RECT, coast = []; for (let a = 0; a < 360; a += 1.5) { const S = Math.sin(a * PI / 180), C = Math.cos(a * PI / 180), k = Math.min(S ? (S > 0 ? R.u1 : R.u0) / S : 1e9, C ? (C > 0 ? R.v1 : R.v0) / C : 1e9); let r = k; while (r < k + 190 && P.terrain(S * r, C * r) > P.SEA) r += 3; coast.push(pt(S * r, C * r)); }
    const river = (o = 0) => { const a = [], b = []; for (let v = -580; v <= 540; v += 12) { const ov = Math.max(R.v0 - v, v - R.v1, 0), h = P.riverW(v) + ov * .9 - 4 - o; if (h > 1) { a.push(pt(P.riverC(v) - h, v)); b.unshift(pt(P.riverC(v) + h, v)); } } return [...a, ...b]; };
    for (const [w, col] of [[44, '#a3cec2'], [28, '#afd6ca'], [13, '#bfe0d4']]) { poly(coast); c.lineWidth = w * 2 * s; c.strokeStyle = col; c.stroke(); }
    poly(coast); c.fillStyle = TINT.C; c.fill(); c.lineWidth = 1.6 * s; c.strokeStyle = INK; c.stroke();
    for (const b of P.BLOCKS) { poly(rect(b.u0, b.v0, b.u1, b.v1)); c.fillStyle = TINT[b.d] || TINT.C; c.fill(); }
    for (const b of P.B) { if (b.ghost || b.crown && b.y > 30) continue; const S = Math.sin(b.th), C = Math.cos(b.th); poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const a = i * b.w / 2, d = j * b.d / 2; return [(b.x + a * C + d * S - X0) * s, (b.z - a * S + d * C - Z0) * s]; })); c.fillStyle = b.h > 45 ? 'rgba(16,41,43,.3)' : b.kind === 'ware' ? 'rgba(122,47,34,.2)' : 'rgba(110,74,34,.2)'; c.fill(); }
    // river with depth lines, then the two canals
    poly(river(-3)); c.fillStyle = INK; c.fill(); poly(river()); c.fillStyle = '#bfe0d4'; c.fill(); for (const [o, col] of [[7, '#afd6ca'], [16, '#a3cec2'], [27, SEA]]) { poly(river(o)); c.fillStyle = col; c.fill(); }
    for (const l of [line(-379, 45, -70, 45), line(-225, -21.5, -225, 194)]) for (const [w, col] of [[15, INK], [12, '#a9d2c6']]) { poly(l, false); c.lineCap = 'butt'; c.lineWidth = w * s; c.strokeStyle = col; c.stroke(); }
    for (const p of P.PLATS) { poly(rect(p.u0, p.v0, p.u1, p.v1)); c.fillStyle = p.t === 'quay' ? '#d3c7a2' : '#b98a52'; c.fill(); c.lineWidth = s; c.strokeStyle = INK; c.stroke(); }
    c.lineCap = 'round'; for (const pass of [0, 1]) for (const e of P.EDGES) { if (e.bridge) continue; poly(e.ax ? line(e.k, e.c0, e.k, e.c1) : line(e.c0, e.k, e.c1, e.k), false); c.lineWidth = (e.hw * 2 + (pass ? 0 : 3)) * s; c.strokeStyle = pass ? (e.lanes === 2 ? '#fffdf6' : '#fbf3e0') : '#b39a68'; c.stroke(); }
    c.lineCap = 'butt'; for (const b of P.BRIDGES) for (const [w, col] of [[b.hw * 2 + 3, INK], [b.rw * 2 + 2, b.style === 'barrier' ? '#ffe2a0' : '#fffdf6']]) { poly(line(-100, b.v, 100, b.v), false); c.lineWidth = w * s; c.strokeStyle = col; c.stroke(); }
    c.setLineDash([7 * s, 5 * s]); poly(line(P.RAIL.u, P.RAIL.v0, P.RAIL.u, P.RAIL.v1), false); c.lineWidth = 3 * s; c.strokeStyle = '#2f6f68'; c.stroke(); c.setLineDash([]); for (const v of P.RAIL.stations) { const [x, y] = pt(P.RAIL.u, v); c.fillStyle = CREAM; c.strokeStyle = INK; c.lineWidth = 1.6 * s; c.beginPath(); c.rect(x - 8 * s, y - 8 * s, 16 * s, 16 * s); c.fill(); c.stroke(); }
    this.names = this.labels();
  }
  /** Where each district and street name belongs. */
  labels() {
    const D = {}, o = []; for (const b of P.BLOCKS) { const q = (D[b.d] ||= [0, 0, 0]); q[0] += (b.u0 + b.u1) / 2; q[1] += (b.v0 + b.v1) / 2; q[2]++; } const fix = { S: [452, -388], s: [-122, -388], Q: [-268, 82], G: [292, -68], E: [208, 243] };
    for (const k in D) { const q = fix[k] || [D[k][0] / D[k][2], D[k][1] / D[k][2]], [x, z] = W(...q); o.push({ x, z, t: P.DIST[k], big: 1 }); } { const [x, z] = W(6, -60); o.push({ x, z, t: P.DIST.R, big: 1, water: 1, a: PI / 2 - P.yawV(0, -60) }); } { const [x, z] = W(-300, 440); o.push({ x, z, t: P.DIST.C, big: 1, water: 1 }); }
    P.UL.forEach((u, i) => { const v = [-60, -225, -300, 90, -68, -142, -142, 240, 160, -140, -220, 80][i], [x, z] = W(u, v); o.push({ x, z, t: P.UNAME[i], a: PI / 2 - P.yawV(u, v) }); }); P.VL.forEach((v, j) => { const u = [292, 292, 210, -345, -265, -345, -190, 292, -130, 210, -190][j], [x, z] = W(u, v); o.push({ x, z, t: P.VNAME[j], a: PI / 2 - P.yawU(u, v) }); }); return o;
  }
  /** Paint the chart with (x, z) at the canvas origin, k canvas pixels per metre. */
  paint(c, x, z, k) { const q = k / this.s; c.drawImage(this.cv, (X0 - x) * k, (Z0 - z) * k, this.cv.width * q, this.cv.height * q); }
}

/** Everything worth a symbol right now. big: include things that only belong on the full map. */
export function symbols(big) {
  const o = [], S = G.story, M = S.ctx, p = G.player, s = G.save, add = (x, z, i, col, q = {}) => o.push({ x, z, i, col, ...q }); if (!s) return o; const free = !S.active && !G.police.level;
  if (big || !S.active) for (const q of SHOPS) if (q.t !== 'dez') add(q.x, q.z, q.icon, q.t === 'coat' && G.police.level ? GOLD : CREAM, { near: big ? 0 : 150, name: q.name, low: 1 });
  if (free && G.jobs.racesOn()) for (const r of G.jobs.races || []) add(r.x, r.z, 'flag', CREAM, { near: big ? 0 : 170, name: r.name, low: 1 }); if (big && s.seen.map24) for (const b of G.jobs.boats) add(b.x, b.z, 'boat', CREAM, { low: 1, name: 'Paper boat' });
  for (const d of G.drops) if (d.kind === 'crate') add(d.x, d.z, 'crate', GOLD, { near: big ? 0 : 140, small: 1 }); if (!S.active) for (const k in S.givers || {}) { const g = S.givers[k]; add(g.x, g.z, k === 'kwan' ? 'bowl' : 'wrench', g.m ? GOLD : CREAM, { clamp: g.m && free, name: g.name, low: !g.m, ring: !!g.m }); }
  if (G.jobs.hail) add(G.jobs.hail.x, G.jobs.hail.z, 'bag', '#7fd6c8', { clamp: 1 }); if (G.way) add(G.way.x, G.way.z, 'flag', '#7fd6c8', { clamp: 1, name: 'Your marker' });
  if (M) { for (const m of M.marks) if (m.kind !== 'race' || !M.task?.race) add(m.x, m.z, null, CORAL, { clamp: 1, dot: 7, pulse: 1 }); for (const b of M.blips) if (b.ref && !b.ref.gone) add(b.ref.x, b.ref.z, null, b.kind === 'foe' ? '#d8261c' : b.kind === 'rival' ? '#7fd6c8' : CORAL, { clamp: b.kind !== 'foe', dot: b.kind === 'goal' ? 7 : 5, tri: b.kind === 'foe', y: b.ref.y }); }
  const f = G.t * 2.4 % 1 < .5; for (const u of G.police.units) if (!u.car.gone && !u.car.dead) add(u.car.x, u.car.z, null, f ? '#d8261c' : '#2b62c9', { dot: 5.5, near: big ? 0 : 230 }); for (const q of [...G.police.foot, ...G.police.units.flatMap(u => u.crew)]) if (!q.inCar && !q.ko && !q.gone) add(q.x, q.z, null, f ? '#d8261c' : '#2b62c9', { dot: 3.6, near: 120 }); const h = G.police.copter; if (h && !h.go) add(h.x, h.z, 'heli', f ? '#f0a49a' : '#a9c4f2', { near: 260 }); return o;
}
export function drawSymbol(c, q, x, y, k = 1) {
  c.lineWidth = 1.6 * k; c.strokeStyle = INK; if (!q.i) { const r = q.dot * k * (q.pulse ? 1 + .14 * Math.sin(G.t * 5) : 1); c.fillStyle = q.col; c.beginPath(); if (q.tri) { c.moveTo(x, y - r * 1.3); c.lineTo(x + r * 1.2, y + r); c.lineTo(x - r * 1.2, y + r); c.closePath(); } else c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); if (q.pulse) { const t = G.t * .9 % 1; c.globalAlpha *= 1 - t; c.beginPath(); c.arc(x, y, r + t * 9 * k, 0, TAU); c.strokeStyle = q.col; c.lineWidth = 2.2 * k; c.stroke(); c.globalAlpha /= Math.max(1 - t, .001); } return; }
  const r = (q.small ? 7 : q.ring ? 11.5 : 9.5) * k; c.fillStyle = q.col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); const d = ICON[q.i], z = r * 1.36 / 24; c.save(); c.translate(x - 12 * z, y - 12 * z); c.scale(z, z); if (d[0] === 'f') { c.fillStyle = INK; c.fill(iconPath(q.i), 'evenodd'); } else { c.lineWidth = 2.6; c.lineCap = c.lineJoin = 'round'; c.stroke(iconPath(q.i)); } c.restore();
}
/** The street route to wherever the player is headed. */
export class Guide {
  constructor() { this.path = null; this.t = 0; this.key = ''; }
  get target() { const M = G.story.ctx; if (M) { if (M.need && G.player.car !== M.need) return M.need; if (M.task?.race) return null; return G.goal || G.way; } return G.way || (G.story.hint && G.story.avail?.length && !G.jobs.active && !G.police.level && G.story.avail[0].from ? G.story.givers[G.story.avail[0].from] : null); }
  step(dt) {
    this.t -= dt; const q = this.target, b = G.player.pos(); if (G.way && Math.hypot(G.way.x - b.x, G.way.z - b.z) < 9) { G.way = null; G.ui?.toast('You are here'); } if (!q) { this.path = null; return; } if (this.t > 0 && this.goal === q) return; this.t = .7; this.goal = q; const d = Math.hypot(q.x - b.x, q.z - b.z); this.d = d; const boat = G.player.car?.s.boat; if (d < 26) { this.path = null; return; }
    this.line = boat; this.path = boat ? [[b.x, b.z], [q.x, q.z]] : P.route(b.x, b.z, q.x, q.z);
  }
  stroke(c, x, z, k, w) { const l = this.path; if (!l || l.length < 2) return; c.lineJoin = c.lineCap = 'round'; for (const [s, col] of [[w + 2.4, 'rgba(16,41,43,.75)'], [w, CORAL]]) { c.beginPath(); l.forEach((q, i) => (i ? c.lineTo((q[0] - x) * k, (q[1] - z) * k) : c.moveTo((q[0] - x) * k, (q[1] - z) * k))); if (this.line) c.setLineDash([w * 2, w * 2]); c.lineWidth = s; c.strokeStyle = col; c.stroke(); c.setLineDash([]); } }
}

/** The round minimap with its health and vest rings and the tide staff beside it. */
export class Porthole {
  constructor(cv, chart, guide) { this.cv = cv; this.c = cv.getContext('2d'); this.chart = chart; this.guide = guide; this.k = .6; this.hp = 100; this.ar = 0; }
  size(r, dpr) { this.r = r; this.dpr = dpr; const w = r * 2 + 34, h = r * 2 + 4; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; }
  draw(dt) {
    const c = this.c, r = this.r, p = G.player, b = p.pos(), v = p.car ? p.car.speed : p.sp, cam = G.cam, e = G.env, D = this.dpr; if (!r) return; this.k += ((p.car ? lerp(.62, .36, smooth(8, 36, v)) : .8) * r / 62 - this.k) * Math.min(1, dt * 2.5); this.hp += (p.hp - this.hp) * Math.min(1, dt * 8); this.ar += (p.armor - this.ar) * Math.min(1, dt * 8);
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, r * 2 + 40, r * 2 + 8); const m = r + 2, R = r - 8, a = (cam.mode === 'play' ? cam.yaw : b.yaw) + PI, k = this.k, off = p.car ? R * .32 * smooth(4, 24, v) : 0;
    c.save(); c.beginPath(); c.arc(m, m, R, 0, TAU); c.clip(); c.fillStyle = SEA; c.fillRect(0, 0, m * 2, m * 2); c.translate(m, m + off); c.rotate(a); this.chart.paint(c, b.x, b.z, k);
    if (e.tide > .02) { c.globalAlpha = .2 * e.tide; c.fillStyle = TEAL; c.fillRect(-R * 3, -R * 3, R * 6, R * 6); c.globalAlpha = 1; } this.guide.stroke(c, b.x, b.z, k, 4.2);
    const M = G.story.ctx; if (M?.task?.race) { const l = M.task.race; c.beginPath(); l.forEach((q, i) => (i ? c.lineTo((q[0] - b.x) * k, (q[1] - b.z) * k) : c.moveTo((q[0] - b.x) * k, (q[1] - b.z) * k))); c.lineWidth = 4; c.strokeStyle = GOLD; c.lineJoin = 'round'; c.stroke(); }
    if (G.police.level && !G.police.seen) { c.beginPath(); c.arc((G.police.lx - b.x) * k, (G.police.lz - b.z) * k, G.police.R * k, 0, TAU); c.fillStyle = 'rgba(43,98,201,.2)'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(43,98,201,.8)'; c.stroke(); } c.restore();
    c.save(); c.beginPath(); c.arc(m, m, R + 7, 0, TAU); c.clip(); const S = Math.sin(a), C = Math.cos(a), out = []; for (const q of symbols(false)) { const dx = q.x - b.x, dz = q.z - b.z, d = Math.hypot(dx, dz); if (q.near && d > q.near) continue; let x = (dx * C - dz * S) * k, y = (dx * S + dz * C) * k + off; const l = Math.hypot(x, y); if (l > R - 5) { if (!q.clamp) { if (l > R + 3) continue; } else { x *= (R - 2) / l; y *= (R - 2) / l; } } if (q.clamp) out.push([q, m + x, m + y]); else drawSymbol(c, q, m + x, m + y, r / 74); } for (const [q, x, y] of out) drawSymbol(c, q, x, y, r / 72);
    // the player
    c.translate(m, m + off); c.rotate(wrapA(a - b.yaw + PI)); c.beginPath(); c.moveTo(0, -8.5); c.lineTo(6.2, 7); c.lineTo(0, 3.6); c.lineTo(-6.2, 7); c.closePath(); c.fillStyle = '#fffdf6'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); c.restore();
    // frame: health on the left, vest on the right
    const arc = (a0, a1, w, col) => { c.beginPath(); c.arc(m, m, r - 3.6, a0, a1); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }; c.lineCap = 'butt'; arc(0, TAU, 7.2, INK); const lo = PI * .56, sp = PI * .88, low = this.hp < 28 && G.t * 3 % 1 < .5; arc(lo, lo + sp, 3.8, 'rgba(246,236,214,.2)'); arc(PI * 1.56, PI * 1.56 + sp, 3.8, 'rgba(246,236,214,.2)'); if (this.hp > .5) arc(lo, lo + sp * clamp(this.hp / 100, 0, 1), 3.8, low ? '#fffdf6' : this.hp < 28 ? CORAL : '#7fc98f'); if (this.ar > .5) arc(PI * 2.44 - sp * clamp(this.ar / 100, 0, 1), PI * 2.44, 3.8, '#6fb6d8');
    { const n = a - PI / 2, q = r - 3.6; c.fillStyle = CREAM; c.beginPath(); c.arc(m + Math.cos(n) * q, m + Math.sin(n) * q, 7, 0, TAU); c.fill(); c.fillStyle = INK; c.font = '700 10px Kanit'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', m + Math.cos(n) * q, m + Math.sin(n) * q + .6); }
    // tide staff
    const x = r * 2 + 12, y0 = 10, h = r * 2 - 16, w = 13, f = clamp((e.level - P.SEA + .12) / (P.KING - P.SEA + .24), 0, 1); c.fillStyle = INK; c.fillRect(x - 2, y0 - 2, w + 4, h + 4); c.fillStyle = CREAM; c.fillRect(x, y0, w, h); c.fillStyle = INK; for (let i = 0; i < 10; i++) { const y = y0 + i * h / 10; if (i % 2 === 0) c.fillRect(x, y, w * .5, h / 20); c.fillRect(x, y + h / 20, w * (i % 2 ? .3 : .22), h / 20); } const wy = y0 + h * (1 - .08 - f * .84); c.globalAlpha = .86; c.fillStyle = e.tideTarget ? '#e8563a' : TEAL; c.beginPath(); c.moveTo(x, wy + Math.sin(G.t * 2.2) * 1.2); c.quadraticCurveTo(x + w / 2, wy + Math.sin(G.t * 2.2 + 2) * 2.4, x + w, wy + Math.sin(G.t * 2.2 + 3.4) * 1.2); c.lineTo(x + w, y0 + h); c.lineTo(x, y0 + h); c.closePath(); c.fill(); c.globalAlpha = 1;
  }
}

/** The full-screen map: drag to move, pinch or scroll to zoom, tap to set a marker. */
export class BigMap {
  constructor(cv, chart, guide) { this.cv = cv; this.c = cv.getContext('2d'); this.chart = chart; this.guide = guide; const b = G.player.pos(); this.x = b.x; this.z = b.z; this.k = 1; this.pts = new Map(); this.bind(); }
  bind() {
    const cv = this.cv, at = e => { const r = stage.box(cv), [x, y] = stage.at(e); return [x - r.left - r.width / 2, y - r.top - r.height / 2]; };
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch { } this.pts.set(e.pointerId, at(e)); this.moved = this.pts.size > 1 ? 99 : 0; });
    cv.addEventListener('pointermove', e => { const o = this.pts.get(e.pointerId); if (!o) return; const n = at(e); if (this.pts.size === 1) { this.x -= (n[0] - o[0]) / this.k; this.z -= (n[1] - o[1]) / this.k; this.moved += Math.hypot(n[0] - o[0], n[1] - o[1]); } else { const q = [...this.pts.values()].find(v => v !== o), d0 = Math.hypot(o[0] - q[0], o[1] - q[1]), d1 = Math.hypot(n[0] - q[0], n[1] - q[1]); this.zoom(d1 / Math.max(8, d0), (n[0] + q[0]) / 2, (n[1] + q[1]) / 2); this.x -= (n[0] - o[0]) / 2 / this.k; this.z -= (n[1] - o[1]) / 2 / this.k; this.moved = 99; } this.pts.set(e.pointerId, n); this.dirty = 1; });
    const up = e => { const o = this.pts.get(e.pointerId); this.pts.delete(e.pointerId); if (o && e.type === 'pointerup' && this.moved < 7) this.tap(...o); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0016), ...at(e)); }, { passive: false });
  }
  zoom(f, px = 0, py = 0) { const k = clamp(this.k * f, this.min || .3, 4), wx = this.x + px / this.k, wz = this.z + py / this.k; this.x = wx - px / k; this.z = wz - py / k; this.k = k; this.dirty = 1; }
  tap(px, py) { const x = this.x + px / this.k, z = this.z + py / this.k; if (G.way && Math.hypot(G.way.x - x, G.way.z - z) < 22 / this.k + 6) { G.way = null; } else { let q = { x, z }, bd = 20 / this.k; for (const s of symbols(true)) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; q = { x: s.x, z: s.z }; } } G.way = q; } this.guide.t = 0; this.guide.step(0); this.dirty = 1; this.onMark?.(); }
  size() { const r = stage.box(this.cv), D = Math.min(stage.dpr, 2.5); if (!r.width) return; this.w = r.width; this.h = r.height; this.D = D; this.cv.width = Math.round(r.width * D); this.cv.height = Math.round(r.height * D); this.min = Math.min(r.width / 1180, r.height / 1000); this.k = Math.max(this.k, this.min); this.dirty = 1; }
  draw() {
    const c = this.c, D = this.D; if (!D) return; this.x = clamp(this.x, X0 + 60, X1 - 60); this.z = clamp(this.z, Z0 + 60, Z1 - 60); c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = SEA; c.fillRect(0, 0, this.w, this.h); c.translate(this.w / 2, this.h / 2); c.imageSmoothingQuality = 'high'; this.chart.paint(c, this.x, this.z, this.k); this.guide.stroke(c, this.x, this.z, this.k, 4.5);
    const X = q => (q.x - this.x) * this.k, Y = q => (q.z - this.z) * this.k; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const n of this.chart.names) { if (!n.big && this.k < 1.15) continue; c.save(); c.translate(X(n), Y(n)); if (n.a) { let a = wrapA(n.a); if (a > PI / 2) a -= PI; if (a < -PI / 2) a += PI; c.rotate(a); } c.font = n.big ? `700 ${clamp(13 + this.k * 3, 13, 21)}px Kanit` : `500 ${clamp(9 + this.k * 2.6, 13, 17)}px Kanit`; c.lineWidth = n.big ? 4.5 : 3.5; c.lineJoin = 'round'; c.strokeStyle = n.water ? 'rgba(191,224,212,.8)' : 'rgba(255,250,238,.88)'; const t = tr(n.t); c.strokeText(t, 0, 0); c.fillStyle = n.water ? '#1d5f5a' : INK; c.fillText(t, 0, 0); c.restore(); }
    for (const q of symbols(true)) drawSymbol(c, q, X(q), Y(q), 1.15); const b = G.player.pos(); c.save(); c.translate(X(b), Y(b)); c.rotate(PI - b.yaw); c.beginPath(); c.moveTo(0, -13); c.lineTo(9.5, 10.5); c.lineTo(0, 5.4); c.lineTo(-9.5, 10.5); c.closePath(); c.fillStyle = '#fffdf6'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); c.restore(); this.dirty = 0;
  }
}
