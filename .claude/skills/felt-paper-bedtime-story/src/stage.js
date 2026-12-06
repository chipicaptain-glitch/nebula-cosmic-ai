// stage.js: generic papercraft stage (renderer, lights, night sky, snow, stepped-motion frame loop, word captions). Episode code lives in episode.js.
import { THREE, cl, lerp, ease, eout, back, rng, mat, ell, circ, rr, poly, tri, star, heart, hill, cloud, ring, piece, glow, label, envelope, lantern, setLantern, pine, house, setHouse, hangStar, animal, scarf, cap, bag, bike, waveStitch, scallopPath, fence, snowman, bush, bulbs, icicles, rock, logs, wreath, parcel, puff, faceExtras } from './kit.js';
const W = 1920, H = 1080, PI = Math.PI;
const TM = await (await fetch('timing.json?' + Date.now())).json();
for (const f of [['Trirong', 'Trirong-SemiBoldItalic.ttf', { style: 'italic', weight: '600' }], ['Mali', 'Mali-Bold.ttf', { weight: '700' }], ['Chonburi', 'Chonburi-Regular.ttf', {}]]) { const ff = new FontFace(f[0], `url(fonts/${f[1]})`, f[2]); await ff.load(); document.fonts.add(ff); }
const glc = document.getElementById('gl'), out = document.getElementById('out'), ox = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true }); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, W / H, .5, 120);
const hemi = new THREE.HemisphereLight('#7f92ff', '#2a2a66', 1); scene.add(hemi);
const key = new THREE.DirectionalLight('#dfe6ff', 1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const sc = key.shadow.camera; sc.left = -15; sc.right = 15; sc.top = 11; sc.bottom = -9; sc.near = 1; sc.far = 60; key.shadow.bias = -.0006; key.shadow.normalBias = .01; key.shadow.radius = 5; scene.add(key); scene.add(key.target);
const warm = new THREE.PointLight('#ffb35a', 0, 14, 1.4), warm2 = new THREE.PointLight('#ffb35a', 0, 14, 1.4); scene.add(warm); scene.add(warm2);

// ================= SKY (shared)
const SKY = new THREE.Group(); scene.add(SKY);
const skyMat = (() => { const c = document.createElement('canvas'); c.width = 16; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#070b3a'); g.addColorStop(.45, '#182a86'); g.addColorStop(.8, '#3f4fc0'); g.addColorStop(1, '#7a6fd0'); x.fillStyle = g; x.fillRect(0, 0, 16, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t }); })();
{ const p = new THREE.Mesh(new THREE.PlaneGeometry(90, 44), skyMat); p.position.set(0, 9, -10); SKY.add(p); }
const dots = (() => { const r = rng(11), n = 260, m = new THREE.InstancedMesh(new THREE.CircleGeometry(.035, 8), new THREE.MeshBasicMaterial({ color: '#fff3c8' }), n), d = new THREE.Object3D(); for (let i = 0; i < n; i++) { d.position.set((r() - .5) * 70, 2 + r() * 24, -9.5); d.scale.setScalar(.5 + r() * 1.5); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } SKY.add(m); return m; })();
const moon = new THREE.Group(); moon.position.set(-5.5, 8.4, -6.3); SKY.add(moon); piece(circ(1.05), '#fff6dc', { d: .05, to: moon, em: 1.1, own: true, noShadow: true }); const moonGl = glow('#fff1c0', 9, .5); moon.add(moonGl);
const clouds = []; { const r = rng(5); for (let i = 0; i < 7; i++) { const c = piece(cloud(4 + r() * 3, .9 + r() * .5, 4), ['#27379a', '#3346b0', '#2c3fa6'][i % 3], { d: .05, x: -22 + i * 7 + r() * 2, y: 6.5 + r() * 4.5, z: -7.5 + (i % 3) * .5, st: '#8fa2ff', sto: { in: .1, dash: .1, gap: .09, w: .02 }, noShadow: true }); SKY.add(c); clouds.push(c); } }
const stars = []; { const r = rng(9); for (let i = 0; i < 12; i++) { const s = hangStar(6.5 + r() * 5, .16 + r() * .12); s.position.set(-16 + i * 2.9 + r() * 1.4, 17.5, -6 + r() * 2.5); SKY.add(s); stars.push(s); } }
function mountains(g, z, list) { for (const [x, w, h, c] of list) { const m = new THREE.Group(); m.position.set(x, 0, z); piece(tri(w, h, .12), c, { d: .06, to: m, noShadow: false }); const k = .3; piece(poly([[-w / 2 * k * 1.02, h * (1 - k)], [-w * k * .2, h * (1 - k) - .25], [0, h * (1 - k) + .05], [w * k * .22, h * (1 - k) - .3], [w / 2 * k * 1.02, h * (1 - k)], [w / 2 * .12, h * .88], [0, h * .985], [-w / 2 * .12, h * .88]]), '#eaf0ff', { d: .04, z: .061, to: m, st: '#b9c6f5', sto: { in: .07, dash: .07, gap: .07, w: .016 } }); g.add(m); } }
function tinyHouse(s = .5) { const h = house({ w: 1.1, h: .8, c: '#7a4a7a', rc: '#3d2a52' }); h.scale.setScalar(s); return h; }

const hsh = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
// ================= snow
const SN = 520, snow = new THREE.InstancedMesh(new THREE.CircleGeometry(.036, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9 }), SN), snR = []; { const r = rng(77); for (let i = 0; i < SN; i++) snR.push([r(), r(), r(), r(), r()]); } scene.add(snow); snow.frustumCulled = false;
const dm = new THREE.Object3D();
function setSnow(t, cx, cy, o) { const n = Math.floor(SN * o.n), Wd = 34, Ht = 16; snow.count = n; for (let i = 0; i < n; i++) { const r = snR[i], sp = o.sp * (.6 + r[3] * .8); let y = (r[1] * Ht - t * sp) % Ht; if (y < 0) y += Ht; let x = (r[0] * Wd + t * o.wind * (.7 + r[4] * .6) + Math.sin(t * 1.3 + r[2] * 20) * .25) % Wd; if (x < 0) x += Wd; dm.position.set(cx - Wd / 2 + x, cy - Ht / 2 + y, -4 + r[2] * 7.5); dm.scale.setScalar(.6 + r[3] * 1.2); if (o.wind) { dm.scale.x *= 1.9; dm.rotation.z = -.5; } else dm.rotation.z = 0; dm.updateMatrix(); snow.setMatrixAt(i, dm.matrix); } snow.instanceMatrix.needsUpdate = true; }

const L = TM.lines, CUT = L.map((l, i) => i ? Math.max(l.t0 - .3, (L[i - 1].t1 + l.t0) / 2 - .15) : 0); CUT.push(TM.end);
const M = (o) => Object.assign({ hemi: 1.15, key: 1.5, exp: 1.05, sky: 1, warm: 0, wp: [0, 3, 2], warm2: 0, wp2: [0, 3, 2], snow: { n: .35, sp: .9, wind: 0 }, moon: 1 }, o);
const STEP = TM.step || .1; // seconds per pose: .1 = 10 poses/s (paper stop-motion). Camera always stays smooth.
let EP = null;
function draw(t) {
  const SH = EP.shots; let i = 0; while (i < SH.length - 1 && t >= CUT[i + 1]) i++; const d = CUT[i + 1] - CUT[i], lt = t - CUT[i], u = cl(lt / d);
  const reset = () => { EP.sets.forEach(s => s.visible = false); EP.chars.forEach(c => { c.g.visible = false; c.smile(false); c.head.position.y = c.head.userData.y0 ?? c.hy; }); EP.reset && EP.reset(); SKY.visible = true; };
  reset(); const c = SH[i](u, t, d, lt).c; // smooth camera from true time
  let tq = Math.floor(t / STEP + 1e-6) * STEP; if (tq < CUT[i]) tq = t; const ltq = tq - CUT[i];
  reset(); const m = SH[i](cl(ltq / d), tq, d, ltq).m, pf = Math.round(tq / STEP);
  EP.chars.forEach((ch, k) => { if (!ch.g.visible) return; ch.g.rotation.z += (hsh(pf, k) - .5) * .035; ch.g.position.x += (hsh(pf, k + 9) - .5) * .02; ch.head.rotation.z += (hsh(pf, k + 19) - .5) * .05; ch.armL.rotation.z += (hsh(pf, k + 29) - .5) * .06; ch.armR.rotation.z += (hsh(pf, k + 39) - .5) * .06; });
  EP.anim && EP.anim(tq, pf, hsh); t = tq;
  cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], 0);
  hemi.intensity = m.hemi; key.intensity = m.key; key.position.set(c[3] - 1.8, c[4] + 2.6, 15); key.target.position.set(c[3], c[4], 0); key.target.updateMatrixWorld();
  warm.intensity = m.warm * 3.6; warm.position.set(...m.wp); warm2.intensity = m.warm2 * 3.6; warm2.position.set(...m.wp2);
  renderer.toneMappingExposure = m.exp; skyMat.color.setScalar(m.sky); dots.material.color.set('#fff3c8').multiplyScalar(Math.min(1, m.sky * m.sky)); moonGl.material.opacity = .5 * m.moon; moon.children[0].material.emissiveIntensity = 1.1 * m.moon; moon.children[0].material.color.setScalar(.35 + .65 * m.moon);
  clouds.forEach((cl_, k) => { cl_.position.x = ((-22 + k * 7 + t * (.12 + k % 3 * .05) + 30) % 60) - 30; cl_.material.color.set(['#27379a', '#3346b0', '#2c3fa6'][k % 3]).multiplyScalar(m.sky); });
  stars.forEach((s, k) => { s.rotation.z = Math.sin(t * .9 + k * 1.7) * .035 * (1 + (m.snow.wind || 0) * .5); s.visible = m.sky > .3 || true; });
  setSnow(t, c[3], c[4] + .5, m.snow); snow.visible = m.snow.n > 0; SKY.visible = m.sky > 0;
  renderer.render(scene, cam); return i;
}
// ================= captions
function caps(t) {
  const l = L.find(l => t >= l.t0 - .05 && t < l.t1 + .55); if (!l) return; ox.font = 'italic 600 64px Trirong'; ox.textBaseline = 'alphabetic';
  const ws = l.words, wd = ws.map(w => ox.measureText(w.w).width), sp = 20; let rows = [[]], x = 0; const tot = wd.reduce((a, b, i) => a + b + (ws[i].sp ? sp : 0), 0), half = tot > 1640 ? tot / 2 : 1e9; let acc = 0, brk = -1;
  if (tot > 1640) { let best = 1e9; ws.forEach((w, i) => { if (w.sp && i) { const dlt = Math.abs(acc - half); if (dlt < best) { best = dlt; brk = i; } } acc += wd[i] + (w.sp ? sp : 0); }); }
  let y = brk > 0 ? 922 : 988; x = 120; const fo = 1 - cl((t - l.t1 - .25) / .3);
  ws.forEach((w, i) => { if (i === brk) { y += 80; x = 120; } else if (w.sp && i) x += sp; const a = cl((t - w.t) / .14) * fo; if (a > 0) { ox.globalAlpha = a; ox.shadowColor = 'rgba(8,10,40,.85)'; ox.shadowBlur = 10; ox.shadowOffsetY = 3; ox.fillStyle = w.gold ? '#ffc44d' : '#fbf1d8'; ox.fillText(w.w, x, y + (1 - eout(cl((t - w.t) / .18))) * 8); } x += wd[i]; }); ox.globalAlpha = 1; ox.shadowColor = 'transparent'; ox.shadowBlur = 0; ox.shadowOffsetY = 0;
}
export function run(ep) { EP = ep;
  window.frame = (t, o = {}) => {
    draw(t); ox.drawImage(glc, 0, 0);
    const g = ox.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * 1.05); g.addColorStop(0, 'rgba(5,6,30,0)'); g.addColorStop(1, 'rgba(5,6,30,.55)'); ox.fillStyle = g; ox.fillRect(0, 0, W, H);
    if (!o.nocap) caps(t); return out.toDataURL('image/jpeg', o.q || .93);
  };
  window.CUTS = CUT; window.ready = true; }
export { W, H, PI, TM, L, CUT, M, scene, cam, hemi, key, warm, warm2, SKY, skyMat, moon, clouds, stars, mountains, tinyHouse, hsh };
