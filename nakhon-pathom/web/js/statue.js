// The statue of Kru Duepang, after the owner's own cartoon: a wide round head, bald on top, a thick moustache, eyes shut with laughing, a mustard shirt, a blue tie and thin dark arms thrown up in the air.
// Cast in colour like the painted figures in front of Thai schools and shops, on a stone plinth with a name plate.
import * as THREE from 'three';
import { mat } from './kit.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), INK = '#221a2b', SKIN = '#e9e9f1', SHIRT = '#dcb23a', HAIR = '#3b2b2a', RX = .84, RY = .75, RZ = .74, LAMP = '#fff2c4';
/** How far forward the skin of the head is at (x, y), both from the middle of the head. The cheeks are a little wider than the crown. */
const wide = y => RX * (1 + .055 * Math.max(-1, Math.min(1, -y / RY * 1.4))), face = (x, y) => RZ * Math.sqrt(Math.max(0, 1 - (x / wide(y)) ** 2 - (y / RY) ** 2));
const head = (k = 1, ...cut) => { const g = new THREE.SphereGeometry(1, 48, 34, ...cut), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) * RY; p.setXYZ(i, p.getX(i) * wide(y) * k, y * k, p.getZ(i) * RZ * k); } g.computeVertexNormals(); return g; };
/** A painted line that stands a little proud of the face: points [x, y], half as thick as t, thinner towards both ends. */
const line = (pts, t, taper = .35, up = .012, on = face) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, on(x, y) + up))), n = 26, m = 8, g = new THREE.TubeGeometry(c, n, t, m), p = g.attributes.position, q = V(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); const k = i && i < n ? taper + (1 - taper) * Math.sin(Math.min(1, Math.min(i, n - i) / n * 3.2) * Math.PI / 2) : 0; for (let j = 0; j <= m; j++) { const e = i * (m + 1) + j; p.setXYZ(e, q.x + (p.getX(e) - q.x) * k, q.y + (p.getY(e) - q.y) * k, q.z + (p.getZ(e) - q.z) * k); } } return g; };
/** A painted shape on the face: r(angle) from the middle, raised by `up`, domed by `dome`. */
const patch = (cx, cy, r, up = .008, dome = 0) => { const n = 30, m = 7, P = [], I = []; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = j / n * TAU, [w, h] = r(a), s = i / m, x = cx + Math.cos(a) * w * s, y = cy + Math.sin(a) * h * s; P.push(x, y, face(x, y) + up * (s > .99 ? .2 : 1) + dome * Math.sqrt(1 - s * s)); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, b, b + 1, a, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 28, r, 10), ball = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);

const BODY = [[0, 0], [.46, .0], [.66, .035], [.78, .12], [.83, .27], [.835, .45], [.8, .7], [.72, .95], [.6, 1.2], [.46, 1.42], [.3, 1.56]], DEEP = .8;
const girth = y => { for (let i = 1; i < BODY.length; i++) if (y <= BODY[i][1]) { const [a, p] = BODY[i - 1], [b, q] = BODY[i]; return a + (b - a) * (y - p) / Math.max(1e-6, q - p); } return .3; }, belly = (x, y) => DEEP * Math.sqrt(Math.max(0, girth(y) ** 2 - x * x));

/** The figure alone, soles at 0, 3.75 m from sole to crown, looking to +z. */
export function duepang(P) {
  for (const s of [-1, 1]) P.add(tube([[s * .3, 1.12, 0], [s * .31, .6, .01], [s * .3, .1, 0]], .082), INK).add(ball(1), INK, s * .33, .085, .1, 0, s * .25, 0, .15, .1, .24);
  P.push(0, 1.0, 0); P.add(new THREE.LatheGeometry(BODY.map(p => new THREE.Vector2(...p)), 48), SHIRT, 0, 0, 0, 0, 0, 0, 1, 1, DEEP);
  P.add(line([[0, .1], [0, .3], [0, .55], [0, .8], [0, .95]], .014, .9, .002, belly), INK); for (const y of [.2, .37, .54]) P.add(ball(.032, 10, 8), '#f3ead2', .07, y, belly(.07, y) + .004, 0, 0, 0, 1, 1, .5);
  { const T = '#3c6cc4', D = '#28508f', tie = [[.075, 1.34], [.1, 1.18], [.135, .86], [0, .68]], q = (a, b, u) => V(a, b, belly(a, b) + u), side = s => tie.map(([x, y], i) => q(s * x, y, .03)), mid = [q(0, 1.34, .065), q(0, 1.18, .07), q(0, .86, .075), q(0, .68, .03)], L = side(-1), R = side(1), F = []; for (let i = 0; i < 3; i++) F.push(L[i], L[i + 1], mid[i + 1], L[i], mid[i + 1], mid[i], mid[i], mid[i + 1], R[i + 1], mid[i], R[i + 1], R[i]); const g = new THREE.BufferGeometry().setFromPoints(F); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(F.length * 2), 2)); g.computeVertexNormals(); P.add(g, T); for (const s of [-1, 1]) P.add(line([[s * .078, 1.33], [s * .1, 1.18], [s * .135, .86], [0, .68]], .013, .9, .034, belly), D); }
  for (const s of [-1, 1]) P.add(tube([[s * .56, 1.08, .1], [s * .86, 1.0, .16], [s * 1.12, 1.1, .2], [s * 1.23, 1.4, .2], [s * 1.2, 1.78, .18]], .078), INK).add(ball(.135), INK, s * 1.2, 1.84, .18).add(ball(.12, 12, 8), INK, s * .56, 1.08, .1);
  P.pop();
  P.push(0, 3.0, .02); P.add(head(), SKIN);
  { const g = head(1, Math.PI - .14, Math.PI + .28, 1.12, .62), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = u.getX(i), b = u.getY(i), e = Math.min(1, Math.min(a, 1 - a) * 22, Math.min(b, 1 - b) * 7), k = .995 + .05 * Math.sqrt(e); p.setXYZ(i, p.getX(i) * k, p.getY(i) * (1 + (k - 1) * .4), p.getZ(i) * k); } g.computeVertexNormals(); P.add(g, HAIR); }   // hair round the sides and the back
  for (const s of [-1, 1]) {
    P.add(line([[s * .12, .235], [s * .26, .3], [s * .43, .235]], .034), INK).add(line([[s * .135, -.035], [s * .2, .06], [s * .275, .095], [s * .35, .06], [s * .415, -.035]], .036, .7), INK).add(patch(s * .55, -.21, () => [.125, .1], .005), '#f3cdd0');
    P.add(line([[s * .31, -.215], [s * .355, -.275], [s * .335, -.35]], .015), INK);
    P.add(patch(s * .13, -.175, a => { const o = Math.cos(a) * s; return [.17 * (o > 0 ? 1.18 : .8), .066 * (o > 0 ? 1 - .45 * o : 1)]; }, .012, .075), HAIR).add(line([[s * .22, -.185], [s * .29, -.165], [s * .335, -.115]], .032, .15, .03), HAIR); }                                 // moustache with its ends curled up
  P.add(patch(0, -.29, a => { const y = Math.sin(a); return [.27, y > 0 ? .055 : .235]; }, .006), INK).add(patch(0, -.3, a => { const y = Math.sin(a); return [.24, y > 0 ? .04 : .195]; }, .011), '#7e1f2b').add(patch(0, -.285, a => { const y = Math.sin(a); return [.225, y > 0 ? .025 : .05]; }, .02), '#ffffff').add(patch(0, -.425, () => [.12, .05], .02), '#ef8d88');
  P.add(line([[-.07, -.585], [0, -.6], [.07, -.585]], .012), '#a9a6cc').add(patch(-.2, .43, a => [.085, .045], .004), '#cfcde2'); P.pop(); return P;
}

/** Paint with a shine, lit by the lamps of the plinth after dark. */
const paint = () => mat({ roughness: .34, side: THREE.DoubleSide }, { emit: `{ vec3 l = vec3(1., .888, .552); totalEmissiveRadiance += (distance(diffuseColor.rgb, l) < .09 ? vec3(2.6, 2.1, 1.2) : diffuseColor.rgb * vec3(1., .86, .66) * (.52 + .42 * smoothstep(5.8, 1.4, vW.y))) * uNight; }` });

/** Plinth, plate, lamps, flowers and the figure on top, at the place P stands; looking to +z. */
export function statue({ make, block, S }, at) {
  make('duepang', P => {
    at(P); const G = '#8d8f94', D = '#5c6068', GOLD = '#d9a53c';
    P.cyl(3.1, 3.1, .12, '#c9c4b6', 0, .1, 0, 48).add(new THREE.TorusGeometry(3.1, .06, 6, 48), '#ece7d8', 0, .2, 0, Math.PI / 2);
    P.box(3.1, .22, 2.9, G, 0, .2).box(2.7, .22, 2.5, '#a2a4a8', 0, .42).box(2.3, 1.16, 2.1, D, 0, .64).box(2.34, .07, 2.14, GOLD, 0, .7).box(2.34, .07, 2.14, GOLD, 0, 1.68).box(2.56, .2, 2.36, G, 0, 1.78).box(2.3, .06, 2.1, '#a2a4a8', 0, 1.98);
    P.box(1.98, .8, .05, GOLD, 0, .82, 1.055).box(1.9, .72, .05, '#16294f', 0, .86, 1.065); S.put(P, 'ครูดูแปง\nเจ้าของร้าน MFC', 1.8, .68, 0, 1.22, 1.06, { fg: '#ffd76a', px: 176, sizes: [1.12, .74] });
    for (const x of [-1, 1]) for (const z of [-1, 1]) P.cyl(.13, .16, .1, '#3a3f47', x * 1.95, .2, z * 1.85, 10).add(new THREE.CylinderGeometry(.09, .12, .16, 10), LAMP, x * 1.93, .36, z * 1.83, z * -.5, 0, x * .5);
    for (let i = 0; i < 54; i++) { const a = i / 54 * TAU, c = Math.cos(a), s = Math.sin(a); if (s > .62) continue; P.add(ball(1, 7, 5), i % 2 ? '#4e8b3a' : ['#e35d5d', '#f2c230', '#f7f3ea'][i % 3], c * 2.72, .27, s * 2.72, 0, a, 0, .17, .15, .17); }
    P.push(0, 2.04, 0); duepang(P); P.pop(); block(P, 0, 0, 3.1, 2.9, 6);
  }, true, paint());
}
