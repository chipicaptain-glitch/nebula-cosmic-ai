// Time of day, weather and tides: sets light, sky, wetness and water level.
import * as T from '../lib/three.module.min.js';
import { U, M, skyMaterial, SKY } from './gfx.js';
import { SEA, KING } from './plan.js';
import { PI, TAU, lerp, clamp, smooth, damp, sat } from './util.js';

const C = h => new T.Color(h);
// hour, zenith, horizon, sun glow, sun colour, sun strength, ambient sky, ambient ground, ambient strength, night amount, exposure
const KEYS = [
  [0, 0x03141d, 0x0c3038, 0x000000, 0x86b8c6, .6, 0x3f6f78, 0x2b3836, 2.2, 1, 1.25],
  [4.7, 0x04161f, 0x103640, 0x000000, 0x86b8c6, .6, 0x3f6f78, 0x2b3836, 2.2, 1, 1.25],
  [5.7, 0x1d5163, 0xd6a066, 0xff9c48, 0xffb272, .9, 0x86a4a2, 0x5c5444, 1.8, .55, 1.08],
  [6.9, 0x4b96ab, 0xf1d8a4, 0xffc478, 0xffdca8, 2.3, 0xb4ccc8, 0x7a705a, 1.5, .04, .98],
  [9.5, 0x2b80a8, 0xc8e4df, 0xfff0cc, 0xfff1d8, 3.3, 0xc0dcde, 0x8d8468, 1.65, 0, .92],
  [15, 0x2b80a8, 0xcfe5dc, 0xfff0cc, 0xfff0d2, 3.3, 0xc0dcde, 0x8d8468, 1.65, 0, .92],
  [17.1, 0x3785a0, 0xf0deac, 0xffd488, 0xffe0aa, 2.9, 0xb8d0cc, 0x8a7c5e, 1.5, .02, .96],
  [18.3, 0x1c6076, 0xf3b25a, 0xff9d34, 0xffb566, 2.1, 0x9ab4ac, 0x7a6a50, 1.95, .42, 1.06],
  [19.1, 0x0c3a4b, 0x78a08a, 0xe8963e, 0xd9a878, .5, 0x5d8a8c, 0x414438, 2, .86, 1.16],
  [20.2, 0x052029, 0x14444c, 0x3a2410, 0x86b8c6, .55, 0x44747c, 0x2e3a36, 2.2, 1, 1.25],
  [24, 0x03141d, 0x0c3038, 0x000000, 0x86b8c6, .6, 0x3f6f78, 0x2b3836, 2.2, 1, 1.25],
].map(k => [k[0], C(k[1]), C(k[2]), C(k[3]), C(k[4]), k[5], C(k[6]), C(k[7]), k[8], k[9], k[10]]);
const GREY = C(0x7f9a98), a = new T.Color(), b = new T.Color();

export class Env {
  constructor(scene, q) {
    this.scene = scene; this.time = 17.9; this.day = 1; this.rate = 1 / 60; this.rain = 0; this.cloud = .45; this.wet = .85; this.exposure = 1; this.windX = 1.2; this.windZ = .5;
    this.weather = { rain: 0, cloud: .45, left: 150 }; this.lock = null; this.flash = 0; this.tide = 0; this.tideTarget = 0; this.tideLeft = 330; this.tideAuto = true; this.level = SEA; this.onTide = null; this.onThunder = null; this.nextBolt = 6;
    this.sun = new T.DirectionalLight(0xffffff, 3); scene.add(this.sun, this.sun.target); this.hemi = new T.HemisphereLight(0xffffff, 0x888888, 1); scene.add(this.hemi);
    this.head = new T.SpotLight(0xfff0d0, 0, 46, .62, .55, 1.1); scene.add(this.head, this.head.target);
    this.skyMat = skyMaterial(); this.sky = new T.Mesh(new T.SphereGeometry(10, 32, 20), this.skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = -10; scene.add(this.sky);
    this.setShadow(q); this.makeRain(q.rain);
  }
  setShadow(q) { const s = this.sun; s.castShadow = q.shadow > 0; const c = s.shadow.camera; this.R = q.shadowR; c.left = c.bottom = -this.R; c.right = c.top = this.R; c.near = 10; c.far = 420; c.updateProjectionMatrix(); if (q.shadow) { s.shadow.mapSize.set(q.shadow, q.shadow); s.shadow.map?.dispose(); s.shadow.map = null; } s.shadow.bias = -.0006; s.shadow.normalBias = .06; this.texel = this.R * 2 / Math.max(1, q.shadow); }
  makeRain(n) {
    const p = [], c = [], I = []; for (let k = 0; k < n; k++) { const s = [Math.random(), Math.random(), Math.random()]; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(...s); c.push(x, y); } const i = k * 4; I.push(i, i + 1, i + 2, i, i + 2, i + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aC2', new T.Float32BufferAttribute(c, 2)); g.setIndex(I);
    this.rainMesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uWind: { value: new T.Vector2(1.5, .6) } }, vertexShader: `attribute vec2 aC2; uniform float uTime,uRain; uniform vec2 uWind; varying float vA; void main(){ vec3 B=vec3(34.,22.,34.); vec3 v=vec3(uWind.x*2.2,-21.,uWind.y*2.2); vec3 p=mod(position*B+v*uTime-cameraPosition,B)-B*.5+cameraPosition; vec3 d=normalize(v); vec3 e=normalize(p-cameraPosition); vec3 s=normalize(cross(d,e)); float l=length(p-cameraPosition); p+=d*aC2.y*(.55+.4*position.x)+s*aC2.x*.0065*(1.+l*.09); vA=step(position.z,uRain)*smoothstep(1.,3.5,l)*smoothstep(17.,9.,l)*(1.-aC2.y*.6); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `varying float vA; ${SKY} void main(){ gl_FragColor=vec4(uAmb*.75+uHor*.35+.05,vA*.42);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.rainMesh.frustumCulled = false; this.rainMesh.renderOrder = 8; this.scene.add(this.rainMesh);
  }
  get hour() { return this.time; }
  clock() { const m = Math.floor(this.time * 60 / 5) * 5; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
  /** Bring on or end a king tide. */
  setTide(on, secs = 120) { this.tideTarget = on ? 1 : 0; this.tideLeft = secs; this.onTide?.(on); }
  step(dt, playing = true) {
    if (playing && this.lock === null) { this.time += dt * this.rate; if (this.time >= 24) { this.time -= 24; this.day++; } }
    if (this.lock !== null) this.time = this.lock;
    if (playing) {
      this.weather.left -= dt;
      if (this.weather.left < 0) { const r = Math.random(); this.weather = r < .36 ? { rain: .55 + Math.random() * .45, cloud: 1, left: 70 + Math.random() * 80 } : r < .6 ? { rain: 0, cloud: .8, left: 80 + Math.random() * 70 } : { rain: 0, cloud: .15 + Math.random() * .35, left: 130 + Math.random() * 130 }; }
      if (this.tideAuto) { this.tideLeft -= dt; if (this.tideLeft < 0) this.setTide(!this.tideTarget, this.tideTarget ? 300 + Math.random() * 160 : 110); }
    }
    this.cloud = damp(this.cloud, this.weather.cloud, .12, dt); this.rain = damp(this.rain, this.weather.rain * smooth(.7, .95, this.cloud), .35, dt); if (this.rain < .004) this.rain = 0;
    this.wet = clamp(this.wet + (this.rain > .05 ? this.rain * .07 : -.0045) * dt, .12, 1);
    this.tide = damp(this.tide, this.tideTarget, .075, dt); if (Math.abs(this.tide - this.tideTarget) < .004) this.tide = this.tideTarget;
    this.level = lerp(SEA, KING, smooth(0, 1, this.tide)) + Math.sin(U.uTime.value * .32) * .035;
    if (this.rain > .6) { this.nextBolt -= dt; if (this.nextBolt < 0) { this.nextBolt = 7 + Math.random() * 16; this.flash = 1; this.onThunder?.(); } } this.flash = Math.max(0, this.flash - dt * 3.2);
    this.apply();
  }
  apply() {
    const t = this.time; let k = 0; while (k < KEYS.length - 2 && t > KEYS[k + 1][0]) k++; const A = KEYS[k], B = KEYS[k + 1], f = sat((t - A[0]) / (B[0] - A[0])), c = smooth(.55, 1, this.cloud), dim = 1 - .72 * c;
    const mix = (i, o) => o.copy(A[i]).lerp(B[i], f), night = lerp(A[9], B[9], f), lum = lerp(.04, .75, 1 - night);
    mix(1, U.uZen.value).lerp(a.copy(GREY).multiplyScalar(lum * .55), c * .75); mix(2, U.uHor.value).lerp(a.copy(GREY).multiplyScalar(lum * .95), c * .7); mix(3, U.uGlow.value).multiplyScalar(1 - c * .85);
    const sI = lerp(A[5], B[5], f) * dim, hI = lerp(A[8], B[8], f) * (1 - .14 * c);
    mix(4, this.sun.color); this.sun.intensity = sI; mix(6, this.hemi.color); mix(7, this.hemi.groundColor); this.hemi.intensity = hI + this.flash * 2.4;
    U.uAmb.value.copy(this.hemi.color).multiplyScalar(hI * .32); U.uSunCol.value.copy(this.sun.color).multiplyScalar(sI * .32); U.uGnd.value.copy(this.hemi.groundColor).multiplyScalar(hI * .3);
    U.uNight.value = Math.max(night, c * .32); U.uFlash.value = this.flash * .55; U.uLit.value = t < 1 ? .42 : t < 5 ? .2 : t < 7 ? .34 : t < 17 ? .3 : t < 22.5 ? .62 : .5;
    U.uWet.value = this.wet; U.uRain.value = this.rain; U.uFog.value = lerp(.00078, .0026, Math.max(this.rain, c * .35)); this.skyMat.uniforms.uCloud.value = this.cloud; this.exposure = lerp(A[10], B[10], f);
    // sun by day, moon by night
    const s = (t - 5.6) / 13.2 * PI, day = t > 5.6 && t < 18.8; U.uSunDir.value.set(Math.cos(s) * .92, Math.max(-.2, Math.sin(s)), .42).normalize();
    const m = ((t < 12 ? t + 24 : t) - 18.4) / 11.6 * PI; this.moon = (this.moon || new T.Vector3()).set(Math.cos(m) * .8, .28 + Math.sin(m) * .7, -.5).normalize(); this.skyMat.uniforms.uMoon.value.copy(this.moon);
    this.dir = this.dir || new T.Vector3(); if (day) this.dir.copy(U.uSunDir.value).setY(Math.max(.13, U.uSunDir.value.y)).normalize(); else this.dir.copy(this.moon);
    const edge = Math.min(Math.abs(t - 5.6), Math.abs(t - 18.8)); this.sun.intensity *= smooth(0, .22, edge); if (!day) { U.uSunCol.value.multiplyScalar(.0); }
    this.rainMesh.visible = this.rain > .01; U.uWater.value = this.level;
  }
  /** Keep the shadow window centred on the action, snapped to whole texels so edges do not crawl. */
  follow(x, y, z) {
    const d = this.dir, r = _r.set(0, 1, 0).cross(d).normalize(), u = _u.copy(d).cross(r), p = _p.set(x, y, z), a1 = Math.round(p.dot(r) / this.texel) * this.texel, b1 = Math.round(p.dot(u) / this.texel) * this.texel, c1 = p.dot(d);
    p.set(0, 0, 0).addScaledVector(r, a1).addScaledVector(u, b1).addScaledVector(d, c1); this.sun.target.position.copy(p); this.sun.position.copy(p).addScaledVector(d, 210); this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld();
  }
}
const _r = new T.Vector3(), _u = new T.Vector3(), _p = new T.Vector3();
