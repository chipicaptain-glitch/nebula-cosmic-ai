// What people wear and carry: working vests, hats, a backpack, a balloon. Vests follow photographs of the real ones.
import * as THREE from 'three';
import { Parts, mat, faces } from './kit.js';

/* ---------- vests ---------- */
const BAND = '#d8dfe2', NEON = '#d6ee3a';
/** base cloth, shoulder yoke, band colour, words on the back, size and colour of those words, front badge */
const CLOTH = {
  win: { c: '#ea5a1c', yoke: '#1d2030', band: BAND, edge: NEON, back: 'นครปฐม', no: 1, ink: '#ffffff' }, song: { c: '#2f6fb5', yoke: '#1b3f73', band: null, back: 'สองแถว', ink: '#ffffff' }, food: { c: '#1f9d6b', yoke: '#16332a', band: BAND, back: 'ส่งอาหาร', ink: '#ffffff' },
  post: { c: '#c8202b', yoke: '#6d1018', band: BAND, back: 'ส่งพัสดุ', ink: '#ffffff' }, aid: { c: '#f4f6f2', yoke: '#118a50', band: NEON, edge: '#118a50', back: 'กู้ชีพ', ink: '#118a50' }, fire: { c: '#22252e', yoke: '#22252e', band: '#e9d533', edge: '#c9ced1', back: 'ดับเพลิง', ink: '#e9d533', long: 1 },
  cop: { c: '#d3ea35', yoke: '#23262b', band: BAND, back: 'ตำรวจ', ink: '#16181b' }, clean: { c: '#f0731c', yoke: '#f0731c', band: NEON, edge: BAND, back: 'รักษ์เมือง', ink: '#ffffff' },
};
const vests = new Map();
export function vest(id, no = 7) {
  const k = CLOTH[id]; if (!k) return null; const key = k.no ? id + no : id; if (vests.has(key)) return vests.get(key); const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const b of [0, 1]) { g.save(); g.translate(b * 512, 0); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); g.fillStyle = k.c; g.fillRect(0, 0, 512, 512); g.fillStyle = k.yoke; g.fillRect(0, 0, 512, 132); g.fillStyle = '#0002'; for (let i = 0; i < 26; i++) g.fillRect(i * 20, 132, 1.5, 380);
    const strip = (y, h = 26) => { if (!k.band) return; g.fillStyle = k.edge || k.c; g.fillRect(0, y - 9, 512, h + 18); g.fillStyle = k.band; g.fillRect(0, y, 512, h); }; strip(352); if (k.long) strip(196, 20); if (k.band) { g.fillStyle = k.band; for (const x of [118, 366]) g.fillRect(x, 0, 26, 352); }
    if (b) { g.fillStyle = k.c; if (k.back) { g.fillStyle = k.ink; g.font = `600 ${k.no ? 46 : 64}px Kanit, sans-serif`; g.fillText(k.back, 256, k.no ? 166 : 276, 236); } if (k.no) { g.font = '600 150px Kanit, sans-serif'; g.fillText(no, 256, 272); } }
    else { g.fillStyle = '#1a1c20'; g.fillRect(253, 60, 6, 452); g.fillStyle = '#0003'; g.fillRect(96, 402, 110, 82); g.fillRect(306, 402, 110, 82); g.fillStyle = '#f3f4f1'; g.fillRect(318, 214, 70, 46); g.fillStyle = k.c; g.fillRect(326, 222, 22, 30); if (k.no) { g.fillStyle = '#fff'; g.font = '600 48px Kanit, sans-serif'; g.fillText(no, 160, 236); } g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(170, -4); g.lineTo(342, -4); g.lineTo(256, 128); g.fill(); }
    g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 4; vests.set(key, t); return t;
}

/* ---------- things on the head, the back and in the hand ---------- */
let cloth, shiny; const mats = () => { cloth ||= mat({ roughness: .86, side: THREE.DoubleSide }, { emit: 'totalEmissiveRadiance += diffuseColor.rgb * .08;' }); shiny ||= mat({ roughness: .22, side: THREE.DoubleSide, envMapIntensity: 1.2 }, { emit: 'totalEmissiveRadiance += diffuseColor.rgb * .07;' }); };
const dome = (rx, ry, rz, a = 1.5708, n = 24) => new THREE.SphereGeometry(1, n, 12, 0, 6.2832, 0, a).scale(rx, ry, rz);
export const WEAR = {
  cap: { name: 'หมวกแก๊ป', on: 'head' }, ngob: { name: 'งอบชาวสวน', on: 'head' }, helmet: { name: 'หมวกกันน็อก', on: 'head' }, bag: { name: 'กระเป๋าเป้', on: 'back' }, balloon: { name: 'ลูกโป่ง', on: 'hand' },
};
export const MADE = {
  /* t: the head, top y, half width w and front f; hats are cut to it */
  cap(P, t) { const w = t.w + .014, d = (t.f + .115) / 2 + .012, z = t.f - d + .012, y = t.y - .085; P.add(dome(w, .105, d), '#b3161b', 0, y, z).add(new THREE.CylinderGeometry(1, 1, .022, 24, 1, true).scale(w, 1, d), '#8e1015', 0, y, z).add(new THREE.SphereGeometry(.009, 8, 6), '#8e1015', 0, y + .105, z); const s = new THREE.Shape(); s.moveTo(-w * .86, 0); s.quadraticCurveTo(-w * .8, .1, 0, .115); s.quadraticCurveTo(w * .8, .1, w * .86, 0); s.quadraticCurveTo(0, .05, -w * .86, 0); P.add(new THREE.ExtrudeGeometry(s, { depth: .006, bevelEnabled: false, curveSegments: 14 }).rotateX(Math.PI / 2 + .16), '#8e1015', 0, y + .006, z + d * .62); P.add(new THREE.CircleGeometry(.026, 18), '#fff6dc', 0, y + .05, z + d * .93, -.42); return cloth; },
  ngob(P, t) { const y = t.y - .052, z = t.f - (t.f + .1) / 2, L = [[.02, .118], [.07, .114], [.094, .1], [.15, .042], [.205, -.012], [.232, -.045]], on = (r, a, e = .003) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] < r) i++; const [r0, h0] = L[i], [r1, h1] = L[i + 1]; return new THREE.Vector3(Math.cos(a) * r, y + h0 + (h1 - h0) * (r - r0) / (r1 - r0) + e, z + Math.sin(a) * r); }; P.lathe(L, '#d9bd7c', 28, 0, y, z).lathe(L.map(([r, h]) => [r * .97, h - .006]).reverse(), '#b8965a', 28, 0, y, z); for (const [r, h] of [[.232, -.045], [.175, .0175], [.096, .099]]) P.add(new THREE.TorusGeometry(r, .0032, 5, 30), '#8c6a35', 0, y + h, z, Math.PI / 2); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; P.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([.094, .15, .205, .232].map(r => on(r, a))), 6, .0018, 4), '#a5844a'); } return cloth; },
  helmet(P, t) { const w = t.w + .034, d = (t.f + .125) / 2 + .034, z = t.f - d + .036, y = t.y - .112; P.add(dome(w, .142, d, 1.62, 28), '#f2f3f1', 0, y, z).add(new THREE.CylinderGeometry(1, .97, .13, 28, 1, true, 1.0, 4.28).scale(w, 1, d), '#f2f3f1', 0, y - .066, z).add(new THREE.CylinderGeometry(1.012, 1.012, .02, 28, 1, true).scale(w, 1, d), '#b3161b', 0, y + .012, z).add(new THREE.TorusGeometry(1, .06, 5, 28, 4.28).rotateX(Math.PI / 2).rotateY(1.0 + 1.5708 + 4.28).scale(w * .97, .1, d * .97), '#1b1d20', 0, y - .13, z); P.add(new THREE.CylinderGeometry(1.018, .99, .085, 22, 1, true, -1.0, 2.0).scale(w, 1, d), '#26303a', 0, y - .03, z + .002).add(new THREE.CylinderGeometry(1.024, 1.024, .012, 22, 1, true, -1.04, 2.08).scale(w, 1, d), '#15181b', 0, y + .014, z + .002); return shiny; },
  bag(P, t, v) { const y = v[0] + .16; P.add(new THREE.CapsuleGeometry(.13, .2, 5, 14).scale(1.08, 1, .62), '#24507f', 0, y + .17, -.205).add(new THREE.CapsuleGeometry(.095, .06, 4, 12).rotateZ(Math.PI / 2).scale(1, .8, .5), '#1b3d63', 0, y + .09, -.29).box(.2, .012, .02, '#d8dfe2', 0, y + .27, -.284).add(new THREE.TorusGeometry(.035, .008, 5, 12), '#17202a', 0, y + .37, -.18); for (const s of [-1, 1]) P.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.08, .37, -.12], [.092, .418, -.03], [.095, .37, .085], [.1, .22, .125], [.13, .09, .06], [.12, .04, -.09]].map(([a, b, c]) => new THREE.Vector3(a * s * (t.y < 1.78 ? .92 : 1.08), y + b * (t.y < 1.78 ? .93 : 1), c))), 18, .013, 5), '#17202a'); return cloth; },
};
/** Turn list "cap,bag" into things on the person. */
export function dress(p, wear = '', role = '', no = 7, riding = false) {
  mats(); p.bare(); p.fly = null; p.vest(vest(role, no)); const L = wear.split(',').filter(w => WEAR[w]), t = p.kit.h.top, v = p.kit.h.vest; if (riding && !L.some(w => WEAR[w].on === 'head')) L.push('helmet');      // nobody rides bareheaded
  for (const w of L) { if (w === 'balloon') { const g = new THREE.Group(), P = new Parts().add(new THREE.SphereGeometry(.16, 18, 14).scale(1, 1.2, 1), '#e02a3a', 0, 0, 0).add(new THREE.ConeGeometry(.02, .04, 8), '#b81f2d', 0, -.205, 0), b = P.mesh(shiny), s = new THREE.Mesh(new THREE.CylinderGeometry(.0025, .0025, 1, 4).translate(0, .5, 0), cloth); s.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(s.geometry.attributes.position.count * 3).fill(.9), 3)); g.add(b, s); g.matrixAutoUpdate = true; p.root.add(g); (p.worn ||= []).push(g); p.fly = { g, b, s, at: null }; continue; }
    const P = new Parts(), m = MADE[w](P, t, v); p.hold(WEAR[w].on === 'head' ? 'B_Head' : 'B_Spine2', P.mesh(m)); }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
/** The balloon hangs back a little and sways. */
export function float(p, dt, t) { const f = p.fly; if (!f) return; const h = p.by.B_L_Hand; h.updateWorldMatrix(true, false); A.setFromMatrixPosition(h.matrixWorld); B.set(A.x + Math.sin(t * 1.3) * .08, A.y + 1.15, A.z + Math.cos(t * 1.1) * .08); f.at ||= B.clone(); if (f.at.distanceTo(B) > 3) f.at.copy(B); f.at.lerp(B, Math.min(1, dt * 3.2)); p.root.updateWorldMatrix(true, false); p.root.worldToLocal(A); p.root.worldToLocal(B.copy(f.at)); f.b.position.copy(B); f.s.position.copy(A); B.y -= .22; B.sub(A); f.s.scale.y = B.length(); f.s.quaternion.setFromUnitVectors(UP, B.normalize()); }
