// Walking people. Bodies and movements: Microsoft Rocketbox avatar library (MIT licence), re-coloured and slimmed down for the web.
import * as THREE from 'three';
import { U } from './kit.js';
import { level, free } from './lite.js';
import { LOOK } from './look.js';

const base = new URL('../people/', import.meta.url), cache = new Map();
const cut = async name => { const { head, data } = await (await fetch(new URL(name, base))).json(); return [head, Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer, 0]; };
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

const moves = g => once('moves-' + g, async () => {
  const [h, b, o] = await cut(`moves-${g}.json`), n = h.names.length;
  for (const c of Object.values(h.clips)) { c.Q = new Int16Array(b, o + c.q, c.n * n * 4); c.R = new Int16Array(b, o + c.r, c.n * 3); c.T = (c.n - 1) / c.fps; c.slide = [0, 2].map(k => (c.R[(c.n - 1) * 3 + k] - c.R[k]) / (c.n - 1)); }
  h.high = h.clips.idle.R[1] / 5000; return h;
});
const body = id => once(id, async () => {
  const [[h, b, o0], pic] = await Promise.all([cut(id + '.json'), fetch(new URL((level ? 'lite/' : '') + id + '.webp', base)).then(r => r.blob()).then(x => createImageBitmap(x, { imageOrientation: 'flipY', premultiplyAlpha: 'none' }))]); let o = o0; const v = h.verts, take = (A, n) => { const a = new A(b, o, n); o += Math.ceil(a.byteLength / 4) * 4; return a; };
  const P = Float32Array.from(take(Int16Array, v * 3), x => x / 1e4), N = take(Int8Array, v * 3), T = take(Uint16Array, v * 2), SI = take(Uint8Array, v * 4), SW = take(Uint8Array, v * 4), tri = [h.tris, ...h.lod].map(n => take(Uint16Array, n * 3)), at = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 3, true), uv: new THREE.BufferAttribute(T, 2, true), skinIndex: new THREE.BufferAttribute(SI, 4), skinWeight: new THREE.BufferAttribute(SW, 4, true) };
  h.first = tri[0];
  /* how much of each point belongs to the trunk: a vest covers that and leaves the arms free; and how big the head is, for hats */
  const trunk = new Set(h.bones.flatMap(([n], i) => /^B_(Pelvis|Spine\d?|[LR]_Clavicle)$/.test(n) ? [i] : [])), hd = h.bones.findIndex(b => b[0] === 'B_Head'), V = new Uint8Array(v), top = [-9, 0, 0, 0, 0], at0 = k => P[k * 3 + 1]; for (let i = 0; i < v; i++) { let w = 0, m = 0; for (let k = 0; k < 4; k++) { if (trunk.has(SI[i * 4 + k])) w += SW[i * 4 + k]; if (SI[i * 4 + k] === hd) m += SW[i * 4 + k]; } V[i] = Math.min(255, w); if (m > 128) top[0] = Math.max(top[0], at0(i)); } at.aV = new THREE.BufferAttribute(V, 1, true); const part = parts(h, T, SI, SW, v); at.aP = new THREE.BufferAttribute(part, 1); for (let i = 0; i < v; i++) if (at0(i) > top[0] - .1) { top[1] = Math.max(top[1], Math.abs(P[i * 3])); top[2] = Math.max(top[2], P[i * 3 + 2]); } h.top = { y: top[0], w: top[1], f: top[2] };
  const lods = tri.map((n, i) => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(n, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.4); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -.1, -1), new THREE.Vector3(1, 2.1, 1)); return g; });
  const map = new THREE.Texture(pic); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true; h.mean = shades(pic, T, part); free(map);
  const rest = tree(h.bones); rest[0].updateMatrixWorld(true); const Y = n => rest[h.bones.findIndex(b => b[0] === n)].getWorldPosition(new THREE.Vector3()).y; h.vest = [Y('B_Pelvis') - .05, Y('B_Neck') + .03]; { const W = h.top.waist = [0, -9, 9], y = h.vest[0] + .045; for (let i = 0; i < v; i++) if (at.aV.array[i] > 100 && Math.abs(P[i * 3 + 1] - y) < .06) { W[0] = Math.max(W[0], Math.abs(P[i * 3])); W[1] = Math.max(W[1], P[i * 3 + 2]); W[2] = Math.min(W[2], P[i * 3 + 2]); } } return { id, h, lods, map, inv: rest.map(b => b.matrixWorld.clone().invert()), moves: await moves(id[0]) };
});
/* which garment each point belongs to: 1 shirt, 2 trousers or skirt, 3 shoes. A garment is one or more pieces of the skin that hang together; the bones that move a piece tell what it is. */
const parts = (h, T, SI, SW, v) => {
  const up = Uint16Array.from({ length: v }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, I = h.first; for (let i = 0; i < I.length; i += 3) { const a = top(I[i]); up[top(I[i + 1])] = a; up[top(I[i + 2])] = a; }
  const kind = h.bones.map(([n]) => /Foot|Toe/.test(n) ? 3 : /Thigh|Calf/.test(n) ? 2 : /Spine[12]|Clavicle|Arm|Hand|Neck/.test(n) ? 1 : 0), sum = new Map(), out = new Uint8Array(v); for (let i = 0; i < v; i++) { if (T[i * 2] / 65535 > .6655) continue; const r = top(i); let s = sum.get(r); if (!s) sum.set(r, s = [0, 0, 0, 0]); for (let k = 0; k < 4; k++) s[kind[SI[i * 4 + k]]] += SW[i * 4 + k]; } for (let i = 0; i < v; i++) { const s = sum.get(top(i)); if (s && T[i * 2] / 65535 <= .6655) out[i] = s[3] > s[1] && s[3] > s[2] ? 3 : s[2] > s[1] ? 2 : 1; } return out; };
/* how light each garment is by itself, so that a new colour comes out right on a black shirt too */
const shades = (pic, T, part) => { const c = document.createElement('canvas'); c.width = 96; c.height = 64; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(pic, 0, 0, 96, 64); const D = g.getImageData(0, 0, 96, 64).data, S = [0, 0, 0], N = [0, 0, 0]; for (let i = 0; i < part.length; i++) { const k = part[i] - 1; if (k < 0) continue; const q = (Math.min(63, Math.floor(T[i * 2 + 1] / 65535 * 64)) * 96 + Math.min(95, Math.floor(T[i * 2] / 65535 * 96))) * 4; if (D[q + 3] > 225) continue; S[k] += .3 * (D[q] / 255) ** 2.2 + .59 * (D[q + 1] / 255) ** 2.2 + .11 * (D[q + 2] / 255) ** 2.2; N[k]++; } return S.map((s, i) => Math.max(.012, N[i] ? s / N[i] : .2)); };
const tree = rows => { const B = rows.map(([name, p, x, y, z, a, b, c, w, s]) => { const o = new THREE.Bone(); o.name = name; o.position.set(x / 100, y / 100, z / 100); o.quaternion.set(a, b, c, w); return o; }); rows.forEach((r, i) => r[1] >= 0 && B[r[1]].add(B[i])); return B; };

const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
const skinMat = (map, tint) => {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .72, side: THREE.DoubleSide, alphaTest: .42, envMapIntensity: .8 }), t = { value: new THREE.Color(tint || '#fff') }, vest = { value: blank }, vk = { value: new THREE.Vector4(0, 0, 1, .46) }, lit = { value: 0 }, v4_ = () => ({ value: new THREE.Vector4() }), L = { top: v4_(), low: v4_(), shoe: v4_(), hair: v4_(), pat: v4_(), mean: { value: new THREE.Vector3(1, 1, 1) }, face: { value: blank }, none: blank };
  m.userData = { tint: t, vest, vk, lit, ...L }; m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTint: t, uNight: U.glow, uVest: vest, uVk: vk, uLit: lit, uPower: U.power, uTop: L.top, uLow: L.low, uShoe: L.shoe, uHair: L.hair, uPat: L.pat, uMean: L.mean, uFace: L.face });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aV, aP; varying vec3 vR, vRN; varying float vV, vPt; uniform vec4 uVk;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vR = position; vRN = normal; vV = aV; vPt = aP; transformed += normal * .013 * uVk.x * smoothstep(.45, .75, aV) * step(uVk.y, position.y) * step(position.y, uVk.z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint; uniform float uNight; varying vec3 vR, vRN; varying float vV; uniform sampler2D uVest; uniform vec4 uVk; uniform float uLit, uPower; ' + LOOK.pars)
    .replace('#include <map_fragment>', `#include <map_fragment>\n if (vMapUv.x < .6655) ${LOOK.body} else ${LOOK.head}
 if (uVk.x > .5 && vV > .55) { float hy = (vR.y - uVk.y) / (uVk.z - uVk.y), bk = vRN.z < 0. ? 1. : 0.; if (hy > 0. && hy < 1.) { vec4 c = texture2D(uVest, vec2((clamp(.5 + vR.x / uVk.w * (1. - 2. * bk), .002, .998) + bk) * .5, hy)); if (c.a > .5) diffuseColor = vec4(c.rgb, 1.); } }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (mix(vec3(.10, .095, .09), vec3(.22, .163, .10), uNight) + uLit * (.2 + .8 * uPower) * vec3(.40, .385, .36) * (.62 + .38 * clamp(vRN.y * .6 + .5, 0., 1.)));'); };
  m.customProgramCacheKey = () => 'person4'; return m;
};

const m1 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), a1 = new THREE.Vector3(), b1 = new THREE.Vector3(), c1 = new THREE.Vector3();
export class Person {
  static async make(id, tint) { const p = new Person(); p.kit = await body(id); p.build(tint); return p; }
  build(tint) {
    const { h, lods, map, inv, moves: M } = this.kit; this.root = new THREE.Group(); this.bones = tree(h.bones); this.root.add(this.bones[0]); this.mesh = new THREE.SkinnedMesh(lods[0], skinMat(map, tint)); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.boundingSphere = lods[0].boundingSphere; this.mesh.boundingBox = lods[0].boundingBox; this.root.add(this.mesh);
    this.mesh.bind(new THREE.Skeleton(this.bones, inv), new THREE.Matrix4()); this.high = this.bones[0].position.y; this.k = this.high / M.high; const at = new Map(M.names.map((n, i) => [n, i])); this.map = this.bones.map(b => at.has(b.name) ? at.get(b.name) * 4 : -1); this.by = Object.fromEntries(this.bones.map(b => [b.name, b])); this.cur = { c: M.clips.idle, t: Math.random() * 3 }; this.old = null; this.f = 1; this.name = 'idle'; this.level = 0; this.seat = 0; this.vest(null);
  }
  tint(c) { this.mesh.material.userData.tint.value.set(c); }
  /** Under a roof there is no sun: k = how much lamplight falls on the person, 0 outdoors. */
  lit(k) { this.mesh.material.userData.lit.value = k; }
  /** A working vest over the clothes: a picture, front in the left half and back in the right. null takes it off. */
  vest(tex) { const u = this.mesh.material.userData, [a, b] = this.kit.h.vest; u.vest.value = tex || blank; u.vk.value.set(tex ? 1 : 0, a, b, .46); }
  /** Fix a thing to a bone. Its place is given for the person standing at rest, feet at 0, facing +z. */
  hold(bone, o) { const i = this.bones.findIndex(b => b.name === bone); o.matrixAutoUpdate = false; o.updateMatrix(); o.matrix.premultiply(this.kit.inv[i]); this.bones[i].add(o); (this.worn ||= []).push(o); return o; }
  bare() { for (const o of this.worn || []) o.removeFromParent(); this.worn = []; }
  /** Switch movement with a short cross-fade; walking and running keep the same foot in front. */
  play(name, fade = .22) { if (this.name === name) return; const c = this.kit.moves.clips[name], g = n => n === 'walk' || n === 'run' || n === 'stroll'; this.old = this.cur; this.cur = { c, t: g(name) && g(this.name) ? this.old.t / this.old.c.T * c.T : 0 }; this.name = name; this.f = 0; this.fade = fade; }
  speed(name = this.name) { return this.kit.moves.clips[name].speed * this.k; }
  lod(i) { if (i !== this.level) { this.level = i; this.mesh.geometry = this.kit.lods[i]; } }
  /** rate: how fast the clip runs, 1 = as recorded. */
  tick(dt, rate = 1) {
    const s = this.cur, o = this.old; s.t = (s.t + dt * rate) % s.c.T; if (s.t < 0) s.t += s.c.T; if (o) { o.t = (o.t + dt * rate) % o.c.T; if (o.t < 0) o.t += o.c.T; this.f = Math.min(1, this.f + dt / this.fade); if (this.f >= 1) this.old = null; }
    const f = this.f * this.f * (3 - 2 * this.f), get = (s, m, q) => { const x = s.t * s.c.fps, i = Math.min(Math.floor(x), s.c.n - 2), w = x - i, n = this.kit.moves.names.length * 4, A = s.c.Q, a = i * n + m, b = a + n; let d = A[a] * A[b] + A[a + 1] * A[b + 1] + A[a + 2] * A[b + 2] + A[a + 3] * A[b + 3] < 0 ? -1 : 1; return q.set(A[a] * (1 - w) + A[b] * w * d, A[a + 1] * (1 - w) + A[b + 1] * w * d, A[a + 2] * (1 - w) + A[b + 2] * w * d, A[a + 3] * (1 - w) + A[b + 3] * w * d).normalize(); };
    this.bones.forEach((b, i) => { const m = this.map[i]; if (m < 0) return; get(s, m, b.quaternion); if (this.old) { get(o, m, q1); b.quaternion.copy(q1.slerp(b.quaternion, f)); } });
    const hip = (s, v) => { const x = s.t * s.c.fps, i = Math.min(Math.floor(x), s.c.n - 2), w = x - i, R = s.c.R, g = k => (R[i * 3 + k] * (1 - w) + R[i * 3 + 3 + k] * w), l = s.c.slide; return v.set((g(0) - R[0] - l[0] * x) / 5000, g(1) / 5000, (g(2) - R[2] - l[1] * x) / 5000); };
    hip(s, v1); if (this.old) v1.lerp(hip(o, v2), 1 - f); this.bones[0].position.copy(v1).multiplyScalar(this.k); this.bones[0].position.y += this.seat;
  }
  /** Bend an arm or leg so that its end reaches a point given in the person's own space; pole = which way the elbow or knee points. */
  reach(A, B, C, x, y, z, pole) {
    A = this.by[A]; B = this.by[B]; C = this.by[C]; this.root.updateWorldMatrix(true, false); this.bones[0].updateMatrixWorld(true); const T = v4.set(x, y, z).applyMatrix4(this.root.matrixWorld); a1.setFromMatrixPosition(A.matrixWorld); b1.setFromMatrixPosition(B.matrixWorld); c1.setFromMatrixPosition(C.matrixWorld); const l1 = a1.distanceTo(b1), l2 = b1.distanceTo(c1), d = Math.min(a1.distanceTo(T), (l1 + l2) * .999), dir = v1.copy(T).sub(a1).normalize(), p = v2.set(...pole).applyQuaternion(this.root.getWorldQuaternion(q1)); p.addScaledVector(dir, -p.dot(dir)).normalize(); const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), knee = v3.copy(a1).addScaledVector(dir, l1 * ca).addScaledVector(p, l1 * Math.sqrt(Math.max(0, 1 - ca * ca)));
    const turn = (o, from, to) => { o.parent.getWorldQuaternion(q1); q2.setFromUnitVectors(from.normalize(), to.normalize()); o.quaternion.premultiply(q1).premultiply(q2).premultiply(q1.invert()); };
    turn(A, b1.clone().sub(a1), knee.clone().sub(a1)); A.updateMatrixWorld(true); b1.setFromMatrixPosition(B.matrixWorld); c1.setFromMatrixPosition(C.matrixWorld); turn(B, c1.clone().sub(b1), T.clone().sub(b1)); B.updateMatrixWorld(true);
  }
  /** Close a hand round a bar. n = L or R; the bar runs outwards along (ax, -az), palm on top, fingers over the front. */
  grip(n, ax, az) {
    const e = n === 'L' ? 1 : -1, H = this.by[`B_${n}_Hand`], f = i => this.by[`B_${n}_Finger${i}`], at = o => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), Q = this.root.getWorldQuaternion(new THREE.Quaternion()), spin = (o, r) => { o.parent.getWorldQuaternion(q1); o.quaternion.premultiply(q1).premultiply(r).premultiply(q1.invert()); };
    H.updateMatrixWorld(true); const w = at(H), base = (k, d) => { k.normalize(); d.addScaledVector(k, -d.dot(k)).normalize(); return m1.makeBasis(k, d, v3.crossVectors(k, d)); };
    q2.setFromRotationMatrix(base(at(f(4)).sub(at(f(1))), at(f(2)).sub(w))).invert(); const D = new THREE.Vector3(e * az, -.32 * ax, ax).applyQuaternion(Q), r = new THREE.Quaternion().setFromRotationMatrix(base(new THREE.Vector3(e * ax, 0, -az).applyQuaternion(Q), D)).multiply(q2); spin(H, r); H.updateMatrixWorld(true);
    const X = new THREE.Vector3().crossVectors(D, v2.set(0, -1, 0).applyQuaternion(Q)).normalize(), bend = (o, a) => { spin(o, q2.setFromAxisAngle(X, a)); o.updateMatrixWorld(true); }; for (const i of [1, 2, 3, 4]) { bend(f(i), .95); bend(f(i + '1'), 1.2); bend(f(i + '2'), .7); } bend(f(0), .55); bend(f('01'), .35);
  }
  /** Two fingers up beside the face, palm to the front. */
  victory() {
    const at = o => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), H = this.by.B_L_Hand, f = i => this.by[`B_L_Finger${i}`], Q = this.root.getWorldQuaternion(new THREE.Quaternion()), base = (k, d) => { d.normalize(); k.addScaledVector(d, -k.dot(d)).normalize(); return m1.makeBasis(k, d, v3.crossVectors(k, d)); };
    H.updateMatrixWorld(true); q2.setFromRotationMatrix(base(at(f(4)).sub(at(f(1))), at(f(2)).sub(at(H)))).invert(); const r = new THREE.Quaternion().setFromRotationMatrix(base(v1.set(1, 0, 0).applyQuaternion(Q).clone(), v2.set(-.12, 1, .1).applyQuaternion(Q).clone())).multiply(q2); H.parent.getWorldQuaternion(q1); H.quaternion.premultiply(q1).premultiply(r).premultiply(q1.invert()); H.updateMatrixWorld(true); this.fist('L', [3, 4]);
  }
  /** Close a hand into a fist, the wrist left as it is; or only some of its fingers. */
  fist(n, L = [1, 2, 3, 4]) {
    const f = i => this.by[`B_${n}_Finger${i}`], at = o => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); this.by[`B_${n}_Hand`].updateMatrixWorld(true); const X = at(f(4)).sub(at(f(1))).normalize(), k = at(f('31')); X.multiplyScalar(Math.sign(k.clone().sub(at(f(3))).cross(at(f('32')).sub(k)).dot(X)) || 1); const bend = (o, a) => { o.parent.getWorldQuaternion(q1); o.quaternion.premultiply(q1).premultiply(q2.setFromAxisAngle(X, a)).premultiply(q1.invert()); o.updateMatrixWorld(true); }; for (const i of L) { bend(f(i), 1.25); bend(f(i + '1'), 1.5); bend(f(i + '2'), .9); } bend(f('01'), .6);
  }
  dispose() { this.root.removeFromParent(); this.mesh.skeleton.dispose(); this.mesh.material.dispose(); }
}
export const FOLK = ['m1', 'm2', 'm3', 'm4', 'm5', 'f1', 'f2', 'f3', 'f4', 'f5'];
export const LOOKS = { m1: 'เสื้อยืดดำ', m2: 'เสื้อลาย', m3: 'เสื้อเชิ้ต', m4: 'ชุดวอร์ม', m5: 'นักศึกษาชาย', f1: 'นักศึกษาหญิง', f2: 'เสื้อยืดเทา', f3: 'เสื้อสายเดี่ยว', f4: 'แจ็กเก็ตชมพู', f5: 'พยาบาล' };
