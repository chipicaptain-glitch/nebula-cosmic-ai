// Phra Pathom Chedi and everything on its terraces, in metres, ground level y = 0.
// Local axes: x = the temple's own east, -z = its north. The group is turned 9.5 degrees like the real one.
import * as THREE from 'three';
import { Parts, lathe, faces, mat, thaiRoof, buddha, inst, glowTexture, U } from './kit.js';
import { room, recline, seated, kneel, table, lotus, pointed, roomMat } from './precinct.js';

export const TURN = 9.5 * Math.PI / 180;
const T = 5, TAU = Math.PI * 2;                 // terrace height
const C = { white: '#efebe2', cream: '#e8dfc6', stone: '#b9b2a4', brick: '#a9604b', gold: '#e0a63c', orange: '#d8842f', green: '#34603f', red: '#8f2a22' };

/* Outline traced from a far, nearly level photograph and scaled so the top is 120.45 m, the square
   throne 28.1 m a side and the rim under the bell 235.5 m around. [radius, height] */
const ring = (R, y, r, n = 7) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / (n - 1); return [R + r * Math.cos(a), y + r * Math.sin(a)]; });
const BASE = [[45.9, 12.4], [44.7, 15.2], [44.7, 15.5], [43.6, 15.6], ...ring(42.8, 16.7, 1), [42.5, 17.8], [41.8, 18], ...ring(41, 19, .95), [40.4, 20], ...ring(39.4, 20.9, .85), [39, 21.8], [38.4, 21.9], [38.4, 22.4],
  ...ring(36.6, 23.4, .92), [36.3, 24.4], [35.5, 24.5], [35.3, 24.9]];
const BELL = [[35, 24.9], [34.1, 25.3], [33.2, 26.4], [32, 28.2], [30.9, 30.3], [29.7, 32.7], [28.6, 35.1], [27.6, 37.5], [26.7, 39.8], [25.9, 42], [25.1, 44.1], [24.2, 46.1], [23.1, 48], [21.8, 49.8], [20.2, 51.5], [18.3, 53], [16, 54.3], [13.4, 55.2], [10, 55.8], [0, 56]];
const NR = 27, R0 = 70.8, R1 = 109.2;
const rr = y => 9.75 + (2.25 - 9.75) * (y - R0) / (R1 - R0);
const SPIRE = (() => {
  const p = [[11.4, 68.6], [11.6, 69], [11.5, 69.7], [10.7, 69.9], [10.5, 70.7], [rr(R0), 70.8]], h = (R1 - R0) / NR;
  for (let i = 0; i < NR; i++) { const y = R0 + i * h, k = rr(y) / 9.75; for (let j = 0; j <= 6; j++) { const a = -Math.PI / 2 + Math.PI * j / 6; p.push([rr(y + h * .45) - .1 + (.34 + .22 * k) * Math.cos(a), y + h * .45 + h * .4 * Math.sin(a)]); } }
  p.push([2.2, 109.3], [2.35, 109.8], [2.1, 111], [1.6, 112.6], [1.15, 113.6], [1.25, 113.9], [1.3, 114.2], [.8, 114.5], [.55, 114.9], [0, 115]);
  return p;
})();

const TILE = {                                    // glazed tiles, weathering, floodlight
  pars: `uniform float uXray;
    vec3 tileTone(vec2 c, float amt) { float a = h21(c), b = h21(c + 17.); return mix(vec3(1.), mix(vec3(.80, .74, .66), vec3(1.16, 1.12, 1.0), a) * mix(vec3(1.), vec3(1.05, .93, .82), b), amt); }`,
  color: `{ float ang = atan(vW.z, vW.x) * 6.2831853, R = length(vW.xz); float v = vT.y * 100.; float N = 110.;
      vec2 q = vec2(ang * N / 6.2831853, vT.y / .42); float fw = max(fwidth(q.y), fwidth(fract(ang / 6.2831853 * 1.) * 0. + q.x)); float k = 1. - smoothstep(.25, .9, fw);
      diffuseColor.rgb *= tileTone(floor(q), .75 * k);
      vec2 g = abs(fract(q) - .5); diffuseColor.rgb *= 1. - .16 * k * smoothstep(.42, .5, max(g.x, g.y));
      vec3 an = abs(normalize(vNW)); float w2 = smoothstep(.35, .65, an.x / (an.x + an.z + 1e-4));
      #define N3(f, s) mix(vn(vW.xy * vec2(f, f * s) + 7.), vn(vW.zy * vec2(f, f * s) + 31.), w2)
      float big = N3(.09, .7) * .5 + N3(.31, .8) * .3 + N3(1.1, .9) * .2; diffuseColor.rgb *= mix(vec3(.88, .83, .78), vec3(1.10, 1.09, 1.05), big);
      float mot = N3(1.7, 1.) * .6 + N3(4.3, 1.) * .4; diffuseColor.rgb *= 1. - .13 * smoothstep(.55, .8, mot) + .06 * smoothstep(.45, .2, mot); }`,
  rough: `roughnessFactor = clamp(roughnessFactor + .22 * (vn(vW.xz * 1.7 + vW.y) - .5), .16, 1.);`,
  emit: `{ vec3 n = normalize(vNW); vec3 out2 = normalize(vec3(vW.x, 0., vW.z)); vec3 L = normalize(out2 * .86 + vec3(0., -.5, 0.));
      float d = max(dot(n, L), 0.) * .9 + max(dot(n, normalize(out2 + vec3(0., .25, 0.))), 0.) * .55 + .06; d *= mix(1.15, .8, smoothstep(10., 110., vW.y)); d *= .86 + .14 * sin(atan(vW.z, vW.x) * 12.);
      totalEmissiveRadiance += pow(diffuseColor.rgb, vec3(1.15)) * vec3(1.52, .96, .38) * d * uNight * mix(.50, .30, uFair); }`,
};
const LIT = k => ({ emit: `{ vec3 n = normalize(vNW); float d = .45 + .35 * max(-n.y, 0.) + .35 * (1. - abs(n.y)); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.25, .86, .5) * d * uNight * ${k.toFixed(2)} * exp(-max(vW.y - 5., 0.) * .035); }` });

export function temple() {
  const root = new THREE.Group(); root.rotation.y = TURN;
  const xray = { value: 0 };
  const tile = mat({ roughness: .34, metalness: .04, envMapIntensity: 1.1 }, TILE), wall = mat({ roughness: .82, side: THREE.DoubleSide }, LIT(.42)), roof = mat({ roughness: .5, side: THREE.DoubleSide }, {
    color: `{ vec2 q = vec2(dot(vW.xz, vec2(.7, .71)) * 3.2, vW.y * 6.); float k = 1. - smoothstep(.2, .8, fwidth(q.y)); diffuseColor.rgb *= 1. - .22 * k * smoothstep(.6, 1., fract(q.y)); diffuseColor.rgb *= .88 + .24 * vn(vW.xz * 1.3); }`, ...LIT(.28) });
  const goldM = mat({ roughness: .28, metalness: .85, envMapIntensity: 1.5 }, { emit: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .75, .35) * uNight * .75;' });
  const cut = tile.onBeforeCompile; tile.onBeforeCompile = s => { cut(s); s.uniforms.uXray = xray; };
  const add = m => (root.add(m), m);

  /* ---------- the stupa ---------- */
  const st = new Parts();
  st.add(lathe(BASE, 160), '#dba05a'); st.add(lathe(BELL, 160), '#e8b26a');
  const thr = 14.05, sq = (h0, y0, h1, y1, c) => { const p = (h, y) => [[-h, y, -h], [h, y, -h], [h, y, h], [-h, y, h]], a = p(h0, y0), b = p(h1, y1), F = []; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.push([c, a[j], a[i], b[i], b[j]]); } st.add(faces(F)); };
  sq(thr, 49, 13.6, 59.6, '#dca45e'); sq(13.6, 59.6, 13.2, 59.9, '#e6b06a'); sq(13.2, 59.9, 12.2, 61.2, '#cf944f'); sq(12.2, 61.2, 12.1, 64.3, '#d99f58'); sq(12.1, 64.3, 12.8, 64.7, '#e6b06a'); sq(12.8, 64.7, 12.8, 65.4, '#e6b06a'); sq(12.8, 65.4, 0, 65.5, '#dca45e');
  st.lathe([[8.2, 65.4], [8.2, 68.8]], '#5a3318', 48);
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU; st.push(Math.cos(a) * 10.1, 65.4, Math.sin(a) * 10.1).lathe([[1, 0], [.95, .3], [.72, .5], [.7, 2.6], [.95, 2.9], [1, 3.3]], '#e0a660', 12).pop(); }
  st.add(lathe(SPIRE, 72), '#dc9f57');
  const stupa = add(st.mesh(tile)); stupa.name = 'stupa';
  const cloth = new Parts(); cloth.add(lathe([[11.15, 66.1], [11.35, 66.7], [11.15, 67.4]], 64), '#f2c21c'); add(cloth.mesh(mat({ roughness: .7, side: THREE.DoubleSide }, LIT(1))));

  /* crown: a trident finial with leaf blades in tiers */
  const cr = new Parts(); cr.cyl(.28, .12, 5, C.gold, 0, 114.7, 0, 8);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + k * .5, r = 1.15 - k * .28; cr.push(0, 115.2 + k * 1.05, 0, a); cr.add(new THREE.TorusGeometry(r * .62, .075, 5, 9, Math.PI * .75), C.gold, r * .55, 0, 0, 0, 0, -1.1); cr.add(new THREE.ConeGeometry(.11, .7, 5), C.gold, r * .98, .8, 0, 0, 0, -.2); cr.pop(); }
  cr.lathe([[.1, 118.6], [.5, 118.9], [.42, 119.3], [.2, 119.6], [.12, 120], [0, 120.45]], C.gold, 10); add(cr.mesh(goldM));

  /* vents on the four faces of the bell, and the small holes round its shoulder */
  const vt = new Parts();
  const leaf = s => { const h = new THREE.Shape(); h.moveTo(0, 1.7 * s); h.bezierCurveTo(.5 * s, 1 * s, 1.15 * s, .5 * s, .95 * s, -.35 * s); h.bezierCurveTo(.8 * s, -1.05 * s, .3 * s, -1.2 * s, 0, -1.35 * s); h.bezierCurveTo(-.3 * s, -1.2 * s, -.8 * s, -1.05 * s, -.95 * s, -.35 * s); h.bezierCurveTo(-1.15 * s, .5 * s, -.5 * s, 1 * s, 0, 1.7 * s); return h; };
  for (let i = 0; i < 4; i++) { vt.push(0, 0, 0, i * Math.PI / 2); vt.add(new THREE.ExtrudeGeometry(leaf(1.15), { depth: .35, bevelEnabled: true, bevelSize: .18, bevelThickness: .15, bevelSegments: 2, curveSegments: 8 }), '#f3f0e8', 0, 38, 27.35, -.38); vt.add(new THREE.ExtrudeGeometry(leaf(.58), { depth: .1, bevelEnabled: false }), '#17120e', 0, 37.93, 27.9, -.38); vt.pop(); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU + .04, y = i % 2 ? 48.2 : 46.3, r = i % 2 ? 22.95 : 24.1; vt.add(new THREE.CircleGeometry(.26, 8), '#2a1a10', Math.cos(a) * (r + .1), y, Math.sin(a) * (r + .1), 0, Math.PI / 2 - a, 0); }
  add(vt.mesh(mat({ roughness: .6, side: THREE.DoubleSide }, LIT(1)), false));

  /* dark tile wall with arched merlons, golden niches */
  const dk = new Parts(); dk.add(lathe([[46.6, 9.4], [46.6, 9.9], [46.3, 10], [46.3, 11.7], [46.7, 11.9], [46.7, 12.4], [45.4, 12.4]], 160), '#8f4a2e');
  add(dk.mesh(mat({ roughness: .4 }, { color: `{ float a = atan(vW.z, vW.x); vec2 q = vec2(a * 46.3 / .42, vW.y / .16); q.x += .5 * mod(floor(q.y), 2.); float k = 1. - smoothstep(.2, .8, fwidth(q.y)); vec2 g = abs(fract(q) - .5); diffuseColor.rgb *= 1. - .35 * k * smoothstep(.36, .5, max(g.x, g.y)); diffuseColor.rgb *= .8 + .45 * mix(.5, h21(floor(q)), k); }`, ...LIT(1.1) })));
  const ms = new THREE.Shape(); ms.moveTo(-.98, 0); ms.lineTo(-.98, .55); ms.bezierCurveTo(-.95, .95, -.6, .9, -.6, 1.15); ms.bezierCurveTo(-.5, 1.6, .5, 1.6, .6, 1.15); ms.bezierCurveTo(.6, .9, .95, .95, .98, .55); ms.lineTo(.98, 0);
  const mg = new Parts(); mg.add(new THREE.ExtrudeGeometry(ms, { depth: .5, bevelEnabled: false, curveSegments: 5 }), '#9a4f33', 0, 0, -.25); mg.add(new THREE.ExtrudeGeometry(ms, { depth: .06, bevelEnabled: false, curveSegments: 5 }), '#b5673f', 0, .12, .25, 0, 0, 0, .66);
  const NM = 138; add(inst(mg.geometry(), mat({ roughness: .4 }, LIT(1.1)), Array.from({ length: NM }, (_, i) => { const a = i / NM * TAU; return [Math.sin(a) * 46.35, 12.4, Math.cos(a) * 46.35, a]; })));
  const ni = new Parts();
  for (let i = 0; i < 4; i++) {
    ni.push(0, 0, 0, i * Math.PI / 2 + Math.PI / 4).push(0, 14.2, 44.6);
    ni.box(3.6, .6, 2.4, C.gold); for (const s of [-1, 1]) ni.box(.55, 3.2, 2, C.gold, s * 1.4, .6, 0); ni.box(2.4, 3.2, .3, '#4a1a16', 0, .6, -.6);
    ni.add(faces([[C.gold, [-2, 3.8, 1.1], [2, 3.8, 1.1], [0, 6.6, 1.1]], [C.gold, [2, 3.8, 1.1], [2, 3.8, -1.6], [0, 6.6, -1.6], [0, 6.6, 1.1]], [C.gold, [-2, 3.8, -1.6], [-2, 3.8, 1.1], [0, 6.6, 1.1], [0, 6.6, -1.6]]]));
    ni.add(new THREE.ConeGeometry(.18, 1.6, 6), C.gold, 0, 7.2, .9); ni.push(0, .8, .3); const b = new Parts(); buddha(b, '#f0b84a'); ni.add(b.geometry(), 0, 0, 0, 0, 0, 0, 0, 2.2); ni.pop().pop().pop();
  }
  add(ni.mesh(goldM));

  /* ---------- white plinth, upper walk, inner court ---------- */
  const w = new Parts();
  w.add(lathe([[50.6, T], [50.6, 5.5], [50, 5.7], [49.9, 6.3], [49.5, 6.5], [49.4, 8], [49.8, 8.2], [50, 8.6], [49.6, 8.8], [49.4, 9], [49.4, 10.6], [49.9, 10.8], [49.9, 11.1], [48.9, 11.1], [48.9, 9.45], [46.4, 9.4]], 128), C.white);
  const NP = 48;
  for (let i = 0; i < NP; i++) { const a = (i + .5) / NP * TAU; w.push(Math.sin(a) * 49.4, 0, Math.cos(a) * 49.4, a).box(1.1, 2.3, 1.1, C.white, 0, 8.9, 0).box(1.35, .25, 1.35, C.white, 0, 11.2, 0).box(1.25, 3.2, .9, C.white, 0, 5.3, .3).pop(); const e = i / NP * TAU; w.push(Math.sin(e) * 49.42, 0, Math.cos(e) * 49.42, e).box(4, .85, .16, i % 2 ? '#6b4a35' : '#5e6b58', 0, 9.4, 0).pop(); }
  const pot = new Parts(), urn = new Parts(), lp = new Parts();
  pot.lathe([[.32, 0], [.6, .5], [.62, .75], [.5, .8]], '#2f2a26', 10); pot.add(new THREE.IcosahedronGeometry(.62, 1), '#4d7a3a', 0, 1.25, 0, 0, 0, 0, 1, .85); urn.lathe([[.4, 0], [.75, .35], [.8, .75], [.6, 1.05], [.55, 1.15], [0, 1.1]], '#eceae4', 12);
  lp.lathe([[.3, 0], [.32, .5], [.12, .7], [.08, 3.9], [.14, 4.1], [.03, 5.1]], C.gold, 8); for (const s of [-1, 1]) lp.add(new THREE.SphereGeometry(.17, 8, 6), '#fff6df', s * .55, 3.55, 0).box(1.2, .06, .06, C.gold, 0, 3.8);
  const at = (n, r, off, k) => Array.from({ length: n }, (_, i) => (i + off) / n * TAU).filter(k || (() => true)).map(a => [Math.sin(a) * r, T, Math.cos(a) * r, a]);
  add(inst(pot.geometry(), wall, at(56, 51.6, .5, a => Math.round(a / TAU * 56 - .5) % 3 !== 0))); add(inst(urn.geometry(), wall, at(56, 51.7, .5, a => Math.round(a / TAU * 56 - .5) % 3 === 0))); add(inst(lp.geometry(), wall, at(20, 52.6, .5)));
  /* floors */
  const fl = new Parts();
  fl.add(lathe([[57.4, T + .02], [46, T + .02]], 96), '#a79c88'); fl.add(lathe([[53.4, T + .05], [50.4, T + .05]], 96), '#9a6250'); fl.add(lathe([[89.45, T], [63, T]], 128), '#ae6a56');
  const paving = mat({ roughness: .9 }, { color: `{ vec2 q = vW.xz / .62; float k = 1. - smoothstep(.15, .7, fwidth(q.x) + fwidth(q.y)); vec2 g = abs(fract(q) - .5); diffuseColor.rgb *= 1. - .2 * k * smoothstep(.43, .5, max(g.x, g.y)); diffuseColor.rgb *= .84 + .3 * mix(.5, h21(floor(q)), k * .7) + .1 * vn(vW.xz * .12); }`, ...LIT(.5) });
  add(fl.mesh(paving));

  /* ---------- the round gallery: arcades both sides, niches, two-tier roof ---------- */
  const N = 96, gap = 8.2;                                                // gap = half width left open for each vihara
  const open = (a, r) => { const q = ((a + Math.PI / 4) % (Math.PI / 2) + Math.PI / 2) % (Math.PI / 2) - Math.PI / 4; return Math.abs(q) * r < gap; };
  const arcs = [0, 1, 2, 3].map(i => [i * Math.PI / 2 + gap / 61, (i + 1) * Math.PI / 2 - gap / 61]);
  const arch = (W, H, r, h, d) => { const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(-W / 2, H); s.lineTo(W / 2, H); s.lineTo(W / 2, 0); s.lineTo(r, 0); s.lineTo(r, h); s.absarc(0, h, r, 0, Math.PI, false); s.lineTo(-r, 0); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 9 }); };
  const bay = (R, dir) => { const p = new Parts(), W = TAU * R / N + .06; p.add(arch(W, 4.5, W * .31, 2.3, .5), C.white, 0, .5, -.25); p.push(W / 2, .5, dir * .38).lathe([[.42, 0], [.42, .25], [.3, .4], [.27, 3.5], [.4, 3.75], [.42, 4.05]], '#d6d3cd', 10).pop(); return p.geometry(); };
  const bays = (R, dir) => Array.from({ length: N }, (_, i) => (i + .5) / N * TAU).filter(a => !open(a, R)).map(a => [Math.sin(a) * R, T, Math.cos(a) * R, a]);
  add(inst(bay(64, 1), wall, bays(64, 1))); add(inst(bay(57.2, -1), wall, bays(57.2, -1)));
  const ga = new Parts(), gr = new Parts();
  for (const [a, b] of arcs) {
    const L = (p, c, P = ga) => P.add(lathe(p, 40, a, b), c);
    L([[64.9, T], [64.9, T + .5], [56.4, T + .5], [56.4, T]], '#cfc8ba'); L([[60.9, T + .5], [60.9, 9.6]], C.white); L([[60.3, 9.6], [60.3, T + .5]], C.white);
    L([[64.3, 9.5], [64.7, 9.7], [64.9, 10.1], [56.2, 10.1], [56.5, 9.7], [57, 9.5]], C.white); L([[63.1, 11.2], [63.1, 12.1]], C.white); L([[58.2, 12.1], [58.2, 11.2]], C.white); L([[60.9, 14.55], [60.9, 14.9], [60.3, 14.9], [60.3, 14.55]], '#f6f3ea');
    const slope = (r0, y0, r1, y1, q) => { const m = t => [r0 + (r1 - r0) * t, y0 + (y1 - y0) * t], pr = (s, e) => r0 > r1 === true || true ? [m(s), m(e)] : 0; for (const [s, e, c] of [[0, q, C.green], [q, 1 - q, C.orange], [1 - q, 1, C.green]]) { const p = pr(s, e); L(r0 > 60.6 ? p : p.reverse(), c, gr); } };
    slope(65.7, 10, 63.1, 11.3, .26); slope(55.5, 10, 58.2, 11.3, .26); slope(63.9, 11.9, 60.7, 14.6, .15); slope(57.4, 11.9, 60.5, 14.6, .15);
  }
  add(ga.mesh(wall));
  const bg = new Parts(), bs = new Parts(); buddha(bg, '#e8a93a'); bg.box(1, .001, .7, C.gold); buddha(bs, '#e8a93a', true); const out = bays(62.2, 1).map(([x, y, z, a]) => [x, T + 1.35, z, a]);
  add(inst(bg.geometry(), goldM, out.filter((_, i) => i % 5 !== 2).map(q => [...q, 2.05]))); add(inst(bs.geometry(), goldM, out.filter((_, i) => i % 5 === 2).map(q => [...q, 2.75])));
  const pd = new Parts(); pd.box(1.7, .35, 1.3, C.white).box(1.4, .3, 1.05, C.white, 0, .35).box(1.6, .2, 1.2, C.white, 0, .65); add(inst(pd.geometry(), wall, out.map(q => [q[0], T + .5, q[2], q[3]])));

  /* ---------- the four viharas ---------- */
  const gd = new Parts(), rm = new Parts(), vihara = (ry, field, border, north, inside) => {
    ga.push(0, T, 0, ry); gr.push(0, T, 0, ry);
    const z0 = 54.2, z1 = north ? 75 : 74, mid = (z0 + z1) / 2, L = z1 - z0, W = 13;
    ga.box(W, .7, L + 3, '#d9d3c6', 0, 0, mid); const bl = north ? 10.4 : L - 7, bz = north ? z0 + 1.8 + bl / 2 : mid - .6; ga.box(north ? 7 : 5.4, .35, .8, '#cfc8ba', 0, 0, mid + L / 2 + 1.9); if (north) { ga.box(W - 2.4, 7.2, bl, C.white, 0, .7, bz); ga.box(W - 1.6, 1.1, bl + .8, C.white, 0, .7, bz); }
    else {                                                                // a real room: door to the outside, barred windows, a coffered ceiling
      const win = [mid - 5, mid - 1, mid + 3], w = W - 2.4; rm.push(0, T, 0, ry).push(0, 0, bz); room(rm, w, bl, 7.2, .4, .7, { front: [[0, 2.6, 0, 3.9]], right: win.map(z => [bz - z, 1.3, 1.7, 4.9]), left: win.map(z => [z - bz, 1.3, 1.7, 4.9]) }, C.white); for (const q of [-1, 1]) for (const z of win) for (const k of [-.32, 0, .32]) rm.box(.08, 3.2, .06, '#6d3b28', q * (w / 2 - .2), 2.4, z - bz + k);
      for (const q of [-1, 1]) { rm.box((w - 2.6) / 2, .9, .4, C.white, q * (w + 2.6) / 4, .7, bl / 2 + .18); for (const k of [-1, 1]) rm.box(.4, .9, bl + .8, C.white, q * (w / 2 + .2), .7, 0); rm.box(1.25, 3.7, .1, '#7a2f22', q * 1.95, .75, bl / 2 + .25); } rm.box(w - .7, .06, bl - .7, '#a84a3f', 0, .7, 0).box(w - .7, .12, bl - .7, '#54201c', 0, 7.5, 0); for (let i = 0; i < 5; i++) rm.box(w - .8, .2, .22, '#7b3429', 0, 7.32, (i - 2) * bl / 5.4); for (let i = 0; i < 12; i++) rm.box(.42, .04, .42, '#c9973a', (i % 4 - 1.5) * 2.3, 7.46, (Math.floor(i / 4) - 1) * bl / 3.6); pointed(rm, 2.6, 4.2, .34, '#f3efe6', 0, .7, bl / 2 + .02, .3);
      gd.push(0, T, 0, ry).push(0, .76, bz); inside(rm, gd, w, bl); gd.pop().pop(); rm.pop().pop();
    }
    for (const s of [-1, 1]) for (const z of north ? [mid - 6, mid - 2.4] : [mid - 5, mid - 1, mid + 3]) ga.box(.3, 3.2, 1.3, '#6d3b28', s * (W / 2 - 1.15), 2.4, z).box(.5, .35, 1.9, C.white, s * (W / 2 - 1.15), 5.7, z);
    for (const e of north ? [z0 + .8] : [z0 + .8, z1 - .9]) for (const x of [-5, -2.2, 2.2, 5]) { ga.box(.95, 7.4, .95, C.white, x, .7, e); ga.box(1.25, .7, 1.25, C.white, x, .7, e); ga.box(1.2, .5, 1.2, C.white, x, 7.5, e); }
    ga.box(W - 1.5, .7, 1.1, C.white, 0, 7.9, z0 + .8); if (!north) { ga.box(W - 1.5, .7, 1.1, C.white, 0, 7.9, z1 - .9);  }
    gr.push(0, 0, mid + (north ? -1.2 : 0)); thaiRoof(gr, { openEnd: north, w: W + 3.2, len: L + 2.6 - (north ? 2.6 : 0), y: 8.2, rise: 7.4, tiers: 3, step: 2.3, drop: .95, field, border, ...ry === Math.PI / 2 ? { gable: '#d6ab45' } : {} }); gr.pop();
    if (north) {                                                        // tall arched front that shelters Phra Ruang Rojanarit
      const p = '#f0e2e0', f = z1 - 2.5;
      const s = new THREE.Shape(); s.moveTo(-4.7, 0); s.lineTo(-4.7, 10.2); s.lineTo(-5.4, 10.6); s.bezierCurveTo(-3.6, 12.2, -1.5, 15.2, 0, 19); s.bezierCurveTo(1.5, 15.2, 3.6, 12.2, 5.4, 10.6); s.lineTo(4.7, 10.2); s.lineTo(4.7, 0); s.lineTo(3.1, 0); s.lineTo(3.1, 8.2); s.bezierCurveTo(2.9, 10.2, .9, 11.2, 0, 13.4); s.bezierCurveTo(-.9, 11.2, -2.9, 10.2, -3.1, 8.2); s.lineTo(-3.1, 0);
      ga.add(new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: .16, bevelThickness: .16, bevelSegments: 1, curveSegments: 12 }), p, 0, .7, f + .6);
      const fr = (k, d, z, c) => { const q = new THREE.Shape(); const X = v => v * k; q.moveTo(X(-3.1) - d, 0); q.lineTo(X(-3.1) - d, 8.2); q.bezierCurveTo(-2.9 - d, 10.3 + d * .5, -.9 - d * .7, 11.4 + d, 0, 13.5 + d * 2.1); q.bezierCurveTo(.9 + d * .7, 11.4 + d, 2.9 + d, 10.3 + d * .5, 3.1 + d, 8.2); q.lineTo(3.1 + d, 0); q.lineTo(3.1, 0); q.lineTo(3.1, 8.2); q.bezierCurveTo(2.9, 10.2, .9, 11.2, 0, 13.4); q.bezierCurveTo(-.9, 11.2, -2.9, 10.2, -3.1, 8.2); q.lineTo(-3.1, 0); ga.add(new THREE.ExtrudeGeometry(q, { depth: .35, bevelEnabled: false, curveSegments: 12 }), c, 0, .7, z); };
      fr(1, .75, f + 2.2, '#fbf3f0'); fr(1, .38, f + 2.5, '#e3cfcb');
      for (const x of [-4.4, 4.4]) ga.box(.9, 10.6, .7, '#f7ecea', x, .7, f + 2.2).box(1.2, .5, 1, p, x, 10.9, f + 2.2).add(new THREE.ConeGeometry(.24, 2, 5), p, x * 1.13, 12.3, f + 1.6);
      for (let i = 1; i < 9; i++) for (const q of [-1, 1]) { const t = i / 9; ga.add(new THREE.ConeGeometry(.16, .75, 4), '#fbf3f0', q * 5.3 * Math.pow(1 - t, 1.25), 11.6 + 8 * t, f + 1.4, 0, 0, q * -.6); }
      ga.cyl(.2, .03, 3, p, 0, 19.4, f + 1.3, 6);
      ga.add(faces([['#6a2f28', [-3.4, .7, f - 5.4], [3.4, .7, f - 5.4], [3.4, 12.4, f - 5.4], [-3.4, 12.4, f - 5.4]], ['#5d2a24', [-3.4, 12.4, f - 5.4], [3.4, 12.4, f - 5.4], [3.4, 13.8, f + .8], [-3.4, 13.8, f + .8]], ['#8b4a3c', [-3.3, .7, f - 5.4], [-3.3, 12, f - 5.4], [-3.3, 12, f + .6], [-3.3, .7, f + .6]], ['#8b4a3c', [3.3, .7, f + .6], [3.3, 12, f + .6], [3.3, 12, f - 5.4], [3.3, .7, f - 5.4]]]));
      for (const x of [-6.35, 6.35]) { const o = Math.sign(x); ga.box(3.7, 8.6, 5.4, p, x, .7, f - 1.9); for (const [y, h, e] of [[6, .3, .3], [6.3, .35, .5], [8.7, .3, .3], [9, .4, .6]]) ga.box(3.7 + e, h, 5.4 + e, '#f7ecea', x, y, f - 1.9); for (const q of [-1.5, 1.5]) ga.box(.55, 5.3, .4, '#f7ecea', x + q, .7, f + .9).box(.75, .7, .6, '#f7ecea', x + q, .7, f + .9); ga.box(1.3, 3.2, .1, '#4d2c22', x, 1.4, f + .82); ga.push(x, 1.4, f + .82); pointed(ga, 1.3, 3.5, .26, '#fbf3f0', 0, 0, 0, .2); ga.pop();
        for (const [y, w] of [[6.65, 1.95], [9.4, 2.05]]) for (const q of [-1, 1]) ga.add(new THREE.ConeGeometry(.17, y > 9 ? 2.6 : 1.5, 5), p, x + q * w, y + (y > 9 ? 1.2 : .7), f + 1); const w0 = 1.95;
        for (const [y0, y1, z0, z1, k] of [[6.65, 8.1, f + 1.3, f + .82, .9], [9.4, 12.4, f + 1, f - 1.6, 1]]) gr.add(faces([[border, [x - w0 * k, y0, z0], [x + w0 * k, y0, z0], [x + w0 * k, y1, z1], [x - w0 * k, y1, z1]], [field, [x - 1.35 * k, y0 + (y1 - y0) * .16, z0 - (z0 - z1) * .16 + .05], [x + 1.35 * k, y0 + (y1 - y0) * .16, z0 - (z0 - z1) * .16 + .05], [x + 1.35 * k, y0 + (y1 - y0) * .86, z0 - (z0 - z1) * .86 + .05], [x - 1.35 * k, y0 + (y1 - y0) * .86, z0 - (z0 - z1) * .86 + .05]]]));
        gr.add(faces([[border, [x + w0, 9.4, f - 4.8], [x - w0, 9.4, f - 4.8], [x - w0, 12.4, f - 1.6], [x + w0, 12.4, f - 1.6]]])); ga.add(faces([[p, [x + o * w0, 9.4, f + 1], [x + o * w0, 9.4, f - 4.8], [x + o * w0, 12.4, f - 1.6]], [p, [x + o * w0, 9.4, f - 4.8], [x + o * w0, 9.4, f + 1], [x + o * w0, 12.4, f - 1.6]]])); ga.box(4.1, .3, .3, '#fbf3f0', x, 12.35, f - 1.6); }
      const g = new Parts(); g.push(0, T + .7, f - 2.6); const b = new Parts(); buddha(b, '#f2b23c', true);
      g.lathe([[1.7, 0], [1.75, .4], [1.35, .6], [1.45, 1], [1.2, 1.15]], C.gold, 20); g.add(b.geometry(), 0, 0, 1.1, 0, 0, 0, 0, 7.42);
      const mo = new THREE.Shape(); mo.moveTo(-2.5, 0); mo.lineTo(-2.5, 6.4); mo.bezierCurveTo(-2.4, 8.4, -.8, 9, 0, 11.4); mo.bezierCurveTo(.8, 9, 2.4, 8.4, 2.5, 6.4); mo.lineTo(2.5, 0); mo.lineTo(1.85, 0); mo.lineTo(1.85, 6.2); mo.bezierCurveTo(1.8, 7.7, .6, 8.2, 0, 9.6); mo.bezierCurveTo(-.6, 8.2, -1.8, 7.7, -1.85, 6.2); mo.lineTo(-1.85, 0);
      g.add(new THREE.ExtrudeGeometry(mo, { depth: .4, bevelEnabled: false, curveSegments: 10 }), C.gold, 0, .2, -2); g.pop(); const m = add(g.mesh(goldM)); m.rotation.y = ry;
    }
    ga.pop(); gr.pop();
  };
  const G2 = '#f0b440', altar = (a, w, d, h, z, c = '#8e2f27') => { a.push(0, .76, z).box(w, h, d, c).box(w + .2, .14, d + .2, C.gold, 0, h).box(w + .2, .12, d + .2, C.gold, 0, 0).pop(); };
  vihara(Math.PI, '#3d6b45', '#c8662e', true);
  vihara(Math.PI / 2, '#c65a2c', C.green, false, (a, g, w, d) => {        // east: the seated Buddha before a dark arch, red carpet
    const z = -d / 2; a.add(new THREE.BoxGeometry(5.6, .05, 7.5), '#b3262c', 0, .8, .6); a.push(0, .7, z + .42); pointed(a, 4.4, 6, .5, '#f4e4de', 0, 0, 0, .25); a.pop(); a.push(0, .7, z + .37); pointed(a, 4.4, 6, 0, '#1c2529', 0, 0, 0, .1); a.pop(); altar(a, 3.6, 2, 1.3, z + 1.7); seated(g, 3.5, '#8a6a34', 0, 1.44, z + 1.55, '#8a6a34'); a.push(0, .76, 0); for (const x of [-2.6, 0, 2.6]) table(a, x, 0, z + 3.7, 1.9); a.pop();
  });
  vihara(0, '#c65a2c', C.green, false, (a, g, w, d) => {                  // south: the Buddha teaching the first five disciples
    const z = -d / 2; altar(a, 3.4, 2, 1.1, z + 1.7); seated(g, 3.3, G2, 0, 1.24, z + 1.55); a.box(8.2, .3, 1.6, '#8e2f27', 0, .76, z + 4.4).box(8.3, .06, 1.7, C.gold, 0, 1.04, z + 4.4); for (let i = 0; i < 5; i++) { g.push((i - 2) * 1.55, .34, z + 4.4, Math.PI - (i - 2) * -.14); kneel(g, 0, 0, 0, G2, 1.05); g.pop(); } a.push(0, .76, 0); table(a, 0, 0, z + 6.3, 2.2); a.pop();
  });
  vihara(-Math.PI / 2, '#c65a2c', C.green, false, (a, g, w, d) => {       // west: the reclining Buddha, head to the north, mourners at the front (length cut to the hall)
    const z = -d / 2; altar(a, 9.6, 2.5, .95, z + 1.8); g.push(0, 0, z + 1.8); recline(g, 9.2, G2, 1.13); g.pop(); for (let i = 0; i < 24; i++) a.box(.3, .42, .06, i % 2 ? C.gold : '#c9892c', -4.6 + i * .4, 1.9 - .35, z + 3.1); a.box(9.4, .28, 1.1, '#8e2f27', 0, .76, z + 4.5).box(9.5, .06, 1.2, C.gold, 0, 1.02, z + 4.5); for (let i = 0; i < 4; i++) { g.push((i - 1.5) * 1.7, .32, z + 4.5, Math.PI); kneel(g, 0, 0, 0, G2, .95); g.pop(); } a.push(0, .76, 0); for (const x of [-2.8, 2.8]) table(a, x, 0, z + 6.6, 1.8); a.pop();
  });
  { const L = []; for (const a of [Math.PI / 2, 0, -Math.PI / 2]) for (const [r, k] of [[59.8, .85], [64, .75], [68, .5]]) L.push([Math.sin(a + TURN) * r, T + 6.6, Math.cos(a + TURN) * r, 4.6, k]);          // three lamps under each ceiling
    const g = add(gd.mesh(roomMat(L, { roughness: .3, metalness: .45, envMapIntensity: .8 }, .9))), r = add(rm.mesh(roomMat(L))); g.name = 'statues'; r.name = 'rooms'; }

  /* ---------- outer terrace: retaining wall, balustrade, 24 bell towers, stairs ---------- */
  w.add(lathe([[91.2, 0], [91.2, .7], [90.4, 1], [90, 3.9], [90.5, 4.2], [90.5, 4.7], [89.4, 4.9], [89.4, 5]], 160), C.cream);
  const nb = 176, bal = new Parts(); bal.box(TAU * 89.6 / nb + .02, .22, .5, C.cream, 0, 1, 0).box(TAU * 89.6 / nb + .02, .2, .5, C.cream, 0, 0, 0); for (let i = -2; i <= 2; i++) bal.box(.24, .85, .24, C.cream, i * .62, .18, 0);
  const stair = [[Math.PI, 6.5], [0, 5.5], [-Math.PI / 2, 5.5]];                                                      // the east side opens on to the platform in precinct.js
  const nearStair = a => (a - Math.PI / 2 > -.362 && a - Math.PI / 2 < .43) || stair.some(([s, hw]) => { let d = Math.abs(a - s) % TAU; d = Math.min(d, TAU - d); return d * 89.6 < hw + .4; });
  const ba = Array.from({ length: nb }, (_, i) => i / nb * TAU).filter(a => !nearStair(a));
  add(inst(bal.geometry(), wall, ba.map(a => [Math.sin(a) * 89.7, T, Math.cos(a) * 89.7, a])));
  const post = new Parts(); post.box(.8, 1.5, .8, C.cream).lathe([[.42, 1.5], [.5, 1.7], [.2, 2.1], [.05, 2.6]], C.cream, 8); add(inst(post.geometry(), wall, ba.filter((_, i) => i % 6 === 0).map(a => [Math.sin(a) * 89.7, T, Math.cos(a) * 89.7, a])));
  for (const [ry, hw] of stair) {
    const n = 26, far = 103.6, north = ry === Math.PI; w.push(0, 0, 0, ry);
    for (let i = 0; i < n; i++) { const h = T * (n - i) / n, z = 89 + (i + .5) * (far - 89) / n, m = north ? 7 : 1; for (let k = 0; k < m; k++) w.box(hw * 2 / m, h, (far - 89) / n + .02, north ? ['#eceeec', '#d5dbdb', '#c3cbcc', '#e2e5e3', '#b7c1c4'][(i * 7 + k * 3 + (i * k) % 4) % 5] : i % 2 ? '#c9c5bc' : '#bcb8ae', (k + .5 - m / 2) * hw * 2 / m, 0, z); if (north) w.box(hw * 2, .035, .05, '#f6f7f5', 0, h - .015, z + (far - 89) / n / 2 - .01); }
    for (const s of [-1, 1]) {
      w.add(faces([[C.cream, [s * hw, 0, 88.6], [s * hw, 0, far], [s * hw, 1.2, far], [s * hw, T + 1.2, 88.6]], [C.cream, [s * (hw + 1.2), T + 1.2, 88.6], [s * (hw + 1.2), 1.2, far], [s * (hw + 1.2), 0, far], [s * (hw + 1.2), 0, 88.6]], [C.cream, [s * hw, T + 1.2, 88.6], [s * (hw + 1.2), T + 1.2, 88.6], [s * (hw + 1.2), 1.2, far], [s * hw, 1.2, far]]]));
      if (north) for (const [z, y, k] of [[89.4, T, 1], [94.6, T * .66, .8]]) { w.push(s * (hw + .6), y, z).box(1.5, 1.3, 1.6, '#efe9df').box(1.7, .2, 1.8, '#f6f1e9', 0, 1.3); for (let i = -3; i <= 3; i++) { const a = i * .3, r = (1.95 - Math.abs(i) * .16) * k; w.add(new THREE.CapsuleGeometry(.17 * k, r, 3, 6), '#f1ebe2', Math.sin(a) * r * .55, 1.5 + Math.cos(a) * r * .55, .35 - Math.abs(i) * .04, .12, 0, -a).add(new THREE.ConeGeometry(.12 * k, .55 * k, 5), '#f7f3ec', Math.sin(a) * (r + .42), 1.5 + Math.cos(a) * (r + .42), .3, 0, 0, -a).add(new THREE.SphereGeometry(1, 7, 5), '#e6dccd', Math.sin(a) * (r + .1), 1.5 + Math.cos(a) * (r + .1), .5, 0, 0, 0, .17 * k, .16 * k, .24 * k); } w.pop(); }
      for (const [z, y] of north ? [[far + .3, 0]] : [[88.8, T], [far + .3, 0]]) w.push(s * (hw + .6), y, z).box(1.7, 2.6, 1.7, C.cream).lathe([[1, 2.6], [1.1, 2.9], [.75, 3.2], [.8, 3.5], [.4, 3.9], [.42, 4.2], [.12, 4.9], [0, 5.6]], C.cream, 10).pop();
    }
    w.pop();
  }
  const bt = new Parts();                                                 // one bell pavilion
  bt.box(5.4, .5, 5.4, C.stone).box(4.7, .5, 4.7, C.stone, 0, .5); for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) bt.box(1, 4.6, 1, C.white, x, 1, z).box(1.2, .7, 1.2, C.white, x, 1, z);
  for (let i = 0; i < 4; i++) { bt.push(0, 1, 0, i * Math.PI / 2); bt.add(arch(2.6, 4.6, .98, 2.7, .7), C.white, 0, 0, 1.2); bt.add(faces([[C.white, [-2, 5.2, 2.15], [2, 5.2, 2.15], [0, 7.3, 2.15]], ['#dcd6c8', [2, 5.2, 2.15], [2, 5.2, 0], [0, 7.3, 0], [0, 7.3, 2.15]], ['#dcd6c8', [-2, 5.2, 0], [-2, 5.2, 2.15], [0, 7.3, 2.15], [0, 7.3, 0]]])); bt.add(new THREE.ConeGeometry(.12, 1.1, 5), C.white, 0, 7.7, 2.1); for (const s of [-1, 1]) bt.add(new THREE.ConeGeometry(.12, .9, 5), C.white, s * 2, 5.7, 2.1); bt.pop(); }
  bt.box(4.4, .45, 4.4, C.white, 0, 5.6); for (let i = 0; i < 5; i++) bt.box(3 - i * .5, .62, 3 - i * .5, C.white, 0, 7 + i * .55); bt.lathe([[.45, 9.6], [.55, 10], [.25, 10.5], [.3, 10.8], [.08, 11.8], [0, 13]], C.white, 8);
  bt.lathe([[.5, 2.9], [.42, 3.2], [.36, 3.9], [.15, 4.2], [.05, 4.8]], '#3c352a', 10);
  const towers = []; for (let q = 0; q < 4; q++) for (let i = 0; i < 6; i++) towers.push(q * Math.PI / 2 + (15 + i * 12) * Math.PI / 180);
  add(inst(bt.geometry(), wall, towers.map(a => [Math.sin(a) * 80.5, T, Math.cos(a) * 80.5, a])));

  add(w.mesh(wall)); add(ga.mesh(wall)); add(gr.mesh(roof));

  /* ---------- the replica of the first stupa, on the south side ---------- */
  const old = (P, c1, c2) => { P.lathe([[8.6, 0], [8.6, .8], [8, 1], [7.8, 2.6], [8.2, 2.8], [6.6, 3], [6.4, 3.6], [6.6, 5.2], [6, 7.6], [4.8, 9.4], [3, 10.4], [1.7, 10.7]], c1, 40); P.box(3.4, 1.6, 3.4, c2, 0, 10.2).box(2.8, 1.4, 2.8, c2, 0, 11.6); P.lathe([[1.35, 13], [1.5, 13.6], [1.45, 15.2], [1.1, 17], [.6, 18.4], [.15, 19], [.06, 20.4]], c2, 8); };

  /* the earlier stupa inside, shown by the look-inside view */
  const inn = new Parts(); inn.lathe([[21, 5], [21, 7], [19.6, 7.4], [19.4, 9.4], [20, 9.8], [17.4, 10.2], [17.6, 13], [16.9, 17.5], [14.6, 21.6], [11, 24.4], [6.6, 26], [4.6, 26.3]], '#b8674a', 64);
  inn.box(8, 2.6, 8, '#c4775a', 0, 25.6).box(6.8, 2.4, 6.8, '#b8674a', 0, 28.2); inn.lathe([[3.3, 30.4], [3.6, 31.6], [3.4, 34.6], [2.6, 38], [1.4, 40.6], [.4, 42], [.12, 44]], '#c4775a', 12);
  const inside = inn.mesh(mat({ roughness: .9 }, { color: `{ vec2 q = vec2(atan(vW.z, vW.x) * 24., vW.y / .5); q.x += .5 * mod(floor(q.y), 2.); vec2 g = abs(fract(q) - .5); diffuseColor.rgb *= (1. - .3 * smoothstep(.36, .5, max(g.x, g.y))) * (.8 + .4 * h21(floor(q))); }`, emit: 'totalEmissiveRadiance += diffuseColor.rgb * .22;' })); inside.visible = false; add(inside);

  /* ---------- lights at night ---------- */
  const lampP = [], lampC = [], L = (r, a, y, c) => { lampP.push(Math.sin(a) * r, y, Math.cos(a) * r); lampC.push(...new THREE.Color(c).toArray()); };
  for (let i = 0; i < 48; i++) L(52.4, i / 48 * TAU, 8.6, '#ffc36b'); for (let i = 0; i < 60; i++) L(76, i / 60 * TAU, 8.4, '#ffd08a'); L(0, 0, 120.6, '#ffe9b0');
  const pts = (P, col, size, fair) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: glowTexture() }, k: fair ? U.fair : U.night, uTime: U.time, size: { value: size }, lamp: U.lamp }, vertexShader: `attribute vec3 color; varying vec3 c; uniform float size, uTime, lamp; void main() { float tw = ${fair ? '.62 + .38 * sin(uTime * 3. + position.y * .55 + floor(position.x * 7.) )' : '1.'}; c = color * tw; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = clamp(size * lamp / -p.z, ${fair ? '3.2' : '2.0'}, 60.); }`, fragmentShader: 'varying vec3 c; uniform sampler2D map; uniform float k; void main() { if (k < .01) discard; gl_FragColor = vec4(c * texture2D(map, gl_PointCoord).a * k * 1.4, 1.); }' }); const o = new THREE.Points(g, m); o.frustumCulled = false; return o; };
  const lamps = add(pts(lampP, lampC, 2300, false));

  /* festival strings: every third ring, lines down the bell, the throne's edges, and the neon fans at the north stairs */
  const fp = [], fc = [], F = (x, y, z, c) => { fp.push(x, y, z); fc.push(...new THREE.Color(c).toArray()); }, hot = '#ff7a3c', warm = '#ffd27a';
  for (let k = 0; k <= NR; k += 3) { const y = R0 + k * (R1 - R0) / NR + .3, r = rr(y) + .7, n = Math.max(16, Math.round(r * 9)); for (let i = 0; i < n; i++) { const a = i / n * TAU; F(Math.cos(a) * r, y, Math.sin(a) * r, k % 2 ? hot : '#ff9d55'); } }
  for (const [h, y] of [[13, 65.6], [12.4, 62.2], [13.3, 60.3]]) for (let i = 0; i < 26; i++) { const t = -h + 2 * h * i / 26; F(t, y, h, warm); F(-t, y, -h, warm); F(h, y, -t, warm); F(-h, y, t, warm); }
  for (let m = 0; m < 16; m++) { const a = (m + .5) / 16 * TAU; for (let i = 0; i < BELL.length - 7; i++) for (let j = 0; j < 3; j++) { const t = j / 3, r = BELL[i][0] + (BELL[i + 1][0] - BELL[i][0]) * t + .35, y = BELL[i][1] + (BELL[i + 1][1] - BELL[i][1]) * t; F(Math.cos(a) * r, y, Math.sin(a) * r, '#ffb35c'); } }
  for (const [r, y] of [[38.2, 23.4], [42.6, 19], [44.4, 16.7]]) for (let i = 0; i < 220; i++) { const a = i / 220 * TAU; F(Math.cos(a) * r, y, Math.sin(a) * r, warm); }
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; F(Math.cos(a) * .9, 119.5 + Math.sin(a) * .9, .3, '#ff5a3c'); }
  for (const s of [-1, 1]) for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; for (let j = 5; j < 32; j++) { const r = j * .36; F(s * 12.6 + Math.cos(a) * r, 6.5 + Math.sin(a) * r, -104, j > 20 ? '#ff4fa3' : '#ffd8f4'); } }
  const fair = add(pts(fp, fc, 620, true));

  /** 0 = whole, 1 = the outer stupa cut open on one side. */
  const planes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)];
  const look = on => { inside.visible = on; const p = on ? planes.map(q => q.clone().applyMatrix4(root.matrixWorld)) : null; root.traverse(o => { if (o.material && o !== inside && o !== lamps) { o.material.clippingPlanes = p; o.material.clipIntersection = true; o.material.clipShadows = true; if (o === stupa) o.material.side = on ? THREE.DoubleSide : THREE.FrontSide; o.material.needsUpdate = true; } }); fair.visible = !on; };
  return { root, look, old, towers, stupa };
}
