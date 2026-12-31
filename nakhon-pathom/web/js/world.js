// What the player can touch: walls, water, trees, raised roads, temple stairs, and the street network for traffic and directions.
import { GONE } from './landmarks.js';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { PATCH } from './city.js';
import { town } from './areas.js';

const G = 16, key = (i, j) => i * 100003 + j, cells = (x0, x1, z0, z1, f) => { for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) f(key(i, j)); };
const put = (m, k, v) => { const a = m.get(k); a ? a.push(v) : m.set(k, [v]); }, NONE = [];

export class World {
  constructor({ buildings, mapped = 0, trees, net, masks, solid }) {
    this.walls = new Map(); this.trunks = new Map(); this.streets = new Map(); this.net = net; this.masks = masks;
    for (const [no, b] of buildings.entries()) {                                 // the first `mapped` of them come from the map and have doors (doors.js)
      if (b[0] === 6) continue; let x = b[4], y = b[5]; const p = [x / 10, -y / 10]; for (let i = 6; i < b.length; i += 2) p.push((x += b[i]) / 10, -(y += b[i + 1]) / 10);
      if (GONE.has(b[4] + ',' + b[5]) || town && b[0] === 0 && Math.abs(p[0] + 1520) < 9 && Math.abs(p[1] - 83) < 20) continue;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, a = 0; const n = p.length; for (let i = 0; i < n; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); a += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1]; }
      const o = { p, h: b[1] / 10 + (b[2] ? 1.5 : 0), s: Math.sign(a), x0, x1, z0, z1, use: b[0], b: no < mapped ? b : null }; cells(x0 - 2, x1 + 2, z0 - 2, z1 + 2, k => put(this.walls, k, o));
    }
    for (const r of net) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], s = { r, i, x0: a[0], z0: -a[1], x1: b[0], z1: -b[1], y0: a[2], y1: b[2], w: r.w / 2, l: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6 }; const m = s.w + 5; cells(Math.min(s.x0, s.x1) - m, Math.max(s.x0, s.x1) + m, Math.min(s.z0, s.z1) - m, Math.max(s.z0, s.z1) + m, k => put(this.streets, k, s)); }
    for (const [x, y, h] of trees) { const r = Math.min(.5, .12 + h * .022); if (this.street(x, -y, .8)) continue; put(this.trunks, key(Math.floor(x / G), Math.floor(-y / G)), [x, -y, r]); }
    this.solid = solid.map(({ geometry, box }) => ({ box, bvh: new MeshBVH(geometry, { targetLeafSize: 12 }) })); this.ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0)); this.hit = {}; this.v = new THREE.Vector3();
  }
  near(m, x, z) { return m.get(key(Math.floor(x / G), Math.floor(z / G))) || NONE; }
  /** The street segment under a point (margin m), with how far along and aside. */
  street(x, z, m = 0, min = 0) { let best = null, bd = 1e9; for (const s of this.near(this.streets, x, z)) { if (s.r.c < min) continue; const dx = s.x1 - s.x0, dz = s.z1 - s.z0, t = Math.min(1, Math.max(0, ((x - s.x0) * dx + (z - s.z0) * dz) / (s.l * s.l))), d = Math.hypot(x - s.x0 - dx * t, z - s.z0 - dz * t) - s.w; if (d < m && d < bd) { bd = d; best = { s, t, d }; } } return best; }
  /** Nearest street point within reach, looking outwards. */
  find(x, z, min = 1, far = 260) { let best = null, bd = far; const seen = new Set(); for (let R = 0; R * G < far; R++) { const ci = Math.floor(x / G), cj = Math.floor(z / G); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== R) continue; for (const s of this.streets.get(key(ci + i, cj + j)) || NONE) { if (seen.has(s) || s.r.c < min) continue; seen.add(s); const dx = s.x1 - s.x0, dz = s.z1 - s.z0, t = Math.min(1, Math.max(0, ((x - s.x0) * dx + (z - s.z0) * dz) / (s.l * s.l))), px = s.x0 + dx * t, pz = s.z0 + dz * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = { s, t, d, x: px, z: pz, yaw: Math.atan2(dx, dz) }; } } } if (best && bd < (R - 1) * G) break; } return best; }
  water(x, z) {
    for (const n of town ? ['temple', 'palace', 'city'] : ['ground']) { const [x0, y0, x1, y1] = PATCH[n], y = -z, m = this.masks[n]; if (!m || x < x0 || x > x1 || y < y0 || y > y1) continue; return m.d[Math.min(m.h - 1, Math.floor((y - y0) / (y1 - y0) * m.h)) * m.w + Math.min(m.w - 1, Math.floor((x - x0) / (x1 - x0) * m.w))] > 128; } return false;
  }
  inside(x, z) { for (const b of this.near(this.walls, x, z)) { if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue; let c = false; const p = b.p, n = p.length; for (let i = 0, j = n - 2; i < n; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; if (c) return b; } return null; }
  /** Slide a circle out of walls and trunks. Returns [x, z, touched, normal x, normal z]. */
  push(x, z, r, y = 0) {
    let hit = 0, nx = 0, nz = 0; for (let pass = 0; pass < 3; pass++) {
      let moved = false; for (const b of this.near(this.walls, x, z)) {
        if (y > b.h || x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue; const p = b.p, n = p.length; let bd = 1e9, bx = 0, bz = 0, ex = 0, ez = 0, c = false;
        for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const ax = p[j], az = p[j + 1], dx = p[i] - ax, dz = p[i + 1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-9))), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(x - qx, z - qz); if (d < bd) { bd = d; bx = qx; bz = qz; ex = dz * b.s; ez = -dx * b.s; } if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; }
        if (!c && bd >= r) continue; let ux = x - bx, uz = z - bz, l = Math.hypot(ux, uz); if (l < 1e-4) { ux = ex; uz = ez; l = Math.hypot(ux, uz) || 1; } else if (c) { ux = -ux; uz = -uz; } ux /= l; uz /= l; x = bx + ux * (r + .002); z = bz + uz * (r + .002); nx = ux; nz = uz; hit = 1; moved = true;
      }
      if (y < 3) for (const [tx, tz, tr] of this.near(this.trunks, x, z)) { const d = Math.hypot(x - tx, z - tz), m = tr + r; if (d < m) { const l = d || 1; nx = (x - tx) / l; nz = (z - tz) / l; x = tx + nx * m; z = tz + nz * m; hit = 1; moved = true; } }
      if (!moved) break;
    }
    for (const s of this.solid) if (s.box.containsPoint(this.v.set(x, y + 1, z))) for (const k of [.75, 1.35]) { this.v.set(x, y + k, z); const h = s.bvh.closestPointToPoint(this.v, this.hit, 0, r); if (h && h.distance < r && h.distance > 1e-5) { const ux = x - h.point.x, uz = z - h.point.z, l = Math.hypot(ux, uz); if (l > 1e-4) { const m = Math.sqrt(Math.max(0, r * r - (this.v.y - h.point.y) ** 2)); if (l < m) { nx = ux / l; nz = uz / l; x = h.point.x + nx * m; z = h.point.z + nz * m; hit = 1; } } } }
    return [x, z, hit, nx, nz];
  }
  /** Height of the floor under a point for someone whose feet are at y. */
  floor(x, z, y, step = .62) {
    let g = 0; for (const s of this.near(this.streets, x, z)) { if (!s.r.up) continue; const dx = s.x1 - s.x0, dz = s.z1 - s.z0, t = ((x - s.x0) * dx + (z - s.z0) * dz) / (s.l * s.l); if (t < -.02 || t > 1.02) continue; const d = Math.hypot(x - s.x0 - dx * t, z - s.z0 - dz * t); if (d > s.w + .2) continue; const h = s.y0 + (s.y1 - s.y0) * t; if (h <= y + 1.3 && h > g) g = h + .06; }
    for (const s of this.solid) if (s.box.containsPoint(this.v.set(x, Math.max(y, 0) + .5, z))) { this.ray.origin.set(x, y + step, z); const h = s.bvh.raycastFirst(this.ray, THREE.DoubleSide); if (h && h.point.y > g) g = h.point.y; } return g;
  }
  /** Is there parapet, water or a wall that a walker cannot cross? */
  blocked(x, z, y) { return y < .75 && this.water(x, z) && !this.street(x, z, 1.4) && (y < .5 || this.floor(x, z, y) < .3); }

  /* ---------- directions ---------- */
  graph() {
    if (this.N) return this.N; const N = new Map(), k = p => Math.round(p[0] / 2) + ',' + Math.round(p[1] / 2), at = p => { const q = k(p); if (!N.has(q)) N.set(q, { x: p[0], z: -p[1], e: [] }); return N.get(q); };
    for (const r of this.net) { r.a = at(r.p[0]); r.b = at(r.p[r.p.length - 1]); const c = r.L / [3, 5, 7, 10, 12, 14, 18][r.c]; if (r.one >= 0) r.a.e.push([r.b, r, 1, c]); if (r.one <= 0) r.b.e.push([r.a, r, -1, c]); r.a.any ||= []; r.b.any ||= []; r.a.any.push(r); r.b.any.push(r); } return this.N = N;
  }
  route(x, z, tx, tz) {
    this.graph(); const A = this.find(x, z, 0), B = this.find(tx, tz, 0); if (!A || !B) return null; const goal = B.s.r, D = new Map(), H = [], push = (c, n, from) => { if (D.has(n) && D.get(n).c <= c) return; D.set(n, { c, from }); let i = H.push([c + Math.hypot(n.x - tx, n.z - tz) / 18, n, c]) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let m = i, a = i * 2 + 1; if (a < H.length && H[a][0] < H[m][0]) m = a; if (a + 1 < H.length && H[a + 1][0] < H[m][0]) m = a + 1; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return t; };
    const r0 = A.s.r, s0 = r0.d[A.s.i - 1] + A.t * A.s.l, s1 = goal.d[B.s.i - 1] + B.t * B.s.l, seg = (r, a, b) => { const o = [], n = r.p.length, f = a < b; for (let i = 0; i < n; i++) { const j = f ? i : n - 1 - i; if (f ? r.d[j] > a && r.d[j] < b : r.d[j] < a && r.d[j] > b) o.push([r.p[j][0], -r.p[j][1]]); } return o; };
    if (r0 === goal) return [[A.x, A.z], ...seg(r0, s0, s1), [B.x, B.z]]; push(s0 / 10, r0.a, null); push((r0.L - s0) / 10, r0.b, null); let end = null, n = 0; while (H.length && n++ < 9000) { const [, u, c] = pop(); if (D.get(u).c < c) continue; if (u === goal.a || u === goal.b) { end = u; break; } for (const [v, r, d, w] of u.e) push(c + w, v, [u, r, d]); if (n < 4) for (const r of u.any) { const v = r.a === u ? r.b : r.a; push(c + r.L / 4, v, [u, r, r.a === u ? 1 : -1]); } } if (!end) return [[A.x, A.z], [B.x, B.z]];
    const back = []; let u = end; while (D.get(u).from) { const [p, r, d] = D.get(u).from; back.push([r, d]); u = p; } const out = [[A.x, A.z], ...seg(r0, s0, u === r0.a ? -1 : r0.L + 1)]; for (const [r, d] of back.reverse()) out.push(...(d > 0 ? seg(r, -1, r.L + 1) : seg(r, r.L + 1, -1))); out.push(...seg(goal, end === goal.a ? -1 : goal.L + 1, s1), [B.x, B.z]); return out;
  }
}
/** Position-only triangles of everything solid in a group, in world space, instances included. */
export function solids(root, keep) {
  root.updateMatrixWorld(true); const v = new THREE.Vector3(), m = new THREE.Matrix4(), t = new Float32Array(9); let A = new Float32Array(9 * 2 ** 14), k = 0;
  const add = (g, M) => { const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count; for (let i = 0; i + 2 < n; i += 3) { for (let j = 0; j < 3; j++) { v.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(M); t[j * 3] = v.x; t[j * 3 + 1] = v.y; t[j * 3 + 2] = v.z; } if (Math.min(t[1], t[4], t[7]) >= 24) continue; if (k + 9 > A.length) { const B = new Float32Array(A.length * 2); B.set(A); A = B; } A.set(t, k); k += 9; } };
  root.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position || keep && !keep(o)) return; if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); add(o.geometry, m.premultiply(o.matrixWorld)); } else add(o.geometry, o.matrixWorld); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A.slice(0, k), 3)); g.computeBoundingBox(); return { geometry: g, box: g.boundingBox.clone().expandByScalar(1.5) };
}
