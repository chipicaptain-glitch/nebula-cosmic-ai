// Trees and street furniture. Only what is near the player is sent to the GPU, one draw call per kind.
import * as T from '../lib/three.module.min.js';
import * as P from './plan.js';
import { M } from './gfx.js';
import { Geo } from './geo.js';
import { PI, TAU, rng, hash2, lerp, clamp } from './util.js';

const R = rng(2024);
const CELLS = { broad: [0, .5], fern: [.5, .5], frond: [0, 0], dense: [.5, 0] };
function leafGeo(fn) { const g = new Geo({ uv: 1, f: 1 }); fn(g); const o = g.geometry(); o.setAttribute('aS', o.getAttribute('aF')); o.deleteAttribute('aF'); o.deleteAttribute('aC'); return o; }
/** One leaf card. n is the shading direction, so a crown reads as a soft round mass. */
function card(g, x, y, z, s, n, cell, sway, spin) {
  const f = new T.Vector3(...n).add(new T.Vector3(R() - .5, R() - .5, R() - .5).multiplyScalar(1.1)).normalize(), r = new T.Vector3(0, 1, 0).cross(f); if (r.lengthSq() < .01) r.set(1, 0, 0); r.normalize(); const u = f.clone().cross(r), c = Math.cos(spin), q = Math.sin(spin), a = g.n, [cu, cv] = CELLS[cell];
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = i * c - j * q, w = i * q + j * c; g.vert(x + (r.x * p + u.x * w) * s, y + (r.y * p + u.y * w) * s, z + (r.z * p + u.z * w) * s, n[0], n[1], n[2], [1, 1, 1]); g.V.p1(cu + (i + 1) * .25); g.V.p1(cv + (j + 1) * .25); g.F.p1(sway); }
  g.quadI(a);
}
function crown(g, cx, cy, cz, rx, ry, rz, n, s, cell, inner = .72) {
  for (let k = 0; k < n; k++) { const y = 1 - 2 * (k + .5) / n, r = Math.sqrt(1 - y * y), a = k * 2.399963, d = lerp(inner, 1, R()), nx = Math.cos(a) * r, nz = Math.sin(a) * r, v = new T.Vector3(nx / rx, (y + .35) / ry, nz / rz).normalize(); card(g, cx + nx * rx * d, cy + y * ry * d, cz + nz * rz * d, s * R.range(.8, 1.15), [v.x, v.y, v.z], cell, clamp(.35 + .5 * (y + 1) / 2 + .25 * d, 0, 1), R() * TAU); }
}
const bark = 0x6b5743;
const GEO = {
  tree: [g => { g.cyl(0, -.4, 2.9, 0, .3, .17, 7, bark); for (const [a, r, y] of [[.3, 1.7, 5], [2.3, 1.9, 5.3], [4.3, 1.6, 4.8], [5.4, 1.2, 5.6]]) g.bar([0, 2.6, 0], [Math.sin(a) * r, y, Math.cos(a) * r], .1, bark, 0, 5); }, g => { crown(g, 0, 5.3, 0, 2.9, 1.7, 2.9, 46, 1.15, 'broad'); crown(g, .3, 5.5, -.2, 1.7, 1, 1.7, 12, 1.2, 'dense', .4); }],
  tree2: [g => { g.cyl(0, -.4, 4.4, 0, .19, .08, 6, 0x857461); g.bar([0, 2.4, 0], [.8, 4, .3], .05, 0x857461); g.bar([0, 2.9, 0], [-.7, 4.6, -.4], .05, 0x857461); }, g => { crown(g, 0, 4.7, 0, 1.55, 2.3, 1.55, 40, .95, 'fern'); crown(g, 0, 4.5, 0, .9, 1.5, .9, 10, 1, 'dense', .4); }],
  palm: [g => { let p = [0, -.4, 0]; for (let k = 1; k <= 6; k++) { const q = [Math.sin(k * .16) * k * .22, k * 1.15 - .4, 0]; g.bar(p, q, .17 - k * .012, 0x8f7c62, 0, 6); p = q; } g.ball(p[0], p[1] - .15, 0, .28, 7, 0x6b7a3c); }, g => { const o = [Math.sin(.96) * 1.32, 6.5, 0]; for (let k = 0; k < 11; k++) { const a = k / 11 * TAU + R() * .3, dr = R.range(.5, 1.1), pts = [0, 1, 2, 3].map(t => [o[0] + Math.sin(a) * t * .92, o[1] + .5 * t - dr * t * t * .3, Math.cos(a) * t * .92]); for (let t = 0; t < 3; t++) { const s = [Math.cos(a) * .5, 0, -Math.sin(a) * .5], A = pts[t], B = pts[t + 1], i = g.n; for (const [p, m, u, v] of [[A, -1, t / 3, 0], [B, -1, (t + 1) / 3, 0], [B, 1, (t + 1) / 3, 1], [A, 1, t / 3, 1]]) { g.vert(p[0] + s[0] * m, p[1] - Math.abs(m) * .08, p[2] + s[2] * m, Math.sin(a) * .3, .95, Math.cos(a) * .3, [1, 1, 1]); g.V.p1(u * .5); g.V.p1(v * .5); g.F.p1(.5 + t * .16); } g.quadI(i); } } }],
  banyan: [g => { g.cyl(0, -.5, 7, 0, 2.3, 1.5, 12, bark); for (let k = 0; k < 9; k++) { const a = k * .7, r = 4 + (k % 3) * 2.6; g.bar([Math.sin(a) * .8, 5.4, Math.cos(a) * .8], [Math.sin(a) * r, 10 + (k % 4), Math.cos(a) * r], .42, bark, 0, 6); } for (let k = 0; k < 26; k++) { const a = R() * TAU, r = R.range(2.6, 9.5); g.bar([Math.sin(a) * r, 0, Math.cos(a) * r], [Math.sin(a) * r * .97, 9.5, Math.cos(a) * r * .97], R.range(.05, .2), 0x7a6650, 0, 5); } g.cyl(0, -.2, .5, 0, 4.6, 4.2, 16, 0xa8a08c); }, g => { crown(g, 0, 11.6, 0, 12.5, 4.2, 12.5, 250, 2.5, 'broad', .6); crown(g, 0, 11.8, 0, 8, 2.6, 8, 60, 2.8, 'dense', .3); }],
  lamp: [g => { g.cyl(0, -.3, .5, 0, .16, .12, 8, 0x26413f); g.cyl(0, .5, 5.5, 0, .075, .055, 6, 0x2c4a47); g.bar([0, 5.35, 0], [0, 5.75, 1.5], .045, 0x2c4a47); g.bar([0, 4.6, 0], [0, 5.5, .75], .03, 0x2c4a47); g.cyl(0, 5.62, 5.78, 1.55, .3, .08, 8, 0x2c4a47); g.cyl(0, 5.34, 5.62, 1.55, .13, .2, 8, 0xffe6bd, 1); }],
  signal: [g => { g.cyl(0, -.3, 3, 0, .08, .07, 6, 0x33413f); g.box(0, 3.5, .02, .2, .72, .12, 0, 0x1c2624); g.box(0, 3.5, -.12, .28, .8, .03, 0, 0x1c2624); for (let k = 0; k < 3; k++) { g.cyl(0, 3.9 - k * .42, 3.9 - k * .42 + .02, .2, .15, .15, 8, 0x121817); g.quad([-.12, 3.8 - k * .42, .145], [.12, 3.8 - k * .42, .145], [.12, 4.04 - k * .42, .145], [-.12, 4.04 - k * .42, .145], [0x5a1f1a, 0x5a4416, 0x123f34][k]); } g.box(0, 1.1, .09, .12, .16, .06, 0, 0xffcf4a); }],
  bin: [g => { g.cyl(0, 0, .85, 0, .27, .31, 10, 0x2a7f74); g.cyl(0, .85, .95, 0, .34, .3, 10, 0x1f5f58); g.box(0, .6, .3, .14, .06, .02, 0, 0xf3ead2); }],
  bench: [g => { for (const a of [-.65, .65]) { g.box(a, .22, 0, .05, .22, .22, 0, 0x33413f); g.box(a, .68, -.24, .05, .3, .03, 0, 0x33413f); } for (let k = 0; k < 4; k++) g.box(0, .46, -.17 + k * .115, .8, .025, .045, 0, 0xb07a4a); for (let k = 0; k < 3; k++) g.box(0, .62 + k * .14, -.24, .8, .05, .02, 0, 0xb07a4a); }],
  hydrant: [g => { g.cyl(0, 0, .62, 0, .14, .12, 8, 0xe0a52e); g.ball(0, .62, 0, .14, 8, 0xe0a52e); g.bar([-.23, .42, 0], [.23, .42, 0], .065, 0xb5452f, 0, 6); g.cyl(0, 0, .07, 0, .2, .2, 8, 0xb5452f); }],
  bollard: [g => { g.cyl(0, 0, .8, 0, .1, .1, 8, 0x33413f); }],
  crate: [g => { g.box(0, .42, 0, .5, .42, .5, 0, 0xb58a56); for (const s of [-1, 1]) { g.box(0, .42, s * .51, .5, .06, .02, 0, 0x8a6238); g.box(s * .51, .42, 0, .02, .06, .5, 0, 0x8a6238); g.box(s * .45, .42, .51, .05, .42, .02, 0, 0x8a6238); g.box(s * .45, .42, -.51, .05, .42, .02, 0, 0x8a6238); } }],
  cone: [g => { g.box(0, .03, 0, .24, .03, .24, 0, 0xd8502a); g.cyl(0, .05, .3, 0, .17, .11, 8, 0xe8602f); g.cyl(0, .3, .45, 0, .11, .075, 8, 0xf5efdd); g.cyl(0, .45, .68, 0, .075, .02, 8, 0xe8602f); }],
  mailbox: [g => { g.box(0, .75, 0, .26, .42, .2, 0, 0x1f8a80); g.cyl(0, .05, .35, 0, .06, .06, 6, 0x33413f); g.box(0, 1.2, 0, .29, .05, .23, 0, 0xf0b63c); g.box(0, .95, .21, .16, .02, .01, 0, 0x14211f); }],
  sign: [g => { for (let k = 0; k < 8; k++) g.box(0, .15 + k * .3, 0, .07, .15, .04, 0, k % 2 ? 0xf5efdd : 0x1f6f8a); g.box(0, 2.65, .02, .34, .26, .02, 0, 0xffcf4a); g.box(0, 2.62, .045, .22, .03, .01, 0, 0x1c4a5c); g.box(0, 2.72, .045, .14, .02, .01, 0, 0x1c4a5c); }],
  planter: [g => { g.box(0, .28, 0, .55, .28, .55, .0, 0xb9a68a); for (let k = 0; k < 9; k++) g.ball(R.range(-.35, .35), .68 + R() * .2, R.range(-.35, .35), R.range(.18, .32), 6, [0x5f8f45, 0x4a7a3c, 0x7aa050][k % 3]); for (let k = 0; k < 5; k++) g.ball(R.range(-.4, .4), .95, R.range(-.4, .4), .07, 5, 0xe8602f); }],
  stool: [g => { g.box(0, .42, 0, .17, .025, .17, 0, 0xd8472f); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * .14, .2, b * .14, .025, .2, .025, 0, 0xc23a24); }],
};
const RANGE = { tree: [80, 520], tree2: [80, 480], palm: [80, 600], banyan: [900, 900], lamp: [70, 420], signal: [220, 220] };
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), eu = new T.Euler(), col = new T.Color();

export class Props {
  constructor(scene) {
    this.by = {}; this.sets = []; this.fly = []; this.lx = 1e9; this.lz = 1e9; this.t = 0; this.far = 1;
    for (const p of P.PROPS) (this.by[p.t] ||= []).push(p);
    for (const [t, list] of Object.entries(this.by)) {
      const parts = GEO[t]; if (!parts) continue; const g = new Geo(); parts[0](g); const base = g.geometry(), leaf = parts[1] ? leafGeo(parts[1]) : null, big = !!RANGE[t], n = list.length;
      const mk = (geo, mat, cap, sh) => { const m = new T.InstancedMesh(geo, mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = sh; m.receiveShadow = true; if (leaf || t === 'crate') { m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); } scene.add(m); return m; };
      const [r0, r1] = RANGE[t] || [130, 130], set = { t, list, r0, r1, near: [mk(base, M.detail, Math.min(n, big ? 200 : 170), true)], far: null };
      if (leaf) set.near.push(mk(leaf, M.leaf, Math.min(n, 200), true));
      if (r1 > r0) { set.far = [mk(base, M.detail, Math.min(n, 900), false)]; if (leaf) set.far.push(mk(leaf, M.leaf, Math.min(n, 900), false)); }
      this.sets.push(set);
    }
  }
  mat(p) {
    if (p.f) { q4.setFromEuler(eu.set(p.f.rx, p.th + p.f.ry, p.f.rz, 'YXZ')); return m4.compose(v3.set(p.f.x, p.f.y, p.f.z), q4, s3.setScalar(p.s)); }
    q4.setFromAxisAngle(v3.set(0, 1, 0), p.th); return m4.compose(v3.set(p.x, p.y, p.z), q4, s3.setScalar(p.s));
  }
  refresh(x, z, force) {
    if (!force && Math.hypot(x - this.lx, z - this.lz) < 9) return; this.lx = x; this.lz = z;
    for (const s of this.sets) {
      let a = 0, b = 0; const n0 = s.near[0].instanceMatrix.count, n1 = s.far ? s.far[0].instanceMatrix.count : 0, r1 = s.r1 * (s.r1 > 200 ? this.far : 1);
      for (const p of s.list) {
        const d = Math.hypot(p.x - x, p.z - z); p.slot = -1; let set, i;
        if (d < s.r0 && a < n0) { set = s.near; i = a++; p.slot = i; } else if (s.far && d < r1 && b < n1) { set = s.far; i = b++; } else { if (p.f && d > s.r0 && p.f.rest) this.restore(p); continue; }
        this.mat(p); for (const m of set) { m.setMatrixAt(i, m4); if (m.instanceColor) { const h = hash2(p.x, p.z), k = hash2(p.z, p.x); m.setColorAt(i, col.setRGB(.8 + h * .5, .86 + k * .3, .72 + h * .3)); } }
      }
      const up = (l, c) => l && l.forEach(m => { m.count = c; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, c * 16); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }); up(s.near, a); up(s.far, b); s.a = a;
    }
  }
  /** Knock a breakable prop loose. */
  hit(p, vx, vz, power = 1) {
    if (p.f || !p.brk) return false; p.col.off = 1; const h = p.t === 'lamp' || p.t === 'sign' || p.t === 'signal';
    p.f = { x: p.x, y: p.y + .05, z: p.z, rx: 0, ry: 0, rz: 0, vx: vx * (h ? .35 : .85), vz: vz * (h ? .35 : .85), vy: h ? 1 : 2.2 + Math.min(6, Math.hypot(vx, vz) * .22) * power, wx: (h ? .8 : 1) * (Math.random() * 6 - 3) + vz * .14, wz: (Math.random() * 6 - 3) * (h ? .3 : 1) - vx * .14, wy: Math.random() * 6 - 3, t: 0, rest: false, fall: h };
    if (h) { const a = Math.atan2(vx, vz) - p.th; p.f.dirx = Math.cos(a); p.f.dirz = -Math.sin(a); }
    this.fly.push(p); return true;
  }
  restore(p) { p.f = null; p.col.off = 0; }
  step(dt) {
    for (let k = this.fly.length - 1; k >= 0; k--) {
      const p = this.fly[k], f = p.f; if (!f) { this.fly.splice(k, 1); continue; } f.t += dt;
      if (f.rest) { if (f.t > 60) { this.fly.splice(k, 1); } continue; }
      f.vy -= 17 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.ry += f.wy * dt * (f.fall ? .1 : 1);
      if (f.fall) { const a = Math.min(PI / 2 - .04, f.t * f.t * 3.4); f.rx = a * f.dirx; f.rz = a * f.dirz; } else { f.rx += f.wx * dt; f.rz += f.wz * dt; }
      const g = P.ground(f.x, f.z, f.y).h; if (f.y < g + .05) { f.y = g + .05; if (Math.abs(f.vy) > 2.4 && !f.fall) { f.vy *= -.36; f.vx *= .6; f.vz *= .6; f.wx *= .6; f.wz *= .6; } else { f.vy = 0; f.vx *= Math.exp(-5 * dt); f.vz *= Math.exp(-5 * dt); f.wx *= Math.exp(-7 * dt); f.wz *= Math.exp(-7 * dt); f.wy *= Math.exp(-6 * dt); if (f.t > 2.2) { f.rest = true; f.t = 0; } } }
      if (p.slot >= 0) { const s = this.sets.find(q => q.t === p.t); if (p.slot < s.a) { this.mat(p); for (const m of s.near) { m.setMatrixAt(p.slot, m4); m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.needsUpdate = true; } } }
    }
  }
}
