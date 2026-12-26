// People at the circuit: the same scanned characters as in the town game, frozen into two moments of a movement and swayed between them, so hundreds can stand there.
import * as THREE from 'three';
import { U } from './kit.js';
import { Person } from './people.js';

const v = new THREE.Vector3();
/** The body of a person at this very moment, as plain points. */
function freeze(p, lod) {
  p.lod(lod); p.root.updateMatrixWorld(true); p.mesh.skeleton.update(); const g = p.mesh.geometry, ix = g.index, used = new Map(), I = new Uint16Array(ix.count), P = [], N = [], T = [], uv = g.attributes.uv, nor = g.attributes.normal, w = new THREE.Vector3();
  for (let i = 0; i < ix.count; i++) { const k = ix.getX(i); if (!used.has(k)) { used.set(k, used.size); v.fromBufferAttribute(g.attributes.position, k); w.fromBufferAttribute(nor, k).multiplyScalar(.01).add(v); p.mesh.applyBoneTransform(k, v); p.mesh.applyBoneTransform(k, w); P.push(v.x, v.y, v.z); w.sub(v).normalize(); N.push(w.x, w.y, w.z); T.push(uv.getX(k), uv.getY(k)); } I[i] = used.get(k); } return { P, N, T, I };
}
const cloth = (map, sway) => { const m = new THREE.MeshStandardMaterial({ map, roughness: .75, side: THREE.DoubleSide, alphaTest: .42, envMapIntensity: .8 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uNight: U.night, uTime: U.time });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pos2; uniform float uTime; varying vec3 vC;').replace('#include <begin_vertex>', sway ? '#include <begin_vertex>\n { float h = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2))) * 4375.5), a = .5 - .5 * cos(uTime * (3.2 + h * 2.6) + h * 40.); transformed = mix(position, pos2, a); } vC = instanceColor;' : '#include <begin_vertex>\n vC = vec3(1.);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying vec3 vC;').replace('#include <map_fragment>', `#include <map_fragment>\n if (vMapUv.x < .6655) { diffuseColor.rgb *= mix(vC, vec3(1.), smoothstep(.80, .93, diffuseColor.a)); diffuseColor.a = 1.; }`).replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(.10, .095, .09), vec3(.42, .40, .38), uNight);'); }; m.customProgramCacheKey = () => 'fan' + sway; return m; };
const TINT = ['#ffffff', '#ffb9a0', '#bcd6ff', '#ffe28a', '#b8ecc6', '#e2c6f5', '#c9ccd0', '#ff8f7a'].map(c => new THREE.Color(c));

let forms = null;
/** Loads the characters once and keeps their poses. */
export async function people(ids) {
  forms = []; for (const id of ids) { const p = await Person.make(id, '#fff'); for (const [clip, a, b] of [['cheer', 1.0, 1.9], ['wave', .9, 1.35], ['idle', 1, 3.4]]) { if (clip === 'idle' && forms.length % 2) continue; p.play(clip, .01); p.tick(.02); p.cur.t = a; p.tick(0); const A = freeze(p, 2); p.cur.t = b; p.tick(0); const B = freeze(p, 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.P, 3)); g.setAttribute('pos2', new THREE.Float32BufferAttribute(B.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.T, 2)); g.setIndex(new THREE.BufferAttribute(A.I, 1)); forms.push({ g, m: cloth(p.kit.map, true), clip }); } p.dispose(); } return forms;
}
/** A crowd at these places. */
export function crowd(spots, max) {
  const root = new THREE.Group(); if (!forms) return root; const L = [...spots].sort((a, b) => a.w - b.w).slice(0, max), by = forms.map(() => []); L.forEach((s, i) => by[(i * 7 + (i / forms.length | 0)) % forms.length].push(s)); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3();
  by.forEach((S, i) => { if (!S.length) return; const f = forms[i], o = new THREE.InstancedMesh(f.g, f.m, S.length); S.forEach((s, j) => { o.setMatrixAt(j, M.compose(v.set(s.x, s.y + .05, s.z), q.setFromAxisAngle(up, s.yaw), one.setScalar(.95 + (j * 37 % 10) * .012))); o.setColorAt(j, TINT[(i + j * 3) % TINT.length]); }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; root.add(o); }); return root;
}
/** Someone at a tuk-tuk's handlebar, helmet on. */
export async function driver(id, S, colour) {
  const p = await Person.make(id, '#fff'); p.play('sit', .01); p.tick(.02); p.cur.t = 1; const [sx, sy, sz] = S.seat, c0 = p.kit.moves.clips.sit; p.seat = sy - c0.R[1] / 5000 * p.k; p.tick(0); const [ax, ay, az] = S.hands, [fx, fy, fz] = S.feet; for (const [n, e] of [['L', 1], ['R', -1]]) { p.reach(`B_${n}_UpperArm`, `B_${n}_Forearm`, `B_${n}_Hand`, e * ax - sx, ay, az - sz, [e * .8, -.6, -.3]); p.grip(n, ...S.bar); p.reach(`B_${n}_Thigh`, `B_${n}_Calf`, `B_${n}_Foot`, e * fx - sx, fy + .06, fz - sz, [e * .5, .5, 1]); }
  const A = freeze(p, 1), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.T, 2)); g.setIndex(new THREE.BufferAttribute(A.I, 1)); const o = new THREE.Group(), m = new THREE.Mesh(g, cloth(p.kit.map, false)); m.castShadow = true; o.add(m); o.position.set(sx, 0, sz);
  const c = new THREE.Vector3().setFromMatrixPosition(p.by.B_Head.matrixWorld), shell = new THREE.Mesh(new THREE.SphereGeometry(.158, 20, 14), new THREE.MeshStandardMaterial({ color: colour, roughness: .22, envMapIntensity: 1.2 })), visor = new THREE.Mesh(new THREE.SphereGeometry(.162, 18, 8, Math.PI * .18, Math.PI * .64, Math.PI * .36, Math.PI * .24), new THREE.MeshStandardMaterial({ color: '#0b0e11', roughness: .06, envMapIntensity: 1.4 })); shell.scale.set(.94, 1.06, 1.12); visor.scale.copy(shell.scale); for (const s of [shell, visor]) { s.position.set(c.x, c.y + .085, c.z + .035); s.castShadow = true; o.add(s); } p.dispose(); return o;
}
