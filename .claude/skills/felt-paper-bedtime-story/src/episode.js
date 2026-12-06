// episode.js: EXAMPLE EPISODE "จดหมายฉบับสุดท้ายของถั่วแดง" (fox postman). Copy this file's pattern for a new story:
// 1) build sets (THREE.Group) from kit.js pieces, 2) make puppets, 3) one shot function per script line, 4) run({...}).
import { THREE, cl, lerp, ease, eout, back, rng, mat, ell, circ, rr, poly, tri, star, heart, hill, cloud, ring, piece, glow, label, envelope, lantern, setLantern, pine, house, setHouse, hangStar, animal, scarf, cap, bag, bike, waveStitch, scallopPath, fence, snowman, bush, bulbs, icicles, rock, logs, wreath, parcel, puff, faceExtras } from './kit.js';
import { W, H, PI, TM, L, CUT, M, scene, cam, SKY, mountains, tinyHouse, hsh, run } from './stage.js';
// ================= VILLAGE
const VIL = new THREE.Group(); scene.add(VIL);
const f0 = x => .95 + .28 * Math.sin(x * .33 + .4), f1 = x => 2.5 + .7 * Math.sin(x * .27 + 1.2), f2 = x => 3.9 + .8 * Math.sin(x * .2 + 2.6);
const snowC = ['#c4d1f5', '#93a6e6', '#6f84d6', '#e6ecfc'];
mountains(VIL, -6, [[-12, 11, 8, '#2e3c9c'], [-4, 10, 6.6, '#3646ad'], [4.5, 11, 7.6, '#2e3c9c'], [12, 10, 10.6, '#3a4bb5'], [20, 12, 7, '#2e3c9c']]);
const peakH = tinyHouse(.6); peakH.position.set(12, 10.35, -5.9); VIL.add(peakH);
VIL.add(piece(hill(-26, 26, f2, 16, .3), snowC[2], { d: .06, z: -3.2, st: '#eef3ff', sto: { top: 1, in: .12, dash: .12, gap: .1, w: .022 } }));
VIL.add(piece(hill(-26, 26, f1, 20, .26), snowC[1], { d: .06, z: -1.6, st: '#f6f9ff', sto: { top: 1, in: .12, dash: .12, gap: .1, w: .022 } }));
VIL.add(piece(hill(-26, 26, f0, 26, .2), snowC[0], { d: .08, z: 0, st: '#b9c6f5', sto: { top: 1, in: .12, dash: .12, gap: .1, w: .024 } }));
VIL.add(piece(hill(-26, 26, x => -.35 + .25 * Math.sin(x * .5), 22, .2), snowC[3], { d: .08, z: 2.2, st: '#b9c6f5', sto: { top: 1, in: .12, dash: .12, gap: .1, w: .024 } }));
const houses = [];
const HS = [[-8.2, 1, '#2f9c95', '#27506b', 1.05], [-1.2, 1, '#e0a93b', '#7a3b2e', 1], [3.3, 1, '#d9627a', '#5a3550', 1.1], [8.3, 1, '#4f7fd1', '#2c3470', 1], [-11.5, 2, '#c9463d', '#5a3550', .85], [-5, 2, '#8d6fc0', '#3d2a52', .8], [0.8, 2, '#3fa37a', '#24523f', .85], [6.2, 2, '#e0a93b', '#7a3b2e', .8], [11.5, 2, '#d9627a', '#5a3550', .85]];
for (const [x, L, c, rc, s] of HS) { const h = house({ c, rc, w: 1.3 + (x * 7 % 3) * .12, h: 1 + (x * 5 % 2) * .2, door: L === 1 }); h.scale.setScalar(s); h.position.set(x, (L === 1 ? f1(x) : f2(x)) - .12, L === 1 ? -1.5 : -3.1); VIL.add(h); houses.push(h); }
{ const r = rng(21); for (let i = 0; i < 16; i++) { const L = i % 3, x = -14 + i * 1.85 + r() * .8, p = pine(1.5 + r() * 1.1); const f = [f0, f1, f2][L]; if (L === 0 && x > -7 && x < -2.5) continue; p.position.set(x, f(x) - .15, [.12, -1.5, -3.1][L] + .0 + r() * .1 - (L === 0 ? .25 : 0)); p.scale.setScalar([1, .85, .7][L]); VIL.add(p); } }
// post office
const PO = new THREE.Group(); PO.position.set(-4.7, f0(-4.7) - .12, .12); VIL.add(PO);
const poH = house({ w: 2.3, h: 1.5, c: '#c9463d', rc: '#27406b', dc: '#27406b' }); PO.add(poH); houses.push(poH);
{ const sg = new THREE.Group(); sg.position.set(0, 1.78, .2); piece(rr(1.5, .42, .08), '#fbf1d8', { d: .04, to: sg, st: '#c9463d', sto: { in: .04, dash: .05, gap: .04, w: .014 } }); const l = label(['ไปรษณีย์'], { font: 'Chonburi', px: 120, color: '#27406b', h: .42 }); l.position.z = .05; sg.add(l); PO.add(sg);
  const mb = new THREE.Group(); mb.position.set(1.75, 0, .25); piece(rr(.1, .7, .02, 0, .35), '#5b3d32', { d: .04, to: mb }); piece(rr(.5, .4, .16, 0, .82), '#d63a3a', { d: .05, z: .02, to: mb, felt: true, st: '#ffd9c7', sto: { in: .04, dash: .045, gap: .04, w: .012 } }); piece(rr(.3, .05, .02, 0, .86), '#3a1d1d', { d: .02, z: .071, to: mb }); PO.add(mb); }
const posts = []; for (const x of [-1.6, 3.2, 7.6, -9.5]) { const g = new THREE.Group(); g.position.set(x, f0(x) - .1, .3); piece(rr(.09, 1.5, .03, 0, .75), '#3b2a35', { d: .04, to: g }); piece(rr(.34, .06, .03, .12, 1.48), '#3b2a35', { d: .04, to: g }); const l = lantern(.75); l.position.set(.25, 1.18, .05); g.add(l); VIL.add(g); posts.push(l); }
// ================= characters
const fox = animal('fox'); cap(fox); scarf(fox, '#3f8fd1'); bag(fox);
const rab = animal('rabbit'); scarf(rab, '#3fa37a');
const bev = animal('beaver'); scarf(bev, '#e0a93b');
const bear = animal('bear'); scarf(bear, '#d9627a');
const owl = animal('owl');
const CH = [fox, rab, bev, bear, owl]; CH.forEach(c => scene.add(c.g));
const bk = bike(); scene.add(bk);
const env = envelope(1); scene.add(env);
const flyEnv = [0, 1, 2].map(() => { const e = envelope(.8); scene.add(e); return e; });
const rope = piece(ring(.2, .12), '#d9b98a', { d: .05, felt: true, st: '#8a6a45', sto: { in: .04, dash: .04, gap: .04, w: .012 } }); rab.handR.add(rope);
const plankH = piece(rr(.9, .14, .03), '#9a6a45', { d: .05, st: '#e9c9a0', sto: { in: .035, dash: .05, gap: .05, w: .012 } }); plankH.rotation.z = .5; bev.handR.add(plankH);
const bLan = lantern(.8); bLan.position.y = -.2; bear.handR.add(bLan);

// ================= CHASM
const CHS = new THREE.Group(); scene.add(CHS); const GY = 2;
mountains(CHS, -6, [[-10, 12, 7, '#232e80'], [0, 10, 5.5, '#2a3690'], [9.5, 11, 11.4, '#2f3d9c'], [19, 12, 7.5, '#232e80']]);
const peakH2 = tinyHouse(.7); peakH2.position.set(9.5, 11.1, -5.9); CHS.add(peakH2);
for (const s of [-1, 1]) {
  for (const [L, e, c] of [[0, 2.5, '#4a55a8'], [1, 1.7, '#39428e'], [2, .9, '#2a3275']]) { const z = -L * 1.1, top = GY + L * .25; const sh = poly([[s * 26, -9], [s * 26, top], [s * (e + .1), top], [s * (e - .25), top - .5], [s * (e + .2), top - 1.7], [s * (e + .0), top - 3.2], [s * (e + .7), -9]]); CHS.add(piece(sh, c, { d: .08, z, st: '#6b74c0', sto: { in: .12, dash: .1, gap: .1, w: .02 } }));
    const sn = new THREE.Shape(); const a = s * 26, b = s * (e + .12); sn.moveTo(a, top - .02); sn.lineTo(a, top + .2); sn.lineTo(b, top + .2); sn.quadraticCurveTo(b - s * .25, top + .05, b, top - .12); const n = 12, dx = (a - b) / n; for (let i = 0; i < n; i++) sn.quadraticCurveTo(b + dx * (i + .5), top - .4, b + dx * (i + 1), top - .1); CHS.add(piece(sn, L ? '#c3cff5' : '#eef3ff', { d: .06, z: z + .081 })); }
  for (const x of [5.5, 8.5, 12]) { const p = pine(2.2 + (x % 2) * .6); p.position.set(s * x + (s < 0 ? -3.5 : 0), GY + .1, -.5); CHS.add(p); }
}
{ const p = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ color: '#171d55' })); p.position.set(0, -4.6, -3.4); CHS.add(p); }
const sign = new THREE.Group(); sign.position.set(4.3, GY + .1, .1); piece(rr(.09, 1.1, .03, 0, .55), '#5b3d32', { d: .04, to: sign }); piece(poly([[-.5, .8], [.4, .8], [.62, .98], [.4, 1.16], [-.5, 1.16]]), '#e9c9a0', { d: .04, z: .02, to: sign, st: '#8a5a3a', sto: { in: .04, dash: .04, gap: .04, w: .012 } }); { const l = label(['คุณยาย'], { font: 'Mali', px: 90, color: '#5a3b2a', h: .3 }); l.position.set(-.02, .98, .07); sign.add(l); } CHS.add(sign);
// bridge
const BX = 2.55, NP = 9, bY = x => GY + .12 - .32 * (1 - (x / BX) ** 2);
for (const s of [-1, 1]) for (const z of [.25]) { CHS.add(piece(rr(.16, 1.0, .05, s * (BX + .1), GY + .45), '#6f4526', { d: .06, z, st: '#e9c9a0', sto: { in: .04, dash: .05, gap: .05, w: .012 } })); }
const tube = (pts, r = .028) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0))), 40, r, 6), mat('#d9b98a', { felt: true })); m.castShadow = true; return m; };
const ropeFull = new THREE.Group(); ropeFull.position.set(-BX - .1, 0, .3); CHS.add(ropeFull);
for (const up of [.78, .05]) { const pts = []; for (let i = 0; i <= 10; i++) { const x = -BX - .1 + (2 * BX + .2) * i / 10; pts.push([x + BX + .1, bY(x) + up + (up > .5 ? .1 : -.06)]); } ropeFull.add(tube(pts)); }
const ropeBrk = new THREE.Group(); CHS.add(ropeBrk); for (const s of [-1, 1]) for (const up of [.78, .05]) { const x0 = s * (BX + .1), y0 = GY + .12 + up; const t = tube([[x0, y0], [x0 - s * .5, y0 - .35], [x0 - s * .62, y0 - 1.2], [x0 - s * .5, y0 - 2 - up * .6]]); t.position.z = .3; ropeBrk.add(t); }
const planks = []; for (let i = 0; i < NP; i++) { const x = -BX + .3 + i * (2 * BX - .6) / (NP - 1); const g = new THREE.Group(); piece(rr(.5, .11, .03), i % 2 ? '#9a6a45' : '#8a5a3a', { d: .3, z: -.15, to: g }); CHS.add(g); planks.push({ g, x, y: bY(x) }); }
function bridge(mode, u = 0) { // 'ok' | 'fall'(u) | 'broken' | 'build'(u 0..1)
  const mid = i => i >= 2 && i <= 6; ropeFull.visible = mode === 'ok' || mode === 'build' || (mode === 'fall' && u < .05); ropeBrk.visible = !ropeFull.visible; ropeFull.scale.x = mode === 'build' ? Math.max(.001, eout(u * 5)) : 1;
  planks.forEach((p, i) => { p.g.visible = true; p.g.scale.setScalar(1); p.g.position.set(p.x, p.y, .3); p.g.rotation.z = 0;
    if (mode === 'ok') return; const side = i < 2 ? -1 : 1;
    if (mid(i)) { if (mode === 'fall') { const q = cl(u * 1.6 - (Math.abs(i - 4)) * .08); p.g.position.y = p.y - 11 * q * q; p.g.rotation.z = q * 5 * (i % 2 ? 1 : -1); } else if (mode === 'broken') p.g.visible = false; else { const q = cl((u - .12 - (i - 2) * .15) / .1); p.g.visible = q > 0; p.g.scale.setScalar(Math.max(.001, back(q))); p.g.position.y = p.y + (1 - eout(q)) * .8; } }
    else if (mode !== 'build' || true) { const k = mode === 'fall' ? eout(u * 2) : mode === 'build' ? 1 - eout(u * 6) : 1; const d = (i < 2 ? i : 8 - i); p.g.rotation.z = -side * k * (.5 + d * .55); p.g.position.y = p.y - k * d * .32; p.g.position.x = p.x + side * k * d * .12; } });
}
// ================= OWL HOME
const OWL = new THREE.Group(); scene.add(OWL); const og = x => .7 + .15 * Math.sin(x * .5);
OWL.add(piece(hill(-22, 22, x => 2.2 + .5 * Math.sin(x * .3 + 2), 14, .3), '#b3c2ef', { d: .06, z: -3, st: '#eef3ff', sto: { top: 1, in: .12, dash: .12, gap: .1, w: .022 } }));
OWL.add(piece(hill(-22, 22, og, 22, .2), '#e9effd', { d: .08, z: 0, st: '#b9c6f5', sto: { top: 1, in: .12, dash: .12, gap: .1, w: .024 } }));
OWL.add(piece(hill(-22, 22, x => -.6 + .2 * Math.sin(x * .6), 20, .2), '#f6f9ff', { d: .08, z: 2.4, st: '#b9c6f5', sto: { top: 1, in: .12, dash: .12, gap: .1, w: .024 } }));
const cot = new THREE.Group(); cot.position.set(2.2, og(2.2) - .15, -1); OWL.add(cot);
piece(rr(5.2, 3.3, .1, 0, 1.65), '#7a4a7a', { d: .08, to: cot, felt: true, st: '#e7c9ef', sto: { in: .1, dash: .1, gap: .09, w: .02 } });
piece(poly([[-3.2, 3.25], [3.2, 3.25], [.6, 5.5], [-.6, 5.5]]), '#3d2a52', { d: .08, z: .09, to: cot, st: '#9a82c0', sto: { in: .1, dash: .1, gap: .09, w: .02 } });
piece(cloud(6.4, .3, 9), '#f3f7ff', { d: .05, z: .18, y: 3.3, to: cot, rot: PI }); piece(poly([[-1.05, 4.85], [1.05, 4.85], [.6, 5.56], [-.6, 5.56]]), '#f3f7ff', { d: .05, z: .18, to: cot });
piece(rr(.4, .9, .03, 1.7, 4.7), '#3d2a52', { d: .06, z: -.01, to: cot }); piece(rr(.52, .14, .05, 1.7, 5.2), '#f3f7ff', { d: .06, z: .04, to: cot });
const doorM = mat('#ffcf7a', { em: 1.3, own: true }); piece(rr(1.7, 2.5, .85, -1.1, 1.25), '#4a2c4f', { d: .03, z: .081, to: cot }); piece(rr(1.45, 2.3, .72, -1.1, 1.18), '#ffcf7a', { d: .02, z: .112, to: cot, mat: doorM }); const doorGl = glow('#ffb84d', 6, .6); doorGl.position.set(-1.1, 1.3, .5); cot.add(doorGl);
const cwM = mat('#ffd47a', { em: 1.4, own: true }); piece(circ(.62, 1.45, 1.9), '#fff3d6', { d: .03, z: .081, to: cot }); piece(circ(.52, 1.45, 1.9), '#ffd47a', { d: .02, z: .112, to: cot, mat: cwM }); piece(rr(.04, 1.04, 0, 1.45, 1.9), '#8a5a3a', { d: .015, z: .133, to: cot }); piece(rr(1.04, .04, 0, 1.45, 1.9), '#8a5a3a', { d: .015, z: .133, to: cot }); { const g = glow('#ffb84d', 3.2, .5); g.position.set(1.45, 1.9, .4); cot.add(g); }
{ const hs = piece(heart(.16), '#f3a9c0', { d: .03, z: .09, x: 0, y: 3.9, to: cot, felt: true }); }
for (const [x, s, z] of [[-4.6, 1.5, -1.2], [-6.4, 1.1, -2], [6.3, 1.4, -1.3], [8, 1, -2], [-9, 1.3, -1.5], [10.5, 1.2, -1.6]]) { const p = pine(2.4); p.scale.setScalar(s); p.position.set(x, og(x) - .1 + (z < -1.6 ? .9 : 0), z); OWL.add(p); }
const oPost = new THREE.Group(); oPost.position.set(-2.6, og(-2.6) - .1, .2); piece(rr(.09, 1.7, .03, 0, .85), '#3b2a35', { d: .04, to: oPost }); piece(rr(.34, .06, .03, .12, 1.68), '#3b2a35', { d: .04, to: oPost }); const oLan = lantern(.8); oLan.position.set(.25, 1.36, .05); oPost.add(oLan); OWL.add(oPost);
// ================= LETTER insert
const LET = new THREE.Group(); scene.add(LET);
{ const bg = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), mat('#4a2c4f', { felt: true })); bg.position.z = -1.2; bg.receiveShadow = true; LET.add(bg); const g = glow('#ffb84d', 16, .35); g.position.set(0, 0, -1); LET.add(g); }
const paper = new THREE.Group(); LET.add(paper); piece(rr(7.2, 4.6, .12), '#fbf1d8', { d: .05, to: paper, st: '#d9a066', sto: { in: .16, dash: .13, gap: .1, w: .028 } });
const lLines = [['ขอบคุณนะ ถั่วแดง', 1.15, '#b4412f', 1.0], ['ที่ไม่เคยลืม', .05, '#5a3b2a', .9], ['บ้านหลังสุดท้าย', -1.0, '#5a3b2a', .9]].map(([t, y, c, h]) => { const l = label([t], { font: 'Mali', wt: '700', px: 150, color: c, h }); l.position.set(0, y, .07); l.material.alphaTest = 0; paper.add(l); return l; });
const lHeart = piece(heart(.26), '#e2463c', { d: .04, z: .06, x: 2.7, y: -1.55, to: paper, felt: true, st: '#ffd9c7', sto: { in: .05, dash: .05, gap: .05, w: .014 } });
const wings = [-1, 1].map(s => { const w = piece(ell(1.1, .62), '#7a5c8a', { d: .05, z: .12, x: s * 3.7, y: -2.1, rot: s * .5, felt: true, st: '#e7c9ef', sto: { in: .07, dash: .07, gap: .07, w: .018 } }); LET.add(w); return w; });
// ================= END letters
const END = new THREE.Group(); scene.add(END); const eL = [['ฝั', '#ff8a3d'], ['น', '#fbf1d8'], ['ดี', '#bfe07a'], ['นะ', '#ff8a3d']].map(([t, c], i) => { const g = new THREE.Group(); const l = label([t], { font: 'Chonburi', px: 240, color: c, h: 5.2, lh: 2.3, em: .55, emc: c }); l.position.y = -1.9; g.add(l); const s = new THREE.Mesh(new THREE.BoxGeometry(.02, 12, .01), new THREE.MeshBasicMaterial({ color: '#cfd6ff' })); s.position.y = 5.6; g.add(s); g.userData.x = [-3.3, -1.3, .65, 3.2][i]; END.add(g); return g; });
// ================= v2 DETAIL
CH.forEach(faceExtras);
const smokes = [], bulbSets = [];
{ // village: wave stitch rows, fences, snowmen, bushes, bulbs, smoke, parcels, wreaths, footprints
  for (const [f, z, n, c] of [[f2, -3.2, 16, '#a9b8f0'], [f1, -1.6, 20, '#c9d5fa'], [f0, 0, 26, '#eef3ff']]) for (const off of [-.55, -1.05, -1.6]) { const w = waveStitch(scallopPath(-26, 26, f, n * 2, .1, off), c); w.position.z = z + (z === 0 ? .085 : .065); VIL.add(w); }
  for (const [x, n, L] of [[-7.4, 7, 0], [.2, 9, 0], [5.2, 8, 0], [-10.5, 6, 1], [1.2, 6, 1], [5.4, 6, 1]]) { const fc = fence(n); const f = L ? f1 : f0; fc.position.set(x, f(x + n * .1) - .14, L ? -1.42 : .16); fc.rotation.z = Math.atan((f(x + n * .2) - f(x)) / (n * .2)); if (L) fc.scale.setScalar(.85); VIL.add(fc); }
  for (const [x, s, L] of [[-6.6, .9, 0], [4.4, 1, 0], [-3.4, .7, 1], [9.6, .7, 1]]) { const m = snowman(s); const f = L ? f1 : f0; m.position.set(x, f(x) - .12, L ? -1.38 : .34); VIL.add(m); }
  for (const [x, w, L] of [[-9, .9, 0], [1.6, .7, 0], [6.3, 1, 0], [9.2, .8, 0], [-6, .7, 1], [5.2, .7, 1], [-2.6, .6, 2], [3.4, .6, 2]]) { const b = bush(w); const f = [f0, f1, f2][L]; b.position.set(x, f(x) - .1, [.3, -1.4, -3][L]); VIL.add(b); }
  const hp = (x, y) => [x + .25, f0(x) - .1 + y]; for (const [a, b] of [[-1.6, 3.2], [3.2, 7.6], [-9.5, -6.2]]) { const bs = bulbs(a + .1, f0(a) + 1.36, b + .1, f0(b) + 1.36, 12, .5); bs.position.z = .32; VIL.add(bs); bulbSets.push(bs); }
  { const bs = bulbs(-1.15, 1.42, 1.15, 1.42, 9, .22); bs.position.z = .2; PO.add(bs); bulbSets.push(bs); const wr = wreath(.2); wr.position.set(-.5, .78, .1); PO.add(wr); [[-1.45, .5, .4, '#c9a777', '#d63a3a'], [-1.9, .36, .3, '#e9c9a0', '#3f8fd1'], [-1.5, .3, .26, '#d9627a', '#fff3da']].forEach(([x, w, h, c, r], i) => { const p = parcel(w, h, c, r); p.position.set(x, i === 2 ? .4 : 0, .2 + i * .05); PO.add(p); }); }
  HS.forEach(([x, L, c, rc, s], i) => { const h = houses[i], w = h.userData.w, hh = h.userData.h; for (let k = 0; k < 3; k++) { const p = puff(.14); h.parent.add(p); smokes.push({ p, x: x + w * .34 * s, y: h.position.y + (hh + w * .62) * s, z: h.position.z + .05, k, s }); } if (L === 1) { const wr = wreath(.12); wr.position.set(-w * .22, .62, .09); h.add(wr); } });
  { const h = poH, w = 2.3, hh = 1.5; for (let k = 0; k < 3; k++) { const p = puff(.2); VIL.add(p); smokes.push({ p, x: -4.7 + w * .34, y: PO.position.y + hh + w * .62, z: .2, k, s: 1.3 }); } }
  for (let i = 0; i < 26; i++) { const x = -12 + i * .85; VIL.add(piece(ell(.07, .035), '#9fb0e6', { d: .01, x, y: f0(x) - .34 + (i % 2) * .05, z: .082, noShadow: true })); }
  for (const [x, y, z] of [[-3, 7.2, -4.5], [2.5, 8, -4.8], [7, 6.6, -4.4]]) { const c = piece(cloud(2.6, .55, 4), '#5565c8', { d: .04, x, y, z, st: '#aab6ff', sto: { in: .07, dash: .07, gap: .07, w: .016 }, noShadow: true }); VIL.add(c); }
}
{ // chasm: icicles, rocks, strata stitches, dead bush, debris
  for (const s of [-1, 1]) { const ic = icicles(9, 16); ic.position.set(s * 7.2, GY - .1, .09); CHS.add(ic); for (const [x, w, h] of [[3.6, .9, .5], [6.8, 1.3, .75], [10.2, 1, .6]]) { const r = rock(w, h); r.position.set(s * x + (s < 0 ? -5.2 : .6), GY + .12, .15); CHS.add(r); }
    for (const off of [-1, -1.9, -2.9, -4]) { const p = new THREE.Path(); p.moveTo(s * 3.1, GY + off); for (let i = 1; i <= 16; i++) p.lineTo(s * (3.1 + i * 1.4), GY + off + ((i % 2) ? .18 : -.12)); const w = waveStitch(p, '#7f8ad8', { dash: .12, gap: .11, w: .02 }); w.position.z = .085; CHS.add(w); }
    const b = bush(.9); b.position.set(s * 4.9 + (s < 0 ? -4.6 : 2.2), GY + .12, .2); CHS.add(b); const sm = snowman(.8); if (s < 0) { sm.position.set(-10.6, GY + .12, .1); CHS.add(sm); } }
  const fc = fence(7); fc.position.set(5.2, GY + .12, .12); CHS.add(fc); const fc2 = fence(6); fc2.position.set(-10, GY + .12, .05); CHS.add(fc2);
  for (const [x, y, z, w] of [[-5, 7.5, -4.6, 4], [3, 8.3, -4.9, 5], [-11, 8.6, -4.4, 3.4], [10, 7.2, -4.5, 3.6]]) CHS.add(piece(cloud(w, .7, 4), '#3a469e', { d: .04, x, y, z, st: '#8a96e0', sto: { in: .07, dash: .07, gap: .07, w: .016 }, noShadow: true }));
}
{ // owl home: logs, wreath, bulbs, mat, snowman, fence, bird house, wave rows, curtains, shelf
  for (const off of [-.5, -1, -1.5]) { const w = waveStitch(scallopPath(-22, 22, og, 44, .1, off), '#f6f9ff'); w.position.z = .085; OWL.add(w); }
  const lg = logs(); lg.scale.setScalar(1.2); lg.position.set(2.9, 0, .15); cot.add(lg); const wr = wreath(.3); wr.position.set(-1.1, 2.75, .14); cot.add(wr);
  const bs = bulbs(-2.55, 3.15, 2.55, 3.15, 15, .35); bs.position.z = .22; cot.add(bs); bulbSets.push(bs);
  piece(rr(1.5, .12, .05, -1.1, .06), '#c9463d', { d: .04, z: .15, to: cot, felt: true, st: '#ffd9c7', sto: { in: .03, dash: .05, gap: .05, w: .012 } });
  for (const s of [-1, 1]) piece(poly([[1.45 + s * .5, 2.4], [1.45 + s * .5, 1.5], [1.45 + s * .28, 1.6], [1.45 + s * .12, 2.4]]), '#d9627a', { d: .02, z: .15, to: cot, felt: true });
  piece(rr(.9, .06, .02, 1.45, 1.3), '#8a5a3a', { d: .06, z: .12, to: cot }); for (const [x, c] of [[1.2, '#3fa37a'], [1.45, '#e0a93b'], [1.7, '#4f7fd1']]) piece(rr(.14, .2, .05, x, 1.43), c, { d: .04, z: .14, to: cot, felt: true });
  const sm = snowman(1.1); sm.position.set(-4.2, og(-4.2) - .12, .3); OWL.add(sm); const fc = fence(9); fc.position.set(5.4, og(5.6) - .14, .2); OWL.add(fc); const fc2 = fence(7); fc2.position.set(-8.2, og(-7.6) - .14, .1); OWL.add(fc2);
  for (const [x, w] of [[-6.2, .9], [4.6, .8], [8.2, 1]]) { const b = bush(w); b.position.set(x, og(x) - .1, .3); OWL.add(b); }
  const bh = new THREE.Group(); bh.position.set(-6.6, og(-6.6) - .1, .15); piece(rr(.08, 1.6, .03, 0, .8), '#5b3d32', { d: .04, to: bh }); piece(rr(.5, .44, .04, 0, 1.75), '#e0a93b', { d: .04, z: .02, to: bh, st: true, sto: { in: .04, dash: .04, gap: .04, w: .012 } }); piece(poly([[-.36, 1.95], [.36, 1.95], [0, 2.3]]), '#c9463d', { d: .04, z: .061, to: bh }); piece(circ(.09, 0, 1.76), '#3a2622', { d: .02, z: .061, to: bh }); piece(cloud(.6, .09, 3), '#f6f9ff', { d: .03, z: .1, x: 0, y: 1.98, to: bh, rot: PI }); OWL.add(bh);
  for (let k = 0; k < 3; k++) { const p = puff(.26); OWL.add(p); smokes.push({ p, x: cot.position.x + 1.7, y: cot.position.y + 5.3, z: -.9, k, s: 1.6 }); }
}
function animDetail(t) { smokes.forEach(o => { const ph = (t * .22 + o.k / 3 + o.x * .13) % 1; o.p.position.set(o.x + Math.sin(ph * 5 + o.k) * .12 * o.s + ph * .25, o.y + ph * 1.25 * o.s, o.z); o.p.scale.setScalar(o.s * (.45 + ph * .9) * (ph > .85 ? (1 - ph) / .15 : 1) + .001); });
  bulbSets.forEach((b, j) => b.userData.bl.forEach(([m, g], i) => { const on = ((Math.floor(t * 2) + i + j) % 3) !== 0; m.emissiveIntensity = on ? 1.5 : .35; g.opacity = on ? .5 : .08; })); }
const place = (c, x, y, z, s = 1, flip = 1) => { c.g.visible = true; c.g.position.set(x, y, z); c.g.scale.set(s * flip, s, s); c.g.rotation.set(0, 0, 0); c.armL.rotation.z = -.25; c.armR.rotation.z = .25; c.legL.rotation.z = c.legR.rotation.z = 0; c.head.rotation.z = 0; c.body.scale.y = 1; };
const lamps = k => { houses.forEach(h => setHouse(h, k)); posts.forEach(p => setLantern(p, k)); setHouse(peakH, 1); setHouse(peakH2, 1); };
function rideFox(x, t, f, z = .55) { setLantern(bk.userData.l, .45); const y = f(x) - .1, sl = Math.atan((f(x + .3) - f(x - .3)) / .6); bk.visible = true; bk.position.set(x, y, z); bk.rotation.z = sl; bk.userData.wh.forEach(w => w.rotation.z = -x / .3); place(fox, x - .12 - Math.sin(sl) * .7, y + .5, z + .09, .8); fox.g.rotation.z = sl - .08; fox.legL.rotation.z = Math.sin(x / .3) * .6 + .5; fox.legR.rotation.z = -Math.sin(x / .3) * .6 + .5; fox.armR.rotation.z = 1.25; fox.armL.rotation.z = 1.1; fox.tail.rotation.z = .3 + Math.sin(t * 6) * .2; fox.head.rotation.z = Math.sin(t * 3) * .04; }
const SH = [
  // 1 wide village
  (u, t) => { VIL.visible = true; lamps(1); rideFox(lerp(-13.5, -8.5, u), t, f0); return { c: [lerp(1.5, .6, u), 4.5, lerp(19.5, 16.5, ease(u)), lerp(1.5, .6, u), 4.3], m: M({ warm: 5, wp: [-4.7, 2.6, 2] }) }; },
  // 2 meet the fox at the post office
  (u, t) => { VIL.visible = true; lamps(1); place(fox, -3.55, f0(-3.55) - .16, .7, 1.05); fox.idle(t); fox.armR.rotation.z = 2.75 + Math.sin(t * 7) * .3; fox.tail.rotation.z = -.5 + Math.sin(t * 2) * .1; fox.g.position.y += Math.abs(Math.sin(t * 3.2)) * .05; bk.visible = true; bk.position.set(-1.7, f0(-1.7) - .1, .5); bk.rotation.z = 0; return { c: [lerp(-4.4, -3.5, u), 2.55, lerp(8.4, 7.2, ease(u)), lerp(-4.2, -3.6, u), 2.3], m: M({ warm: 7, wp: [-3, 2.8, 2.2], exp: 1.12 }) }; },
  // 3 riding, letters fly to houses
  (u, t) => { VIL.visible = true; lamps(1); const x = lerp(-3.5, 7.5, u); rideFox(x, t, f0); const tg = [[-1.2, f1(-1.2) + .5, -1.3, .22], [3.3, f1(3.3) + .5, -1.3, .5], [6.2, f2(6.2) + .4, -3, .74]]; flyEnv.forEach((e, i) => { const q = cl((u - tg[i][3]) / .2), sx = lerp(-3.5, 7.5, tg[i][3]); e.visible = q > 0 && q < 1; e.position.set(lerp(sx, tg[i][0], q), lerp(f0(sx) + .9, tg[i][1], q) + Math.sin(q * PI) * 1.6, lerp(.6, tg[i][2] + .3, q)); e.rotation.z = q * 7; e.scale.setScalar(lerp(1, .7, q)); }); return { c: [x * .82 + .6, 3.2, 10.2, x * .82 + .3, 2.9], m: M({ warm: 5, wp: [x, 2.6, 2] }) }; },
  // 4 storm, bridge breaks
  (u, t, d) => { CHS.visible = true; const bt = .5; if (u < bt) { bridge('ok'); planks.forEach((p, i) => { p.g.position.y += Math.sin(t * 9 + i) * .05 * (1 - Math.abs(i - 4) / 5); p.g.rotation.z = Math.sin(t * 8 + i) * .12; }); } else bridge('fall', (u - bt) / .5); const sh = u > bt ? Math.sin(t * 40) * .06 * (1 - cl((u - bt) * 4)) : 0; return { c: [lerp(-.6, 0, u) + sh, lerp(3.6, 3.0, u), lerp(15, 12.5, ease(u)), sh, 2.6], m: M({ hemi: .6, key: .7, sky: .42, exp: .95, moon: .15, snow: { n: 1, sp: 4.5, wind: 7 } }) }; },
  // 5 the last letter (close-up)
  (u, t) => { CHS.visible = true; bridge('broken'); place(fox, -3.7, GY + .02, .6, 1.15); fox.idle(t); fox.bag.visible = true; fox.armR.rotation.z = lerp(.4, 1.9, eout(u * 2.5)); env.visible = u > .12; fox.handR.getWorldPosition(env.position); env.position.z += .1; env.position.y += .12; env.rotation.z = -.15 + Math.sin(t * 2) * .05; env.scale.setScalar(1.25); fox.head.rotation.z = lerp(0, -.12, ease(u * 2 - .6)); fox.tail.rotation.z = Math.sin(t * 9) * .12; return { c: [lerp(-3.9, -3.3, u), GY + 1.25, lerp(6.6, 5.6, ease(u)), lerp(-3.6, -3.1, u), GY + 1.2], m: M({ hemi: .75, key: .85, sky: .5, exp: 1, moon: .2, warm: 2.2 * eout(u * 2), wp: [-2.9, GY + 1.4, 1.6], snow: { n: .9, sp: 3.6, wind: 5.5 } }) }; },
  // 6 too small alone (wide, lonely)
  (u, t) => { CHS.visible = true; bridge('broken'); place(fox, -3.5, GY + .02, .6, .95); fox.idle(t); fox.armR.rotation.z = .3; fox.armL.rotation.z = -.3; fox.head.rotation.z = -.14; fox.tail.rotation.z = -.5; fox.g.position.x += Math.sin(t * 22) * .012; return { c: [lerp(-1, .6, u), lerp(3.2, 4.4, u), lerp(11, 17, ease(u)), lerp(-1, .5, u), lerp(2.6, 3.2, u)], m: M({ hemi: .5, key: .6, sky: .36, exp: .92, moon: .12, snow: { n: 1, sp: 4, wind: 6 } }) }; },
  // 7 friends come with little lights
  (u, t) => { CHS.visible = true; bridge('broken'); place(fox, -3.5, GY + .02, .6, .95); fox.idle(t); fox.g.scale.x = -lerp(.95, .95, u) * (u > .12 ? 1 : -1); fox.armR.rotation.z = u > .15 ? 2.2 + Math.sin(t * 8) * .3 : .3; if (u > .15) fox.g.position.y += Math.abs(Math.sin(t * 5)) * .1; let lit = 0;
    [[rab, -5.1, .08, .95], [bev, -6.5, .28, .95], [bear, -8.1, .5, 1.22]].forEach(([c, x, s0, sc], i) => { const q = cl((u - s0) / .25), xx = lerp(-13.5, x, eout(q)); place(c, xx, GY + .02, .6 - i * .08, sc); if (q < 1) c.walk(t, 9); else c.idle(t, i); c.armR.rotation.z = q < 1 ? 1.2 : 1.5 + Math.sin(t * 3 + i) * .1; if (c === bear) lit = q; }); setLantern(bLan, .3 + lit * .9);
    const bp = new THREE.Vector3(); bLan.getWorldPosition(bp); return { c: [lerp(-3.2, -5.2, ease(u)), 3.3, lerp(12.5, 11, u), lerp(-3.4, -5.4, ease(u)), 2.9], m: M({ hemi: lerp(.5, .85, u), key: lerp(.6, 1, u), sky: lerp(.36, .6, u), exp: 1, moon: lerp(.12, .5, u), warm: 7 * (.25 + lit), wp: [bp.x, bp.y + .2, 1.6], snow: { n: lerp(.9, .4, u), sp: lerp(3.5, 1.2, u), wind: lerp(5, .8, u) } }) }; },
  // 8 building the bridge plank by plank
  (u, t) => { CHS.visible = true; bridge('build', u / .78); const cross = cl((u - .7) / .3); const fx = lerp(-3.4, 1.9, ease(cross)); place(fox, fx, (Math.abs(fx) < BX ? bY(fx) + .08 : GY + .02), .62, .95); if (cross > 0 && cross < 1) fox.walk(t, 10); else { fox.idle(t); fox.armR.rotation.z = 2.3 + Math.sin(t * 8) * .3; }
    [[rab, -4.7, .95], [bev, -5.9, .95], [bear, -7.5, 1.22]].forEach(([c, x, sc], i) => { place(c, x, GY + .02, .6 - i * .08, sc); c.idle(t, i); const hop = Math.abs(Math.sin(t * 4.2 + i * 1.3)); c.g.position.y += hop * .16; c.armR.rotation.z = c === bear ? 1.5 : 2.2 + hop * .5; c.armL.rotation.z = c === bear ? -1.9 - hop * .4 : -2.2 - hop * .5; c.smile(u > .5); }); rope.visible = false; plankH.visible = u < .1; setLantern(bLan, 1.2);
    const bp = new THREE.Vector3(); bLan.getWorldPosition(bp); return { c: [lerp(-5, -.8, ease(u)), 3.2, lerp(12.2, 13.2, u), lerp(-4.8, -1, ease(u)), 2.8], m: M({ hemi: .9, key: 1.1, sky: .7, moon: .7, warm: 8, wp: [bp.x, bp.y + .2, 1.6], snow: { n: .35, sp: 1, wind: .4 } }) }; },
  // 9 the letter reaches grandma
  (u, t) => { OWL.visible = true; const q = eout(u / .45), fx = lerp(-5.5, -.6, q); place(fox, fx, og(fx) - .14, .8, 1.05); if (q < 1) fox.walk(t, 10); else fox.idle(t); place(owl, .95, og(.95) - .1, .5, 1.15); owl.idle(t); const gv = cl((u - .45) / .3); fox.armR.rotation.z = lerp(.4, 1.7, ease(gv)); owl.armL.rotation.z = -lerp(.3, 1.5, ease(cl((u - .6) / .3))); env.visible = true; fox.handR.getWorldPosition(env.position); env.position.z += .12; env.position.y += .1; env.rotation.z = .1; env.scale.setScalar(1.15);
    return { c: [lerp(-1.2, .1, ease(u)), 2.5, lerp(11.5, 8.6, ease(u)), lerp(-.8, .15, ease(u)), 2.2], m: M({ hemi: 1.1, key: 1.3, warm: 9, wp: [1.0, 2.3, 2.2], warm2: 4, wp2: [-2.3, 2.4, 1.5], snow: { n: .3, sp: .7, wind: 0 } }) }; },
  // 10 grandma reads and smiles
  (u, t) => { OWL.visible = true; place(fox, -.6, og(-.6) - .14, .8, 1.05); fox.idle(t); fox.smile(u > .5); place(owl, .95, og(.95) - .1, .5, 1.15); owl.idle(t); owl.armL.rotation.z = -1.7; owl.armR.rotation.z = 1.7; env.visible = true; env.position.set(.95, og(.95) + .78 + Math.sin(t * 2) * .01, .82); env.rotation.z = 0; env.scale.setScalar(1.5); owl.smile(u > .5); owl.head.rotation.z = u > .5 ? Math.sin(t * 3) * .06 : -.04; owl.head.position.y = owl.hy - (u < .5 ? .03 : 0);
    return { c: [lerp(.5, .9, u), lerp(2.3, 2.15, u), lerp(6.4, 5.2, ease(u)), lerp(.6, .9, u), lerp(2.1, 1.95, u)], m: M({ hemi: 1.15, key: 1.3, warm: 9, wp: [.9, 2.5, 2.2], exp: 1.12, snow: { n: .25, sp: .6, wind: 0 } }) }; },
  // 11 the letter
  (u, t, d) => { LET.visible = true; paper.rotation.z = Math.sin(t * .8) * .012 - .02; paper.position.y = .25 + Math.sin(t * 1.1) * .03; const ph = L[10].ph || [0, .33, .6]; lLines.forEach((l, i) => { const q = cl((u - ph[i]) / .1); l.material.opacity = q; l.position.x = 0; l.scale.setScalar(lerp(.94, 1, eout(q))); }); lHeart.scale.setScalar(Math.max(.001, back(cl((u - .82) / .1)))); wings.forEach((w, i) => { w.position.y = -2.1 + Math.sin(t * 1.5 + i) * .04; });
    return { c: [0, .1, lerp(13.4, 12.2, u), 0, .1], m: M({ hemi: 1.3, key: 1.5, warm: 12, wp: [0, 0, 3.5], exp: 1.1, snow: { n: 0, sp: 0, wind: 0 }, sky: 0 }) }; },
  // 12 good night, tilt up to the stars
  (u, t, d, lt) => { VIL.visible = true; lamps(1.25); const xs = [[fox, -.7], [rab, .3], [bev, 1.25], [bear, 2.3]]; xs.forEach(([c, x], i) => { place(c, x, f0(x) - .16, .7, c === bear ? .95 : .82); c.idle(t, i); c.smile(true); c.armR.rotation.z = 2.2 + Math.sin(t * 4 + i) * .3; }); rope.visible = plankH.visible = false; setLantern(bLan, 1.2); bk.visible = true; bk.position.set(-2.4, f0(-2.4) - .1, .5); bk.rotation.z = 0;
    const tu = ease(cl((lt - (d - 4.6)) / 2.6)); END.visible = tu > .05; eL.forEach((g, i) => { const q = cl((lt - (d - 3.6) - i * .16) / .7); g.position.set(g.userData.x + .3, 13.6 + (1 - back(q)) * 7, -2.5); g.rotation.z = Math.sin(t * 1.6 + i) * .04 * q; });
    const cy = lerp(lerp(3.6, 4.3, u), 11.2, tu); return { c: [lerp(-.2, .3, u), cy, lerp(13.5, 17.5, ease(u)), lerp(-.2, .3, u), cy - .2 + tu * .6], m: M({ hemi: 1.25, key: 1.5, warm: 8, wp: [-1, 2.8, 2.2], warm2: 6, wp2: [-4.7, 2.6, 2], exp: 1.12, snow: { n: .3, sp: .7, wind: 0 } }) }; },
];
run({ sets: [VIL, CHS, OWL, LET, END], chars: CH, shots: SH,
  reset: () => { bk.visible = false; env.visible = false; flyEnv.forEach(e => e.visible = false); rope.visible = plankH.visible = true; fox.bag.visible = true; },
  anim: (t, pf, hsh) => { bk.rotation.z += (hsh(pf, 77) - .5) * .02; env.rotation.z += (hsh(pf, 78) - .5) * .05; animDetail(t); } });
