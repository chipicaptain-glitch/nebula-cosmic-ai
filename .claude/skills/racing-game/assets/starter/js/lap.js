// The lap as plain numbers: where the road goes, how wide it is, the quickest way round.
// No graphics in here, so the same file also runs in Node for tests.
// Metres and radians. x is east, z is south, y is up. "Left" is positive, for steering, bends and sideways distance alike.

export const lim = (x, a, b) => x < a ? a : x > b ? b : x;
export const turn = (a, b) => { const d = b - a; return d - Math.round(d / 6.283185307) * 6.283185307; };   // shortest way from angle a to b
const STEP = 1.5;                                        // metres between two samples of the lap

export class Lap {
  /** points: [east, north, width?, height?] in metres, in driving order, closed by itself.
   *  Or latlon: [[lat, lon, width?, height?], ...] copied from a real map. */
  constructor({ id, name, points, latlon, width = 12, theme }) {
    Object.assign(this, { id, name, theme });
    if (latlon) { const [a, b] = latlon[0], c = Math.cos(a * Math.PI / 180); points = latlon.map(([la, lo, ...r]) => [(lo - b) * 111320 * c, (la - a) * 110540, ...r]); }
    const P = points.map(p => [p[0], -p[1], (p[2] || width) / 2, p[3] || 0]), D = dense(P), n = this.n = Math.max(60, Math.round(length(D) / STEP));
    const even = resample(D, n), F = () => new Float32Array(n);
    Object.assign(this, { x: F(), z: F(), y: F(), hw: F(), tx: F(), tz: F(), k: F(), s: F(), lines: new Map() });
    even.forEach((p, i) => { this.x[i] = p[0]; this.z[i] = p[1]; this.hw[i] = p[2]; this.y[i] = p[3]; });
    for (const a of ['x', 'z']) this[a] = this.soft(this[a], 6);
    this.hw = this.soft(this.hw, 12); this.y = this.soft(this.y, 30);
    let s = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, o = (i + n - 1) % n, dx = this.x[j] - this.x[o], dz = this.z[j] - this.z[o], l = Math.hypot(dx, dz) || 1; this.tx[i] = dx / l; this.tz[i] = dz / l; this.s[i] = s; s += Math.hypot(this.x[j] - this.x[i], this.z[j] - this.z[i]); }
    this.L = s; this.ds = s / n;
    const yaw = i => Math.atan2(this.tx[i % n], this.tz[i % n]), raw = F(); for (let i = 0; i < n; i++) raw[i] = turn(yaw(i + n - 1), yaw(i + 1)) / (2 * this.ds);
    this.k = this.soft(raw, 5);                          // bend: 1 / radius, + to the left
    this.corners = this.bends();
  }
  soft(a, times) { const n = a.length; let b = Float32Array.from(a), c = new Float32Array(n); while (times-- > 0) { for (let i = 0; i < n; i++) c[i] = b[i] * .5 + (b[(i + 1) % n] + b[(i + n - 1) % n]) * .25; [b, c] = [c, b]; } return b; }
  wrap(s) { s %= this.L; return s < 0 ? s + this.L : s; }

  /** Point on the map -> place on the lap: s metres from the line, d metres left of the middle. hint: sample it was at a moment ago. */
  locate(x, z, hint, o = {}) {
    const n = this.n; let b = 0, bd = Infinity; const see = i => { const e = (x - this.x[i]) ** 2 + (z - this.z[i]) ** 2; if (e < bd) { bd = e; b = i; } };
    if (hint === undefined) for (let i = 0; i < n; i++) see(i); else for (let k = -14; k <= 14; k++) see((hint + k + n) % n);
    const dx = x - this.x[b], dz = z - this.z[b], f = dx * this.tx[b] + dz * this.tz[b], j = (b + (f < 0 ? n - 1 : 1)) % n, w = Math.min(1, Math.abs(f) / this.ds), mix = a => a[b] + (a[j] - a[b]) * w;
    let tx = mix(this.tx), tz = mix(this.tz); const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    o.i = b; o.s = this.wrap(this.s[b] + f); o.d = dx * this.tz[b] - dz * this.tx[b]; o.tx = tx; o.tz = tz; o.nx = tz; o.nz = -tx; o.hw = mix(this.hw); o.y = mix(this.y); o.k = this.k[b]; o.slope = (this.y[(b + 2) % n] - this.y[(b + n - 2) % n]) / (4 * this.ds); return o;
  }
  /** Place on the lap -> point on the map. */
  at(s, d = 0, o = {}) {
    s = this.wrap(s); const n = this.n, q = s / this.ds, i = Math.floor(q) % n, j = (i + 1) % n, f = q - Math.floor(q), mix = a => a[i] + (a[j] - a[i]) * f;
    let tx = mix(this.tx), tz = mix(this.tz); const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    o.i = i; o.x = mix(this.x) + tz * d; o.z = mix(this.z) - tx * d; o.y = mix(this.y); o.tx = tx; o.tz = tz; o.yaw = Math.atan2(tx, tz); o.hw = this.hw[i]; return o;
  }
  /** Real corners: where they start, end, are tightest, and how far they turn. */
  bends() { const n = this.n, out = [], T = .012; let i = 0; while (i < n && Math.abs(this.k[i]) > T) i++; for (const end = i + n; i < end; i++) { const g = Math.sign(this.k[i % n]); if (Math.abs(this.k[i % n]) < T) continue; let j = i, t = 0, peak = i % n; for (; j < end && Math.sign(this.k[j % n]) === g && Math.abs(this.k[j % n]) > T * .7; j++) { t += this.k[j % n] * this.ds; if (Math.abs(this.k[j % n]) > Math.abs(this.k[peak])) peak = j % n; } if (Math.abs(t) > .4) out.push({ from: i % n, to: (j - 1) % n, apex: peak, turn: t, side: g, radius: 1 / Math.abs(this.k[peak]) }); i = j; } return out; }

  /** The quickest line for one car: the least bending that fits between the walls, then the speed each metre allows. */
  line(C) {
    const key = [C.grip, C.top, C.acc, C.brake, C.r[0]].join(); if (this.lines.has(key)) return this.lines.get(key);
    const n = this.n, room = Float32Array.from(this.hw, h => Math.max(.3, h - C.r[0] - .75)); let off = new Float32Array(n);
    for (const step of [16, 8, 4, 2, 1]) {               // coarse first, then finer: a taut string between the walls
      const m = Math.floor(n / step), I = Array.from({ length: m }, (_, j) => Math.round(j * n / m) % n), q = I.map(i => off[i]), X = j => { j = (j + m) % m; const i = I[j]; return [this.x[i] + this.tz[i] * q[j], this.z[i] - this.tx[i] * q[j]]; };
      for (let r = step > 4 ? 260 : step > 1 ? 120 : 60; r > 0; r--) for (let j = 0; j < m; j++) { const a = X(j - 2), b = X(j - 1), e = X(j + 1), f = X(j + 2), i = I[j], gx = (4 * (b[0] + e[0]) - a[0] - f[0]) / 6 - this.x[i], gz = (4 * (b[1] + e[1]) - a[1] - f[1]) / 6 - this.z[i]; q[j] = lim(q[j] + (gx * this.tz[i] - gz * this.tx[i] - q[j]) * 1.25, -room[i], room[i]); }
      for (let i = 0; i < n; i++) { const t = i * m / n, j = Math.floor(t), f = t - j; off[i] = lim(q[j % m] * (1 - f) + q[(j + 1) % m] * f, -room[i], room[i]); }
    }
    const px = i => this.x[(i + n) % n] + this.tz[(i + n) % n] * off[(i + n) % n], pz = i => this.z[(i + n) % n] - this.tx[(i + n) % n] * off[(i + n) % n], raw = new Float32Array(n), ds = new Float32Array(n), v = new Float32Array(n);
    for (let i = 0; i < n; i++) { const ax = px(i) - px(i - 3), az = pz(i) - pz(i - 3), bx = px(i + 3) - px(i), bz = pz(i + 3) - pz(i); raw[i] = 2 * turn(Math.atan2(ax, az), Math.atan2(bx, bz)) / (Math.hypot(ax, az) + Math.hypot(bx, bz)); ds[i] = Math.hypot(px(i + 1) - px(i), pz(i + 1) - pz(i)); }
    const k = this.soft(raw, 3); for (let i = 0; i < n; i++) v[i] = Math.min(C.top, Math.sqrt(C.grip * .9 / Math.max(1e-5, Math.abs(k[i]))));
    for (let r = 0; r < 2; r++) for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % n] ** 2 + 2 * C.brake * .78 * ds[i]));          // brake in time
    const u = Float32Array.from(v); let time = 0; for (let r = 0; r < 2; r++) { time = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; u[j] = Math.min(u[j], Math.sqrt(u[i] ** 2 + 2 * C.acc * Math.max(.02, 1 - (u[i] / C.top) ** 2) * ds[i])); time += ds[i] / Math.max(3, (u[i] + u[j]) / 2); } }
    const out = { off, v, k, time }; this.lines.set(key, out); return out;
  }

  /** What would spoil the race, in words. Empty when the lap is fine. */
  problems() {
    const n = this.n, out = [], at = i => `${Math.round(this.s[i])} m`; let tight = -1, over = null;
    for (let i = 0; i < n; i++) if (Math.abs(this.k[i]) * (this.hw[i] + 1.5) > 1 && (tight < 0 || Math.abs(this.k[i]) > Math.abs(this.k[tight]))) tight = i;
    if (tight >= 0) out.push(`corner at ${at(tight)} is too tight (radius ${(1 / Math.abs(this.k[tight])).toFixed(1)} m for a half width of ${this.hw[tight].toFixed(1)} m): spread the points or narrow the road`);
    for (let i = 0; i < n && !over; i += 2) for (let j = i + 2; j < n; j += 2) { const gap = Math.min(this.s[j] - this.s[i], this.L - this.s[j] + this.s[i]), wide = this.hw[i] + this.hw[j] + 4; if (gap > wide * 1.7 && (this.x[i] - this.x[j]) ** 2 + (this.z[i] - this.z[j]) ** 2 < wide * wide) { over = [i, j]; break; } }
    if (over) out.push(`the road at ${at(over[0])} runs into the road at ${at(over[1])}: keep them apart (crossings and bridges over the lap are not supported)`);
    for (let s = -70; s <= 50; s += 5) if (Math.abs(this.k[this.at(s).i]) > .008) { out.push(`the grid is on a bend (${s} m from the line): begin the points on a straight of at least 120 m`); break; }
    if (this.L < 600) out.push(`only ${Math.round(this.L)} m long: 8 cars need about 800 m or more`);
    let steep = 0; for (let i = 0; i < n; i++) steep = Math.max(steep, Math.abs(this.y[(i + 4) % n] - this.y[i]) / (4 * this.ds)); if (steep > .14) out.push(`slope of ${Math.round(steep * 100)}%: keep it under 14%`);
    return out;
  }
}

/* smooth curve through the points; the centripetal kind makes no loops when they are unevenly spaced */
function dense(P) {
  const m = P.length, out = [], G = i => P[(i % m + m) % m];
  for (let i = 0; i < m; i++) { const p = [G(i - 1), G(i), G(i + 1), G(i + 2)], t = [0]; for (let k = 1; k < 4; k++) t[k] = t[k - 1] + Math.max(1e-3, Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]) ** .5);
    for (let q = 0; q < 32; q++) { const u = t[1] + (t[2] - t[1]) * q / 32, L = (a, b, i, j) => a.map((v, k) => (v * (t[j] - u) + b[k] * (u - t[i])) / (t[j] - t[i])), A = L(p[0], p[1], 0, 1), B = L(p[1], p[2], 1, 2), C = L(p[2], p[3], 2, 3), r = L(L(A, B, 0, 2), L(B, C, 1, 3), 1, 2), f = q / 32; r[2] = p[1][2] + (p[2][2] - p[1][2]) * f; r[3] = p[1][3] + (p[2][3] - p[1][3]) * f; out.push(r); } }
  return out;
}
const length = D => D.reduce((s, p, i) => { const q = D[(i + 1) % D.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
function resample(D, n) { const total = length(D), out = []; let i = 0, a = 0, l = 0; const seg = () => { const p = D[i % D.length], q = D[(i + 1) % D.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }; l = seg(); for (let k = 0; k < n; k++) { const s = total * k / n; while (a + l < s && i < D.length) { a += l; i++; l = seg(); } const f = (s - a) / (l || 1), p = D[i % D.length], q = D[(i + 1) % D.length]; out.push(p.map((v, c) => v + (q[c] - v) * f)); } return out; }
