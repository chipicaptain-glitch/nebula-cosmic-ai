// The food delivery company of the game: บริษัท ครูไกด์ อิ่มอร่อย จำกัด. Its badge, its bag, its cap and its riders on the road.
// The face on the badge is Kru Guide of the owner's cartoon: brown hair, round glasses, light blue shirt. The bag is built like a Thai tiffin carrier: three tiers, a lid and a frame to carry it by.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const KRU = { full: 'บริษัท ครูไกด์ อิ่มอร่อย จำกัด', gold: '#ffb81c', navy: '#1b2a4a', cream: '#fff6df', red: '#d8322a', sky: '#8ec4ee', ink: '#211a2c' };
const TAU = Math.PI * 2;

/** The badge: a smiling teacher behind a bowl of rice, in a circle of radius r. */
export function badge(g, x, y, r) {
  g.save(); g.translate(x, y); g.scale(r, r); g.lineJoin = g.lineCap = 'round'; const oval = (a, b, w, h, from = 0, to = TAU) => { g.beginPath(); g.ellipse(a, b, w, h, 0, from, to); }, fill = c => { g.fillStyle = c; g.fill(); }, line = (w, c = KRU.ink) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(); }, arc = (a, b, w, h, up) => { oval(a, b, w, h, up ? Math.PI : 0, up ? TAU : Math.PI); };
  oval(0, 0, 1, 1); fill(KRU.navy); oval(0, 0, .92, .92); fill(KRU.cream); g.save(); oval(0, 0, .92, .92); g.clip();
  for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(0, .1); g.arc(0, .1, 2, i * TAU / 16, (i + .5) * TAU / 16); g.closePath(); fill('#ffe39a'); }
  g.beginPath(); g.moveTo(-.62, 1.2); g.quadraticCurveTo(-.62, .5, -.2, .36); g.lineTo(.2, .36); g.quadraticCurveTo(.62, .5, .62, 1.2); fill(KRU.sky); line(.055);
  oval(0, -.12, .6, .54); fill('#f6f6fb'); g.save(); oval(0, -.12, .6, .54); g.clip(); oval(.16, -.24, .66, .58); g.lineWidth = .2; g.globalAlpha = .3; g.strokeStyle = '#a9a3cf'; g.stroke(); g.globalAlpha = 1; for (const s of [-1, 1]) { oval(s * .36, .1, .12, .08); fill('#ffc9c4'); } g.restore();
  g.beginPath(); g.moveTo(-.6, .0); g.bezierCurveTo(-.7, -.86, .7, -.86, .6, .0); g.lineTo(.52, -.13); g.bezierCurveTo(.42, -.4, .2, -.42, 0, -.42); g.bezierCurveTo(-.2, -.42, -.42, -.4, -.52, -.13); g.closePath(); fill('#5a3d30'); line(.055); oval(0, -.12, .6, .54, -.1, Math.PI + .1); line(.055);
  for (const s of [-1, 1]) { oval(s * .22, -.08, .17, .17); fill('#ffffff'); line(.042); arc(s * .22, -.05, .075, .075, true); line(.042); g.beginPath(); g.moveTo(s * .11, -.31); g.quadraticCurveTo(s * .22, -.37, s * .33, -.31); line(.04); } g.beginPath(); g.moveTo(-.05, -.1); g.quadraticCurveTo(0, -.13, .05, -.1); line(.042);
  arc(0, .15, .17, .15); g.closePath(); fill('#8c2230'); g.save(); g.clip(); oval(0, .31, .12, .07); fill('#f08a86'); g.restore(); arc(0, .15, .17, .15); g.closePath(); line(.042);
  oval(0, .62, .5, .17, Math.PI, TAU); g.bezierCurveTo(.5, .6, -.5, .6, -.5, .62); fill('#ffffff'); line(.05); for (const [a, b] of [[-.2, .55], [.02, .52], [.22, .56], [-.06, .59], [.12, .6]]) { oval(a, b, .035, .018); fill('#e6e0d2'); }
  g.beginPath(); g.moveTo(-.56, .62); g.lineTo(.56, .62); g.quadraticCurveTo(.5, 1.0, 0, 1.02); g.quadraticCurveTo(-.5, 1.0, -.56, .62); fill(KRU.red); line(.055); g.beginPath(); g.moveTo(-.47, .74); g.quadraticCurveTo(0, .84, .47, .74); line(.045, '#ffd66b'); g.restore(); g.restore();
}
const words = (g, t, x, y, px, c, w, edge) => { g.font = `600 ${px}px Kanit, Sarabun, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; if (edge) { g.strokeStyle = edge; g.lineWidth = px * .17; g.strokeText(t, x, y, w); } g.fillStyle = c; g.fillText(t, x, y, w); };
export const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

let art; /** Two sewn-on patches side by side: the badge for the back, the company's name for the sides. */
const patches = () => art ||= (() => { const map = canvas(1024, 512, g => { for (const x of [0, 512]) { g.beginPath(); g.roundRect(x + 4, 4, 504, 504, 58); g.fillStyle = KRU.navy; g.fill(); g.beginPath(); g.roundRect(x + 18, 18, 476, 476, 46); g.fillStyle = KRU.cream; g.fill(); g.setLineDash([14, 10]); g.beginPath(); g.roundRect(x + 30, 30, 452, 452, 36); g.lineWidth = 4; g.strokeStyle = '#c98f12'; g.stroke(); g.setLineDash([]); }
  badge(g, 256, 176, 134); words(g, 'ครูไกด์', 256, 398, 92, KRU.navy, 440); words(g, 'อิ่มอร่อย', 256, 460, 50, KRU.red, 440); words(g, 'บริษัท', 768, 112, 50, KRU.navy, 420); words(g, 'ครูไกด์', 768, 236, 112, KRU.navy, 430); words(g, 'อิ่มอร่อย', 768, 362, 100, KRU.red, 430); words(g, 'จำกัด', 768, 446, 50, KRU.navy, 420); });
  return new THREE.MeshStandardMaterial({ map, roughness: .7, alphaTest: .5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 }); })();

const slab = (w, h, d, r, n) => { const s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; s.absarc(a, b, r, 0, TAU / 4); s.absarc(-a, b, r, TAU / 4, TAU / 2); s.absarc(-a, -b, r, TAU / 2, TAU * .75); s.absarc(a, -b, r, TAU * .75, TAU); const e = Math.min(.012, h * .3); return new THREE.ExtrudeGeometry(s, { depth: h - e * 2, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: n > 3 ? 2 : 1, curveSegments: n }).translate(0, 0, e).rotateX(-TAU / 4); };
export const SIZE = { w: .5, h: .47, d: .44 };
/** The bag itself, standing at 0 with its back towards -z. kind: called with 'cloth' or 'metal' before parts of that stuff are added. */
export function bag(P, fine = true, kind = () => { }) {
  const { w, h, d } = SIZE, n = fine ? 5 : 2, t = .142; kind('cloth'); for (let i = 0; i < 3; i++) { P.add(slab(w, t, d, .06, n), i === 1 ? '#ffc53d' : KRU.gold, 0, i * (t + .014), 0); if (i) P.add(slab(w + .012, .02, d + .012, .064, n), KRU.navy, 0, i * (t + .014) - .017, 0); }
  P.add(slab(w + .016, .034, d + .016, .066, n), KRU.navy, 0, h - .012, 0).add(slab(w - .03, .03, d - .03, .06, n), KRU.gold, 0, h + .02, 0); if (fine) P.add(slab(w + .006, .024, d + .006, .062, n), '#e4eaed', 0, .05, 0);
  kind('metal'); const X = w / 2 + .014, path = [[-X, .03], [-X, h - .02], [-X + .03, h + .05], [-.12, h + .095], [.12, h + .095], [X - .03, h + .05], [X, h - .02], [X, .03]].map(([x, y]) => new THREE.Vector3(x, y, 0)); P.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path, false, 'catmullrom', .15), fine ? 30 : 9, .0125, fine ? 7 : 3), '#c5cbd0'); kind('cloth'); P.add(new THREE.CapsuleGeometry(.021, .16, 3, fine ? 9 : 4).rotateZ(TAU / 4), KRU.navy, 0, h + .095, 0); return P;
}
/** The patches, as one shape that fits round the bag. */
export function sewn() {
  const { w, h, d } = SIZE, quad = (s, k, m) => { const g = new THREE.PlaneGeometry(s, s), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (u.getX(i) + k) / 2); return g.applyMatrix4(m); }, at = (ry, x, y, z, rx = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).setPosition(x, y, z);
  return mergeGeometries([quad(.365, 0, at(Math.PI, 0, .235, -d / 2 - .02)), quad(.33, 1, at(TAU / 4, w / 2 + .03, .235, 0)), quad(.33, 1, at(-TAU / 4, -w / 2 - .03, .235, 0)), quad(.3, 0, at(Math.PI, 0, h + .052, 0, -TAU / 4))]);
}
export const cloth = () => patches();

/** Riders of the company going about the town with everybody else's traffic. */
export function makeRiders({ cars, fleet, Person, dress, ride, scene, looks, me }, n, far) {
  const L = Array.from({ length: n }, (_, i) => { const c = cars.add('rider'), o = { c, p: null }; Person.make(looks[(i * 3 + 2) % looks.length], '#ffffff').then(p => { o.p = p; p.root.visible = false; dress(p, '', 'food', 7, 2); scene.add(p.root); }).catch(() => 0); return o; });
  return { L, tick(dt) { for (const { c, p } of L) if (p) { const d = Math.hypot(c.car.x - me.x, c.car.z - me.z), on = c.car.show && d < far; p.root.visible = on; if (on) { p.lod(d < 12 ? 0 : d < 32 ? 1 : 2); ride(p, c.car, fleet, false, dt); } } } };
}
