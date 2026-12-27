// Growable geometry builder used for the city, vehicles and props.
import * as T from '../lib/three.module.min.js';
import { hex, PI, TAU } from './util.js';

class Vec {
  constructor(A, n = 256) { this.A = A; this.a = new A(n); this.n = 0; }
  need(k) { if (this.n + k > this.a.length) { const b = new this.A(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
  p3(x, y, z) { this.need(3); this.a[this.n++] = x; this.a[this.n++] = y; this.a[this.n++] = z; }
  p4(x, y, z, w) { this.need(4); this.a[this.n++] = x; this.a[this.n++] = y; this.a[this.n++] = z; this.a[this.n++] = w; }
  p1(x) { this.need(1); this.a[this.n++] = x; }
  out() { return this.a.slice(0, this.n); }
}
const colCache = new Map();
export const rgb = c => { if (Array.isArray(c)) return c; let v = colCache.get(c); if (!v) colCache.set(c, v = hex(c)); return v; };

/** opt.u3: vec3 attribute aU. opt.p4: byte vec4 attribute aP. opt.f: float attribute aF. */
export class Geo {
  constructor(opt = {}) {
    this.o = opt; this.n = 0; this.P = new Vec(Float32Array); this.N = new Vec(Int8Array); this.C = new Vec(Uint8Array); this.I = new Vec(Uint32Array);
    if (opt.u3) this.U = new Vec(Float32Array); if (opt.p4) this.Q = new Vec(Uint8Array); if (opt.f) this.F = new Vec(Float32Array); if (opt.uv) this.V = new Vec(Float32Array);
  }
  vert(x, y, z, nx, ny, nz, c, e = 0) { this.P.p3(x, y, z); this.N.p4(nx * 127, ny * 127, nz * 127, 0); this.C.p4(c[0] * 255, c[1] * 255, c[2] * 255, e * 255); return this.n++; }
  tri(a, b, c) { this.I.p3(a, b, c); }
  quadI(a) { this.I.p3(a, a + 1, a + 2); this.I.p3(a, a + 2, a + 3); }
  /** Four corners counter-clockwise from outside, each [x,y,z]. */
  quad(A, B, C, D, col, e = 0, n) {
    const c = rgb(col);
    if (!n) { const ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2], bx = D[0] - A[0], by = D[1] - A[1], bz = D[2] - A[2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; n = [x / l, y / l, z / l]; }
    const a = this.n; for (const p of [A, B, C, D]) this.vert(p[0], p[1], p[2], n[0], n[1], n[2], c, e); this.quadI(a); return a;
  }
  /** Rotated box: centre, half sizes, yaw. */
  box(x, y, z, hx, hy, hz, th, col, e = 0, bottom = false) {
    const c = Math.cos(th), s = Math.sin(th), p = (a, b, d) => [x + a * hx * c + d * hz * s, y + b * hy, z - a * hx * s + d * hz * c];
    this.quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), col, e, [s, 0, c]); this.quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), col, e, [c, 0, -s]);
    this.quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), col, e, [-s, 0, -c]); this.quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), col, e, [-c, 0, s]);
    this.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), col, e, [0, 1, 0]); if (bottom) this.quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), col, e, [0, -1, 0]);
  }
  /** Upright round column with radii at the bottom and top. */
  cyl(x, y0, y1, z, r0, r1, n, col, e = 0, cap = true) {
    const c = rgb(col), a0 = this.n, sl = (r0 - r1) / Math.max(.001, y1 - y0), l = Math.hypot(1, sl);
    for (let k = 0; k <= n; k++) { const a = k / n * TAU, X = Math.sin(a), Z = Math.cos(a); this.vert(x + X * r0, y0, z + Z * r0, X / l, sl / l, Z / l, c, e); this.vert(x + X * r1, y1, z + Z * r1, X / l, sl / l, Z / l, c, e); }
    for (let k = 0; k < n; k++) { const a = a0 + k * 2; this.tri(a, a + 2, a + 3); this.tri(a, a + 3, a + 1); }
    if (cap && r1 > .01) { const m = this.vert(x, y1, z, 0, 1, 0, c, e); for (let k = 0; k <= n; k++) { const a = k / n * TAU; this.vert(x + Math.sin(a) * r1, y1, z + Math.cos(a) * r1, 0, 1, 0, c, e); } for (let k = 0; k < n; k++) this.tri(m, m + 1 + k, m + 2 + k); }
  }
  /** Straight bar between two points. */
  bar(A, B, r, col, e = 0, n = 4) {
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(...d) || 1, f = d.map(v => v / L), up = Math.abs(f[1]) > .95 ? [1, 0, 0] : [0, 1, 0];
    let s = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]; const q = Math.hypot(...s); s = s.map(v => v / q); const t = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
    const c = rgb(col), a0 = this.n;
    for (let k = 0; k <= n; k++) { const a = k / n * TAU, C = Math.cos(a), S = Math.sin(a), m = [0, 1, 2].map(i => s[i] * C + t[i] * S); for (const p of [A, B]) this.vert(p[0] + m[0] * r, p[1] + m[1] * r, p[2] + m[2] * r, m[0], m[1], m[2], c, e); }
    for (let k = 0; k < n; k++) { const a = a0 + k * 2; this.tri(a, a + 1, a + 3); this.tri(a, a + 3, a + 2); }
  }
  /** Ball or dome. squash scales height; half draws only the top. */
  ball(x, y, z, r, n, col, e = 0, squash = 1, half = false) {
    const c = rgb(col), rows = half ? Math.ceil(n / 4) : Math.ceil(n / 2), a0 = this.n;
    for (let j = 0; j <= rows; j++) { const p = (half ? PI / 2 : PI) * j / rows, sy = Math.cos(p), sr = Math.sin(p); for (let k = 0; k <= n; k++) { const a = k / n * TAU, X = Math.sin(a) * sr, Z = Math.cos(a) * sr; this.vert(x + X * r, y + sy * r * squash, z + Z * r, X, sy, Z, c, e); } }
    for (let j = 0; j < rows; j++) for (let k = 0; k < n; k++) { const a = a0 + j * (n + 1) + k, b = a + n + 1; this.tri(a, b, b + 1); this.tri(a, b + 1, a + 1); }
  }
  geometry() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.P.out(), 3)); g.setAttribute('normal', new T.BufferAttribute(this.N.out(), 4, true)); g.setAttribute('aC', new T.BufferAttribute(this.C.out(), 4, true));
    if (this.U) g.setAttribute('aU', new T.BufferAttribute(this.U.out(), 3)); if (this.Q) g.setAttribute('aP', new T.BufferAttribute(this.Q.out(), 4)); if (this.F) g.setAttribute('aF', new T.BufferAttribute(this.F.out(), 1)); if (this.V) g.setAttribute('uv', new T.BufferAttribute(this.V.out(), 2));
    g.setIndex(new T.BufferAttribute(this.n < 65535 ? new Uint16Array(this.I.out()) : this.I.out(), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
