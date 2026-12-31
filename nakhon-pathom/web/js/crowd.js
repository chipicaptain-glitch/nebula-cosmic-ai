// Life around the player: trees, parked cars, moving traffic and people. Everything is kept near and recycled as you move.
import { hill } from './landmarks.js';
import * as THREE from 'three';
import { mat, U } from './kit.js';
import { treeKit } from './city.js';
import { CARS, PAINTS, beam, beamMat } from './town.js';
import { Person, FOLK } from './people.js';
import { SPEC, COLORS } from './cars.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), hash = n => { n = Math.sin(n * 127.1 + 11.7) * 43758.5453; return n - Math.floor(n); };
const lim = (v, a, b) => v < a ? a : v > b ? b : v, near = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
/** Instances closer than uHide.z to uHide.xy are left out: a better copy stands there. */
const hide = (m, u) => { const f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = s => { f(s); s.uniforms.uHide = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uHide;').replace('#include <project_vertex>', '#include <project_vertex>\n if (distance(instanceMatrix[3].xz, uHide.xy) < uHide.z) gl_Position = vec4(2., 2., 2., 1.);'); }; m.customProgramCacheKey = () => 'h' + k; return m; };
const cells = (L, size, at) => { const m = new Map(); L.forEach((q, i) => { const [x, z] = at(q), k = Math.floor(x / size) + ',' + Math.floor(z / size); m.has(k) ? m.get(k).push(i) : m.set(k, [i]); }); return { m, around(x, z, r, f) { for (let i = Math.floor((x - r) / size); i <= Math.floor((x + r) / size); i++) for (let j = Math.floor((z - r) / size); j <= Math.floor((z + r) / size); j++) for (const k of m.get(i + ',' + j) || []) f(k); } }; };

export class Grove {
  constructor(rows, small) {
    const { leaf, full, lite, C } = treeKit(), u = this.u = { value: new THREE.Vector3(1e9, 0, 0) }, far = hide(treeKit().leaf, u); this.root = new THREE.Group(); this.R = small ? 42 : 85; this.far = small ? 850 : 2400; this.rows = rows; const P = ['#f4b9d0', '#efa3c1', '#f8cadb', '#ea93b6', '#fad8e4'].map(c => new THREE.Color(c)), tone = this.tone = i => { const L = rows[i][3] ? P : C; return L[Math.floor(hash(i + .3) * L.length)]; };          // a fourth number marks a trumpet tree in bloom
    this.grid = cells(rows, 60, t => [t[0], -t[1]]); for (const L of cells(rows, 420, t => [t[0], -t[1]]).m.values()) { const o = new THREE.InstancedMesh(lite, far, L.length); L.forEach((i, j) => { o.setMatrixAt(j, this.place(i)); o.setColorAt(j, tone(i)); }); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); this.root.add(o); } this.tiles = [...this.root.children];
    this.near = full.map(g => { const o = new THREE.InstancedMesh(g, leaf, small ? 90 : 330); o.setColorAt(0, C[0]); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.count = 0; this.root.add(o); return o; });
  }
  place(i) { const [x, y, h] = this.rows[i], H = Math.max(h, 4) * 1.12, w = H * (.95 + hash(i) * .5) * (H > 10 ? .85 : 1.1); return M.compose(P.set(x, hill(x, y) - .1, -y), Q.setFromAxisAngle(UP, hash(i + .7) * 6.28), S.set(w, H, w)); }
  tick(x, z) {
    if (Math.hypot(x - this.u.value.x, z - this.u.value.y) > this.R * .2) { const L = []; this.grid.around(x, z, this.R, i => { const t = this.rows[i], d = Math.hypot(t[0] - x, -t[1] - z); if (d < this.R) L.push([d, i]); }); L.sort((a, b) => a[0] - b[0]); let r = this.R; for (const o of this.near) o.count = 0; for (const [d, i] of L) { const o = this.near[hash(i + .1) < .5 ? 0 : 1]; if (o.count >= o.instanceMatrix.count) { r = d; break; } o.setMatrixAt(o.count, this.place(i)); o.setColorAt(o.count++, this.tone(i)); } for (const o of this.near) { o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; } this.u.value.set(x, z, r - .01); }
    for (const o of this.tiles) o.visible = Math.hypot(o.boundingSphere.center.x - x, o.boundingSphere.center.z - z) - o.boundingSphere.radius < this.far;
  }
}

export class Parked {
  constructor(rows, fleet, small) {
    this.fleet = fleet; this.R = small ? 38 : 95; this.far = small ? 520 : 1300; this.on = new Map(); this.root = new THREE.Group(); this.u = { value: new THREE.Vector3(1e9, 0, 0) }; const L = this.list = [], add = (k, x, z, yaw, c) => L.push({ k, x, z, yaw, c });
    rows.forEach(([x, y, a], i) => { x /= 10; const z = -y / 10, r = hash(i + .5), yaw = a * Math.PI / 180 + Math.PI / 2, c = PAINTS[Math.floor(hash(i + .9) * PAINTS.length)]; if (r < .16) for (let j = 0; j < 4; j++) { const t = a * Math.PI / 180, o = (j - 1.5) * .95; add('bike', x + Math.cos(t) * o, z - Math.sin(t) * o, t + .5, COLORS[3 + Math.floor(hash(i * 4 + j) * 6)]); } else if (r > .985) add('tuktuk', x, z, yaw, COLORS[4]); else if (r > .97) add('songthaew', x, z, yaw, COLORS[5]); else add(r < .52 ? 'sedan' : r < .86 ? 'pickup' : 'van', x, z, yaw, c); });
    const m = hide(mat({ roughness: .3, metalness: .12 }, { emit: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .72, .42) * uNight * .16;' }), this.u), like = { sedan: 'sedan', pickup: 'pickup', van: 'van', bike: 'bike', tuktuk: 'van', songthaew: 'pickup' }, geo = Object.fromEntries(Object.keys(CARS).map(k => [k, CARS[k]()]));
    for (const k in geo) { const own = L.filter(q => like[q.k] === k); for (const T of cells(own, 520, q => [q.x, q.z]).m.values()) { const o = new THREE.InstancedMesh(geo[k], m, T.length); T.forEach((i, j) => { const q = own[i]; q.o = o; q.j = j; q.s = k === 'bike' ? .8 : 1; o.setMatrixAt(j, M.compose(P.set(q.x, .06, q.z), Q.setFromAxisAngle(UP, q.yaw), S.setScalar(k === 'bike' ? .8 : 1))); o.setColorAt(j, q.c); }); o.receiveShadow = true; o.computeBoundingSphere(); o.userData.far = k === 'bike' ? this.far * .5 : this.far; this.root.add(o); } }
    this.grid = cells(L, 40, q => [q.x, q.z]);
  }
  /** Takes the cars in L off the street, or puts them back. */
  away(L, gone) { for (const q of L) { q.gone = gone; q.o.setMatrixAt(q.j, M.compose(P.set(q.x, .06, q.z), Q.setFromAxisAngle(UP, q.yaw), S.setScalar(gone ? 0 : q.s))); q.o.instanceMatrix.needsUpdate = true; } this.u.value.x = 1e9; }
  tick(x, z) {
    if (Math.hypot(x - this.u.value.x, z - this.u.value.y) > 8) { this.u.value.set(x, z, this.R); const keep = new Set(); this.grid.around(x, z, this.R, i => { const q = this.list[i]; if (Math.hypot(q.x - x, q.z - z) >= this.R || q.gone) return; keep.add(i); if (!this.on.has(i)) { const c = this.fleet.add(q.k, q.c); Object.assign(c, { x: q.x, y: .02, z: q.z, yaw: q.yaw, light: 0, still: true }); this.on.set(i, c); } }); for (const [i, c] of this.on) if (!keep.has(i)) { this.fleet.remove(c); this.on.delete(i); } }
    for (const o of this.root.children) o.visible = Math.hypot(o.boundingSphere.center.x - x, o.boundingSphere.center.z - z) - o.boundingSphere.radius < o.userData.far;
  }
}

/** A point on a road at distance s, seen by someone travelling in direction dir, `off` metres to the left. */
export const along = (r, dir, s, off, o = {}) => { const n = r.d.length; let a = 0, b = n - 1; while (b - a > 1) { const k = a + b >> 1; r.d[k] > s ? b = k : a = k; } const p = r.p[a], q = r.p[b], f = lim((s - r.d[a]) / Math.max(r.d[b] - r.d[a], 1e-6), 0, 1), h = Math.atan2(q[1] - p[1], q[0] - p[0]) + (dir > 0 ? 0 : Math.PI); o.x = p[0] + (q[0] - p[0]) * f - Math.sin(h) * off; o.z = -(p[1] + (q[1] - p[1]) * f + Math.cos(h) * off); o.y = p[2] + (q[2] - p[2]) * f; o.yaw = h + Math.PI / 2; return o; };
const PACE = [4, 6, 8, 10.5, 12, 13.5, 19];

export class Traffic {
  constructor(world, fleet, n, small) { this.w = world; this.fleet = fleet; world.graph(); this.cars = []; this.far = small ? 190 : 300; this.riders = []; this.n = n; this.sizes = { sedan: 1, pickup: 1, van: 1, songthaew: 1 }; this.t = {}; this.fresh = true; this.slow = 1; }
  lane(c) { const r = c.r, w = r.w, bike = !!SPEC[c.kind].two, n = r.one ? Math.floor((w - 1) / 3.2) : 1, lw = (w - .7) / Math.max(n, 1); return r.one ? (Math.min(Math.floor(c.lane * n), n - 1) + .5) * lw - w / 2 + .35 + (bike ? .8 : 0) : bike ? w * .36 : w > 9.5 ? (r.ramp ? 3.45 : c.lane < .5 ? 1.75 : 4) : w * .24; }        // Thailand drives on the left
  next(c) { const n = c.dir > 0 ? c.r.b : c.r.a, h = along(c.r, c.dir, c.dir > 0 ? c.r.L : 0, 0, {}).yaw; let best = null, bs = -9; for (const [, r, d] of n.e) { if (r === c.r || r.c < 1) continue; const a = along(r, d, d > 0 ? .5 : r.L - .5, 0, {}).yaw, k = Math.cos(near(h, a)) * 1.2 + r.c * .22 + Math.random() * 1.7; if (k > bs) { bs = k; best = [r, d]; } } if (best) { [c.r, c.dir] = best; c.s = c.dir > 0 ? 0 : c.r.L; return true; } if (!c.r.one) { c.dir = -c.dir; return true; } return false; }
  spawn(c, x, z, view) { for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283, d = this.fresh ? 24 + Math.random() * this.far * .8 : this.far * (.55 + Math.random() * .4), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (!this.fresh && view && d < 170 && Math.cos(near(Math.atan2(px - x, pz - z), view)) > .5) continue; const f = this.w.find(px, pz, Math.random() < .8 ? 3 : 2, 60); if (!f || f.s.r.L < 25) continue; c.r = f.s.r; c.dir = c.r.one || (Math.random() < .5 ? 1 : -1); c.s = c.r.d[f.s.i - 1] + f.t * f.s.l; const o = along(c.r, c.dir, c.s, this.lane(c)); if (Math.hypot(o.x - x, o.z - z) < 20 || this.cars.some(q => q !== c && q.car.show && Math.hypot(q.car.x - o.x, q.car.z - o.z) < 9)) continue; Object.assign(c.car, o, { show: true, pitch: 0, roll: 0 }); c.v = c.max * .6; c.stop = c.ghost = 0; return true; } c.car.show = false; return false; }
  add(kind, person) { const c = { kind, lane: Math.random(), max: .82 + Math.random() * .36, v: 0, stop: 0, ghost: 0, person, half: SPEC[kind].r[1] }; c.car = this.fleet.add(kind, kind === 'rider' ? COLORS[6] : kind === 'bike' ? COLORS[3 + Math.floor(Math.random() * 7)] : kind === 'songthaew' ? COLORS[[5, 4, 6][Math.floor(Math.random() * 3)]] : PAINTS[Math.floor(Math.random() * PAINTS.length)]); c.car.show = false; this.cars.push(c); return c; }
  /** others: things to stop for, {x, z, r}. */
  tick(dt, x, z, view, others) {
    const t = this.t; let made = 0; this.k = (this.k || 0) + 1; if (this.off) { for (const c of this.cars) c.car.show = false; return; } for (const c of this.cars) {
      const k = c.car; if (!c.keep && (!k.show || Math.hypot(k.x - x, k.z - z) > this.far)) { if (made < 2 || this.fresh) { made++; this.spawn(c, x, z, view); } continue; }
      const look = c.half + 2.5 + c.v * .45; let n = 0, tx, tz; do { along(c.r, c.dir, c.s, this.lane(c), t); tx = t.x - k.x; tz = t.z - k.z; if (Math.hypot(tx, tz) >= look) break; c.s += c.dir * .8; if (c.s < 0 || c.s > c.r.L) if (!this.next(c)) { k.show = false; break; } } while (n++ < 14);
      const turn = near(k.yaw, Math.atan2(tx, tz)), fx = Math.sin(k.yaw), fz = Math.cos(k.yaw); let want = PACE[c.r.c] * c.max * (1 - .72 * Math.min(1, Math.abs(turn) * 1.1));
      if ((this.k + c.lane * 99 | 0) % 3 === 0 || !c.gap) { let gap = 60, who = null; const see = (o, r, oy) => { const dx = o.x - k.x, dz = o.z - k.z, a = dx * fx + dz * fz, b = Math.abs(dx * fz - dz * fx); if (a > 0 && a - c.half - r < gap && b < 1.35 + (r < 1 ? .5 : .55) + a * .012 && !(oy !== undefined && Math.cos(near(k.yaw, oy)) < -.35 && b > 1.1)) { gap = a - c.half - r; who = o; } }; if (c.ghost <= 0) for (const q of this.cars) if (q !== c && q.car.show) see(q.car, q.half, q.car.yaw); for (const o of others) see(o, o.r, o.yaw); c.gap = gap; c.who = who; }
      want *= this.slow; if (c.gap < 40) want = Math.min(want, Math.max(0, (c.gap - 1.6) * .75)); const was = c.v; c.v += lim(want - c.v, -9 * dt, 3.2 * dt); if (c.gap < .8) c.v = 0; c.ghost -= dt; c.stop = c.v < .4 ? c.stop + dt : 0; if (c.stop > 4 && !others.includes(c.who)) { c.ghost = 3; c.stop = 0; } if (c.stop > 25 && Math.hypot(k.x - x, k.z - z) > 60) k.show = false;
      const dy = lim(turn, -(.25 + c.v * .32) * dt, (.25 + c.v * .32) * dt); k.yaw += dy; k.x += Math.sin(k.yaw) * c.v * dt; k.z += Math.cos(k.yaw) * c.v * dt; k.steer += (lim(turn * 1.2, -.5, .5) - k.steer) * Math.min(1, dt * 6); const y = t.y > .05 ? t.y + .06 : .02, oy = k.y; k.y += (y - k.y) * Math.min(1, dt * 4); k.pitch += (-Math.atan2(k.y - oy, Math.max(c.v * dt, .02)) * (c.v > 1 ? 1 : 0) - k.pitch) * Math.min(1, dt * 5); k.spin += c.v * dt; k.light = c.v < was - .02 || c.v < .3 ? 2 : 1; if (SPEC[c.kind].two) k.roll = -lim(dy / Math.max(dt, .001) * c.v * .06, -.4, .4);
    } this.fresh = false;
  }
}

export class Beams { constructor(n) { const m = beamMat(); this.root = new THREE.Group(); this.sets = [false, true].map(b => { const o = new THREE.InstancedMesh(beam(b), m, n); o.frustumCulled = false; o.renderOrder = 4; o.count = 0; this.root.add(o); return o; }); }
  tick(fleet, x, z) { const on = U.night.value > .15; this.root.visible = on; if (!on) return; for (const o of this.sets) o.count = 0; for (const k in fleet.sets) for (const c of fleet.sets[k].cars) if (c.show && c.light > 0 && Math.hypot(c.x - x, c.z - z) < 420) { const o = this.sets[SPEC[k].two || k === 'tuktuk' ? 1 : 0]; if (o.count < o.instanceMatrix.count) o.setMatrixAt(o.count++, fleet.matrix(c, M)); } for (const o of this.sets) o.instanceMatrix.needsUpdate = true; } }

/** Put a person on the saddle (or the passenger seat) with hands and feet where they belong. */
export function ride(p, car, fleet, guest, dt = 0, rate = 1) {
  const s = SPEC[car.kind], q = guest ? s.rider : s.seat; if (!q) { p.root.visible = false; return; } p.root.visible = true; p.play('sit', .12); const c = p.kit.moves.clips.sit; p.seat = q[1] - c.R[1] / 5000 * p.k; fleet.matrix(car, M); M.decompose(P, Q, S); p.root.quaternion.copy(Q); p.root.position.set(q[0], 0, q[2]).applyMatrix4(M); if (dt) p.tick(dt, rate);          // the sitting pose first, then hands and feet on top of it
  const [hx, hy, hz] = s.hands, [fx, fy, fz] = s.feet, tw = guest ? 0 : car.steer * .22; for (const [n, e] of [['L', 1], ['R', -1]]) { if (!guest) { p.reach(`B_${n}_UpperArm`, `B_${n}_Forearm`, `B_${n}_Hand`, e * hx - q[0], hy, hz - q[2] - e * tw, [e * .8, -.6, -.3]); if (p.level < 2) p.grip(n, ...s.bar); } else if (s.two) p.reach(`B_${n}_UpperArm`, `B_${n}_Forearm`, `B_${n}_Hand`, e * .17, q[1] + .24, .28, [e * .9, -.5, -.3]); p.reach(`B_${n}_Thigh`, `B_${n}_Calf`, `B_${n}_Foot`, e * (fx + (guest ? .06 : 0)) - q[0], fy + .06, (guest ? q[2] + .28 : fz) - q[2], [e * .5, .5, 1]); }
}

const TINT = ['#ffffff', '#ffffff', '#ffd9d0', '#d5e6ff', '#fff0c2', '#d9f2dc', '#ead9f5', '#c8c8c8'];
export class Crowd {
  constructor(world, scene, spots, { n, looks, small }) { Object.assign(this, { w: world, scene, spots, max: n, looks, small, L: [], far: small ? 62 : 105, busy: false, t: {} }); }
  /** People arrive one by one, so the first picture does not wait for them. */
  async fill() { for (let i = 0; i < this.max; i++) { const p = await Person.make(this.looks[(i + 1 + Math.max(0, this.looks.indexOf(this.mine?.()))) % this.looks.length], TINT[Math.floor(Math.random() * TINT.length)]).catch(() => null); if (!p) continue; p.root.visible = false; this.scene.add(p.root); this.L.push({ p, id: p.kit.id, x: 1e9, z: 0, y: 0, yaw: 0, flee: 0, wait: Math.random() }); await new Promise(r => setTimeout(r, 30)); } }
  near(kind, x, z, d) { return this.spots.some(s => (s[1] === kind) && (Math.hypot(s[2] - x, -s[3] - z) < d || Math.hypot(s[4] - x, -s[5] - z) < d)); }
  spawn(o, x, z, view) {
    if (o.id === this.mine?.() && this.L.length > 4 && Math.random() < .9) return false;                  // hardly anyone looks just like the player
    if (o.id === 'f5' && !this.near('hospital', x, z, 260) && Math.random() < .93 || (o.id === 'f1' || o.id === 'm5') && !this.near('college', x, z, 520) && Math.random() < .75) return false; const a = Math.random() * 6.283, d = this.far * (this.first ? .12 + Math.random() * .8 : .5 + Math.random() * .42), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (!this.first && Math.cos(near(Math.atan2(px - x, pz - z), view)) > .62 && d < this.far * .75) return false; const R = Math.hypot(px, pz); o.p.seat = 0; o.stuck = 0; o.flee = 0; o.spot = null;
    if (R < 118) { const top = R < 92, r = top ? 85.2 + Math.random() * 2.6 : 107 + Math.random() * 6; o.mode = Math.random() < .7 ? 'ring' : 'stand'; o.r = r; o.a = Math.atan2(px, pz); o.x = Math.sin(o.a) * r; o.z = Math.cos(o.a) * r; o.y = top ? 5.02 : 0; o.yaw = o.mode === 'stand' ? o.a + Math.PI : o.a - Math.PI / 2; }
    else if (this.gate(o, x, z)) o.mode = 'line';
    else { const f = this.w.find(px, pz, 1, 40); if (!f || f.s.r.up) return false; o.r = f.s.r; o.dir = Math.random() < .5 ? 1 : -1; o.s = o.r.d[f.s.i - 1] + f.t * f.s.l; const wide = o.r.c > 2 && o.r.c < 6; o.off = o.r.w / 2 + (wide ? 1.3 : .5) + Math.random() * .5; along(o.r, o.dir, o.s, o.off, this.t); if (this.w.inside(this.t.x, this.t.z) || this.w.water(this.t.x, this.t.z)) return false; o.x = this.t.x; o.z = this.t.z; o.y = this.w.floor(o.x, o.z, 0); o.yaw = this.t.yaw; o.mode = Math.random() < .68 ? 'path' : 'stand'; if (o.mode === 'stand') o.yaw += -Math.PI / 2 + (Math.random() - .5) * 1.6; }
    if (this.L.some(q => q !== o && q.p.root.visible && Math.hypot(q.x - o.x, q.z - o.z) < (q.id === o.id ? 16 : 1.1))) return false; o.pose = o.mode === 'stand' ? ['idle', 'phone', 'text', 'talk', 'idle'][Math.floor(Math.random() * 5)] : Math.random() < .25 ? 'stroll' : 'walk'; o.p.play(o.pose, .01); o.p.root.visible = true; return true;
  }
  /** Near a school, some people walk in and out through its gate. */
  gate(o, x, z) {
    const g = this.gates?.find(g => Math.hypot(g[0] - x, -g[1] - z) < 85); if (!g || Math.random() > .5 || this.L.filter(q => q.mode === 'line' && q.p.root.visible).length > (this.small ? 4 : 9)) return false;
    const a = g[2] * Math.PI / 180, ux = Math.cos(a), uz = -Math.sin(a), side = (Math.random() - .5) * 3.2, at = d => [g[0] + ux * d - uz * side, -g[1] + uz * d + ux * side], A = at(1.5 + Math.random() * 1.5), B = at(-9 - Math.random() * 16), t = Math.random();
    if (this.w.inside(...A) || this.w.inside(...B)) return false; o.line = Math.random() < .5 ? [A, B] : [B, A]; o.x = A[0] + (B[0] - A[0]) * t; o.z = A[1] + (B[1] - A[1]) * t; if (this.w.inside(o.x, o.z) || Math.hypot(o.x - x, o.z - z) < 3) return false; o.y = this.w.floor(o.x, o.z, 0); o.yaw = Math.atan2(o.line[1][0] - o.x, o.line[1][1] - o.z); return true;
  }
  /** cars: moving vehicles to jump away from, {x, z, yaw, v}. me: the player on foot. */
  tick(dt, x, z, view, cars, me) {
    let made = 0; this.k = (this.k || 0) + 1; this.L.forEach((o, i) => {
      const p = o.p, d = Math.hypot(o.x - x, o.z - z); if (o.held) return; if (!p.root.visible || d > this.far + 8) { p.root.visible = false; o.wait -= dt; if (o.wait < 0 && made < 2) { made++; if (!this.spawn(o, x, z, view)) o.wait = .1; } return; }
      for (const c of cars) if (Math.abs(c.v) > 2.5) { const dx = o.x - c.x, dz = o.z - c.z, s = Math.sign(c.v), fx = Math.sin(c.yaw) * s, fz = Math.cos(c.yaw) * s, a = dx * fx + dz * fz, b = dx * fz - dz * fx; if (a > -1 && a < Math.abs(c.v) * 1.25 + 3.5 && Math.abs(b) < 2.1) { o.flee = .9; const e = b >= 0 ? 1 : -1; o.fyaw = Math.atan2(fz * e + fx * .35, -fx * e + fz * .35); } }
      let v = 0, yaw = o.yaw, name = o.pose; if (o.flee > 0) { o.flee -= dt; yaw = o.fyaw; name = 'run'; v = p.speed('run') * 1.15; } else if (o.mode === 'ring') { o.a = Math.atan2(o.x, o.z); const a = o.a - .035; yaw = Math.atan2(Math.sin(a) * o.r - o.x, Math.cos(a) * o.r - o.z); v = p.speed(name); } else if (o.mode === 'path') { const t = this.t; let n = 0; do { along(o.r, o.dir, o.s, o.off, t); if (Math.hypot(t.x - o.x, t.z - o.z) > 1.4) break; o.s += o.dir * .4; if (o.s < 0 || o.s > o.r.L) { const q = o.dir > 0 ? o.r.b : o.r.a, L = q.any.filter(r => r !== o.r && r.c > 0 && !r.up); if (L.length) { const r = L[Math.floor(Math.random() * L.length)]; o.dir = r.a === q ? 1 : -1; o.r = r; o.s = o.dir > 0 ? 0 : r.L; o.off = r.w / 2 + .9; } else o.dir = -o.dir; } } while (n++ < 8); yaw = Math.atan2(t.x - o.x, t.z - o.z); v = p.speed(name); }
      else if (o.mode === 'line') { const e = o.line[1]; if (Math.hypot(e[0] - o.x, e[1] - o.z) < .7) o.line.reverse(); yaw = Math.atan2(o.line[1][0] - o.x, o.line[1][1] - o.z); v = p.speed(name); }
      if (me && o.flee <= 0) { const dx = me.x - o.x, dz = me.z - o.z, e = Math.hypot(dx, dz); if (e < 2.6 && Math.abs(me.y - o.y) < 1.5) { if (e < .62) { o.x -= dx / (e || 1) * (.62 - e); o.z -= dz / (e || 1) * (.62 - e); } if (me.wave || e < 1.05 && v) { v = 0; yaw = Math.atan2(dx, dz); name = me.wave ? 'wave' : 'idle'; } } }
      o.yaw += lim(near(o.yaw, yaw), -5 * dt, 5 * dt); if (v) { const ox = o.x, oz = o.z; o.x += Math.sin(o.yaw) * v * dt; o.z += Math.cos(o.yaw) * v * dt; if ((this.k + i) % 3 === 0 || o.flee > 0) { const h = this.w.push(o.x, o.z, .28, o.y + .1); o.x = h[0]; o.z = h[1]; o.stuck = h[2] ? o.stuck + dt * 3 : Math.max(0, o.stuck - dt * 3); if (this.w.blocked(o.x, o.z, o.y)) { o.x = ox; o.z = oz; o.stuck += dt * 6; } if (o.stuck > 2.5) { p.root.visible = false; o.wait = 0; } } }
      p.play(name); p.root.position.set(o.x, o.y, o.z); p.root.rotation.set(0, o.yaw, 0); p.lod(d < (this.small ? 7 : 13) ? 0 : d < (this.small ? 20 : 38) ? 1 : 2); const every = d < 25 ? 1 : d < 55 ? 2 : 3; if ((this.k + i) % every === 0) p.tick(dt * every, 1);
    }); this.first = false;
  }
}
export { lim, near, FOLK };
