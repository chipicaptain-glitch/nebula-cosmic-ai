// Small modelling kit: build many coloured parts, then merge them into one mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const U = { night: { value: 0 }, fair: { value: 0 }, time: { value: 0 }, lamp: { value: 1 }, wet: { value: 0 }, power: { value: 1 }, shake: { value: new THREE.Vector2() } };   // shared by every material
/** Lamps and lit windows: night, unless the power is out. `night` itself stays the plain answer to how dark it is. */
U.glow = { get value() { return U.night.value * U.power.value; } };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();

/** Share equal corners: a sculpted figure shrinks to a quarter, a box to three quarters. The picture is the same. */
export function weld(g) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, T = g.attributes.uv.array, C = g.attributes.color.array, n = P.length / 3; if (g.index || n < 3000) return g;
  const size = 2 ** Math.ceil(Math.log2(n * 1.6)), mask = size - 1, slot = new Int32Array(size).fill(-1), keep = new Int32Array(n), id = new Int32Array(n), r = Math.round; let k = 0;
  for (let i = 0; i < n; i++) {
    const a = i * 3, b = i * 2, x = r(P[a] * 2048), y = r(P[a + 1] * 2048), z = r(P[a + 2] * 2048), u = r(N[a] * 60), v = r(N[a + 1] * 60), w = r(N[a + 2] * 60);
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(u * 121 + v, 2654435761) ^ Math.imul(w, 40503); h = (h ^ h >>> 15) & mask;
    for (;; h = h + 1 & mask) { const s = slot[h]; if (s < 0) { slot[h] = k; keep[k] = i; id[i] = k++; break; } const q = keep[s], c = q * 3, d = q * 2; if (r(P[c] * 2048) === x && r(P[c + 1] * 2048) === y && r(P[c + 2] * 2048) === z && r(N[c] * 60) === u && r(N[c + 1] * 60) === v && r(N[c + 2] * 60) === w && C[c] === C[a] && C[c + 1] === C[a + 1] && C[c + 2] === C[a + 2] && Math.abs(T[d] - T[b]) < 1e-3 && Math.abs(T[d + 1] - T[b + 1]) < 1e-3) { id[i] = s; break; } }
  }
  if (k > n * .8) return g; const o = new THREE.BufferGeometry(), pick = (A, m) => { const B = new A.constructor(k * m); for (let i = 0; i < k; i++) for (let j = 0; j < m; j++) B[i * m + j] = A[keep[i] * m + j]; return B; };
  for (const [name, m] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = g.attributes[name]; o.setAttribute(name, new THREE.BufferAttribute(pick(a.array, m), m, a.normalized)); }
  o.setIndex(new THREE.BufferAttribute(k < 65536 ? new Uint16Array(id) : new Uint32Array(id), 1)); return o;
}

export class Parts {
  constructor() { this.g = []; this.stack = [new THREE.Matrix4()]; }
  push(x = 0, y = 0, z = 0, ry = 0) { this.stack.push(this.top.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z))); return this; }
  pop() { this.stack.pop(); return this; }
  get top() { return this.stack[this.stack.length - 1]; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(Eu.set(rx, ry, rz)), S.set(sx, sy, sz)).premultiply(this.top));
    if (!g.attributes.color) {
      const c = new THREE.Color(color), n = g.attributes.position.count, a = new Uint8Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r * 255; a[i * 3 + 1] = c.g * 255; a[i * 3 + 2] = c.b * 255; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3, true));
    }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) g.deleteAttribute(k);
    this.g.push(g); return this;
  }
  box(w, h, d, color, x = 0, y = 0, z = 0, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, 0, ry); }   // y = bottom
  cyl(r0, r1, h, color, x = 0, y = 0, z = 0, n = 12) { return this.add(new THREE.CylinderGeometry(r1, r0, h, n), color, x, y + h / 2, z); }
  lathe(pts, color, n = 24, x = 0, y = 0, z = 0) { return this.add(lathe(pts, n), color, x, y, z); }
  geometry() { if (!this.g.length) this.add(new THREE.PlaneGeometry(0, 0), '#000000', 0, -9); return mergeGeometries(this.g, false); }          // a district may have no temple or no bridge at all
  mesh(mat, shadow = true) { const m = new THREE.Mesh(weld(this.geometry()), mat); m.castShadow = m.receiveShadow = shadow; this.g = []; return m; }
}

/** Revolve [r, y] points. Hard corners stay hard where the profile turns sharply. */
export function lathe(pts, n = 48, a0 = 0, a1 = Math.PI * 2, crease = .55) {
  const pos = [], nor = [], uv = [], idx = [], rows = [];
  let len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [r0, y0] = pts[i], [r1, y1] = pts[i + 1], l = Math.hypot(r1 - r0, y1 - y0);
    if (l < 1e-6) continue;
    rows.push({ r0, y0, r1, y1, n: [(y1 - y0) / l, (r0 - r1) / l], u0: len, u1: len += l });
  }
  const mix = (a, b) => { if (!b || Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1])) > crease) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  const closed = a1 - a0 > 6.28;
  rows.forEach((s, k) => {
    const nA = mix(s.n, rows[k - 1]?.n), nB = mix(s.n, rows[k + 1]?.n), b = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n, c = Math.cos(a), t = Math.sin(a);
      pos.push(s.r0 * c, s.y0, s.r0 * t, s.r1 * c, s.y1, s.r1 * t);
      nor.push(nA[0] * c, nA[1], nA[0] * t, nB[0] * c, nB[1], nB[0] * t);
      uv.push(i / n, s.u0, i / n, s.u1);
    }
    for (let i = 0; i < n; i++) { const p = b + i * 2; idx.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

/** Quads / triangles given as corner lists, one colour each. */
export function faces(list) {
  const pos = [], col = [], uv = [], c = new THREE.Color();
  for (const [color, ...p] of list) {
    c.set(color);
    const t = p.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2], w = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const i of t) { pos.push(...p[i]); col.push(c.r * 255, c.g * 255, c.b * 255); uv.push(...w[i]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}

/** Standard material with vertex colours and optional extra GLSL. */
export function mat(opts = {}, glsl = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, ...opts });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uNight: glsl.own ? U.night : U.glow, uFair: U.fair, uTime: U.time, uWet: U.wet });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vNW; varying vec2 vT; ${glsl.vpars || ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n vT = uv; { mat4 mm = modelMatrix;\n#ifdef USE_INSTANCING\n mm = modelMatrix * instanceMatrix;\n#endif\n vNW = normalize(mat3(mm) * objectNormal); vW = (mm * vec4(position, 1.)).xyz; } ${glsl.vert || ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vNW; varying vec2 vT; uniform float uNight, uFair, uTime, uWet;
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); } ${glsl.pars || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${glsl.color || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${glsl.rough || ''}\nif (uWet > .01) { float up = smoothstep(.75, .97, vNW.y) * uWet; diffuseColor.rgb *= 1. - .42 * up; roughnessFactor = mix(roughnessFactor, .12 + .42 * vn(vW.xz * .32) * vn(vW.xz * 1.3 + 7.), up * .9); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${glsl.emit || ''}`);
  };
  m.customProgramCacheKey = () => JSON.stringify(glsl);
  return m;
}

/** An earthquake moves whatever wears this, the higher the more; the feet stay put. */
export const sway = m => { const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = s => { f(s); s.uniforms.uShake = U.shake; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uShake;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.xz += uShake * min(1.3, position.y / 9.);'); }; m.customProgramCacheKey = () => k() + '|sway'; return m; };

/** A Thai temple roof: stacked tiers, each a steep upper slope and shallower skirts, field colour framed by a border colour.
 *  Ridge runs along z, centred at 0. Returns faces for Parts.add(). w = eave width, len = length, rise = ridge above eave. */
export function thaiRoof(P, { w, len, y, rise, tiers = 3, step = 1.5, drop = 1.0, field = '#c8622a', border = '#2f5a3a', trim = '#f4f1ea', gable = '#efe9dd', skirts = 2, openEnd = false }) {
  const prof = skirts === 2 ? [[0, 1], [.27, .47], [.27, .40], [.41, .17], [.41, .11], [.5, 0]] : [[0, 1], [.33, .33], [.33, .26], [.5, 0]];
  const F = [];
  for (let k = 0; k < tiers; k++) {
    const y1 = y - (tiers - 1 - k) * 0 - k * drop, half = len / 2 - (tiers - 1 - k) * step, W = w * (1 - .0 * k);
    const inner = k === 0 ? 0 : half - step - .6;                                 // lower tiers only show at the two ends
    const spans = k === 0 ? [[-half, half]] : [[-half, -inner], [inner, half]];
    for (const [a, b] of spans) for (const s of [-1, 1]) {
      for (let i = 0; i < prof.length; i += 2) {
        const [p, q] = [prof[i], prof[i + 1]], X = t => s * W * (p[0] + (q[0] - p[0]) * t), Y = t => y1 + rise * (p[1] + (q[1] - p[1]) * t);
        const bz = Math.min(.55, (b - a) * .16), bt = Math.min(.2, .5 / Math.hypot(W * (q[0] - p[0]), rise * (q[1] - p[1])));
        const Z = [a, a + bz, b - bz, b], T = [0, bt, 1 - bt, 1];
        for (let m = 0; m < 3; m++) for (let n = 0; n < 3; n++) {
          const c = m === 1 && n === 1 ? field : border, A = [X(T[n]), Y(T[n]), Z[m]], B = [X(T[n]), Y(T[n]), Z[m + 1]], C = [X(T[n + 1]), Y(T[n + 1]), Z[m + 1]], D = [X(T[n + 1]), Y(T[n + 1]), Z[m]];
          F.push(s > 0 ? [c, A, B, C, D] : [c, D, C, B, A]);
        }
        if (i) F.push(s > 0 ? [trim, [X(0) + .02 * s, Y(0), a], [X(0) + .02 * s, Y(0), b], [X(0) + .02 * s, Y(0) + rise * .075, b], [X(0) + .02 * s, Y(0) + rise * .075, a]] : [trim, [X(0) + .02 * s, Y(0) + rise * .075, a], [X(0) + .02 * s, Y(0) + rise * .075, b], [X(0) + .02 * s, Y(0), b], [X(0) + .02 * s, Y(0), a]]);
      }
      for (const e of [a, b]) if (Math.abs(Math.abs(e) - half) < 1e-3) {          // bargeboards
        const d = Math.sign(e) * .12;
        for (let i = 0; i < prof.length; i += 2) {
          const [p, q] = [prof[i], prof[i + 1]], x0 = s * W * p[0], x1 = s * W * q[0] * 1.02, h0 = y1 + rise * p[1], h1 = y1 + rise * q[1], l = Math.hypot(x1 - x0, h1 - h0);
          P.add(new THREE.BoxGeometry(l + .25, .34, .36), trim, (x0 + x1) / 2, (h0 + h1) / 2 + .16, e + d, 0, 0, Math.atan2(h1 - h0, x1 - x0));
          P.add(new THREE.ConeGeometry(.16, .8, 5), trim, x1, h1 + .5, e + d);
        }
      }
    }
    for (const e of openEnd ? [-half] : [-half, half]) {
      const z = e - Math.sign(e) * .25, g = [[-.27, .43], [.27, .43], [0, 1]].map(p => [p[0] * W, y1 + rise * p[1], z]), h = [[-.5, 0], [.5, 0], [.27, .43], [-.27, .43]].map(p => [p[0] * W * .96, y1 + rise * p[1], z]);
      if (e < 0) { g.reverse(); h.reverse(); } F.push([gable, ...g], [gable, ...h]);
      P.add(new THREE.ConeGeometry(.17, 1.7, 5), trim, 0, y1 + rise + .85, e + Math.sign(e) * .2, Math.sign(e) * .16);
    }
    if (k === 0) P.add(new THREE.BoxGeometry(.4, .34, half * 2), trim, 0, y1 + rise + .1, 0);
  }
  P.add(faces(F));
}

/** A seated or standing golden Buddha, height 1 unit. */
export function buddha(P, gold, stand = false) {
  const sph = new THREE.SphereGeometry(1, 12, 9);
  if (stand) {
    P.lathe([[.12, 0], [.13, .03], [.1, .05]], gold, 14);
    P.lathe([[.085, .05], [.095, .12], [.082, .3], [.088, .45], [.108, .58], [.125, .72], [.115, .79], [.05, .82], [.034, .845]], gold, 14);
    P.add(sph, gold, 0, .895, 0, 0, 0, 0, .055, .066, .056); P.add(new THREE.ConeGeometry(.018, .06, 8), gold, 0, .975, 0);
    P.add(new THREE.CapsuleGeometry(.024, .3, 3, 7), gold, -.137, .6, .01, 0, 0, -.06);
    P.add(new THREE.CapsuleGeometry(.024, .15, 3, 7), gold, .137, .68, .02, .15, 0, .1); P.add(new THREE.CapsuleGeometry(.021, .12, 3, 7), gold, .135, .63, .1, 1.1); P.add(new THREE.BoxGeometry(.04, .085, .018), gold, .135, .7, .165);
  } else {
    P.lathe([[.4, 0], [.42, .06], [.34, .1], [.38, .16], [.36, .18]], gold, 16);
    P.add(sph, gold, 0, .25, .05, 0, 0, 0, .4, .085, .22); P.lathe([[.2, .2], [.17, .34], [.2, .5], [.225, .6], [.15, .67], [.06, .7], [.055, .73]], gold, 12);
    P.add(sph, gold, 0, .81, 0, 0, 0, 0, .095, .115, .1); P.add(new THREE.ConeGeometry(.035, .13, 8), gold, 0, .96, 0);
    for (const s of [-1, 1]) P.add(new THREE.CapsuleGeometry(.045, .26, 3, 6), gold, s * .25, .44, .05, .15, 0, s * .16);
  }
}

export const inst = (geo, material, list, shadow = true) => {           // list of [x, y, z, ry, scale]
  const m = new THREE.InstancedMesh(geo, material, list.length), t = new THREE.Matrix4();
  list.forEach(([x, y, z, ry = 0, s = 1], i) => m.setMatrixAt(i, t.compose(V.set(x, y, z), Q.setFromEuler(Eu.set(0, ry, 0)), S.setScalar(s))));
  m.castShadow = m.receiveShadow = shadow; return m;
};
export const glowTexture = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.18, 'rgba(255,255,255,.75)'); g.addColorStop(.45, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return t = new THREE.CanvasTexture(c); }; })();
