// paper-craft kit: layered extruded paper/felt pieces with stitches, glows, labels, animal puppets
import * as THREE from 'three';
export { THREE };
const TAU = Math.PI * 2;
export const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const ease = u => { u = cl(u); return u * u * (3 - 2 * u); };
export const eout = u => 1 - Math.pow(1 - cl(u), 3);
export const back = u => { u = cl(u); const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
export function rng(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

const texC = {};
function noiseTex(kind) {
  if (texC[kind]) return texC[kind];
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 256, 256); const r = rng(kind === 'felt' ? 7 : 3);
  const n = kind === 'felt' ? 7000 : 2200;
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, l = kind === 'felt' ? 3 + r() * 9 : 2 + r() * 5, px = r() * 256, py = r() * 256, w = r() < .5;
    x.strokeStyle = `rgba(${w ? 255 : 0},${w ? 255 : 0},${w ? 255 : 0},${kind === 'felt' ? .11 : .05})`; x.lineWidth = kind === 'felt' ? 1.3 : 1;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.7, .7); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return texC[kind] = t;
}
const matC = {};
export function mat(color, o = {}) {
  const k = [color, o.felt ? 1 : 0, o.em || 0, o.emc || ''].join('|'); if (matC[k] && !o.own) return matC[k];
  const t = noiseTex(o.felt ? 'felt' : 'paper');
  const m = new THREE.MeshStandardMaterial({ color, map: t, bumpMap: t, bumpScale: o.felt ? 1.2 : .5, roughness: 1, metalness: 0 });
  if (o.em) { m.emissive = new THREE.Color(o.emc || color); m.emissiveIntensity = o.em; }
  if (!o.own) matC[k] = m; return m;
}
// ---------- shapes
export const ell = (rx, ry, cx = 0, cy = 0) => new THREE.Shape().absellipse(cx, cy, rx, ry, 0, TAU, false, 0);
export const circ = (r, cx = 0, cy = 0) => ell(r, r, cx, cy);
export function rr(w, h, r, cx = 0, cy = 0) {
  const s = new THREE.Shape(), x = cx - w / 2, y = cy - h / 2; r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
export function poly(pts) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); return s; }
// soft triangle (rounded apex), base centred on y=0
export function tri(w, h, round = .18) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2 * round, h * (1 - round)); s.quadraticCurveTo(0, h * (1 + round * .2), -w / 2 * round, h * (1 - round)); s.closePath(); return s; }
export function star(r, k = .45) { const p = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * TAU / 10, q = i % 2 ? r * k : r; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return poly(p); }
export function heart(s) { const h = new THREE.Shape(); h.moveTo(0, -s * .9); h.bezierCurveTo(-s * 1.5, -s * .1, -s * .9, s * 1.1, 0, s * .35); h.bezierCurveTo(s * .9, s * 1.1, s * 1.5, -s * .1, 0, -s * .9); return h; }
// ground band with scalloped top following f(x); bottom at yb
export function hill(x0, x1, f, n, amp = .22, yb = -8) {
  const s = new THREE.Shape(); s.moveTo(x0, yb); s.lineTo(x0, f(x0)); const dx = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const a = x0 + i * dx, b = a + dx, m = (a + b) / 2; s.quadraticCurveTo(m, (f(a) + f(b)) / 2 + amp * 2, b, f(b)); }
  s.lineTo(x1, yb); s.closePath(); return s;
}
export function cloud(w, h, n = 4) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); const dx = w / n; for (let i = 0; i < n; i++) { const a = -w / 2 + i * dx, k = Math.sin((i + .5) / n * Math.PI); s.bezierCurveTo(a, h * k * 1.3, a + dx, h * k * 1.3, a + dx, 0); } s.closePath(); return s; }
export function ring(R, r) { const s = circ(R); const h = new THREE.Path().absarc(0, 0, r, 0, TAU, true); s.holes.push(h); return s; }

function stitchGeo(shape, o) {
  const inset = o.in ?? .07, dash = o.dash ?? .085, gap = o.gap ?? .07, w = o.w ?? .02;
  const L = shape.getLength(), N = Math.max(4, Math.floor(L / (dash + gap)));
  const ccw = THREE.ShapeUtils.area(shape.getSpacedPoints(48)) > 0;
  const pos = [], idx = [], nor = [];
  for (let i = 0; i < N; i++) {
    const u = i / N, p = shape.getPointAt(u), t = shape.getTangentAt(u); if (!p || !t) continue;
    if (o.top && t.x * (ccw ? -1 : 1) <= .15) continue; // only the upper edge
    const nx = (ccw ? -t.y : t.y), ny = (ccw ? t.x : -t.x), cx = p.x + nx * inset, cy = p.y + ny * inset, hx = t.x * dash / 2, hy = t.y * dash / 2, wx = nx * w / 2, wy = ny * w / 2, b = pos.length / 3;
    pos.push(cx - hx - wx, cy - hy - wy, 0, cx + hx - wx, cy + hy - wy, 0, cx + hx + wx, cy + hy + wy, 0, cx - hx + wx, cy - hy + wy, 0);
    nor.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
const stMat = {};
// piece(shape,color,{d,x,y,z,rot,st:stitchColor|true,felt,em,emc,noShadow})
export function piece(shape, color, o = {}) {
  const d = o.d ?? .05, g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: o.seg ?? 14 });
  const m = new THREE.Mesh(g, o.mat || mat(color, o)); m.position.set(o.x || 0, o.y || 0, o.z || 0); if (o.rot) m.rotation.z = o.rot;
  m.castShadow = !o.noShadow; m.receiveShadow = true;
  if (o.st) { const c = o.st === true ? '#fff7e2' : o.st; const sm = stMat[c] || (stMat[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 1, emissive: c, emissiveIntensity: .25 })); const s = new THREE.Mesh(stitchGeo(shape, o.sto || {}), sm); s.position.z = d + .004; m.add(s); }
  if (o.to) o.to.add(m); return m;
}
let glowT;
export function glow(color, size, op = 1) {
  if (!glowT) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(.6, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); glowT = new THREE.CanvasTexture(c); glowT.colorSpace = THREE.SRGBColorSpace; }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false })); s.scale.set(size, size, 1); return s;
}
export function label(lines, o = {}) {
  const px = o.px || 96, font = `${o.wt || ''} ${px}px ${o.font || 'Mali'}`, c = document.createElement('canvas'), x = c.getContext('2d'); x.font = font;
  const wpx = Math.ceil(Math.max(...lines.map(l => x.measureText(l).width)) + px * .6), lh = px * (o.lh || 1.5), hpx = Math.ceil(lh * lines.length + px * .5);
  c.width = wpx; c.height = hpx; x.font = font; x.fillStyle = o.color || '#5a3b2a'; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => x.fillText(l, wpx / 2, px * .25 + lh * (i + .5)));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const h = o.h || 1, w = h * wpx / hpx;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .05, roughness: 1, emissive: o.emc || '#000', emissiveIntensity: o.em || 0 })); m.userData.w = w; return m;
}
// ---------- props
export function envelope(s = 1) {
  const g = new THREE.Group(); piece(rr(.42 * s, .29 * s, .03 * s), '#fbf1d8', { d: .02, to: g, st: '#d9b98a', sto: { in: .03 * s, dash: .04 * s, gap: .035 * s, w: .01 * s } });
  piece(poly([[-.21 * s, .145 * s], [.21 * s, .145 * s], [0, -.02 * s]]), '#f0deb4', { d: .012, z: .021, to: g });
  piece(heart(.055 * s), '#e2463c', { d: .014, z: .034, y: -.01 * s, to: g, felt: true }); return g;
}
export function lantern(s = 1, col = '#ffc65a') {
  const g = new THREE.Group(); piece(rr(.26 * s, .34 * s, .05 * s), '#3b2a35', { d: .03, to: g }); const lit = piece(rr(.18 * s, .25 * s, .04 * s), col, { d: .02, z: .031, to: g, em: 1.6, own: true });
  piece(rr(.3 * s, .06 * s, .03 * s, 0, .19 * s), '#3b2a35', { d: .035, to: g }); piece(ring(.09 * s, .065 * s), '#3b2a35', { d: .02, y: .29 * s, to: g });
  const gl = glow(col, 2.2 * s, .75); gl.position.z = .2; g.add(gl); g.userData = { lit: lit.material, gl }; return g;
}
export function setLantern(l, k) { l.userData.lit.emissiveIntensity = 1.6 * k; l.userData.gl.material.opacity = .75 * k; }
export function pine(h = 2.2, c = ['#1f6f78', '#2a8a8c', '#3aa39e']) {
  const g = new THREE.Group(); piece(rr(.16, .5, .04, 0, .2), '#5b3d32', { d: .04, to: g });
  for (let i = 0; i < 3; i++) { const w = h * (.62 - i * .13), y = .35 + i * h * .25, t = tri(w, h * .42); piece(t, c[i], { d: .04, y, z: .045 * (i + 1), to: g, felt: true, st: '#d8f3ee', sto: { in: .05, dash: .06, gap: .06, w: .014 } });
    piece(cloud(w * .5, .09, 3), '#f3f7ff', { d: .03, y: y + h * .42 * .5, z: .045 * (i + 1) + .041, to: g, rot: Math.PI, x: 0 }); }
  return g;
}
export function house(o = {}) {
  const w = o.w || 1.3, h = o.h || 1.0, g = new THREE.Group(), col = o.c || '#c9463d', rc = o.rc || '#5a3550';
  piece(rr(w, h, .05, 0, h / 2), col, { d: .06, to: g, st: true });
  const rf = poly([[-w * .62, h - .02], [w * .62, h - .02], [w * .12, h + w * .5], [-w * .12, h + w * .5]]); piece(rf, rc, { d: .06, z: .062, to: g });
  piece(cloud(w * 1.24, .16, 5), '#f3f7ff', { d: .04, z: .13, y: h + .02, to: g, rot: Math.PI }); // snow hanging on eave
  const cap = poly([[-w * .2, h + w * .36], [w * .2, h + w * .36], [w * .12, h + w * .52], [-w * .12, h + w * .52]]); piece(cap, '#f3f7ff', { d: .04, z: .125, to: g });
  piece(rr(.16, .34, .02, w * .34, h + w * .4), rc, { d: .05, z: -.01, to: g }); piece(rr(.22, .08, .03, w * .34, h + w * .58), '#f3f7ff', { d: .05, z: .03, to: g });
  const wins = [], wm = mat('#ffd47a', { em: 1.5, own: true });
  const addW = (x, y, ww = .26, hh = .3) => { piece(rr(ww + .08, hh + .08, .05, x, y), '#fff3d6', { d: .02, z: .061, to: g }); const m = piece(rr(ww, hh, .04, x, y), '#ffd47a', { d: .02, z: .082, to: g, mat: wm }); piece(rr(.025, hh, 0, x, y), '#8a5a3a', { d: .012, z: .103, to: g }); piece(rr(ww, .025, 0, x, y), '#8a5a3a', { d: .012, z: .103, to: g }); const gl = glow('#ffb84d', 1.5, .55); gl.position.set(x, y, .3); g.add(gl); wins.push(gl); };
  if (o.door !== false) { piece(rr(.3, .5, .12, -w * .22, .25), o.dc || '#6b3f2e', { d: .02, z: .061, to: g, st: '#e9c9a0', sto: { in: .04, dash: .04, gap: .04, w: .012 } }); piece(circ(.025, -w * .14, .25), '#ffd47a', { d: .02, z: .082, to: g }); addW(w * .2, h * .55); } else { addW(-w * .22, h * .55); addW(w * .22, h * .55); }
  g.userData = { wm, wins, w, h }; return g;
}
export function setHouse(hs, k) { hs.userData.wm.emissiveIntensity = .15 + 1.5 * k; hs.userData.wins.forEach(g => g.material.opacity = .55 * k); }
export function hangStar(len, r = .2, col = '#fff1c2') {
  const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.BoxGeometry(.014, len, .008), new THREE.MeshBasicMaterial({ color: '#cfd6ff' })); st.position.y = -len / 2; g.add(st);
  piece(star(r), col, { d: .03, y: -len - r * .8, to: g, em: .9, noShadow: true }); const gl = glow('#fff3c8', r * 5, .35); gl.position.set(0, -len - r * .8, .1); g.add(gl); return g;
}
// ---------- animal puppets (flat felt layers). kinds: fox rabbit beaver bear owl turtle mouse frog hedgehog squirrel deer duck elephant monkey cat sheep penguin pig panda giraffe chick bat
export function animal(kind, o = {}) {
  const K = { fox: { c: '#e8782e', c2: '#fdf0dc', hr: .36, bw: .3, bh: .4 }, rabbit: { c: '#f1e7dc', c2: '#ffffff', hr: .33, bw: .29, bh: .38 }, beaver: { c: '#b0763f', c2: '#f0d2a0', hr: .33, bw: .36, bh: .38 }, bear: { c: '#4f3628', c2: '#c9a47a', hr: .4, bw: .4, bh: .46 }, owl: { c: '#8d6e9c', c2: '#efe2c9', hr: .44, bw: .46, bh: .5 }, turtle: { c: '#6fae63', c2: '#efe0a8', hr: .34, bw: .34, bh: .4 }, mouse: { c: '#b4aac8', c2: '#f6f0fa', hr: .32, bw: .28, bh: .36 }, frog: { c: '#5fb85a', c2: '#e6f2a8', hr: .4, bw: .34, bh: .36 }, hedgehog: { c: '#a07a56', c2: '#f3dcc0', hr: .32, bw: .32, bh: .38 }, squirrel: { c: '#c9733a', c2: '#f6dcb8', hr: .31, bw: .27, bh: .36 }, deer: { c: '#b77a4a', c2: '#f3dcc0', hr: .33, bw: .3, bh: .44 }, duck: { c: '#ffd75a', c2: '#fff3c0', hr: .34, bw: .36, bh: .36 }, elephant: { c: '#9aa6c8', c2: '#c9d0e6', hr: .46, bw: .5, bh: .55 }, monkey: { c: '#9a6a44', c2: '#f3d6b0', hr: .32, bw: .27, bh: .36 }, cat: { c: '#f0a050', c2: '#fff3e0', hr: .34, bw: .28, bh: .36 }, sheep: { c: '#f6f1e6', c2: '#f2ddd2', f: '#e8cfc4', hr: .32, bw: .36, bh: .4 }, penguin: { c: '#2b3550', c2: '#fbf7ee', hr: .34, bw: .33, bh: .42 }, pig: { c: '#f4a8b8', c2: '#ffd8e0', hr: .36, bw: .36, bh: .4 }, panda: { c: '#f8f5ee', c2: '#ffffff', k: '#2e2a36', hr: .38, bw: .38, bh: .44 }, giraffe: { c: '#f0c060', c2: '#fbecc8', hr: .3, bw: .32, bh: .4, neck: .75 }, chick: { c: '#ffe066', c2: '#fff6c0', hr: .36, bw: .3, bh: .3 }, otter: { c: '#b07a4e', c2: '#f3dcc0', hr: .33, bw: .3, bh: .42 }, lion: { c: '#f0b450', c2: '#fbe8c0', m: '#c9692a', hr: .35, bw: .32, bh: .4 }, dog: { c: '#e0b07a', c2: '#fbeedc', hr: .37, bw: .32, bh: .4 }, bat: { c: '#6a5a82', c2: '#c8b8dc', hr: .34, bw: .28, bh: .34 }, koala: { c: '#a3a2b0', c2: '#ecebf2', hr: .38, bw: .32, bh: .4 }, hippo: { c: '#9a8ab8', c2: '#dccfea', hr: .4, bw: .44, bh: .44 }, raccoon: { c: '#8f8a96', c2: '#efeaf0', hr: .36, bw: .3, bh: .38 } }[kind]; if (o.c) K.c = o.c; if (o.c2) K.c2 = o.c2;
  const R0 = {}, g = new THREE.Group(), F = { felt: true, d: .03 }, Z = .034, by = K.bh + .16, hy = by + K.bh * .72 + K.hr * .78 + (K.neck || 0), stc = '#fff3da', sto = { in: .045, dash: .05, gap: .05, w: .013 };
  const P = (sh, c, zi, x = 0, y = 0, op = {}) => piece(sh, c, { ...F, z: zi * Z, x, y, to: op.to || g, ...op });
  // tail
  const tail = new THREE.Group(); tail.position.set(K.bw * .7, by - K.bh * .5, -2 * Z); g.add(tail);
  if (kind === 'fox') { P(ell(.34, .17, .3, .05), K.c, 0, 0, 0, { to: tail, rot: .5 }); P(ell(.13, .12, .52, .06), K.c2, 1, 0, 0, { to: tail, rot: .5 }); }
  if (kind === 'beaver') P(ell(.38, .2, .36, 0), '#5a3a2a', 0, 0, 0, { to: tail, rot: .75, st: '#c9a47a', sto });
  if (kind === 'rabbit') P(circ(.11, .08, 0), '#fff', 0, 0, 0, { to: tail });
  if (kind === 'cat') { P(rr(.07, .5, .035, .08, .2), K.c, 0, 0, 0, { to: tail, rot: -.6, st: stc, sto }); P(rr(.07, .2, .035, .36, .45), '#c97a30', .2, 0, 0, { to: tail, rot: -1.1 }); }
  if (kind === 'monkey') { P(rr(.05, .5, .025, .12, .2), K.c, 0, 0, 0, { to: tail, rot: -.5 }); P(ring(.13, .085), K.c, 0, .3, .5, { to: tail }); }
  if (kind === 'elephant') P(rr(.04, .3, .02, .1, -.05), K.c, 0, 0, 0, { to: tail, rot: .7 });
  if (kind === 'duck') P(tri(.24, .26, .2), K.c, 0, .06, -.02, { to: tail, rot: -1.0, st: stc, sto });
  if (kind === 'squirrel') { P(ell(.27, .5, .2, .45), K.c, 0, 0, 0, { to: tail, rot: -.35, st: stc, sto }); P(ell(.12, .34, .22, .47), K.c2, 1, 0, 0, { to: tail, rot: -.35 }); }
  if (kind === 'deer') P(ell(.08, .12, .05, .05), '#fff3da', 0, 0, 0, { to: tail });
  if (kind === 'koala') P(circ(.09, .04, .02), K.c2, 0, 0, 0, { to: tail });
  if (kind === 'raccoon') { P(ell(.13, .42, .12, .3), K.c, 0, 0, 0, { to: tail, rot: -.5, st: stc, sto }); for (const k of [0, 1, 2]) P(rr(.22, .07, .03, .06 + k * .1, .12 + k * .17), '#3e3846', .2, 0, 0, { to: tail, rot: -.5 + .1 }); }
  if (kind === 'hippo') P(rr(.05, .16, .025, .04, -.02), K.c, 0, 0, 0, { to: tail, rot: .8 });
  if (kind === 'otter') P(poly([[-.07, 0], [.07, 0], [.03, .55], [-.01, .58]]), K.c, 0, .05, .05, { to: tail, rot: -.9, st: stc, sto });
  if (kind === 'lion') { P(rr(.06, .46, .03, .1, .2), K.c, 0, 0, 0, { to: tail, rot: -.7 }); P(ell(.08, .11, .27, .4), K.m, .2, 0, 0, { to: tail, rot: -.7 }); }
  if (kind === 'dog') { P(rr(.08, .3, .04, .06, .12), K.c, 0, 0, 0, { to: tail, rot: -.55, st: stc, sto }); P(circ(.06, .14, .26), '#fbeedc', .2, 0, 0, { to: tail }); }
  if (kind === 'pig') { P(ring(.1, .065), K.c, 0, .06, .08, { to: tail }); P(rr(.04, .14, .02, -.02, -.02), K.c, 0, 0, 0, { to: tail, rot: .6 }); }
  if (kind === 'sheep') P(cloud(.26, .1, 2), K.c, 0, .02, .02, { to: tail, rot: 1.2, st: '#d9cfc0', sto });
  if (kind === 'mouse') { P(rr(.045, .62, .022, .22, .12), '#d7a9bf', 0, 0, 0, { to: tail, rot: 1.05 }); P(rr(.045, .3, .022, .5, .42), '#d7a9bf', 0, 0, 0, { to: tail, rot: .2 }); }
  if (kind === 'hedgehog') { const sp = new THREE.Group(); g.add(sp); sp.position.z = -1.5 * Z; const ring_ = (cx, cy, rx, ry, a0, a1, n, sz) => { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / (n - 1)); P(tri(sz * .55, sz, .15), i % 2 ? '#3a2618' : '#5a3a26', 0, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, { to: sp, rot: a - Math.PI / 2, st: '#c9a777', sto: { in: .03, dash: .03, gap: .03, w: .008 } }); } }; ring_(0, by, K.bw * 1.0, K.bh * .98, -.5, Math.PI + .5, 15, .5); ring_(0, hy, K.hr * 1.0, K.hr * .92, .15, Math.PI - .15, 11, .44); R0.spines = sp; }
  if (kind === 'turtle') { const sh = new THREE.Group(); sh.position.set(0, by, -1.5 * Z); g.add(sh); P(ell(K.bw * 1.32, K.bh * 1.12), '#7a5a2e', 0, 0, 0, { to: sh, st: '#f1d9a8', sto }); for (const [x, y] of [[-.24, .2], [.24, .2], [-.3, -.14], [.3, -.14], [0, .36], [0, -.34]]) P(circ(.08, x * K.bw * 2.4, y * K.bh * 2), '#5d4322', .4, 0, 0, { to: sh }); R0.shell = sh; }
  // legs
  const leg = sx => { const l = new THREE.Group(); l.position.set(sx * K.bw * .5, .2, -Z); P(ell(.13, .2, 0, -.06), kind === 'sheep' ? '#e8cfc4' : K.k || K.c, 0, 0, 0, { to: l }); P(ell(.16, .08, sx * .03, -.2), kind === 'owl' || kind === 'duck' || kind === 'penguin' || kind === 'chick' ? '#e8a13a' : kind === 'sheep' ? '#4a3a44' : K.k || K.c, 1, 0, 0, { to: l }); g.add(l); return l; };
  const legL = leg(-1), legR = leg(1);
  // body
  const body = new THREE.Group(); body.position.y = by; g.add(body);
  P(ell(K.bw, K.bh), K.c, 0, 0, 0, { to: body, st: stc, sto }); P(ell(K.bw * (kind === 'penguin' ? .78 : .62), K.bh * (kind === 'penguin' ? .82 : .7), 0, -K.bh * .12), K.c2, 1, 0, 0, { to: body });
  if (kind === 'sheep') { const n = 14; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; P(circ(.13, Math.cos(a) * K.bw * .98, Math.sin(a) * K.bh * .95), i % 2 ? K.c : '#ece4d6', -.5, 0, 0, { to: body, st: '#d9cfc0', sto: { in: .03, dash: .035, gap: .035, w: .01 } }); } for (const [x, y] of [[-.12, .12], [.1, .2], [.0, -.04], [-.16, -.18], [.15, -.12]]) P(ring(.07, .045), '#e6dccb', 1.5, x, y, { to: body }); }
  if (kind === 'deer') for (const [x, y] of [[-.14, .2], [.12, .26], [.02, .08], [-.18, -.05]]) P(circ(.035, x, y), '#fff3da', 1.5, 0, 0, { to: body });
  if (kind === 'owl') for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i % 2; j++) P(cloud(.13, .06, 1), '#d9c7a4', 2, (j - (2 - i % 2) / 2) * .16, -.25 + i * .14, { to: body, rot: Math.PI });
  // arms
  const arm = sx => { const a = new THREE.Group(); a.position.set(sx * K.bw * .78, by + K.bh * .42, sx > 0 ? 2.2 * Z : -Z); const m = P(kind === 'penguin' || kind === 'chick' ? ell(.1, .26, 0, -.15) : rr(.15, .42, .075, 0, -.17), kind === 'owl' ? '#7a5c8a' : K.k || K.c, 0, 0, 0, { to: a }); if (kind === 'bat') P(poly([[0, .05], [sx * .02, -.42], [sx * .2, -.3], [sx * .32, -.5], [sx * .48, -.32], [sx * .66, -.45], [sx * .7, .0]]), '#4a3a62', -.5, 0, 0, { to: a, st: '#c8b8dc', sto: { in: .03, dash: .035, gap: .035, w: .01 } });
    const hand = new THREE.Group(); hand.position.set(0, -.36, Z * 1.2); a.add(hand); a.rotation.z = sx * .25; g.add(a); a.userData.hand = hand; return a; };
  const armL = arm(-1), armR = arm(1);
  // giraffe neck (head is re-parented into it below so the neck can bend/stretch)
  let neckG = null; if (K.neck) { neckG = new THREE.Group(); neckG.position.set(0, by + K.bh * .45, 1.2 * Z); g.add(neckG); const nh = hy - neckG.position.y; P(rr(.24, nh + .05, .1, 0, nh / 2), K.c, 0, 0, 0, { to: neckG, st: stc, sto }); P(rr(.07, nh - .1, .035, .12, nh / 2), '#a8642e', -.3, 0, 0, { to: neckG }); for (const [x, y] of [[-.04, .25], [.05, .5], [-.05, .75]]) P(circ(.055, x, y * nh), '#c9843a', .4, 0, 0, { to: neckG }); }
  if (kind === 'giraffe') for (const [x, y] of [[-.15, .15], [.14, .2], [-.05, -.12], [.18, -.15], [-.2, -.2]]) P(circ(.06, x, y), '#c9843a', 1.5, 0, 0, { to: body });
  // head
  const head = new THREE.Group(); head.position.set(0, hy, 3.2 * Z); g.add(head); const hr = K.hr;
  if (kind === 'fox') { for (const s of [-1, 1]) { P(tri(.3, .36, .1), K.c, -1, s * hr * .62, hr * .55, { to: head, rot: -s * .35 }); P(tri(.15, .2, .1), '#4a2c2a', 0, s * hr * .62, hr * .62, { to: head, rot: -s * .35, z: -.2 * Z }); }
    P(poly([[-hr * 1.12, hr * .12], [-hr * .72, hr * .72], [0, hr * .9], [hr * .72, hr * .72], [hr * 1.12, hr * .12], [hr * .4, -hr * .62], [0, -hr * .82], [-hr * .4, -hr * .62]]), K.c, 0, 0, 0, { to: head, st: stc, sto });
    P(poly([[-hr * 1.02, hr * .08], [-hr * .3, -.02], [0, -hr * .25], [hr * .3, -.02], [hr * 1.02, hr * .08], [hr * .38, -hr * .58], [0, -hr * .76], [-hr * .38, -hr * .58]]), K.c2, 1, 0, 0, { to: head });
    P(ell(.055, .045, 0, -hr * .62), '#3a2622', 2, 0, 0, { to: head }); }
  else if (kind === 'owl') { P(ell(hr * 1.05, hr * .92), K.c, 0, 0, 0, { to: head, st: stc, sto }); for (const s of [-1, 1]) { P(tri(.2, .26, .1), K.c, -1, s * hr * .72, hr * .55, { to: head, rot: -s * .5 }); P(circ(hr * .44, s * hr * .42, 0), K.c2, 1, 0, 0, { to: head }); }
    P(poly([[-.06, -.08], [.06, -.08], [0, -.22]]), '#e8a13a', 2, 0, 0, { to: head }); }
  else { const eh = kind === 'rabbit'; for (const s of [-1, 1]) { if (eh) { const e = new THREE.Group(); e.position.set(s * hr * .42, hr * .7, -Z); e.rotation.z = -s * .16; P(ell(.11, .36, 0, .3), K.c, 0, 0, 0, { to: e }); P(ell(.05, .26, 0, .3), '#f4b8b8', 1, 0, 0, { to: e }); head.add(e); (head.userData.ears = head.userData.ears || []).push(e); } else if (kind === 'squirrel') { P(tri(.18, .26, .1), K.c, -1, s * hr * .55, hr * .7, { to: head, rot: -s * .25 }); P(tri(.08, .14, .1), '#f4b8a8', 0, s * hr * .55, hr * .74, { to: head, rot: -s * .25, z: -.2 * Z }); }
      else if (kind === 'deer') { P(ell(.2, .08, s * hr * 1.05, hr * .45), K.c, -1, 0, 0, { to: head, rot: s * .35 }); P(ell(.12, .045, s * hr * 1.05, hr * .45), '#f4c8b0', 0, 0, 0, { to: head, rot: s * .35, z: -.2 * Z }); const an = new THREE.Group(); an.position.set(s * hr * .38, hr * .78, -1.2 * Z); an.rotation.z = -s * .25; head.add(an); an.visible = !o.doe; P(rr(.055, .42, .025, 0, .2), '#6b4a2a', 0, 0, 0, { to: an }); P(rr(.05, .22, .025, s * .09, .3), '#6b4a2a', 0, 0, 0, { to: an, rot: -s * .7 }); P(rr(.05, .18, .025, -s * .07, .38), '#6b4a2a', 0, 0, 0, { to: an, rot: s * .6 }); }
      else if (kind === 'cat') { P(tri(.26, .3, .12), K.c, -1, s * hr * .6, hr * .62, { to: head, rot: -s * .3, st: stc, sto }); P(tri(.13, .16, .12), '#f4b8b8', -.5, s * hr * .6, hr * .68, { to: head, rot: -s * .3 }); if (s > 0) for (const x of [-.09, 0, .09]) P(rr(.035, .12, .017, x, hr * .78), '#c97a30', .5, 0, 0, { to: head }); }
      else if (kind === 'elephant') { const e = new THREE.Group(); e.position.set(s * hr * .95, hr * .05, -3 * Z); e.userData.s = s; P(ell(.32, .4), K.c, 0, 0, 0, { to: e, st: stc, sto }); P(ell(.2, .27), '#e8b4c4', 1, s * .02, 0, { to: e }); head.add(e); (head.userData.ears = head.userData.ears || []).push(e); }
      else if (kind === 'monkey') { P(circ(.13, s * hr * 1.0, hr * .05), K.c, -1, 0, 0, { to: head, st: stc, sto }); P(circ(.075, s * hr * 1.0, hr * .05), K.c2, -.5, 0, 0, { to: head }); }
      else if (kind === 'sheep') { P(ell(.17, .075, s * hr * 1.02, hr * .22), K.f, -1, 0, 0, { to: head, rot: -s * .35, st: stc, sto }); P(ell(.1, .035, s * hr * 1.02, hr * .22), '#f4b8b8', -.5, 0, 0, { to: head, rot: -s * .35 }); }
      else if (kind === 'penguin') { }
      else if (kind === 'lion') { P(circ(.11), K.c, -1, s * hr * .72, hr * .7, { to: head, st: stc, sto }); P(circ(.055), '#e88a6a', -.5, s * hr * .72, hr * .7, { to: head }); if (s > 0) { const mn = new THREE.Group(); mn.position.z = -2.5 * Z; head.add(mn); const n = 13; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; P(ell(.17, .12, Math.cos(a) * hr * 1.1, Math.sin(a) * hr * 1.0), i % 2 ? K.m : '#a8501e', 0, 0, 0, { to: mn, rot: a, st: '#f6d8a8', sto: { in: .03, dash: .035, gap: .035, w: .01 } }); } R0.mane = mn; } }
      else if (kind === 'dog') { const e = new THREE.Group(); e.position.set(s * hr * .86, hr * .55, -1.5 * Z); e.userData.s = s; P(ell(.14, .3, s * .04, -.2), '#8a5a34', 0, 0, 0, { to: e, rot: s * .25 }); head.add(e); (head.userData.ears = head.userData.ears || []).push(e); }
      else if (kind === 'bat') { P(tri(.28, .42, .1), K.c, -1, s * hr * .55, hr * .78, { to: head, rot: -s * .3, st: stc, sto }); P(tri(.14, .24, .1), '#e8a8c8', -.5, s * hr * .55, hr * .82, { to: head, rot: -s * .3 }); }
      else if (kind === 'chick') { if (s > 0) for (const [x, r] of [[-.06, .35], [0, 0], [.06, -.35]]) P(ell(.04, .11, x, hr * .98), K.c, -1, 0, 0, { to: head, rot: r }); }
      else if (kind === 'giraffe') { P(ell(.14, .06, s * hr * 1.05, hr * .35), K.c, -1, 0, 0, { to: head, rot: s * .3, st: stc, sto }); const o = new THREE.Group(); o.position.set(s * hr * .35, hr * .7, -1.2 * Z); head.add(o); P(rr(.05, .24, .02, 0, .12), '#c9843a', 0, 0, 0, { to: o, rot: -s * .15 }); P(circ(.055, -s * .02, .26), '#8a5a2a', .3, 0, 0, { to: o }); }
      else if (kind === 'panda') { P(circ(.15), K.k, -1, s * hr * .72, hr * .7, { to: head, st: '#8a8498', sto }); P(ell(.1, .13, s * hr * .44, hr * .06), '#4a4256', 1.5, 0, 0, { to: head, rot: s * .5 }); }
      else if (kind === 'pig') { P(tri(.24, .28, .15), K.c, -1, s * hr * .62, hr * .7, { to: head, rot: -s * .55, st: stc, sto }); P(tri(.12, .16, .15), '#e88a9a', -.5, s * hr * .62, hr * .72, { to: head, rot: -s * .55 }); }
      else if (kind === 'duck') { if (s > 0) P(ell(.05, .13, .02, hr * .98), K.c, -1, 0, 0, { to: head, rot: -.35 }); }
      else if (kind === 'raccoon') { P(tri(.26, .3, .14), K.c, -1, s * hr * .62, hr * .62, { to: head, rot: -s * .3, st: stc, sto }); P(tri(.13, .16, .14), '#3e3846', -.5, s * hr * .62, hr * .68, { to: head, rot: -s * .3 }); }
      else if (kind === 'hippo') { P(ell(.08, .065), K.c, -1, s * hr * .62, hr * .8, { to: head, st: stc, sto }); P(ell(.045, .035), '#e8a8c8', -.5, s * hr * .62, hr * .8, { to: head }); }
      else if (kind === 'koala') { P(circ(.19), K.c, -1, s * hr * .92, hr * .6, { to: head, st: stc, sto }); P(circ(.12), '#f3eef6', -.5, s * hr * .95, hr * .58, { to: head }); for (const k of [0, 1, 2]) P(tri(.06, .1, .2), '#f3eef6', -.4, s * hr * (1.02 + k * .03), hr * (.42 + k * .14), { to: head, rot: -s * (1.2 - k * .4) }); }
      else if (kind === 'frog') { P(circ(.17, s * hr * .55, hr * .74), K.c, -1, 0, 0, { to: head, st: '#fff3da', sto }); P(circ(.115, s * hr * .55, hr * .74), '#fffbe8', 1, 0, 0, { to: head }); }
      else if (kind !== 'turtle') { const er = kind === 'bear' ? .15 : kind === 'mouse' ? .23 : .1, ei = kind === 'bear' ? .08 : kind === 'mouse' ? .14 : .05; P(circ(er), K.c, -1, s * hr * (kind === 'mouse' ? .8 : .74), hr * (kind === 'mouse' ? .62 : .68), { to: head }); P(circ(ei), kind === 'bear' ? '#e3c39a' : kind === 'mouse' ? '#f4b8c8' : '#5a3a28', 0, s * hr * (kind === 'mouse' ? .8 : .74), hr * (kind === 'mouse' ? .62 : .68), { to: head, z: -.2 * Z }); } }
    P(ell(hr * 1.04, hr * .92), kind === 'sheep' ? K.f : K.c, 0, 0, 0, { to: head, st: stc, sto }); if (kind === 'sheep') for (let i = 0; i < 5; i++) P(circ(.1, (i - 2) * hr * .36, hr * (.78 + (i % 2) * .12)), i % 2 ? K.c : '#ece4d6', .6, 0, 0, { to: head, st: '#d9cfc0', sto: { in: .03, dash: .035, gap: .035, w: .01 } }); if (kind === 'elephant') { const tr = new THREE.Group(); tr.position.set(0, -hr * .2, 1.5 * Z); head.add(tr); P(rr(.2, .44, .1, 0, -.16), K.c, 0, 0, 0, { to: tr, st: stc, sto }); const t2 = new THREE.Group(); t2.position.y = -.36; tr.add(t2); P(rr(.16, .38, .08, 0, -.15), K.c, .2, 0, 0, { to: t2, st: stc, sto }); P(ell(.09, .045, 0, -.32), K.c2, .5, 0, 0, { to: t2 }); for (const y of [-.05, -.15]) P(rr(.12, .012, .006, 0, y), '#7a86a8', .4, 0, 0, { to: t2 }); for (const s of [-1, 1]) P(tri(.07, .16, .2), '#fffbe8', -.5, s * .16, -.1, { to: tr, rot: Math.PI + s * .3 }); head.userData.trunk = [tr, t2]; }
    else if (kind === 'monkey') { P(ell(hr * .78, hr * .62, 0, -hr * .14), K.c2, .5, 0, 0, { to: head }); P(ell(hr * .5, hr * .3, 0, -hr * .38), '#f8e2c4', 1, 0, 0, { to: head }); P(ell(.05, .035, 0, -hr * .26), '#3a2622', 2, 0, 0, { to: head }); }
    else if (kind === 'chick') { P(poly([[-.08, -hr * .12], [.08, -hr * .12], [0, -hr * .36]]), '#f08a2a', 1.5, 0, 0, { to: head, st: '#ffe0b8', sto }); }
    else if (kind === 'pig') { P(ell(hr * .42, hr * .3, 0, -hr * .3), '#f78ea4', 1, 0, 0, { to: head, st: '#ffe0e8', sto }); for (const s of [-1, 1]) P(ell(.03, .045, s * hr * .14, -hr * .3), '#a04a5a', 2, 0, 0, { to: head }); }
    else if (kind === 'penguin') { for (const s of [-1, 1]) P(circ(hr * .5, s * hr * .36, -hr * .02), K.c2, .5, 0, 0, { to: head }); P(ell(hr * .5, hr * .4, 0, -hr * .38), K.c2, .5, 0, 0, { to: head }); P(poly([[-.08, -hr * .12], [.08, -hr * .12], [0, -hr * .42]]), '#f08a2a', 1.5, 0, 0, { to: head, st: '#ffe0b8', sto }); }
    else if (kind === 'duck') { P(ell(hr * .62, hr * .2, 0, -hr * .26), '#f08a2a', 1, 0, 0, { to: head, st: '#ffe0b8', sto }); P(ell(hr * .5, hr * .12, 0, -hr * .4), '#d9702a', 1.5, 0, 0, { to: head }); P(rr(hr * .9, .012, .006, 0, -hr * .3), '#a04a1a', 2, 0, 0, { to: head }); } else { P(ell(hr * .46, hr * .34, 0, -hr * .3), K.c2, 1, 0, 0, { to: head }); P(ell(.06, .045, 0, -hr * .16), kind === 'rabbit' ? '#e88a8a' : '#3a2622', 2, 0, 0, { to: head }); }
    if (kind === 'beaver') P(rr(.15, .14, .02, 0, -hr * .56), '#fff', 2, 0, 0, { to: head });
    if (kind === 'raccoon') { for (const x of [-1, 1]) P(ell(hr * .36, hr * .24, x * hr * .44, hr * .1), '#3e3846', 1.5, 0, 0, { to: head, rot: x * -.25 }); P(rr(hr * .2, hr * .5, hr * .06, 0, hr * .45), '#5a5462', 1.4, 0, 0, { to: head }); }
    if (kind === 'hippo') { P(ell(hr * 1.02, hr * .62, 0, -hr * .52), '#c8a8d4', 1.6, 0, 0, { to: head, st: '#f3e6f6', sto }); for (const x of [-1, 1]) P(ell(.06, .04, x * hr * .36, -hr * .3), '#5a4468', 2.4, 0, 0, { to: head }); P(rr(hr * .9, .022, .011, 0, -hr * .78), '#7a5a88', 2.4, 0, 0, { to: head }); }
    if (kind === 'koala') P(ell(.1, .13, 0, -hr * .14), '#3e3848', 2.2, 0, 0, { to: head, st: '#8a849a', sto: { in: .025, dash: .03, gap: .03, w: .008 } });
    if (kind === 'dog') P(ell(hr * .3, hr * .26, hr * .44, hr * .16), '#b07a48', .5, 0, 0, { to: head }); }
  if (neckG) { neckG.add(head); head.position.set(0, hy - neckG.position.y, 2 * Z); } head.userData.y0 = head.position.y;
  // eyes + cheeks
  const ex = kind === 'owl' ? hr * .42 : kind === 'frog' ? hr * .55 : hr * .44, ey = kind === 'owl' ? 0 : kind === 'frog' ? hr * .74 : hr * .12, eo = new THREE.Group(), es = new THREE.Group(); head.add(eo); head.add(es);
  for (const s of [-1, 1]) { P(circ(kind === 'owl' ? .085 : .06, s * ex, ey), '#2b1d1c', 2, 0, 0, { to: eo }); P(circ(.02, s * ex + .02, ey + .022), '#fff', 3, 0, 0, { to: eo, noShadow: true });
    const a = new THREE.Shape(); a.absarc(s * ex, ey - .03, .075, Math.PI * .1, Math.PI * .9, false); a.absarc(s * ex, ey - .03, .05, Math.PI * .9, Math.PI * .1, true); P(a, '#2b1d1c', 2, 0, 0, { to: es });
    if (kind !== 'owl') P(circ(.07, s * hr * .68, -hr * .22), '#f58f8f', 2, 0, 0, { to: head }); }
  es.visible = false;
  if (kind === 'owl') { for (const s of [-1, 1]) P(ring(.15, .125), '#f0d27a', 3, s * ex, ey, { to: head }); P(rr(.2, .025, .01, 0, ey), '#f0d27a', 3, 0, 0, { to: head });
    P(poly([[-K.bw * 1.05, by - .05], [K.bw * 1.05, by - .05], [K.bw * .7, by + K.bh * .78], [-K.bw * .7, by + K.bh * .78]]), '#b84a62', 2.1, 0, 0, { st: '#ffd9c7', sto }); }
  const R = { ...R0, neck: neckG, g, kind, head, body, armL, armR, legL, legR, tail, eo, es, handR: armR.userData.hand, handL: armL.userData.hand, hy, by, hr, Z, P };
  R.smile = v => { eo.visible = !v; es.visible = !!v; };
  R.trunk = head.userData.trunk || null;
  // pose: bob/walk helpers
  R.idle = (t, ph = 0) => { head.rotation.z = Math.sin(t * 1.3 + ph) * .05; body.scale.y = 1 + Math.sin(t * 2.2 + ph) * .015; tail.rotation.z = Math.sin(t * 2 + ph) * .18; if (head.userData.ears) head.userData.ears.forEach((e, i) => e.rotation.z = (kind === 'elephant' || kind === 'dog' ? (i ? 1 : -1) * Math.sin(t * 1.9 + ph + i) * .08 : (i ? -1 : 1) * (.16 + Math.sin(t * 1.7 + ph + i) * .05))); if (R.trunk) { R.trunk[0].rotation.z = Math.sin(t * 1.4 + ph) * .12; R.trunk[1].rotation.z = Math.sin(t * 1.4 + ph + .8) * .25; } };
  R.walk = (t, sp = 7) => { const s = Math.sin(t * sp); legL.rotation.z = s * .5; legR.rotation.z = -s * .5; armL.rotation.z = -.25 - s * .4; armR.rotation.z = .25 - s * .4; g.position.y += Math.abs(Math.cos(t * sp)) * .07; head.rotation.z = s * .04; tail.rotation.z = s * .2; };
  return R;
}
export function scarf(A, col) { const { g, by, Z } = A, K = A.body; const y = A.hy - A.hr * .86; piece(rr(A.hr * 1.5, .13, .06, 0, y), col, { d: .03, z: 2.6 * Z, to: g, felt: true, st: '#fff3da', sto: { in: .03, dash: .04, gap: .04, w: .012 } }); piece(rr(.13, .36, .05, A.hr * .45, y - .16), col, { d: .03, z: 2.3 * Z, to: g, felt: true, rot: .12 }); }
export function cap(A, col = '#2f5fb3') { const h = A.head, r = A.hr; A.P(poly([[-r * .8, r * .62], [r * .8, r * .62], [r * .62, r * 1.12], [-r * .62, r * 1.12]]), col, 3, 0, 0, { to: h, st: '#cfe0ff', sto: { in: .035, dash: .04, gap: .04, w: .012 } }); A.P(rr(r * 1.5, .09, .04, r * .22, r * .6), '#1d3f80', 4, 0, 0, { to: h }); A.P(circ(.06, 0, r * .88), '#ffd47a', 4, 0, 0, { to: h }); }
export function bag(A) { const b = new THREE.Group(); b.position.set(-.26, A.by - .1, 2.4 * A.Z); A.g.add(b); piece(rr(.36, .3, .07), '#8a5a34', { d: .03, to: b, felt: true, st: '#f1d9a8', sto: { in: .035, dash: .04, gap: .04, w: .012 } }); piece(rr(.36, .13, .05, 0, .09), '#6f4526', { d: .02, z: .031, to: b, felt: true }); piece(circ(.03, 0, .04), '#ffd47a', { d: .02, z: .052, to: b });
  piece(rr(.05, .72, .02, .16, .32), '#6f4526', { d: .02, z: -.3 * A.Z, to: b, rot: -.72, felt: true }); const e = envelope(.55); e.position.set(.02, .2, -.012); e.rotation.z = .2; b.add(e); A.bag = b; return b; }
export function bike() {
  const g = new THREE.Group(), wh = []; for (const x of [-.48, .48]) { const w = new THREE.Group(); w.position.set(x, .3, 0); piece(ring(.3, .23), '#2b2433', { d: .04, to: w }); for (let i = 0; i < 4; i++) piece(rr(.5, .02, 0), '#d9d9e8', { d: .015, z: .01, rot: i * Math.PI / 4, to: w }); piece(circ(.05), '#ffd47a', { d: .045, to: w }); g.add(w); wh.push(w); }
  const bar = (x0, y0, x1, y1, c = '#d63a3a', w = .055) => { const l = Math.hypot(x1 - x0, y1 - y0); piece(rr(l, w, w / 2), c, { d: .035, z: .05, x: (x0 + x1) / 2, y: (y0 + y1) / 2, rot: Math.atan2(y1 - y0, x1 - x0), to: g }); };
  bar(-.48, .3, -.12, .68); bar(-.12, .68, .34, .72); bar(-.12, .68, .02, .3); bar(.02, .3, -.48, .3); bar(.34, .72, .48, .3); bar(.02, .3, .34, .72); bar(.34, .72, .3, .95, '#2b2433', .04); bar(.2, .96, .42, .93, '#2b2433', .05);
  piece(rr(.26, .08, .04, -.14, .76), '#5a3a28', { d: .05, z: .05, to: g }); const l = lantern(.5); l.position.set(.5, .78, .1); g.add(l); g.userData = { wh, l }; return g;
}
// ---------- v2 detail props
export function waveStitch(path, color = '#eef3ff', o = {}) { const c = color, sm = stMat[c] || (stMat[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 1, emissive: c, emissiveIntensity: .25 })); return new THREE.Mesh(stitchGeo(path, { in: 0, dash: .13, gap: .1, w: .024, ...o }), sm); }
export function scallopPath(x0, x1, f, n, amp, off) { const s = new THREE.Path(); s.moveTo(x0, f(x0) + off); const dx = (x1 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + i * dx, b = a + dx; s.quadraticCurveTo((a + b) / 2, (f(a) + f(b)) / 2 + off + amp * 2, b, f(b) + off); } return s; }
export function fence(n, c = '#e9c9a0') { const g = new THREE.Group(); for (let i = 0; i < n; i++) piece(poly([[-.06, 0], [.06, 0], [.06, .34], [0, .42], [-.06, .34]]), c, { d: .03, x: i * .2, to: g }); piece(rr(n * .2, .05, .02, (n - 1) * .1, .14), '#c9a777', { d: .02, z: .031, to: g }); piece(rr(n * .2, .05, .02, (n - 1) * .1, .28), '#c9a777', { d: .02, z: .031, to: g }); piece(cloud(n * .2, .07, n), '#f6f9ff', { d: .03, z: .035, x: (n - 1) * .1, y: .39, to: g }); return g; }
export function snowman(s = 1) { const g = new THREE.Group(), st = { st: '#b9c6f5', sto: { in: .04, dash: .05, gap: .05, w: .013 }, felt: true }; piece(circ(.3, 0, .28), '#f6f9ff', { d: .04, to: g, ...st }); piece(circ(.21, 0, .7), '#f6f9ff', { d: .04, z: .041, to: g, ...st }); piece(poly([[0, .7], [.2, .66], [0, .63]]), '#ff8a3d', { d: .03, z: .09, to: g }); for (const x of [-.07, .07]) piece(circ(.024, x, .76), '#2b1d1c', { d: .02, z: .082, to: g }); for (const y of [.3, .42]) piece(circ(.028, 0, y), '#2b1d1c', { d: .02, z: .041, to: g }); piece(rr(.34, .07, .03, 0, .52), '#d63a3a', { d: .03, z: .085, to: g, felt: true }); piece(rr(.08, .2, .03, .1, .43), '#d63a3a', { d: .03, z: .085, to: g, felt: true }); piece(rr(.26, .2, .03, 0, .98), '#2b2433', { d: .03, z: .085, to: g }); piece(rr(.38, .05, .02, 0, .88), '#2b2433', { d: .03, z: .09, to: g }); for (const s2 of [-1, 1]) piece(rr(.3, .025, .01, s2 * .38, .5), '#6f4526', { d: .02, z: -.01, rot: s2 * .5, to: g }); g.scale.setScalar(s); return g; }
export function bush(w = .8) { const g = new THREE.Group(); piece(cloud(w, w * .42, 3), '#1f6f78', { d: .04, to: g, felt: true, st: '#d8f3ee', sto: { in: .05, dash: .05, gap: .05, w: .013 } }); piece(cloud(w * .7, w * .12, 3), '#f6f9ff', { d: .03, z: .041, y: w * .34, to: g }); for (let i = 0; i < 3; i++) piece(circ(.035, (i - 1) * w * .22, w * .13 + (i % 2) * .08), '#e2463c', { d: .02, z: .041, to: g }); return g; }
export function bulbs(x0, y0, x1, y1, n, sag = .35) { const g = new THREE.Group(), cols = ['#ffd47a', '#ff8a8a', '#8fe0c0', '#9ab8ff'], pts = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push(new THREE.Vector3(lerp(x0, x1, u), lerp(y0, y1, u) - Math.sin(u * Math.PI) * sag, 0)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, .012, 5), new THREE.MeshBasicMaterial({ color: '#2b2433' })); g.add(m); const bl = []; for (let i = 1; i < n; i++) { const c = cols[i % 4], b = piece(ell(.05, .07, 0, -.07), c, { d: .03, x: pts[i].x, y: pts[i].y, to: g, em: 1.4, own: true, noShadow: true }); const gl = glow(c, .7, .5); gl.position.set(pts[i].x, pts[i].y - .07, .1); g.add(gl); bl.push([b.material, gl.material]); } g.userData.bl = bl; return g; }
export function icicles(w, n, c = '#dfe9ff') { const g = new THREE.Group(), r = rng(31); for (let i = 0; i < n; i++) { const h = .18 + r() * .4; piece(poly([[-.06, 0], [.06, 0], [0, -h]]), c, { d: .02, x: -w / 2 + (i + .5) * w / n + (r() - .5) * .1, to: g, noShadow: true }); } return g; }
export function rock(w, h, c = '#5a64b4') { const g = new THREE.Group(); piece(poly([[-w / 2, 0], [-w * .38, h * .7], [-w * .1, h], [w * .25, h * .85], [w / 2, 0]]), c, { d: .05, to: g, st: '#aab4f0', sto: { in: .06, dash: .06, gap: .06, w: .015 } }); piece(cloud(w * .5, h * .18, 2), '#f6f9ff', { d: .03, z: .051, x: 0, y: h * .88, to: g }); return g; }
export function logs() { const g = new THREE.Group(); [[0, 0], [.24, 0], [.48, 0], [.12, .2], [.36, .2], [.24, .4]].forEach(([x, y]) => { piece(circ(.12, x, y + .12), '#8a5a3a', { d: .04, to: g }); piece(circ(.075, x, y + .12), '#e9c9a0', { d: .02, z: .041, to: g }); piece(circ(.03, x, y + .12), '#c9a777', { d: .02, z: .062, to: g }); }); piece(cloud(.7, .1, 3), '#f6f9ff', { d: .03, z: .07, x: .24, y: .6, to: g }); return g; }
export function wreath(r = .2) { const g = new THREE.Group(); piece(ring(r, r * .55), '#2a8a5c', { d: .03, to: g, felt: true, st: '#d8f3ee', sto: { in: .03, dash: .04, gap: .04, w: .012 } }); for (let i = 0; i < 5; i++) piece(circ(.028, Math.cos(i * 1.256) * r * .78, Math.sin(i * 1.256) * r * .78), '#e2463c', { d: .02, z: .031, to: g }); piece(poly([[-.08, -r - .02], [0, -r + .06], [.08, -r - .02], [.05, -r + .1], [-.05, -r + .1]]), '#e2463c', { d: .02, z: .035, to: g, felt: true }); return g; }
export function parcel(w, h, c = '#c9a777', rib = '#d63a3a') { const g = new THREE.Group(); piece(rr(w, h, .03, 0, h / 2), c, { d: .04, to: g, st: '#8a6a45', sto: { in: .03, dash: .04, gap: .04, w: .012 } }); piece(rr(.05, h, 0, 0, h / 2), rib, { d: .02, z: .041, to: g }); piece(rr(w, .05, 0, 0, h / 2), rib, { d: .02, z: .041, to: g }); return g; }
export function puff(r = .16) { return piece(cloud(r * 2.4, r, 3), '#dfe6ff', { d: .03, noShadow: true, st: '#ffffff', sto: { in: .03, dash: .04, gap: .04, w: .012 } }); }
export function faceExtras(A) { const h = A.head, r = A.hr, k = A.kind; if (k === 'fox' || k === 'rabbit' || k === 'beaver' || k === 'cat' || k === 'otter') for (const s of [-1, 1]) for (const a of [-.12, .14]) A.P(rr(.2, .014, .005, s * (r * .62 + .08), -r * (k === 'fox' ? .5 : .24) + a * .25), k === 'rabbit' ? '#b9a79a' : '#3a2622', 2.5, 0, 0, { to: h, rot: s * a, noShadow: true });
  if (k !== 'fox' && k !== 'owl' && k !== 'beaver' && k !== 'penguin' && k !== 'pig' && k !== 'chick') { const m = new THREE.Shape(); m.absarc(0, -r * .3, .07, Math.PI * 1.15, Math.PI * 1.85, false); m.absarc(0, -r * .3, .048, Math.PI * 1.85, Math.PI * 1.15, true); A.P(m, '#3a2622', 2.5, 0, 0, { to: h, noShadow: true }); }
  if (k !== 'owl') for (const y of [0, -.14]) A.P(circ(.03, 0, A.by - .1 + y), k === 'rabbit' ? '#3fa37a' : '#fff3da', 2, 0, 0, { to: A.g }); }
