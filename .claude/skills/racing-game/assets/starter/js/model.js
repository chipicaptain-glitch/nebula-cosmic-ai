// Car bodies from a few outlines: side view, waist line, width and floor, plus panels laid on the skin.
// Plain standard materials and a normal texture, so a car can be saved as a GLB file for other programs.
// Every car faces +z, stands on y = 0, metres. x > 0 is its left side.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const mix = (a, b, t) => a + (b - a) * t, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** Smooth curve through [z, value] points that never swings past them. */
const curve = P => { const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return z => { if (z <= P[0][0]) return P[0][1]; if (z >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (z > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (z - P[i][0]) / h, a = t * t, b = a * t; return (2 * b - 3 * a + 1) * P[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * P[i + 1][1] + (b - a) * h * m[i + 1]; }; };

/** The skin of a car. skin(z, s) is a point on its left half: z along the car, s from 0 at the sill, 4 at the waist, 5 on the shoulder, 7 at the top of the side window, to 10 on the middle of the roof. */
export function skin(o) {
  const top = curve(o.top), belt = curve(o.belt), wide = curve(o.wide), base = curve(o.base), F = [0, .1, .45, .8, 1], X = [.93, .985, 1, .99, .955], cY = [.05, .45, .82, .95, .99, 1], hX = [.92, .82, .68, .5, .26, 0], hY = [.35, .62, .8, .92, .98, 1];
  const ring = z => {
    const T = top(z), B = Math.min(belt(z), T - .015), b = Math.min(base(z), B - .05), w = wide(z), r = o.roof, cabin = lim((T - B) / .34), P = F.map((f, i) => [w * X[i], mix(b, B, f)]), cX = [w * .925, mix(w * .925, r, .52), r, r * .88, r * .5, 0];
    for (let i = 0; i < 6; i++) P.push([mix(hX[i] * w, cX[i], cabin), mix(B, T, mix(hY[i], cY[i], cabin))]);                                       // bonnet shape where it is low, cabin shape where it is high
    if (o.bed && z > o.bed[0] && z < o.bed[1]) { const f = o.bed[2]; P.splice(5, 6, [w * .93, B + .015], [w * .86, B + .015], [w * .855, B - .03], [w * .85, f], [w * .42, f], [0, f]); }          // open load bed: [from, to, floor height]
    for (const a of o.arch) { const d = Math.abs(z - a), R = o.R + .075; if (d < R) { const y = o.R + Math.sqrt(R * R - d * d) - .005; for (let i = 0; i < 4; i++) P[i][1] = Math.max(P[i][1], Math.min(y + i * .012, B - .06 + i * .01)); } }          // wheel arches
    return P; };
  return (z, s) => { const P = ring(z), i = Math.min(Math.floor(s), 9), f = s - i; return [mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f), z]; };
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
const mesh = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };

/** Collects parts by surface: paint, glass, trim (any dull colour), metal, head, tail. */
export class Body {
  constructor() { this.parts = {}; }
  add(surface, geo, color = '#fff', [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], [sx = 1, sy = sx, sz = sx] = []) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3); g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)));
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); (this.parts[surface] ||= []).push(g); return this;
  }
  /** Box: width, height, depth, colour, centre x, BOTTOM y, centre z. */
  box(surface, w, h, d, color, x = 0, y = 0, z = 0, turn) { return this.add(surface, new THREE.BoxGeometry(w, h, d), color, [x, y + h / 2, z], turn); }
  /** The same box on both sides. */
  pair(surface, w, h, d, color, x, y, z) { return this.box(surface, w, h, d, color, x, y, z).box(surface, w, h, d, color, -x, y, z); }
  ball(surface, r, color, at, size) { return this.add(surface, new THREE.SphereGeometry(r, 16, 10), color, at, [], size); }
  tube(surface, points, r, color) { return this.add(surface, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .2), points.length * 5, r, 7), color); }
  /** Revolve [radius, y] points round the upright axis. */
  spin(surface, points, color, n = 24, at, turn) { return this.add(surface, new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), n), color, at, turn); }

  /** The whole outer skin with closed ends and dark wheel wells. */
  hull(skin, o, n = 54) {
    const zs = new Set(o.top.map(p => p[0])); for (let i = 0; i <= n; i++) zs.add(mix(o.z0, o.z1, i / n)); for (const a of o.arch) for (const f of [-1, -.94, -.75, -.4, 0, .4, .75, .94, 1]) zs.add(a + f * (o.R + .075)); for (const e of o.bed?.slice(0, 2) || []) { zs.add(e - .004); zs.add(e + .004); }
    const Z = [...zs].filter(z => z >= o.z0 && z <= o.z1).sort((a, b) => a - b).filter((z, i, A) => !i || z - A[i - 1] > .003), P = [], I = [], m = 11;
    for (const q of [1, -1]) { const k = P.length / 3; for (const z of Z) for (let s = 0; s < m; s++) { const p = skin(z, s); P.push(p[0] * q, p[1], z); } for (let i = 0; i < Z.length - 1; i++) for (let s = 0; s < m - 1; s++) { const a = k + i * m + s, b = a + 1, c = a + m, d = c + 1; q > 0 ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); } }
    for (const front of [0, 1]) { const z = front ? o.z1 : o.z0, k = P.length / 3, L = []; for (let s = 0; s < m; s++) L.push(skin(z, s)); for (let s = m - 2; s >= 0; s--) { const p = skin(z, s); L.push([-p[0], p[1], z]); } P.push(0, (L[0][1] + L[m - 1][1]) / 2, z); for (const p of L) P.push(...p); for (let i = 1; i <= L.length; i++) { const j = i % L.length + 1; front ? I.push(k, k + i, k + j) : I.push(k, k + j, k + i); } }
    this.add('paint', mesh(P, I)); const w = Math.max(...o.wide.map(p => p[1])); this.box('trim', w * 1.66, .28, o.z1 - o.z0 - .5, '#0b0c0d', 0, o.low ?? .2, 0);
    for (const a of o.arch) for (const s of [-1, 1]) this.add('trim', new THREE.CylinderGeometry(o.R + .07, o.R + .07, .34, 16, 1, true, 0, Math.PI), '#08090a', [s * (w - .22), o.R, a], [0, 0, Math.PI / 2]); return this;
  }
  /** A panel lying on the skin, on both sides: from z0 to z1 at its lower edge s0, from z0t to z1t at its upper edge s1. */
  panel(skin, surface, z0, z1, s0, s1, { color = { glass: '#0b1013', head: '#f4f8fa', tail: '#b00a0a', trim: '#121416', metal: '#c9cdd0' }[surface] || '#fff', z0t = z0, z1t = z1, up = surface === 'glass' ? .013 : .02 } = {}) {
    const nz = 10, ns = 4; for (const q of [1, -1]) { const P = [], I = [];
      for (let j = 0; j <= ns; j++) for (let i = 0; i <= nz; i++) { const f = j / ns, z = mix(mix(z0, z0t, f), mix(z1, z1t, f), i / nz), s = mix(s0, s1, f), p = skin(z, s), a = skin(z + .01, s), h = Math.min(s + .1, 9.99), b = skin(z, h), e = skin(z, h - .1), u = [a[0] - p[0], a[1] - p[1], .01], v = [b[0] - e[0], b[1] - e[1]]; let N = [-u[2] * v[1], u[2] * v[0], u[0] * v[1] - u[1] * v[0]]; const l = (N[0] * .6 + N[1] < 0 ? -1 : 1) * (Math.hypot(...N) || 1); P.push((p[0] + N[0] / l * up) * q, p[1] + N[1] / l * up, z + N[2] / l * up); }
      for (let j = 0; j < ns; j++) for (let i = 0; i < nz; i++) { const a = j * (nz + 1) + i, b = a + 1, c = a + nz + 1, d = c + 1; q > 0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); } this.add(surface, mesh(P, I), color); } return this;
  }
  /** Rear wing: height, place, width, depth, height of the deck its posts stand on. */
  wing({ y, z, width, depth = .36, deck, posts = .42 }) { const s = new THREE.Shape(), c = depth; s.moveTo(-c / 2, 0); s.quadraticCurveTo(-c * .1, -.055, c / 2, .035); s.lineTo(c / 2, .05); s.quadraticCurveTo(-c * .1, -.012, -c / 2, .018); this.add('trim', new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -width / 2).rotateY(Math.PI / 2), '#141618', [0, y, z]).pair('paint', .02, .24, c + .1, '#fff', width / 2 + .01, y - .13, z); for (const q of [-1, 1]) this.add('trim', new THREE.BoxGeometry(.03, y - deck, .1), '#1c1e20', [q * posts, (y + deck) / 2, z + .1], [.14]); return this; }
  /** Splitter, side skirts and diffuser of a race car. */
  aero(o) { const w = Math.max(...o.wide.map(p => p[1])) * .97; this.box('trim', w * 1.78, .025, .5, '#101112', 0, .085, o.z1 - .16).pair('trim', .025, .11, .34, '#101112', w * .88, .09, o.z1 - .22).pair('trim', .09, .035, (o.arch[1] - o.arch[0]) * .72, '#111213', w - .02, .1, 0); const rear = o.base[0][1]; this.box('trim', w * 1.5, rear - .06, .12, '#0c0d0e', 0, .13, o.z0 + .1).box('trim', w * 1.42, .15, .03, '#141517', 0, rear - .02, o.z0 - .006); for (let i = -3; i <= 3; i++) this.box('trim', .018, rear - .1, .3, '#17181a', i * .19, .14, o.z0 + .13); return this.box('tail', .05, .11, .03, '#c00c0c', 0, rear, o.z0 - .025); }
  mirrors(skin, z, y) { const x = skin(z, 4.6)[0]; for (const q of [1, -1]) this.ball('paint', .1, '#fff', [(x + .13) * q, y, z], [1.1, .8, .62]); return this.pair('trim', .12, .04, .05, '#0c0d0e', x + .04, y - .06, z).pair('metal', .15, .1, .01, '#aab4bb', x + .13, y - .05, z - .06); }
  /** Door gaps: thin dark lines down the side at these z. */
  gaps(skin, L) { for (const z of L) this.panel(skin, 'trim', z - .006, z + .006, 1.2, 4.95, { color: '#101112', up: .004 }); return this; }
  /** A person with a helmet, sitting at [x, seat height, z]. */
  driver([x, y, z], suit = '#c4161c', helmet = '#ffffff') { return this.add('trim', new THREE.CapsuleGeometry(.17, .3, 5, 14), suit, [x, y + .32, z], [-.12], [1.12, 1, .82]).ball('trim', .15, helmet, [x, y + .78, z - .02], [.95, 1.08, 1.08]).add('glass', new THREE.SphereGeometry(.152, 16, 6, .75, 1.65, 1.2, .55), '#0b1013', [x, y + .78, z - .015], [], [.97, 1.08, 1.1]).tube('trim', [[x + .2, y + .5, z], [x + .29, y + .32, z + .16], [x + .15, y + .4, z + .42]], .05, suit).tube('trim', [[x - .2, y + .5, z], [x - .29, y + .32, z + .16], [x - .15, y + .4, z + .42]], .05, suit).tube('trim', [[x + .1, y + .08, z], [x + .13, y + .2, z + .32], [x + .12, y - .12, z + .5]], .07, suit).tube('trim', [[x - .1, y + .08, z], [x - .13, y + .2, z + .32], [x - .12, y - .12, z + .5]], .07, suit); }

  geometry(o) { const names = Object.keys(LOOK).filter(k => this.parts[k]), g = mergeGeometries(names.map(k => { const L = this.parts[k].map(p => { for (const a of Object.keys(p.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) p.deleteAttribute(a); return p; }), one = mergeGeometries(L); return k === 'paint' ? flatten(one, o) : one; }), true); g.userData.surfaces = names; return g; }
}

/* ---------- paint: one picture for the whole body ---------- */
// The picture is 1024 x 1728: left side, right side, top, then back and front. 190 dots to a metre: up to 5.3 m long, 2.3 m high.
export const PIC = { w: 1024, h: 1728, m: 190, right: 440, top: 880, ends: 1280 };
function flatten(g, o) {
  const P = g.attributes.position, U = g.attributes.uv, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), { w, h, m } = PIC;
  for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), end = Math.abs(n.z) > .74, up = Math.abs(n.y) > .7;
    const inner = end && n.z < 0 && (a.z + b.z + c.z) / 3 > o.z0 + .5;          // a wall that faces back but is not the tail, such as the end of a load bed: plain paint
    [a, b, c].forEach((p, k) => { const [x, y] = inner ? [520, PIC.ends + 8] : end ? [n.z < 0 ? 256 - p.x * m : 768 + p.x * m, h - 8 - p.y * m] : up ? [512 - p.z * m, (PIC.top + PIC.ends) / 2 + p.x * m] : n.x > 0 ? [512 - p.z * m, PIC.right - p.y * m] : [512 + p.z * m, PIC.top - p.y * m]; U.setXY(i + k, x / w, 1 - y / h); }); } return g;
}
const bright = c => { const n = parseInt(c.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 150; };
/** team: { name, no, a (body), b (second colour), c (thin line) } */
export function livery(team, car, size = 1024) {
  const el = document.createElement('canvas'), k = size / PIC.w; el.width = size; el.height = PIC.h * k; const g = el.getContext('2d'), { m } = PIC, Z = car.shape, len = Z.z1 - Z.z0, high = Math.max(...Z.belt.map(p => p[1])), ink = c => bright(c) ? '#14171a' : '#ffffff'; g.scale(k, k); g.fillStyle = team.a; g.fillRect(0, 0, PIC.w, PIC.h); g.textAlign = 'center'; g.textBaseline = 'middle';
  const plate = (x, y, r, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.roundRect(-r, -r * .82, r * 2, r * 1.64, r * .24); g.fill(); g.stroke(); g.fillStyle = '#111'; g.font = `600 ${r * 1.36}px Kanit, sans-serif`; g.fillText(team.no, 0, r * .12); g.restore(); }, word = (s, x, y, size, most, color) => { g.fillStyle = color; g.font = `600 ${size}px Kanit, sans-serif`; g.fillText(s, x, y, most); };
  for (const f of [0, 1]) {          // the two sides; the nose is on the left of the first one, on the right of the second
    const floor = f ? PIC.top : PIC.right, X = z => f ? 512 + z * m : 512 - z * m, Y = y => floor - y * m, poly = (color, ...p) => { g.fillStyle = color; g.beginPath(); p.forEach(([z, y], i) => g[i ? 'lineTo' : 'moveTo'](X(z), Y(y))); g.fill(); }; g.save(); g.beginPath(); g.rect(0, floor - 440, PIC.w, 440); g.clip();
    const e = Z.arch[0] - .12; poly(team.b, [-2.8, 0], [e - .32, 0], [e + .3, high * .65], [e - .1, 2.4], [-2.8, 2.4]); poly(team.c, [e - .32, 0], [e - .12, 0], [e + .5, high * .65], [e + .1, 2.4], [e - .1, 2.4], [e + .3, high * .65]); poly(team.b, [Z.z1 - len * .3, 0], [2.8, 0], [2.8, .34], [Z.z1 - len * .24, .25]); poly(team.c, [Z.z1 - len * .24, .25], [2.8, .34], [2.8, .39], [Z.z1 - len * .23, .31]);
    const r = Math.min(56, high * 60), pz = Z.arch.at(-1) - Z.R - .55, [nz, ny, nr] = car.number || [pz, high * .57, r / m], back = Z.arch[0] + Z.R + .16, room = pz - r / m - .06 - back; plate(X(nz), Y(ny), nr * m); if (!car.number) word(team.name, X(back + room / 2), Y(high * .6), 58, room * m, ink(team.a)); g.restore();
  }
  { const mid = (PIC.top + PIC.ends) / 2; for (const [w, c] of [[.36, team.c], [.3, team.b]]) { g.fillStyle = c; g.fillRect(0, mid - w * m, PIC.w, w * 2 * m); } plate(512 - (Z.z1 - len * .23) * m, mid, 46, -Math.PI / 2); }          // top: a wide stripe, and the number on the bonnet
  { g.fillStyle = team.b; g.fillRect(0, PIC.ends, 512, 448); word(team.name, 256, PIC.h - 8 - (car.nameAt || high * .6) * m, (car.nameSize || .26) * m, 190, ink(team.b)); g.fillStyle = team.a; g.fillRect(512, PIC.ends, 512, 448); g.fillStyle = team.b; g.fillRect(768 - .3 * m, PIC.ends, .6 * m, 448); }          // back, front
  car.livery?.(g, { team, plate, word, PIC }); const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ---------- materials, wheels, the finished car ---------- */
const LOOK = { paint: { roughness: .28, metalness: .15 }, glass: { vertexColors: true, roughness: .06, metalness: .1 }, trim: { vertexColors: true, roughness: .6 }, metal: { vertexColors: true, roughness: .22, metalness: .9 }, head: { vertexColors: true, roughness: .2, emissive: '#fff4da', emissiveIntensity: .35 }, tail: { vertexColors: true, roughness: .3, emissive: '#ff1408', emissiveIntensity: .1 } };
const shared = {}, look = k => { const m = new THREE.MeshStandardMaterial(LOOK[k]); m.name = k; if (k === 'paint') m.side = THREE.DoubleSide; return m; };
/** A racing wheel of radius 1 and width .64, axle along x. */
const wheel = () => { const b = new Body(), T = [[.68, .3], [.9, .33], [1, .23], [1, -.23], [.9, -.33], [.68, -.3]]; b.spin('trim', [...T].reverse(), '#121314').spin('trim', [[.69, -.23], [.69, .23]], '#2a2c2e'); for (const s of [1, -1]) { b.add('metal', new THREE.TorusGeometry(.67, .035, 6, 24), '#c9cdd0', [0, s * .295, 0], [Math.PI / 2]).add('metal', new THREE.CylinderGeometry(.15, .15, .06, 10), '#8d9296', [0, s * .256, 0]); for (let i = 0; i < 10; i++) { const a = Math.floor(i / 2) * Math.PI * .4 + (i % 2 ? .16 : -.16); b.box('metal', .1, .05, .58, '#bfc4c8', Math.sin(a) * .38, s * .243 - .025, Math.cos(a) * .38, [0, a, 0]); } } b.add('trim', new THREE.CylinderGeometry(.44, .44, .03, 16), '#55585b'); const g = b.geometry(); g.rotateZ(Math.PI / 2); return g; };

/** All parts of one kind of car, built from its data. Made once, shared by every car of that kind. */
const kits = new Map();
export function build(car) {
  if (kits.has(car)) return kits.get(car); const b = new Body(), o = car.shape;
  if (!car.open) { const s = skin(o); b.hull(s, o); for (const [surface, z0, z1, s0, s1, more] of car.panels || []) b.panel(s, surface, z0, z1, s0, s1, more); if (car.mirrors) b.mirrors(s, ...car.mirrors); if (car.gaps) b.gaps(s, car.gaps); if (car.aero) b.aero(o); }
  if (car.wing) b.wing(car.wing); car.extra?.(b); const g = b.geometry(o); g.computeBoundingSphere(); kits.set(car, g); return g;
}
export const forget = () => kits.clear();          // after the data was changed by hand

export class CarModel {
  constructor(car, team, { size = 1024, shadow = true } = {}) {
    const o = car.shape, g = build(car); this.car = car; this.root = new THREE.Group(); this.root.name = car.id; this.mats = g.userData.surfaces.map(k => k === 'paint' || k === 'tail' ? look(k) : shared[k] ||= look(k)); this.tail = this.mats[g.userData.surfaces.indexOf('tail')]; this.paint = this.mats[g.userData.surfaces.indexOf('paint')]; this.repaint(team, size);
    this.body = new THREE.Mesh(g, this.mats); this.body.name = 'body'; this.body.castShadow = shadow; this.body.receiveShadow = true; this.root.add(this.body); shared.wheel ||= wheel(); this.wheels = [];
    o.arch.forEach((z, a) => { const front = a === o.arch.length - 1, sides = front && car.oneFrontWheel ? [0] : [1, -1]; for (const q of sides) { const hub = new THREE.Group(), w = new THREE.Mesh(shared.wheel, shared.wheel.userData.surfaces.map(k => shared[k] ||= look(k))); hub.name = 'wheel_' + (front ? 'front' : 'rear') + (q > 0 ? '_left' : q < 0 ? '_right' : ''); w.scale.set(o.R * (car.tyre || 1), o.R, o.R); w.castShadow = shadow; hub.position.set(q * (car.track || Math.max(...o.wide.map(p => p[1])) - .17), o.R, z); hub.add(w); this.root.add(hub); this.wheels.push({ hub, w, front }); } });
  }
  repaint(team, size = 1024) { this.paint.map?.dispose(); this.paint.map = livery(team, this.car, size); this.paint.needsUpdate = true; }
  /** Puts the model where the physics says. */
  pose(c) { const r = this.root; r.position.set(c.x, c.y, c.z); r.rotation.set(c.slope, c.yaw, 0, 'YXZ'); this.body.rotation.set(c.pitch, 0, c.roll); for (const q of this.wheels) { q.hub.rotation.y = q.front ? c.steerShow : 0; q.w.rotation.x = c.spin / this.car.shape.R; } if (this.tail) this.tail.emissiveIntensity = c.braking ? 2.2 : .1; }
  dispose() { this.root.removeFromParent(); this.paint.map.dispose(); this.paint.dispose(); this.tail?.dispose(); }
}
