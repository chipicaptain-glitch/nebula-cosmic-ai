// Short-lived effects: smoke, fire, splashes, wakes, tyre marks, sparks and tracers.
import * as T from '../lib/three.module.min.js';
import * as P from './plan.js';
import { U, M, SKY } from './gfx.js';
import { G } from './state.js';
import { PI, TAU, clamp, lerp, smooth, sat } from './util.js';

const N = 1000, NS = 160, NK = 900;   // particles, streaks, tyre mark segments
const PUFF = 0, GLOW = 1, RING = 2, DROP = 3, R = (a, b) => a + Math.random() * (b - a);
const inst = (n, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(T.DynamicDrawUsage); return a; };

export class FX {
  constructor(scene) {
    this.p = []; this.free = []; for (let k = 0; k < N; k++) this.free.push({}); this.st = []; this.k = 0; this.last = new Map(); this.smokeT = 0;
    // soft sprites, some facing the camera and some lying flat on the ground or water
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', this.iP = inst(N, 4)); g.setAttribute('iC', this.iC = inst(N, 4)); g.setAttribute('iR', this.iR = inst(N, 3)); g.instanceCount = 0; this.g = g;
    const blend = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor }, tail = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`;
    this.m = new T.Mesh(g, new T.ShaderMaterial({ ...blend, uniforms: { ...U, tP: { value: M.parts } }, vertexShader: `attribute vec4 iP,iC; attribute vec3 iR; varying vec2 vQ; varying vec4 vC; varying float vA; varying vec3 vWP; void main(){ float c=cos(iR.x),s=sin(iR.x); vec2 q=mat2(c,s,-s,c)*position.xy*iP.w; vec2 t=mod(iR.y,4.)<.5?vec2(0.,.5):mod(iR.y,4.)<1.5?vec2(.5,.5):mod(iR.y,4.)<2.5?vec2(0.):vec2(.5,0.); vQ=t+(position.xy*.49+.5)*.5; vC=iC; vA=iR.z; vec4 v; if(iR.y>3.5){ vWP=iP.xyz+vec3(q.x,0.,q.y); v=viewMatrix*vec4(vWP,1.); v.xyz*=.997; } else { v=viewMatrix*vec4(iP.xyz,1.); v.xy+=q*min(1.,-v.z*.16/max(iP.w,.01)); vWP=iP.xyz; } vC.a*=smoothstep(.7,4.2,-v.z); gl_Position=projectionMatrix*v; }`, fragmentShader: `uniform sampler2D tP; varying vec2 vQ; varying vec4 vC; varying float vA; varying vec3 vWP; ${SKY} void main(){ float a=texture2D(tP,vQ).a*vC.a; if(a<.004) discard; vec3 l=mix(min(uAmb*1.05+uSunCol*.42+vec3(.05,.045,.035)*uNight,vec3(.92,.9,.88)),vec3(1.),vA); vec3 c=vC.rgb*l; if(vA<.5) c=fogIt(c,vWP); gl_FragColor=vec4(c*a,a*(1.-vA));${tail}` })); this.m.frustumCulled = false; this.m.renderOrder = 6; scene.add(this.m);
    // thin bright lines
    const s = new T.InstancedBufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); s.setIndex([0, 1, 2, 0, 2, 3]); s.setAttribute('iA', this.sA = inst(NS, 3)); s.setAttribute('iB', this.sB = inst(NS, 3)); s.setAttribute('iC', this.sC = inst(NS, 4)); s.instanceCount = 0; this.s = s;
    this.sm = new T.Mesh(s, new T.ShaderMaterial({ ...blend, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: {}, vertexShader: 'attribute vec3 iA,iB; attribute vec4 iC; varying vec4 vC; varying float vE; void main(){ vec4 a=viewMatrix*vec4(iA,1.),b=viewMatrix*vec4(iB,1.); vec4 p=mix(a,b,position.x); vec2 d=b.xy/-min(b.z,-.1)-a.xy/-min(a.z,-.1); d=length(d)>1e-5?normalize(d):vec2(1.,0.); p.xy+=vec2(-d.y,d.x)*position.y*iC.a*(1.+-p.z*.035); vC=vec4(iC.rgb,position.x); vE=position.y; gl_Position=projectionMatrix*p; }', fragmentShader: `varying vec4 vC; varying float vE; void main(){ float e=1.-vE*vE; gl_FragColor=vec4(vC.rgb*e*(.15+.85*vC.a),1.);${tail}` })); this.sm.frustumCulled = false; this.sm.renderOrder = 7; scene.add(this.sm);
    // tyre marks
    const kg = new T.BufferGeometry(), I = []; for (let k = 0; k < NK; k++) { const a = k * 4; I.push(a, a + 1, a + 2, a, a + 2, a + 3); } this.kP = new T.BufferAttribute(new Float32Array(NK * 12), 3).setUsage(T.DynamicDrawUsage); this.kA = new T.BufferAttribute(new Float32Array(NK * 8).fill(-99), 2).setUsage(T.DynamicDrawUsage); kg.setAttribute('position', this.kP); kg.setAttribute('aA', this.kA); kg.setIndex(I); this.kT = { value: 0 };
    this.km = new T.Mesh(kg, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: T.DoubleSide, uniforms: { uT: this.kT }, vertexShader: 'attribute vec2 aA; uniform float uT; varying float vA; void main(){ vA=aA.y*clamp(1.-(uT-aA.x)/26.,0.,1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); if(vA<.01) gl_Position=vec4(2.); }', fragmentShader: 'varying float vA; void main(){ gl_FragColor=vec4(.012,.014,.016,vA); }' })); this.km.frustumCulled = false; this.km.renderOrder = 2; scene.add(this.km); this.kn = 0;
    this.lamp = new T.PointLight(0xffb060, 0, 34, 1.6); scene.add(this.lamp); this.lampT = 0;
  }
  /** o: x y z vx vy vz life s0 s1 r g b a tile add grav drag rot vr up(fade-in) */
  add(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, tile = PUFF, add = 0, grav = 0, drag = 0, up = .1) {
    const q = this.free.pop(); if (!q) return null; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.t = 0; q.life = life; q.s0 = s0; q.s1 = s1; q.r = r; q.g = g; q.b = b; q.a = a; q.tile = tile; q.ad = add; q.gr = grav; q.dr = drag; q.up = up; q.rot = tile === DROP || tile === PUFF ? Math.random() * TAU : 0; q.vr = tile === PUFF ? R(-.6, .6) : 0; q.floor = -99; this.p.push(q); return q;
  }
  near(x, z, d = 140) { const c = G.cam; return !c || Math.abs(c.x - x) < d && Math.abs(c.z - z) < d; }
  smoke(x, y, z, shade, s = 1) { if (this.near(x, z)) this.add(x, y, z, R(-.3, .3) + .5, R(1.1, 2), R(-.3, .3) + .2, R(1.1, 2), .22 * s, 1.5 * s, shade, shade, shade * 1.02, .5, PUFF, 0, -.3, .6); }
  flame(x, y, z) { if (!this.near(x, z)) return; this.add(x, y, z, R(-.3, .3), R(1.6, 2.8), R(-.3, .3), R(.3, .55), .42, .1, 3.6, 1.3, .25, .8, PUFF, 1, 0, .5); this.add(x, y + .1, z, 0, 1.4, 0, .22, .8, .6, 1.5, .55, .12, .4, GLOW, 1); }
  dust(x, y, z, a) { if (!this.near(x, z)) return; const n = Math.min(10, 3 + a * 6 | 0); for (let k = 0; k < n; k++) this.add(x + R(-1, 1), y + .15, z + R(-1, 1), R(-2, 2), R(.3, 1.2), R(-2, 2), R(.5, 1), .3, 1.1, .62, .58, .5, .3 * Math.min(1, .4 + a), PUFF, 0, 0, 2); }
  splash(x, y, z, a = 1) {
    if (!this.near(x, z)) return; const n = Math.round(3 + a * 11); for (let k = 0; k < n; k++) { const t = R(0, TAU), v = R(.4, 1.9) * (.6 + a); this.add(x, y + .05, z, Math.cos(t) * v, R(1.6, 4.2) * (.55 + a * .5), Math.sin(t) * v, R(.4, .75), .12 + .08 * a, .34 + .34 * a, .72, .84, .84, .46, DROP, 0, 11, .6, .03); }
    this.ring(x, y, z, .3 + a * .3, 1.4 + a * 2.2, .5);
  }
  ring(x, y, z, s0, s1, a) { const q = this.add(x, y + .03, z, 0, 0, 0, 1.2, s0, s1, .82, .93, .92, a, RING + 4, 0); return q; }
  foam(x, y, z, s, a, life = 1.6) { this.add(x, y + .03, z, 0, 0, 0, life, s, s * 2.1, .84, .94, .93, a, PUFF + 4, 0, 0, 0, .12); }
  wake(c, L, dt) {
    if (!this.near(c.x, c.z, 90)) return; c.wk = (c.wk || 0) + c.speed * dt; if (c.wk < .9) return; c.wk = 0; const v = c.speed, s = c.s, a = sat(v / 12) * sat(c.depth * 4);
    for (const l of [-1, 1]) { const p = c.at(l * s.W * .5, 0, s.L * .38), q = c.at(-l * .7, 0, 0), ox = (q[0] - c.x), oz = (q[2] - c.z); this.add(p[0], L + .1, p[2], -ox * 2.6 * (.5 + a) + c.vx * .35, R(1.4, 2.8) * (.4 + a), -oz * 2.6 * (.5 + a) + c.vz * .35, R(.4, .7), .2, .6 + a * .5, .78, .88, .86, .5 * a + .1, DROP, 0, 10, .8, .03); this.foam(p[0], L, p[2], .4 + a * .35, .35 * a); }
    const r = c.at(0, 0, -s.L * .5); this.foam(r[0], L, r[2], .6, .3 * a, 2.2);
  }
  boatWake(c, L, dt) {
    if (!this.near(c.x, c.z, 170)) return; c.wk = (c.wk || 0) + c.speed * dt; if (c.wk < 1.1) return; c.wk = 0; const s = c.s, a = sat(c.speed / 16), far = !this.near(c.x, c.z, 80); const r = c.at(0, 0, -s.L * .5); this.foam(r[0], L, r[2], .55 + a * .5, .55 * a + .1, 2.8); if (far) return;
    for (const l of [-1, 1]) { const p = c.at(l * s.W * .36, 0, s.L * .22), q = c.at(l * 1.2, 0, 0), ox = q[0] - c.x, oz = q[2] - c.z; const f = this.add(p[0], L + .03, p[2], ox * 1.3, 0, oz * 1.3, 1.7, .3, 1.1, .84, .94, .93, .4 * a, PUFF + 4, 0, 0, .5, .1); if (f && a > .4) this.add(p[0], L + .15, p[2], ox * R(1, 2.4) + c.vx * .4, R(1, 2.6) * a, oz * R(1, 2.4) + c.vz * .4, R(.35, .65), .12, .5, .82, .92, .9, .42 * a, DROP, 0, 10, .5, .03); }
  }
  skid(c, dt) {
    if (!this.near(c.x, c.z, 90)) return; const s = c.s, road = c.kind === P.K.ROAD || c.kind === P.K.DECK || c.kind === P.K.WALK, wet = G.env.wet; let L = this.last.get(c); if (!L) this.last.set(c, L = [null, null]);
    for (let k = 0; k < (s.bike ? 1 : 2); k++) {
      const l = s.bike ? 0 : (k ? 1 : -1) * (s.W / 2 - .16), p = c.at(l, 0, s.zr), q = L[k], y = P.ground(p[0], p[2], c.y + .8).h + .025; const cur = { x: p[0], y, z: p[2], t: G.t };
      if (!q || G.t - q.t > .12 || Math.hypot(q.x - p[0], q.z - p[2]) > 2.6) { L[k] = cur; continue; } const d = Math.hypot(q.x - p[0], q.z - p[2]); if (d < .34) { q.t = G.t; continue; }
      if (road && c.depth < .05) { const nx = -(p[2] - q.z) / d * .11, nz = (p[0] - q.x) / d * .11, i = this.kn++ % NK, A = this.kP.array, B = this.kA.array, a = clamp(c.slip * 1.5, .15, .62) * (1 - wet * .45); A.set([q.x - nx, q.y, q.z - nz, q.x + nx, q.y, q.z + nz, p[0] + nx, y, p[2] + nz, p[0] - nx, y, p[2] - nz], i * 12); for (let j = 0; j < 4; j++) { B[i * 8 + j * 2] = G.t; B[i * 8 + j * 2 + 1] = a; } this.kd = 1; }
      L[k] = cur; const w = smooth(.3, .8, wet), z = road ? lerp(.72, .82, w) : .5; if (Math.random() < .75) this.add(p[0], y + .15, p[2], c.vx * .12 + R(-.5, .5), R(.5, 1.3), c.vz * .12 + R(-.5, .5), R(.5, 1.1), .25, R(.9, 1.5), z, z, z * (road ? 1.03 : .8), .26 * clamp(c.slip * 2, .3, 1), PUFF, 0, 0, 1);
    }
  }
  sparks(x, y, z, dv) { if (!this.near(x, z)) return; const n = Math.min(16, 3 + dv | 0); for (let k = 0; k < n; k++) this.streak(x, y, z, R(-4, 4), R(.5, 5), R(-4, 4), R(.18, .5), [2.6, 1.5, .5], .012, 1); }
  streak(x, y, z, vx, vy, vz, life, c, w, grav = 0) { if (this.st.length >= NS) this.st.shift(); this.st.push({ x, y, z, vx, vy, vz, life, t: 0, c, w, grav }); }
  tracer(a, b, c = [3, 2.2, 1.1]) { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, l = Math.min(d, 9), v = 230, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d, (b[2] - a[2]) / d]; if (this.st.length >= NS) this.st.shift(); this.st.push({ x: a[0], y: a[1], z: a[2], vx: u[0] * v, vy: u[1] * v, vz: u[2] * v, life: Math.max(.03, (d - l * .3) / v), t: 0, c, w: .014, grav: 0, len: l }); }
  muzzle(x, y, z, dx, dz) { this.add(x + dx * .12, y, z + dz * .12, 0, 0, 0, .05, .34, .22, 4, 2.6, 1.1, 1, GLOW, 1, 0, 0, 0); this.add(x + dx * .2, y, z + dz * .2, dx, .5, dz, .5, .06, .4, .7, .7, .68, .18, PUFF); this.light(x, y + .2, z, 9, .07); }
  impact(x, y, z, kind) { if (!this.near(x, z)) return; if (kind === 'water') { this.splash(x, y, z, .35); return; } if (kind === 'car') { this.sparks(x, y, z, 4); return; } if (kind === 'body') { for (let k = 0; k < 4; k++) this.add(x, y, z, R(-1, 1), R(0, 1.2), R(-1, 1), .35, .07, .3, .86, .82, .74, .5, PUFF, 0, 2, 2); return; } for (let k = 0; k < 4; k++) this.add(x, y, z, R(-1.2, 1.2), R(.2, 1.8), R(-1.2, 1.2), R(.3, .6), .06, .42, .7, .66, .58, .42, PUFF, 0, 1.5, 2); this.sparks(x, y, z, 1); }
  light(x, y, z, i, t) { this.lamp.position.set(x, y, z); this.lampI = i; this.lampT = this.lampL = t; }
  boom(x, y, z, r) {
    this.light(x, y + 2, z, 150, .45); this.add(x, y + .6, z, 0, 0, 0, .28, r * .5, r * 1.1, 5, 3, 1.3, 1, GLOW, 1, 0, 0, 0); for (let k = 0; k < 26; k++) { const t = R(0, TAU), e = R(.1, 1.3), v = R(2, 9) * r / 7; this.add(x, y + .3, z, Math.cos(t) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(t) * Math.cos(e) * v, R(.35, .8), R(.5, 1), R(1.4, 2.4), 4.2, R(1.2, 1.9), .3, .75, PUFF, 1, 0, 3); }
    for (let k = 0; k < 20; k++) { const t = R(0, TAU), v = R(1, 5); this.add(x + Math.cos(t) * .8, y + R(.2, 1.4), z + Math.sin(t) * .8, Math.cos(t) * v, R(1.4, 4.4), Math.sin(t) * v, R(1.6, 3.4), R(.7, 1.3), R(2.4, 4), .1, .1, .1, .6, PUFF, 0, -.5, 1.4, .25); } for (let k = 0; k < 22; k++) this.streak(x, y + .4, z, R(-13, 13), R(3, 13), R(-13, 13), R(.4, 1), [3.2, 1.5, .4], .022, 1); this.ring(x, Math.max(P.ground(x, z, y + 1).h, G.env.level), z, 1, r * 1.5, .5);
  }
  pops(x, y, z) { this.light(x, y + .5, z, 22, .1); for (let k = 0; k < 7; k++) this.streak(x, y, z, R(-6, 6), R(1, 6), R(-6, 6), R(.2, .5), [3, R(.8, 2), .4], .014, 1); this.add(x, y + .1, z, 0, .2, 0, .1, .9, .5, 4, 2.4, 1, 1, GLOW, 1, 0, 0, 0); this.add(x, y, z, R(-.5, .5), R(.4, 1), R(-.5, .5), 1.3, .2, 1.1, .75, .74, .72, .32, PUFF); }
  confetti(x, y, z) { for (let k = 0; k < 24; k++) this.streak(x, y, z, R(-5, 5), R(3, 8), R(-5, 5), R(.6, 1.3), [[2.4, 1.5, .3], [.3, 1.9, 1.7], [2.3, .6, .4]][k % 3], .03, .7); }
  step(dt) {
    const l = this.p; for (let k = l.length - 1; k >= 0; k--) { const q = l[k]; q.t += dt; if (q.t >= q.life) { l[k] = l[l.length - 1]; l.pop(); this.free.push(q); continue; } if (q.dr) { const d = Math.exp(-q.dr * dt); q.vx *= d; q.vy *= d; q.vz *= d; } q.vy -= q.gr * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rot += q.vr * dt; }
    const s = this.st; for (let k = s.length - 1; k >= 0; k--) { const q = s[k]; q.t += dt; if (q.t >= q.life) { s.splice(k, 1); continue; } if (q.grav) q.vy -= 12 * q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; } if (this.last.size > 40) this.last.clear();
    this.lampT = Math.max(0, this.lampT - dt); this.lamp.intensity = this.lampT > 0 ? this.lampI * this.lampT / this.lampL : 0;
    // chimneys and roof vents
    this.smokeT -= dt; if (this.smokeT < 0 && this.vents && G.cam) { this.smokeT = .16; for (const v of this.vents) { const d = Math.hypot(v[0] - G.cam.x, v[2] - G.cam.z); if (d < 420 && Math.random() < .5 && l.length < N * .7) this.add(v[0], v[1], v[2], R(.8, 1.6), R(1, 1.8), R(.2, .7), R(6, 9), v[3] * .5, v[3] * 3, .62, .63, .62, .34, PUFF, 0, 0, 0, .15); } }
  }
  draw() {
    const l = this.p, A = this.iP.array, B = this.iC.array, C = this.iR.array, n = l.length; for (let k = 0; k < n; k++) { const q = l[k], f = q.t / q.life, i = k * 4, j = k * 3; A[i] = q.x; A[i + 1] = q.y; A[i + 2] = q.z; A[i + 3] = lerp(q.s0, q.s1, 1 - (1 - f) * (1 - f)); B[i] = q.r; B[i + 1] = q.g; B[i + 2] = q.b; B[i + 3] = q.a * (q.up ? Math.min(1, f / q.up) : 1) * (1 - f) * (q.ad ? 1 : 1.3 - .3 * f); C[j] = q.rot; C[j + 1] = q.tile; C[j + 2] = q.ad; }
    this.g.instanceCount = n; this.m.visible = n > 0; for (const [a, i] of [[this.iP, 4], [this.iC, 4], [this.iR, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * i); a.needsUpdate = true; }
    const s = this.st, m = s.length, X = this.sA.array, Y = this.sB.array, Z = this.sC.array; for (let k = 0; k < m; k++) { const q = s[k], j = k * 3, i = k * 4, v = Math.hypot(q.vx, q.vy, q.vz) || 1, L = q.len || Math.min(1.1, v * .055), f = q.len ? 1 : 1 - q.t / q.life; Y[j] = q.x; Y[j + 1] = q.y; Y[j + 2] = q.z; X[j] = q.x - q.vx / v * L; X[j + 1] = q.y - q.vy / v * L; X[j + 2] = q.z - q.vz / v * L; Z[i] = q.c[0] * f; Z[i + 1] = q.c[1] * f; Z[i + 2] = q.c[2] * f; Z[i + 3] = q.w; } this.s.instanceCount = m; this.sm.visible = m > 0; if (m) this.sA.needsUpdate = this.sB.needsUpdate = this.sC.needsUpdate = true;
    this.kT.value = G.t; if (this.kd) { this.kd = 0; this.kP.needsUpdate = this.kA.needsUpdate = true; }
  }
  clear() { while (this.p.length) this.free.push(this.p.pop()); this.st.length = 0; this.last.clear(); }
}
