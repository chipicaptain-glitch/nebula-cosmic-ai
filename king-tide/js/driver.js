// Computer drivers with real vehicle physics: follow a path, chase, avoid walls and free themselves when stuck.
import * as P from './plan.js';
import { G } from './state.js';
import { PI, clamp, lerp, wrapA, smooth, sat } from './util.js';

/** Turn right-angled street routes into a drivable line with rounded corners, points about 4 m apart. */
export function roundPath(pts, passes = 7, loop = false) {
  if (pts.length < 2) return pts.map(p => [p[0], p[1]]); const o = [pts[0].slice()]; let last = pts[0]; const src = loop ? [...pts, pts[0]] : pts;
  for (let k = 1; k < src.length; k++) { let d = Math.hypot(src[k][0] - last[0], src[k][1] - last[1]); const n = Math.floor(d / 4); for (let i = 1; i <= n; i++) o.push([lerp(last[0], src[k][0], i / Math.max(1, n)), lerp(last[1], src[k][1], i / Math.max(1, n))]); if (n) last = src[k]; } if (!loop) { const e = pts[pts.length - 1]; if (Math.hypot(e[0] - o[o.length - 1][0], e[1] - o[o.length - 1][1]) > .5) o.push(e.slice()); } else o.pop();
  const n = o.length; for (let q = 0; q < passes; q++) { const c = o.map(p => p.slice()); for (let k = loop ? 0 : 1; k < (loop ? n : n - 1); k++) for (const a of [0, 1]) o[k][a] = c[k][a] * .5 + (c[(k + n - 1) % n][a] + c[(k + 1) % n][a]) * .25; } return o;
}
/** Shift a path sideways: positive is to the driver's left. */
export function shiftPath(p, off) { const n = p.length; return p.map((q, k) => { const a = p[Math.max(0, k - 1)], b = p[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] + (b[1] - a[1]) / l * off, q[1] - (b[0] - a[0]) / l * off]; }); }
export const pathTo = (x0, z0, x1, z1, off = 0, y) => { const r = roundPath(P.route(x0, z0, x1, z1, y)); return off ? shiftPath(r, off) : r; };
/** Can this vehicle go straight to a point? */
const open = (c, q, r) => P.clear(c.x, c.y, c.z, q[0], q[1], r);

export class Pilot {
  constructor(car, o = {}) { this.c = car; this.path = null; this.i = 0; this.loop = false; this.v = o.v ?? 15; this.skill = o.skill ?? 1; this.back = 0; this.jam = 0; this.done = false; this.fear = o.fear ?? 1; this.t = Math.random(); this.side = 0; this.fr = [1, 1, 1]; Object.assign(this, o); }
  set(path, loop = false, from) { this.path = path; this.loop = loop; this.done = false; this.i = from ?? this.closest(0, path.length); if (from === undefined && path.length > 1) this.detour(); return this; }
  /** When the closest part of the route is behind a railing, go round by the closest part that is not. */
  detour() {
    const c = this.c, p = this.path, far = q => Math.hypot(q[0] - c.x, q[1] - c.z); if (c.s.boat || far(p[this.i]) < 5 || open(c, p[this.i])) return;
    let bk = -1, bd = 1e9; for (let k = 0, n = Math.min(p.length, 24); k < n; k++) { const d = far(p[k]); if (d < bd && open(c, p[k])) { bd = d; bk = k; } } if (bk < 0) return; this.i = bk; c.okp = [p[bk][0], p[bk][1]]; this.lost = 6 + bd / 4; this.stuck = 0;
  }
  closest(a, b) { let bi = 0, bd = 1e9; const p = this.path, n = p.length; for (let k = a; k < b; k++) { const q = p[(k % n + n) % n], d = (q[0] - this.c.x) ** 2 + (q[1] - this.c.z) ** 2; if (d < bd) { bd = d; bi = k; } } return bi; }
  get left() { return this.path ? (this.path.length - 1 - this.i) * 4 : 0; }
  at(k) { const p = this.path, n = p.length; return this.loop ? p[((k % n) + n) % n] : p[clamp(k, 0, n - 1)]; }
  step(dt) {
    const c = this.c, p = this.path; if (!p || p.length < 2) { c.drive(0, c.fwd > .5 ? 1 : 0, 0, c.speed < 1); return; }
    const near = this.closest(this.i, this.loop ? this.i + 9 : Math.min(p.length, this.i + 9)); if (near !== this.i) this.i = near; if (!this.loop && this.i >= p.length - 2 && Math.hypot(p[p.length - 1][0] - c.x, p[p.length - 1][1] - c.z) < (this.stop ?? 5)) { this.done = true; c.drive(0, c.fwd > .4 ? 1 : 0, 0, c.speed < 1.5); return; }
    // look further ahead when fast, but never across the inside of a corner that has a railing or a wall on it
    const v = c.speed; let look = 1.6 + clamp(v * .1, 0, 3.2); if (!c.s.boat) { this.peek = (this.peek ?? 0) - dt; if (this.peek < 0) { this.peek = .1; this.cut = !open(c, this.at(Math.round(this.i + look)), .7); } if (this.cut) look = 1.5; if (this.strayed(this.at(this.i), dt)) return; }
    const k = this.i + look, k0 = Math.floor(k), a = this.at(k0), b = this.at(k0 + 1), f = k - k0, tx = lerp(a[0], b[0], f), tz = lerp(a[1], b[1], f);
    // slow down for bends that are coming up
    let want = this.cut ? Math.min(this.v, 9) : this.v; const h0 = this.head(this.i); for (const d of [2, 4, 7, 10, 14, 19]) { const turn = Math.abs(wrapA(this.head(this.i + d + 2) - this.head(this.i + d - 2))), vc = turn < .07 ? 99 : (5.2 + 8.4 / (turn * 1.15 + .12)) * Math.sqrt(c.s.grip) * this.skill * .74, al = Math.sqrt(vc * vc + 2 * 8.5 * Math.max(0, d * 4 - 5)); if (al < want) want = al; }
    if (!this.loop && this.halt !== false) want = Math.min(want, Math.sqrt(2 * 5 * Math.max(0, this.left - 1)) + 2); this.steerTo(tx, tz, want, dt); this.h0 = h0;
  }
  /** On the wrong side of a railing or a wall: back up to where the car left its route, then try again. */
  strayed(q, dt) {
    const c = this.c, off = Math.hypot(q[0] - c.x, q[1] - c.z); if (!(this.lost > 0)) { if (off < 3.6) { if (!this.cut || !c.okp) c.okp = [c.x, c.z]; return false; } this.look = (this.look ?? 0) - dt; if (off < 5 || !c.okp || this.look > 0) return false; this.look = .3; if (open(c, q)) return false; this.lost = 7; this.stuck = 0; }
    this.lost -= dt; const X = c.okp[0] - c.x, Z = c.okp[1] - c.z, b = wrapA(Math.atan2(X, Z) - c.yaw), done = Math.hypot(X, Z) < 1.8; this.stuck = c.speed < .5 ? this.stuck + dt : 0;
    if (done || this.stuck > 1.6 || this.lost <= 0) { this.lost = 0; this.look = done ? 1 : 4; this.jam = 0; this.i = this.closest(Math.max(0, this.i - 14), this.i + 2); return false; }
    if (Math.abs(b) < 1.25) this.steerTo(c.okp[0], c.okp[1], 6, dt); else { const e = wrapA(b - PI); c.drive(0, c.fwd > -6 ? 1 : 0, clamp(-e * 2.2, -1, 1)); } return true;
  }
  head(k) { const a = this.at(k), b = this.at(k + 1); if (a === b || (a[0] === b[0] && a[1] === b[1])) { const z = this.at(k - 1); return Math.atan2(a[0] - z[0], a[1] - z[1]); } return Math.atan2(b[0] - a[0], b[1] - a[1]); }
  /** Drive towards a point, steering round anything solid in the way. */
  steerTo(tx, tz, want, dt, o = {}) {
    const c = this.c, v = c.speed, vf = c.fwd; let a = wrapA(Math.atan2(tx - c.x, tz - c.z) - c.yaw); this.t -= dt; if (c.s.boat) { this.boat(tx, tz, want, a, dt); return; }
    if (this.back > 0) { this.back -= dt; c.drive(0, 1, clamp(-a * 2, -1, 1) || (c.id % 2 ? .7 : -.7)); if (this.back <= 0) this.jam = -.6; return; }
    if (this.t < 0) { // feelers, a few times a second
      this.t = .09; const y = c.y + .75, L = c.s.L / 2, R = 5 + v * .62, S = Math.sin(c.yaw), C = Math.cos(c.yaw); const ray = (g, l) => { const q = c.yaw + g, sx = c.x + S * L * .8 + C * l, sz = c.z + C * L * .8 - S * l; let r = P.raycast(sx, y, sz, Math.sin(q), 0, Math.cos(q), R, .1); for (const k of P.near(c.x + S * r, c.z + C * r, 1)) if (k.brk && Math.abs(r - Math.hypot(k.x - sx, k.z - sz)) < 1.5) { r = R; break; } for (const d of G.cars) { if (d === c || d === o.prey || d === this.prey) continue; const X = d.x - sx, Z = d.z - sz, al = X * Math.sin(q) + Z * Math.cos(q); if (al < 0 || al > r + d.r) continue; const off = Math.abs(X * Math.cos(q) - Z * Math.sin(q)); if (off < d.s.W / 2 + .7 + (Math.abs(Math.sin(d.yaw - q)) * (d.s.L - d.s.W) / 2)) { const rv = v - (d.vx * Math.sin(q) + d.vz * Math.cos(q)); if (rv > -1) r = Math.min(r, Math.max(.2, al - d.s.L / 2)); } } return r / R; };
      this.fr = [ray(0, 0), ray(.3, .5), ray(-.3, -.5)];
    }
    const [m, l, r] = this.fr; if (m < .95 || l < .5 || r < .5) { const push = (1 - Math.min(m, 1)) * .75 + .08; if (l > r + .04) this.side = 1; else if (r > l + .04) this.side = -1; else if (!this.side) this.side = c.id % 2 ? 1 : -1; if (m < .95) a += this.side * push; if (l < .45) a -= (.45 - l) * .8; if (r < .45) a += (.45 - r) * .8; want = Math.min(want, 4 + 30 * Math.min(1, m) * (o.ram ? 2 : 1)); } else this.side = 0;
    want *= 1 - .7 * smooth(.35, 1.5, Math.abs(a)); want = Math.max(want, 3.2); if (o.max !== undefined) want = Math.min(want, o.max); const e = want - vf; let thr = e > 0 ? clamp(e * .45, .12, 1) : 0, brk = e < -1.6 ? clamp(-e * .16, 0, 1) : 0; if (want < .5) { thr = 0; brk = vf > .5 ? 1 : 0; }
    // sideways slide control
    const vl = c.vx * Math.cos(c.yaw) - c.vz * Math.sin(c.yaw), st = clamp(a * 2.3 + (v > 7 ? clamp(vl / v, -.5, .5) * 1.1 : 0), -1, 1); c.drive(thr, brk, st, Math.abs(a) > 1.05 && v > 9 && v < 24 && !o.gentle);
    if (v < 1.7 && thr > .2) { this.jam += dt; if (this.jam > (this.patience ?? 1.1)) { const J = this.jp; this.jn = J && Math.hypot(J[0] - c.x, J[1] - c.z) < 9 ? Math.min(5, this.jn + 1) : 0; this.jp = [c.x, c.z]; this.back = .8 + Math.random() * .8 + this.jn * .45; this.jam = 0; if (this.jn && this.path && !this.loop) { const n = Math.min(this.path.length - 1, this.i + 2); if (open(c, this.path[n])) this.i = n; } } } else this.jam = Math.max(0, this.jam - dt * 2);
  }
  /** Shallows or a wall within a boat's turning circle? */
  tightWater() { const c = this.c; for (const g of [1.57, -1.57, .7, -.7]) { const q = c.yaw + g, S = Math.sin(q), C = Math.cos(q); if (P.raycast(c.x, c.y + .8, c.z, S, 0, C, 9, .4) < 9) return true; for (const d of [5, 9]) if (G.env.level - P.bedH(c.x + S * d, c.z + C * d, c.y + .8) < c.s.draft + .15) return true; } return false; }
  boat(tx, tz, want, a, dt) {
    const c = this.c;
    // where to go is behind and there is no room to go round: swing the bow about while going astern
    this.swing = (this.swing ?? 0) - dt; if (this.swing > 0) { if (Math.abs(a) < .8) this.swing = 0; else { this.jam = 0; c.drive(0, 1, a > 0 ? -1 : 1); return; } } else if (this.swing < -2.5 && Math.abs(a) > 1.9 && c.speed < 7 && want > 1) { this.swing = this.tightWater() ? 6 : -1.5; }
    if (this.back > 0) { this.back -= dt; c.drive(0, 1, Math.abs(a) > .3 ? (a > 0 ? -.8 : .8) : c.id % 2 ? .8 : -.8); return; } if (this.t < 0) { this.t = .12; const R = 9 + c.speed * 1.1; const ray = g => { const q = c.yaw + g; let r = P.raycast(c.x, c.y + .8, c.z, Math.sin(q), 0, Math.cos(q), R, .6); for (let s = 3; s < r; s += 2.2) if (G.env.level - P.bedH(c.x + Math.sin(q) * s, c.z + Math.cos(q) * s, c.y + .8) < c.s.draft + .1) { r = s; break; } return r / R; }; this.fr = [ray(0), ray(.42), ray(-.42)]; }
    const [m, l, r] = this.fr; if (m < .98 || l < .6 || r < .6) { if (Math.abs(l - r) > .06) this.side = l > r ? 1 : -1; else if (!this.side) this.side = 1; a += this.side * (1.05 - Math.min(m, 1)) * 1.5; want = Math.min(want, 5 + 24 * m); } else this.side = 0; const e = want * (1 - .5 * smooth(.5, 1.6, Math.abs(a))) - c.fwd; c.drive(clamp(e * .4, 0, 1), e < -3 ? .6 : 0, clamp(a * 1.9, -1, 1)); if (c.speed < 1.6 && want > 3) { this.jam += dt; if (this.jam > 1.6) { const J = this.jp; this.jn = J && Math.hypot(J[0] - c.x, J[1] - c.z) < 14 ? Math.min(4, this.jn + 1) : 0; this.jp = [c.x, c.z]; this.back = 1.5 + this.jn * .8; this.jam = 0; } } else this.jam = Math.max(0, this.jam - dt * 2);
  }
}
/** Chase a moving target: by street when far, directly when it is in sight. */
export class Hunter extends Pilot {
  constructor(car, o) { super(car, o); this.rt = 0; this.sight = false; }
  hunt(tx, tz, tv, dt, o = {}) {
    const c = this.c, d = Math.hypot(tx - c.x, tz - c.z); this.rt -= dt; this.d = d; if (this.rt < 0) { this.rt = .7 + Math.random() * .5; this.sight = d < (o.see ?? 70) && P.clearLine(c.x, c.y + 1.2, c.z, tx, (o.y ?? c.y) + 1.2, tz); if (!this.sight && !c.s.boat && (!this.path || this.far > 14 || Math.hypot(tx - this.gx, tz - this.gz) > 14)) { const r = pathTo(c.x, c.z, tx, tz, o.off ?? 0, c.y); this.gx = tx; this.gz = tz; if (r.length > 1) { this.set(r); this.i = this.closest(0, Math.min(r.length, 6)); } } } this.far = this.path ? Math.hypot(this.at(this.i)[0] - c.x, this.at(this.i)[1] - c.z) : 0;
    if (this.sight || c.s.boat || !this.path || this.done) { const lead = clamp(d / Math.max(8, c.speed), 0, 1.1); this.steerTo(tx + (tv ? tv[0] * lead : 0), tz + (tv ? tv[1] * lead : 0), o.v ?? this.v, dt, o); } else { this.v = o.v ?? this.v; this.halt = false; this.step(dt); }
  }
}
