// City life that only has to look right: the elevated train, kites, gulls, the tidal barrier's gates,
// stunt ramps, the Wardens' helicopter, burst hydrants, dead street lamps and fireworks.
import * as T from '../lib/three.module.min.js';
import * as P from './plan.js';
import { U, M, SKY } from './gfx.js';
import { Geo } from './geo.js';
import { G } from './state.js';
import { paint, FIXED } from './paint.js';
import { PI, TAU, clamp, lerp, sat, smooth, damp, hash2 } from './util.js';

const { toWorld } = P, R = (a, b) => a + Math.random() * (b - a);
const KITE = [0xe8563a, 0xf2ae2e, 0x1f8a80, 0xf6ecd6, 0x3a7fa0, 0xd9782f];
const TRAIN = [paint(0xf2ae2e), paint(0xf6ecd6)], NC = 3, CL = 16.7;

export class Extras {
  constructor(scene, world, fleet) {
    this.scene = scene; this.w = world; this.fleet = fleet; this.dark = []; this.party = 0; this.pt = 0;
    this.ramps(); this.barrier(); this.kites(); this.gulls(); this.search();
    this.tr = { v: -142, dir: 1, sp: 0, wait: 6, next: 1, x: 0, y: 0, z: 0 };
  }

  /* ---------- wooden stunt ramps ---------- */
  ramps() {
    const g = new Geo(), wood = [0xc08a4e, 0xb27c42, 0xcb9658], dark = 0x6d4a2c;
    for (const r of P.RAMPS) {
      const n = 9, eps = .03, along = [[0, 1], [1, 0], [0, -1], [-1, 0]][r.dir], side = [along[1], -along[0]];
      const at = (t, w) => { const a = (t - .5) * (r.l - eps * 2), b = w * (r.w / 2 - eps), [x, z] = toWorld(r.u + along[0] * a + side[0] * b, r.v + along[1] * a + side[1] * b); return [x, P.ground(x, z).h, z]; };
      const base = q => { const [u, v] = P.toLogic(q[0], q[2]), t = ((u - r.u) * along[0] + (v - r.v) * along[1]) / r.l + .5; return [q[0], q[1] - .02 - t * r.h - .1, q[2]]; };
      for (let k = 0; k < n; k++) {
        const a = k / n, b = (k + 1) / n, A = at(a, -1), B = at(a, 1), C = at(b, 1), D = at(b, -1), stripe = k === n - 1 ? 0xf2ae2e : wood[k % 3];
        g.quad(A, D, C, B, stripe); g.quad(B, C, D, A, stripe);   // both windings, so it shows from either side
        for (const s of [-1, 1]) { const p = at(a, s), q = at(b, s), pb = base(p), qb = base(q); g.quad(pb, qb, q, p, dark); g.quad(p, q, qb, pb, dark); }
        g.bar(at(b, -1), at(b, 1), .05, dark, 0, 4);
      }
      const e0 = at(1, -1), e1 = at(1, 1), m0 = base(e0), m1 = base(e1), mid = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)); g.quad(m0, m1, e1, e0, 0x8a5f36); g.quad(e0, e1, m1, m0, 0x8a5f36);
      for (let k = 0; k < 5; k++) { const a = mid(m0, m1, k / 5 + .02), b = mid(m0, m1, (k + 1) / 5 - .02), c = mid(e0, e1, (k + 1) / 5 - .02), d = mid(e0, e1, k / 5 + .02), f = (p, q) => mid(p, q, .72); if (k % 2) { g.quad(f(a, d), f(b, c), c, d, 0xf2ae2e, .25); g.quad(d, c, f(b, c), f(a, d), 0xf2ae2e, .25); } }
    }
    const m = new T.Mesh(g.geometry(), M.detail); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.scene.add(m);
  }

  /* ---------- the tidal barrier ---------- */
  barrier() {
    const g = new Geo(), W = 10.3; g.box(0, 2.2, 0, W, 2.2, .35, 0, 0xe0a02c, .06, true); for (let k = -4; k <= 4; k++) g.box(k * 2.4, 2.2, .5, .12, 2.1, .22, 0, 0x9c6a1c); for (const y of [.5, 2.2, 3.9]) g.box(0, y, .52, W, .1, .2, 0, 0xb87f20);
    for (let k = -5; k <= 5; k++) g.box(k * 1.9, 4.05, -.37, .5, .28, .03, 0, k % 2 ? 0x22302f : 0xf6ecd6, .1); g.box(0, 4.5, 0, W, .12, .5, 0, 0x4a5a5a);
    this.gm = new T.InstancedMesh(g.geometry(), M.detail, 4); this.gm.instanceColor = new T.InstancedBufferAttribute(new Float32Array(12).fill(1), 3); this.gm.castShadow = this.gm.receiveShadow = true; this.gm.frustumCulled = false; this.scene.add(this.gm); this.gy = 1; this.setGates();
  }
  /** gy: 1 raised, 0 down in the water. */
  setGates() { (this.w.gates || []).forEach((q, k) => { _q.setFromAxisAngle(_up, q.th); this.gm.setMatrixAt(k, _m.compose(_p.set(q.x, lerp(-3.6, 5.4, this.gy), q.z), _q, _s.set(1, 1, 1))); }); this.gm.instanceMatrix.needsUpdate = true; }

  /* ---------- kites over the hill and the beach ---------- */
  kites() {
    const K = this.w.kites, n = K.length; if (!n) return; const g = new Geo(), top = [0, 1.05, 0], bot = [0, -1.35, 0], l = [.85, .25, 0], r = [-.85, .25, 0], c = [0, .25, .12];
    const both = (a, b, d, col, e = .12) => { g.quad(a, b, d, d, col, e); g.quad(b, a, d, d, col, e); }; both(l, top, c, 0xffffff); both(top, r, c, 0xc9c2b2); both(r, bot, c, 0xffffff); both(bot, l, c, 0xc9c2b2); g.bar([0, 1.05, .02], [0, -1.35, .02], .018, 0x3a3029); g.bar([-.85, .25, .02], [.85, .25, .02], .018, 0x3a3029);
    this.km = new T.InstancedMesh(g.geometry(), M.detail, n); const t = new Geo(); t.quad([-.13, .11, 0], [.13, -.11, 0], [.13, .11, 0], [-.13, -.11, 0], 0xf6ecd6, .15); t.quad([.13, .11, 0], [-.13, -.11, 0], [-.13, .11, 0], [.13, -.11, 0], 0xf6ecd6, .15); this.kt = new T.InstancedMesh(t.geometry(), M.detail, n * 6);
    for (const m of [this.km, this.kt]) { m.frustumCulled = false; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3); this.scene.add(m); }
    K.forEach((k, i) => { _c.setHex(KITE[k.c % KITE.length]); this.km.setColorAt(i, _c); for (let j = 0; j < 6; j++) this.kt.setColorAt(i * 6 + j, _c.setHex(KITE[(k.c + 1 + j % 2) % KITE.length])); k.gx = k.x - 14; k.gz = k.z - 6; k.gy = P.ground(k.gx, k.gz).h + 1.2; });
    this.kl = new Float32Array(n * 6 * 3); const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(this.kl, 3).setUsage(T.DynamicDrawUsage)); this.kls = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xf6ecd6, transparent: true, opacity: .35, fog: false })); this.kls.frustumCulled = false; this.scene.add(this.kls);
  }
  flyKites(t, cx, cz) {
    const K = this.w.kites; if (!this.km) return; const c0 = K[0], near = Math.hypot(c0.x - cx, c0.z - cz) < 760; this.km.visible = this.kt.visible = this.kls.visible = near; if (!near) return;
    K.forEach((k, i) => { const a = t * .5 + k.p, x = k.x + Math.sin(a) * 4 + Math.sin(a * 2.3) * 1.4, y = k.y + Math.sin(a * 1.4 + 1) * 2.4, z = k.z + Math.cos(a * .8) * 3; _e.set(-.7, .9 + Math.sin(a * 1.7) * .4, Math.sin(a * 2.1) * .35, 'YXZ'); this.km.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(1.25, 1.25, 1.25)));
      for (let j = 0; j < 6; j++) { const d = (j + 1) * .62; this.kt.setMatrixAt(i * 6 + j, _m.compose(_p.set(x + d * .55 + Math.sin(t * 3 - j * .8 + k.p) * .16 * j * .5, y - 1.5 - d * .72, z + d * .2 + Math.cos(t * 2.6 - j * .7) * .1 * j * .5), _q.setFromEuler(_e.set(0, t + j, .6)), _s.set(1, 1, 1))); }
      const o = i * 18; for (let j = 0; j < 3; j++) for (let e = 0; e < 2; e++) { const f = (j + e) / 3, q = o + (j * 2 + e) * 3; this.kl[q] = lerp(k.gx, x, f); this.kl[q + 1] = lerp(k.gy, y - .3, f) - Math.sin(f * PI) * 2.2; this.kl[q + 2] = lerp(k.gz, z, f); } });
    this.km.instanceMatrix.needsUpdate = this.kt.instanceMatrix.needsUpdate = this.kls.geometry.attributes.position.needsUpdate = true;
  }

  /* ---------- gulls ---------- */
  gulls() {
    const b = new Geo(), w = new Geo(), n = this.ng = 18; b.quad([-.09, 0, .1], [.09, 0, .1], [.05, .03, -.42], [-.05, .03, -.42], 0xf3f0e6, .1); b.quad([.09, 0, .1], [-.09, 0, .1], [-.05, .03, -.42], [.05, .03, -.42], 0xd8d8d0, .1); b.quad([-.09, 0, .1], [0, .02, .34], [.09, 0, .1], [0, .09, .06], 0xffffff, .1); b.quad([0, 0, .34], [-.02, .01, .3], [0, .03, .3], [.02, .01, .3], 0xf2ae2e, .2);
    const wing = (A, B, C, D, c) => { w.quad(A, B, C, D, c, .1); w.quad(D, C, B, A, 0xe6e6de, .1); }; wing([.03, .02, .14], [.42, .05, .12], [.42, .05, -.1], [.03, .02, -.12], 0xc3cccb); wing([.42, .05, .12], [.86, .02, -.06], [.8, .02, -.14], [.42, .05, -.1], 0x5a6668);
    this.gb = new T.InstancedMesh(b.geometry(), M.detail, n); this.gw = new T.InstancedMesh(w.geometry(), M.detail, n * 2); for (const m of [this.gb, this.gw]) { m.frustumCulled = false; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3); this.scene.add(m); }
    this.gs = []; for (let k = 0; k < n; k++) { const v = -390 + (k * 137) % 780, s = k % 3; this.gs.push({ v, r: 12 + (k * 7) % 22, h: 9 + (k * 5) % 17, w: (.16 + (k % 5) * .025) * (k % 2 ? 1 : -1), p: k * 2.1, s }); }
  }
  flyGulls(t, cx, cz) {
    const night = U.uNight.value > .75 || U.uRain.value > .5; this.gb.visible = this.gw.visible = !night; if (night) return; let n = 0;
    for (const g of this.gs) { const [x0, z0] = toWorld(P.riverC(g.v) + Math.sin(g.p) * 20, g.v); if (Math.hypot(x0 - cx, z0 - cz) > 260) continue; const a = t * g.w * 1.4 + g.p, sg = Math.sign(g.w), x = x0 + Math.sin(a) * g.r, z = z0 + Math.cos(a) * g.r, y = g.h + Math.sin(t * .4 + g.p) * 2.5 + G.env.level, yaw = a + sg * PI / 2, glide = smooth(-.2, .5, Math.sin(t * .35 + g.p * 3)), f = Math.sin(t * 9 + g.p) * .55 * (1 - glide) + .12;
      _q.setFromEuler(_e.set(0, yaw, -sg * .3, 'YXZ')); _m.compose(_p.set(x, y, z), _q, _s.set(1.5, 1.5, 1.5)); this.gb.setMatrixAt(n, _m); for (let k = 0; k < 2; k++) { _m2.makeRotationZ(f); if (k) _m2.premultiply(_flip); this.gw.setMatrixAt(n * 2 + k, _m2.premultiply(_m)); } n++; }
    this.gb.count = n; this.gw.count = n * 2; this.gb.instanceMatrix.needsUpdate = this.gw.instanceMatrix.needsUpdate = true;
  }

  /* ---------- helicopter searchlight ---------- */
  search() {
    const cg = new T.CylinderGeometry(.12, 1, 1, 28, 1, true); cg.translate(0, -.5, 0); const tail = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`, o = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide };
    this.cone = new T.Mesh(cg, new T.ShaderMaterial({ ...o, uniforms: { ...U }, vertexShader: 'varying float vY; varying vec3 vN,vW; void main(){ vY=-position.y; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; mat3 m=mat3(modelMatrix); vN=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])))); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `uniform float uNight; varying float vY; varying vec3 vN,vW; void main(){ float e=abs(dot(normalize(vN),normalize(cameraPosition-vW))); gl_FragColor=vec4(vec3(.8,.95,1.)*pow(e,1.9)*(1.-smoothstep(0.,1.,vY)*.93)*(.05+.24*uNight),1.);${tail}` })); this.cone.frustumCulled = false; this.cone.renderOrder = 7; this.cone.visible = false; this.scene.add(this.cone);
    const dg = new T.PlaneGeometry(1, 1); dg.rotateX(-PI / 2); this.disc = new T.Mesh(dg, new T.ShaderMaterial({ ...o, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { ...U }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float uNight; varying vec2 v; void main(){ float r=length(v); if(r>1.) discard; gl_FragColor=vec4(vec3(.78,.93,1.)*(smoothstep(1.,.72,r)*.5+smoothstep(.8,0.,r)*.35)*(.03+.2*uNight),1.);${tail}` })); this.disc.renderOrder = 4; this.disc.visible = false; this.scene.add(this.disc);
  }

  /* ---------- everything that moves ---------- */
  step(dt) {
    const w = this.w, e = G.env, t = this.tr;
    // the barrier only closes while there is high water to keep out
    const shut = G.gates || !e.tideTarget && e.tide > .12; const g0 = this.gy; this.gy = clamp(this.gy + (shut ? -dt / 9 : dt / 12), 0, 1); if (this.gy !== g0) this.setGates();
    // train: runs the length of the line and back, stopping at both stations
    const S = P.RAIL.stations, L = NC * CL / 2, end = t.dir > 0 ? P.RAIL.v1 - L - 4 : P.RAIL.v0 + L + 4, stops = t.dir > 0 ? S : [...S].reverse(), goal = t.next < stops.length ? stops[t.next] : end, d = (goal - t.v) * t.dir;
    if (t.wait > 0) t.wait -= dt; else { const top = Math.min(17, Math.sqrt(Math.max(0, d) * 2 * 1.5)); t.sp = t.sp < top ? Math.min(top, t.sp + 1.6 * dt) : top; t.v += t.dir * t.sp * dt; if (d < .12) { t.sp = 0; t.wait = goal === end ? 12 : 9; if (goal === end) { t.dir *= -1; t.next = 0; } else t.next++; } }
    const [tx, tz] = toWorld(P.RAIL.u, t.v); t.x = tx; t.z = tz; t.y = w.railY(t.v); G.train = t;
    // burst hydrants
    const h = G.geyser; if (h && G.fx) { const a = G.t - h.t; if (a > 24) G.geyser = null; else { const f = 1 - smooth(18, 24, a); this.ht = (this.ht || 0) - dt; if (this.ht < 0) { this.ht = .028; const u = R(-.5, .5), v = R(-.5, .5); G.fx.add(h.x + u * .2, h.y + .3, h.z + v * .2, u * 1.6 + .4, R(8, 10.5) * (.35 + .65 * f), v * 1.6, R(.9, 1.35), .16, .75, .8, .92, .92, .55 * f + .1, 3, 0, 12, .25, .02); if (Math.random() < .25) G.fx.add(h.x + R(-1, 1), h.y + R(1, 3), h.z + R(-1, 1), .5, .4, .2, 1.4, .6, 1.8, .8, .9, .9, .16 * f, 0, 0, 1, .5); if (Math.random() < .2) G.fx.ring(h.x + R(-1.6, 1.6), h.y, h.z + R(-1.6, 1.6), .1, .8, .4); } } }
    // street lamps and traffic lights go dark when they are knocked over
    if (w.halos && G.props) { const dim = (p, v) => { const A = (p.t === 'lamp' ? w.halos : w.sigs).geometry.attributes.aSz; for (let k = 0; k < (p.t === 'lamp' ? 1 : 3); k++) A.array[p.h0 + k] = v; A.needsUpdate = true; return A; }; for (const p of G.props.fly) if (p.f && p.h0 !== undefined && !p.dk) { p.dk = (p.t === 'lamp' ? w.halos : w.sigs).geometry.attributes.aSz.array[p.h0]; dim(p, 0); this.dark.push(p); } for (let k = this.dark.length - 1; k >= 0; k--) { const p = this.dark[k]; if (!p.f) { dim(p, p.dk); p.dk = 0; this.dark.splice(k, 1); } } }
    if (this.party > 0) this.fireworks(dt);
  }
  /** Fireworks over the river. */
  fireworks(dt) {
    this.party -= dt; this.pt -= dt; if (this.pt > 0 || !G.fx) return; this.pt = R(.35, 1); const b = G.player.pos(), [, v] = P.toLogic(b.x, b.z), [x, z] = toWorld(P.riverC(v) + R(-26, 26), clamp(v + R(-60, 60), -420, 360)), y = R(34, 58), c = [[3, 1.9, .5], [2.8, .7, .4], [.5, 2.4, 2.1], [2.8, 2.5, 1.9]][Math.floor(Math.random() * 4)], n = 34;
    for (let k = 0; k < n; k++) { const a = k / n * TAU, p = Math.acos(1 - 2 * ((k * .618) % 1)), s = R(11, 14); G.fx.streak(x, y, z, Math.sin(p) * Math.cos(a) * s, Math.cos(p) * s + 2, Math.sin(p) * Math.sin(a) * s, R(1, 1.7), c, .07, .35); } G.fx.add(x, y, z, 0, 0, 0, .35, 5, 12, c[0], c[1], c[2], .8, 1, 1, 0, 0, 0); G.snd?.at('pop', x, y, z);
  }
  /** Add the train and helicopter to this frame's vehicles. Call between fleet.begin and fleet.end. */
  draw(cx, cz) {
    const F = this.fleet, t = this.tr, night = U.uNight.value;
    for (let k = 0; k < NC; k++) { const v = t.v + (k - 1) * CL, a = toWorld(P.RAIL.u, v - 5.6), b = toWorld(P.RAIL.u, v + 5.6), ya = this.w.railY(v - 5.6), yb = this.w.railY(v + 5.6), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (Math.hypot(x - cx, z - cz) > 620) continue; const back = t.dir < 0 ? PI : 0; F.body('carriage', x, (ya + yb) / 2 + .24, z, Math.atan2(b[0] - a[0], b[1] - a[1]) + back, -Math.atan2(yb - ya, 11.2) * (back ? -1 : 1), 0, TRAIN[0], TRAIN[1], 1); if (night > .2 && (k === (t.dir > 0 ? NC - 1 : 0))) { const y = Math.atan2(b[0] - a[0], b[1] - a[1]) + back, fx = Math.sin(y), fz = Math.cos(y); for (const s of [-.85, .85]) F.glow(x + fx * 8.2 + fz * s, (ya + yb) / 2 + 1, z + fz * 8.2 - fx * s, .9 * night, .8 * night, .6 * night, 2); } }
    const h = G.police?.copter; this.cone.visible = this.disc.visible = !!h?.on; if (!h) return; F.body('copter', h.x, h.y - 1.6, h.z, h.yaw, h.pitch, h.roll, FIXED.warden[0], FIXED.warden[1], 1, .4); const o = 3.25; F.body('rotor', h.x + Math.sin(h.yaw) * h.pitch * o - Math.cos(h.yaw) * h.roll * o, h.y - 1.6 + o, h.z + Math.cos(h.yaw) * h.pitch * o + Math.sin(h.yaw) * h.roll * o, G.t * 24, 0, 0, FIXED.warden[0], FIXED.warden[1], 1);
    F.glow(h.x, h.y - 1.1, h.z, (G.t * 1.6 % 1 < .5 ? 1.4 : .1), .15, .1, 4);
    if (h.on) { const gy = Math.max(P.ground(h.sx, h.sz).h, G.env.level) + .1, y0 = h.y - 1, dx = h.sx - h.x - Math.sin(h.yaw) * 1.6, dz = h.sz - h.z - Math.cos(h.yaw) * 1.6, dy = gy - y0, L = Math.hypot(dx, dy, dz), r = 5.4; this.cone.position.set(h.x + Math.sin(h.yaw) * 1.6, y0, h.z + Math.cos(h.yaw) * 1.6); this.cone.quaternion.setFromUnitVectors(_down, _p.set(dx / L, dy / L, dz / L)); this.cone.scale.set(r, L, r); this.disc.position.set(h.sx, gy + .06, h.sz); this.disc.scale.set(r * 2.1, 1, r * 2.1); }
  }
  /** Things that follow the clock rather than the simulation. */
  sky(t, cx, cz) { this.flyKites(t, cx, cz); this.flyGulls(t, cx, cz); }
}
const _m = new T.Matrix4(), _m2 = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), _e = new T.Euler(), _c = new T.Color(), _up = new T.Vector3(0, 1, 0), _down = new T.Vector3(0, -1, 0), _flip = new T.Matrix4().makeScale(-1, 1, 1);
