// Race cars: a wide coupe, a slammed pickup with a wing, as raced in Thailand, and a tuk-tuk for fun. Made-up teams, named after things Nakhon Pathom is known for.
import * as THREE from 'three';
import { mat, U } from './kit.js';
import { MAKE, Body, skin, hull, patch, seams, mirrors, wheel, PAINT, GLASS, BLACK, CHROME, HEAD, TAIL, AMBER, FLAT } from './cars.js';

export const TEAMS = [
  { name: 'หมูแดง', no: 7, a: '#c4161c', b: '#ffffff', c: '#1a1a1c' }, { name: 'ส้มโอ', no: 73, a: '#f2c230', b: '#1f6b3a', c: '#ffffff' }, { name: 'ข้าวหลาม', no: 24, a: '#f7f3e6', b: '#1c6b46', c: '#c2410c' }, { name: 'กล้วยไม้', no: 9, a: '#6a2c91', b: '#f3e9fb', c: '#f2c230' },
  { name: 'มะพร้าว', no: 18, a: '#1658a8', b: '#ffffff', c: '#7ed0f2' }, { name: 'กุนเชียง', no: 55, a: '#2a2c30', b: '#c2410c', c: '#f7d27a' }, { name: 'บัวแดง', no: 36, a: '#e0377f', b: '#ffffff', c: '#3a1030' }, { name: 'ทวารวดี', no: 88, a: '#e2701a', b: '#1c2b4a', c: '#fff1cf' }];
/** top and accelerations in metres and seconds; grip is the hardest corner force in m/s². Arcade figures, tuned to be fun. */
export const CLASS = {
  truck: { name: 'กระบะแข่ง', top: 58, acc: 11, brk: 22, grip: 16.5, r: [.99, 2.45], base: 3.0, lock: 5.6, eye: 1.55, back: 7.2, half: .83, R: .345, roll: .0045, note: 'ท้ายไหลสนุก' },
  gt: { name: 'รถแข่งจีที', top: 69, acc: 13.5, brk: 27, grip: 20.5, r: [.99, 2.3], base: 2.75, lock: 5.6, eye: 1.3, back: 6.6, half: .84, R: .335, roll: .0022, note: 'เร็วสุด เกาะสุด' },
  tuk: { name: 'ตุ๊กตุ๊กแข่ง', top: 38, acc: 10, brk: 18, grip: 13.5, r: [.7, 1.5], base: 2.17, lock: 3.6, eye: 1.75, back: 5.9, half: .56, R: .25, roll: .009, note: 'ตัวเล็ก มุดเก่ง' },
};

const wing = (B, y, z, w, chord, posts, base) => { B.of(BLACK); const s = new THREE.Shape(); s.moveTo(-chord / 2, .0); s.quadraticCurveTo(-chord * .1, -.055, chord / 2, .035); s.lineTo(chord / 2, .05); s.quadraticCurveTo(-chord * .1, -.012, -chord / 2, .018); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -w / 2).rotateY(Math.PI / 2); B.add(g, '#141618', 0, y, z).of(PAINT); for (const q of [-1, 1]) B.box(.02, .24, chord + .1, '#ffffff', q * (w / 2 + .01), y - .13, z); B.of(BLACK); for (const q of [-1, 1]) B.add(new THREE.BoxGeometry(.03, y - base, .1), '#1c1e20', q * posts, (y + base) / 2, z + .1, .14); };
const aero = (B, o, w, sk) => { B.of(BLACK).box(w * 1.78, .025, .5, '#101112', 0, .085, o.z1 - .16).box(w * 1.36, .025, .2, '#101112', 0, .085, o.z1 + .02); for (const q of [-1, 1]) { B.box(.025, .11, .34, '#101112', q * w * .88, .09, o.z1 - .22).box(.09, .035, sk, '#111213', q * (w - .02), .10, 0).box(.05, .1, sk, '#141516', q * (w - .06), .12, 0); } for (let i = -3; i <= 3; i++) B.box(.018, .16, .42, '#141516', i * .19, .1, o.z0 + .16); B.of(TAIL).box(.05, .11, .03, '#c00c0c', 0, .3, o.z0 - .01); };

const BUILD = {
  gt(B, hi) {
    const o = { z0: -2.28, z1: 2.3, R: .335, arch: [-1.4, 1.36], wr: .5, low: .12, top: [[-2.28, .80], [-2.2, .985], [-1.75, 1.04], [-1.15, 1.13], [-.6, 1.23], [-.1, 1.245], [.3, 1.17], [.92, .915], [1.4, .845], [1.9, .72], [2.2, .55], [2.3, .42]], belt: [[-2.28, .78], [-1.8, .95], [-1, .90], [.6, .83], [1.4, .79], [2.0, .66], [2.3, .40]], wide: [[-2.28, .84], [-2.1, .95], [-1.4, 1.0], [-.7, .945], [.2, .90], [.8, .945], [1.36, .99], [2.0, .93], [2.2, .83], [2.3, .70]], base: [[-2.28, .26], [-1.95, .13], [1.9, .11], [2.3, .13]] }, S = skin(o); hull(B, S, o, hi ? 54 : 18); const q = hi ? { nz: 10, ns: 4 } : { nz: 3, ns: 2, up: .024 };
    B.of(GLASS); patch(B, S, .1, .86, 7.2, 10, '#0b1013', q); patch(B, S, -1.55, -.82, 7.5, 10, '#0b1013', q); patch(B, S, -.62, .5, 5.2, 6.8, '#0b1013', { ...q, z1: .76, z1t: .26, z0t: -.5 }); patch(B, S, -1.18, -.7, 5.25, 6.6, '#0b1013', { ...q, z0t: -.98 });
    B.of(HEAD); patch(B, S, 1.72, 2.12, 3.9, 5.2, '#f4f8fa', { ...q, z0t: 1.58, z1t: 2.0 }); B.of(TAIL); patch(B, S, -2.27, -2.08, 3.1, 4.4, '#b00a0a', q); B.box(1.5, .035, .03, '#8a0808', 0, .80, -2.285); B.of(BLACK); patch(B, S, 1.28, 1.62, 6.6, 8.6, '#0d0e0f', { ...q, z0t: 1.34 }); B.box(.30, .07, .34, '#141516', 0, 1.215, -.22).box(1.16, .17, .06, '#090a0b', 0, .20, 2.285);
    aero(B, o, .97, 2.0); wing(B, 1.36, -2.12, 1.84, .36, .42, .96); if (hi) { seams(B, S, [[.72], [-.72]]); B.of(CHROME).tube([[.34, .24, -2.1], [.34, .24, -2.36]], .05, '#b9bec1').tube([[-.34, .24, -2.1], [-.34, .24, -2.36]], .05, '#b9bec1'); B.of(FLAT).box(.03, .05, .12, '#e8431a', .5, .3, 2.34); } mirrors(B, S, .56, .97); return o;
  },
  truck(B, hi) {
    const o = { z0: -2.5, z1: 2.5, R: .345, arch: [-1.5, 1.5], wr: .62, low: .16, top: [[-2.5, .99], [-1.0, 1.01], [-.8, 1.03], [-.7, 1.12], [-.56, 1.47], [-.3, 1.545], [.3, 1.545], [.6, 1.46], [1.16, 1.08], [1.6, 1.02], [2.15, .93], [2.4, .80], [2.5, .66]], belt: [[-2.5, .97], [-.9, .985], [1.1, .97], [1.8, .88], [2.5, .63]], wide: [[-2.5, .86], [-2.3, .93], [-1.5, 1.0], [-.8, .945], [.8, .945], [1.5, 1.0], [2.15, .93], [2.5, .76]], base: [[-2.5, .30], [-2.1, .17], [2.1, .13], [2.5, .15]] }, S = skin(o); hull(B, S, o, hi ? 54 : 18); const q = hi ? { nz: 10, ns: 3 } : { nz: 3, ns: 2, up: .024 };
    B.of(GLASS); patch(B, S, .42, 1.08, 7.25, 10, '#0b1013', q); patch(B, S, -.44, .7, 5.2, 6.85, '#0b1013', { ...q, z1: .96, z1t: .5, z0t: -.4 }); patch(B, S, -.76, -.6, 7.6, 10, '#0b1013', q);
    B.of(BLACK); patch(B, S, 1.96, 2.44, 3.5, 5.0, '#121416', { ...q, z0t: 1.8 }); B.of(HEAD); patch(B, S, 2.02, 2.4, 3.7, 4.86, '#f4f8fa', { ...q, up: (q.up || .013) + .008, z0t: 1.87 }); B.of(TAIL).box(.12, .32, .06, '#b00a0a', .83, .6, -2.49).box(.12, .32, .06, '#b00a0a', -.83, .6, -2.49).of(BLACK).box(1.16, .27, .06, '#0a0b0c', 0, .50, 2.48).box(1.5, .1, .06, '#0a0b0c', 0, .24, 2.49).of(BLACK); patch(B, S, 1.2, 1.62, 6.4, 8.2, '#0d0e0f', { ...q, z0t: 1.28 }); B.box(1.56, .02, 1.6, '#17191b', 0, 1.0, -1.65);
    aero(B, o, .97, 2.2); wing(B, 1.62, -2.3, 1.78, .38, .5, 1.0); if (hi) { seams(B, S, [[1.0], [-.5]]); B.of(CHROME).tube([[.95, .2, -.5], [1.02, .2, -.95]], .05, '#b9bec1'); for (const x of [-.55, .55]) B.of(CHROME).tube([[x, 1.0, -.95], [x, 1.42, -.72]], .025, '#9aa0a4', 5); B.of(FLAT).box(.03, .05, .12, '#e8431a', .5, .32, 2.54); } mirrors(B, S, .78, 1.1); return o;
  },
  tuk(B, hi) {
    const o = MAKE.tuktuk(B, hi); B.of(BLACK).tube([[-.42, .26, 1.5], [-.3, .34, 1.72], [.3, .34, 1.72], [.42, .26, 1.5]], .03, '#1b1d1f', 6).of(PAINT).box(.86, .22, .03, '#ffffff', 0, .36, 1.71); B.of(BLACK); wing(B, 2.18, -1.35, 1.3, .3, .4, 1.86); return o;
  },
};
/** Every place on the bodywork looks up one picture: left side, right side, top, then back and front. 1024 by 1280, 197 to the metre. */
function livery(t, kind, px) {
  const c = document.createElement('canvas'), k = px / 1024; c.width = px; c.height = px * 1.25; const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = t.a; g.fillRect(0, 0, 1024, 1280); g.textAlign = 'center'; g.textBaseline = 'middle'; const M = 1024 / 5.2, tuk = kind === 'tuk', truck = kind === 'truck', y0 = 320, bright = c => { const n = parseInt(c.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 150; };
  const plate = (x, y, r, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-r, -r * .82, r * 2, r * 1.64, r * .24); g.fill(); g.lineWidth = 3; g.strokeStyle = '#111'; g.stroke(); g.fillStyle = '#111'; g.font = `600 ${r * 1.36}px Kanit, sans-serif`; g.fillText(t.no, 0, r * .12); g.restore(); }, word = (s, x, y, z, w, col) => { g.fillStyle = col; g.font = `600 ${z}px Kanit, sans-serif`; g.fillText(s, x, y, w); };
  for (const f of [0, 1]) {      // f 0: the nose is on the left of the picture
    g.save(); g.beginPath(); g.rect(0, f * y0, 1024, y0); g.clip(); g.translate(0, f * y0); const X = z => f ? 512 + z * M : 512 - z * M, Y = y => y0 - y * M, poly = (col, ...p) => { g.fillStyle = col; g.beginPath(); p.forEach(([z, y], i) => i ? g.lineTo(X(z), Y(y)) : g.moveTo(X(z), Y(y))); g.fill(); };
    const e = tuk ? -.35 : -1.12; poly(t.b, [-2.8, 0], [e - .32, 0], [e + .3, .62], [e - .1, 1.7], [-2.8, 1.7]); poly(t.c, [e - .32, 0], [e - .12, 0], [e + .5, .62], [e + .1, 1.7], [e - .1, 1.7], [e + .3, .62]); poly(t.b, [.9, 0], [2.8, 0], [2.8, .34], [1.2, .25]); poly(t.c, [1.2, .25], [2.8, .34], [2.8, .39], [1.24, .31]);
    plate(X(tuk ? .12 : .42), Y(tuk ? .58 : .54), tuk ? 36 : 56); const on = bright(t.b) ? (bright(t.a) ? '#14171a' : t.a) : bright(t.c) ? t.c : '#ffffff';
    if (tuk) word(t.name, X(-1.0), Y(.66), 44, 120, on); else { const ink = bright(t.a) ? '#14171a' : '#ffffff'; word(t.name, X(-.42), Y(.60), 62, 150, ink); word('นครปฐม', X(-.36), Y(.33), 32, 110, ink); } g.restore();
  }
  { const X = z => 512 - z * M, Y = x => 832 + x * M; g.fillStyle = t.b; g.fillRect(X(2.7), Y(-.30), 5.4 * M, .60 * M); g.fillStyle = t.c; g.fillRect(X(2.7), Y(-.36), 5.4 * M, .06 * M); g.fillRect(X(2.7), Y(.30), 5.4 * M, .06 * M); plate(X(tuk ? -.16 : truck ? 0 : 1.24), Y(0), tuk ? 58 : 46, -Math.PI / 2); }
  { const Y = y => 1280 - y * M; g.save(); g.beginPath(); g.rect(0, 1024, 512, 256); g.clip(); g.fillStyle = t.b; g.fillRect(0, 1024, 512, 256); g.fillStyle = t.c; g.fillRect(0, Y(tuk ? .40 : .42), 512, 9); const on = bright(t.b) ? (bright(t.a) ? '#14171a' : t.a) : bright(t.c) ? t.c : '#ffffff'; if (!tuk) { word(t.name, 230, Y(truck ? .70 : .64), 64, 175, on); plate(375, Y(truck ? .71 : .65), 30); } g.restore(); g.save(); g.beginPath(); g.rect(512, 1024, 512, 256); g.clip(); g.fillStyle = t.a; g.fillRect(512, 1024, 512, 256); g.fillStyle = t.b; g.fillRect(768 - .3 * M, 1024, .6 * M, 256); if (tuk) plate(768, Y(.80), 27); g.restore(); }
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x;
}
const coat = pic => { const lamp = { value: new THREE.Vector2() }, map = { value: pic }, m = mat({ roughness: .5, envMapIntensity: 1.2, side: THREE.DoubleSide }, {
  vpars: 'varying vec3 vO, vON;', vert: 'vO = position; vON = objectNormal;', pars: 'varying vec3 vO, vON; uniform sampler2D uPic; uniform vec2 uLamp; float kd;',
  color: `kd = floor(vT.x + .5); if (kd < .5) { vec3 n = normalize(vON); const float M = 196.923; vec2 p = abs(n.z) > .74 ? vec2(n.z < 0. ? 256. - vO.x * M : 768. + vO.x * M, 1280. - vO.y * M) : abs(n.y) > .70 && vO.y > .4 ? vec2(512. - vO.z * M, 832. + vO.x * M) : n.x > 0. ? vec2(512. - vO.z * M, 320. - vO.y * M) : vec2(512. + vO.z * M, 640. - vO.y * M); diffuseColor.rgb = textureGrad(uPic, vec2(p.x / 1024., 1. - p.y / 1280.), vec2(dFdx(vO.z) + dFdx(vO.x), dFdx(vO.y)) * .15, vec2(dFdy(vO.z) + dFdy(vO.x), dFdy(vO.y)) * .15).rgb; }`,
  rough: 'roughnessFactor = kd < .5 ? .26 : kd < 1.5 ? .05 : kd < 2.5 ? .55 : kd < 3.5 ? .2 : kd < 6.5 ? .16 : .5;',
  emit: 'metalnessFactor = kd < .5 ? .12 : kd > 2.5 && kd < 3.5 ? .9 : 0.; if (kd > 3.5 && kd < 4.5) totalEmissiveRadiance += vec3(3., 2.9, 2.6) * (uNight + .16); if (kd > 4.5 && kd < 5.5) totalEmissiveRadiance += vec3(1.8, .03, .02) * (uNight * .7 + uLamp.x * 1.6); totalEmissiveRadiance += diffuseColor.rgb * uNight * .34;' }), old = m.onBeforeCompile;
  m.onBeforeCompile = s => { old(s); s.uniforms.uPic = map; s.uniforms.uLamp = lamp; }; m.customProgramCacheKey = () => 'racer'; m.userData = { lamp: lamp.value }; return m; };

const kits = new Map(), kit = (k, small) => { if (!kits.has(k)) { const hi = new Body(true), lo = new Body(false), o = BUILD[k](hi, !small); BUILD[k](lo, false); kits.set(k, { o, hi: hi.geometry(), lo: lo.geometry() }); } return kits.get(k); }; let tyre = null;
/** One car on the grid. pose() puts it where the race says. */
export class Racer {
  constructor(kind, team, small, driver) {
    const K = kit(kind, small), t = TEAMS[team], C = CLASS[kind]; this.kind = kind; this.team = team; this.root = new THREE.Group(); this.lean = new THREE.Group(); this.root.add(this.lean); this.pic = livery(t, kind, small ? 512 : 1024); this.mat = coat(this.pic); this.hi = new THREE.Mesh(K.hi, this.mat); this.lo = new THREE.Mesh(K.lo, this.mat); for (const m of [this.hi, this.lo]) { m.castShadow = m.receiveShadow = true; this.lean.add(m); } this.lo.visible = false;
    tyre ||= { hi: wheel(1, false), lo: wheel(0, false), m: mat({ roughness: .55 }, { color: 'float kd = floor(vT.x + .5);', rough: 'roughnessFactor = kd > 2.5 ? .25 : .8;', emit: 'metalnessFactor = kd > 2.5 ? .8 : 0.; totalEmissiveRadiance += diffuseColor.rgb * uNight * .3;' }) }; this.wheels = []; const n = K.o.arch.length; K.o.arch.forEach((z, a) => { const front = a === n - 1, one = kind === 'tuk' && front; for (const q of one ? [0] : [-1, 1]) { const p = new THREE.Group(), w = new THREE.Mesh(tyre[small ? 'lo' : 'hi'], tyre.m); w.scale.set(C.R * (kind === 'tuk' ? .8 : 1.02) * 1.02, C.R, C.R); w.castShadow = true; p.position.set(q * C.half, C.R, z); p.add(w); this.root.add(p); this.wheels.push({ p, w, front }); } });
    if (driver) { this.lean.add(driver); this.driver = driver; }
  }
  pose(c, eye, hide) {
    const r = this.root; r.position.set(c.x, c.y + .092, c.z); r.rotation.set(c.slope || 0, c.yaw, 0, 'YXZ'); this.lean.rotation.set(c.pitch || 0, 0, c.roll || 0); this.lean.position.y = c.bob || 0; const R = CLASS[this.kind].R; for (const w of this.wheels) { w.p.rotation.y = w.front ? c.steerShow || 0 : 0; w.w.rotation.x = c.spin / R; } this.mat.userData.lamp.x = c.braking ? 1 : 0; if (eye) { const e = Math.hypot(eye.x - c.x, eye.z - c.z), far = e > 60; r.visible = !hide || e > 3.4; this.hi.visible = !far; this.lo.visible = far; if (this.driver) this.driver.visible = !far; }
  }
  dispose() { this.root.removeFromParent(); this.pic.dispose(); this.mat.dispose(); }
}
