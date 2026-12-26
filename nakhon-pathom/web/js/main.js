import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { U } from './kit.js';
import { temple, TURN } from './temple.js';
import { ground, beyond, buildings, dress, trees, refl } from './city.js';
import { decode, roads, signs, parked, traffic, furniture } from './town.js';
import { places } from './places.js';
import { landmarks, clear as makeRoom } from './landmarks.js';
import { makeSky } from './sky.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(pointer: coarse)').matches, q = new URLSearchParams(location.search);
const load = $('load'), fail = t => { $('msg').textContent = t; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), T = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), TURN);    // T: the temple's own axes

/* name, heading, camera, target, text, options. Order = order of the buttons. */
const PLACES = [
  ['temple', 'องค์พระปฐมเจดีย์', T(-118, 92, -268), T(0, 43, 0), 'สูง 120.45 เมตร ปล้องไฉน 27 ชั้น เสาหาน 16 ต้น ร.4 โปรดให้สร้างครอบเจดีย์เก่าไว้ข้างใน แล้วเสร็จสมัย ร.5'],
  ['ruang', 'พระร่วงโรจนฤทธิ์', T(-5, 8.2, -112), T(0, 12.4, -70), 'พระพุทธรูปยืนสูง 7.42 เมตร ในวิหารทิศเหนือ หล่อเมื่อ พ.ศ. 2456 มาถึงนครปฐมและประกอบเสร็จ พ.ศ. 2458 ผนังด้านหลังบรรจุพระบรมราชสรีรางคารของ ร.6'],
  ['gallery', 'ระเบียงคด', T(-74, 8.6, -34), T(-60.5, 9.4, -4), 'ทางเดินวงกลมรอบองค์พระ ยาวราว 400 เมตร มีวิหารคั่นทั้งสี่ทิศ ส่วนลานด้านนอกมีซุ้มระฆัง 24 ซุ้ม'],
  ['inside', 'เจดีย์ที่ซ่อนอยู่ข้างใน', T(128, 74, -138), T(4, 40, -4), 'องค์ที่เห็นวันนี้สร้างครอบเจดีย์เดิม ซึ่งเป็นทรงโอคว่ำแบบสาญจีมียอดปรางค์ รูปทรงและขนาดข้างในเป็นภาพประมาณ', { inside: true }],
  ['canal', 'คลองเจดีย์บูชา', V(-212, 24, -402), V(-60, 21, -190), 'ร.4 โปรดให้ขุดเมื่อ พ.ศ. 2401 เสร็จ พ.ศ. 2405 ให้คนพายเรือจากแม่น้ำนครชัยศรีมาไหว้องค์พระได้'],
  ['station', 'สถานีรถไฟ', V(-268, 26, -606), V(-150, 7, -524), 'ห่างองค์พระไปทางเหนือราว 500 เมตร ตึกขาวคืออาคารสถานีหลังปัจจุบัน เรือนไม้หลังเล็กข้างกันคือสถานีเดิม รางและชานชาลาวางตามแผนที่ล่าสุด', { train: .3 }],
  ['palace', 'พระราชวังสนามจันทร์', V(-1566, 19, 27), V(-1524, 7, 96), 'วังของ ร.6 หลังเหมือนปราสาทคือพระตำหนักชาลีมงคลอาสน์ มีสะพานหลังคาคลุมข้ามคลองไปพระตำหนักมารีราชรัตบัลลังก์ เรือนไม้สักทาสีแดง'],
  ['prathon', 'พระประโทณเจดีย์', V(3842, 58, 362), V(3978, 20, 517), 'เจดีย์สมัยทวารวดี เก่ากว่าองค์พระที่เห็นวันนี้มาก อยู่ห่างไปทางตะวันออกราว 4 กม. โมเดลองค์นี้เป็นทรงโดยประมาณ'],
  ['road', 'ถนนเพชรเกษม', V(-1450, 58, 1385), V(-1255, 8, 1540), 'ถนนสายหลักด้านใต้ของเมือง แยกฝั่งและมีทางขนาน อาคารใหญ่ริมถนนคือเซ็นทรัล นครปฐม เปิดเมื่อ 30 มีนาคม พ.ศ. 2567'],
  ['market', 'ถนนราชดำเนิน', V(-526, 6.6, 2.4), V(-400, 6.2, 2), 'ถนนที่พุ่งตรงเข้าหาองค์พระจากทางตะวันตก ชื่อบนป้ายมาจากร้านค้าในแผนที่รุ่นธันวาคม พ.ศ. 2569 ตำแหน่งอาจคลาดจากหน้าร้านจริงเล็กน้อย'],
  ['town', 'ทั้งเมือง', V(-640, 560, -1350), V(40, 0, 20), 'พื้นที่จริง 6.9 × 4.7 กม. ในอำเภอเมืองนครปฐม ถนนเพชรเกษมพาดด้านใต้ ทางรถไฟพาดด้านเหนือ องค์พระอยู่กลางเมือง'],
];
const SHORT = { temple: 'องค์พระ', ruang: 'พระร่วงฯ', gallery: 'ระเบียงคด', inside: 'ข้างในองค์พระ', canal: 'คลองเจดีย์บูชา', station: 'สถานีรถไฟ', palace: 'วังสนามจันทร์', prathon: 'พระประโทณ', road: 'ถนนเพชรเกษม', market: 'ถนนราชดำเนิน', town: 'ทั้งเมือง' };
const LABELS = [['พระราชวังสนามจันทร์', -1560, 30, 40], ['พระที่นั่งพิมานปฐม', -1686, 22, 8], ['เทวาลัยคเณศร์', -1585, 16, 2], ['สถานีรถไฟนครปฐม', -80, 20, -521], ['คลองเจดีย์บูชา', -140, 6, -375], ['วัดพระงาม', -554, 26, -428], ['วัดไผ่ล้อม', -490, 24, 190], ['ตลาดปฐมมงคล', 656, 20, 402], ['โรงพยาบาลนครปฐม', 1612, 66, 190], ['มหาวิทยาลัยศิลปากร', -2174, 40, 76], ['เซ็นทรัล นครปฐม', -1238, 34, 1588], ['อ่างเก็บน้ำประปานคร', -396, 8, -1254], ['ถนนเพชรเกษม', 420, 12, 1010], ['พระประโทณเจดีย์', 3978, 58, 517], ['วัดพระเมรุ', 749, 20, 935]];

/* ---------- loading with real progress ---------- */
const FILES = { 'buildings.json': 1676, 'trees.csv': 292, 'roads.json': 413, 'town.json': 377, 'play.json': 9, 'far.webp': 655, 'city.webp': 1379, 'city_mask.webp': 290, 'temple.webp': 543, 'temple_mask.webp': 60, 'palace.webp': 150, 'palace_mask.webp': 25 };
const total = Object.values(FILES).reduce((a, b) => a + b) * 1024; let got = 0;
const grab = async n => { const r = await fetch('data/' + n); if (!r.ok) throw Error(n + ' ' + r.status); const rd = r.body.getReader(), c = []; for (;;) { const { done, value } = await rd.read(); if (done) break; c.push(value); got += value.length; load.style.setProperty('--p', Math.min(96, got / total * 100)); } return new Blob(c); };
const tex = async (n, max) => { const b = await grab(n); let i = await createImageBitmap(b, { imageOrientation: 'flipY' }); if (i.width > max) i = await createImageBitmap(b, { imageOrientation: 'flipY', resizeWidth: max, resizeHeight: Math.round(i.height * max / i.width), resizeQuality: 'high' }); const t = new THREE.Texture(i); t.flipY = false; t.needsUpdate = true; return t; };

async function start() {
  let R; try { R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('shot') }); } catch { return fail('เครื่องนี้เปิดภาพ 3 มิติ (WebGL) ไม่ได้ ลองเปิดด้วยเบราว์เซอร์อื่นดูนะครับ'); }
  R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = .92; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.localClippingEnabled = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 1, 14000), sky = makeSky(R, scene), ctl = new OrbitControls(cam, R.domElement);
  sky.sun.shadow.mapSize.set(phone ? 2048 : 4096, phone ? 2048 : 4096); Object.assign(ctl, { enableDamping: true, dampingFactor: .07, minDistance: 6, maxDistance: 5200, maxPolarAngle: 1.555, rotateSpeed: .6, zoomSpeed: 1.1, zoomToCursor: true, autoRotateSpeed: .35 });
  const big = Math.min(R.capabilities.maxTextureSize, (navigator.deviceMemory || 8) < 4 ? 2048 : 4096), an = Math.min(8, R.capabilities.getMaxAnisotropy());
  const J = b => b.text().then(JSON.parse), jobs = [grab('buildings.json').then(J), grab('trees.csv').then(b => b.text()), grab('roads.json').then(J), grab('town.json').then(J), grab('play.json').then(J), tex('far.webp', 2048), ...['city', 'temple', 'palace'].flatMap(n => [tex(n + '.webp', big), tex(n + '_mask.webp', 2048)])];
  const [bd, tr, rd, tw, pj, far, c0, c1, t0, t1, p0, p1] = await Promise.all(jobs);
  $('msg').textContent = 'กำลังตั้งองค์พระ'; await new Promise(r => setTimeout(r, 30));
  scene.add(beyond(), ground('far', far, null, ['city'], an), ground('city', c0, c1, ['temple', 'palace'], an), ground('temple', t0, t1, [], an), ground('palace', p0, p1, [], an));
  const tm = temple(); scene.add(tm.root); tm.root.updateMatrixWorld(true);
  const small = phone || innerWidth < 700, houses = (dress(bd, pj.zones || []), buildings(bd, small)); scene.add(houses); const rows = makeRoom(tw, tr.trim().split('\n').slice(1).map(l => l.split(',').map(Number))), wood = trees(rows, (x, y) => Math.hypot(x, y) < (small ? 330 : 620) || Math.hypot(x + 1560, y + 40) < 300 || !small && Math.hypot(x + 1130, y + 1500) < 330); scene.add(wood);
  await Promise.race([document.fonts.load('600 30px Kanit', 'กขA'), new Promise(r => setTimeout(r, 2500))]).catch(() => 0);
  const net = decode(rd.roads), tf = traffic(net, rd.tracks, small ? 420 : 900), pl = places(), fu = furniture(tw, small, TURN), sg = signs(tw.signs, small), lm = landmarks(); scene.add(roads(net, rd.tracks), tf.root, pl, lm.root, fu.root, sg, parked(tw.parked, small)); tf.setTrain(-420); tf.tick(.01);
  /* water: the banks are drawn once more, upside down and at half size, and the ground shader picks that picture up */
  const by = (o, x0, x1, z0, z1) => { const g = o.geometry; if (!g.attributes.position) return false; g.computeBoundingBox(); const b = g.boundingBox; return b.min.x < x1 && b.max.x > x0 && b.min.z < z1 && b.max.z > z0; };
  tm.stupa.traverse(o => o.layers.enable(1)); pl.traverse(o => o.layers.enable(1)); wood.children.forEach(o => o.userData.near && o.layers.enable(1)); houses.children.forEach(o => o.userData.block && by(o, -500, 500, -480, -120) && o.layers.enable(1));
  const small3 = []; scene.traverse(o => o.userData.far && o.isInstancedMesh && small3.push(o));
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), vc = new THREE.PerspectiveCamera(), dv = V(0, 0, 0); vc.layers.set(1); refl.tex.value = rt.texture;
  const mirror = () => {
    const p = cam.position, on = !inside && (p.z < -140 && Math.hypot(p.x, p.z) < 1100 || Math.hypot(p.x + 1530, p.z - 100) < 700); refl.on.value = on ? 1 : 0; if (!on) return;
    cam.updateMatrixWorld(); cam.getWorldDirection(dv); vc.position.set(p.x, -p.y, p.z); vc.up.set(0, 1, 0).applyQuaternion(cam.quaternion); vc.up.y *= -1; vc.lookAt(p.x + dv.x, -p.y - dv.y, p.z + dv.z); vc.projectionMatrix.copy(cam.projectionMatrix); vc.projectionMatrix.elements[8] *= -1; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert(); vc.updateMatrixWorld(); refl.mat.value.multiplyMatrices(vc.projectionMatrix, vc.matrixWorldInverse);
    const n = sky.sun.shadow.needsUpdate; sky.sun.shadow.needsUpdate = false; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(scene, vc); R.setRenderTarget(null); sky.sun.shadow.needsUpdate = n;
  };

  /* ---------- controls ---------- */
  let fly = null, cur = '', hour = 16.25, touched = false, inside = false;
  const fit = () => free < .95 ? 1 + (.95 - free) * .9 : 1;                          // step back on narrow screens
  const go = (id, jump) => {
    const p = PLACES.find(p => p[0] === id) || PLACES[0], o = p[5] || {}; if (cur === p[0] && !jump && !touched) return; cur = p[0]; touched = false;
    $('name').textContent = p[1]; $('text').textContent = p[4]; for (const b of $('places').children) { const on = b.dataset.id === cur; b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm || jump ? 'auto' : 'smooth' }); }
    if (inside !== !!o.inside) { inside = !!o.inside; tm.look(inside); sky.sun.shadow.needsUpdate = true; } if (o.train) tf.setTrain(-420);
    const k = ['ruang', 'gallery', 'canal', 'market', 'station'].includes(cur) ? 1 : fit(), to = p[2].clone().sub(p[3]).multiplyScalar(k).add(p[3]); ctl.autoRotate = false;
    if (jump || calm) { cam.position.copy(to); ctl.target.copy(p[3]); fly = null; ctl.update(); } else { const a = cam.position.clone(), d = a.distanceTo(to); fly = { a, b: to, ta: ctl.target.clone(), tb: p[3].clone(), t: 0, T: Math.min(4.6, 1.8 + d / 900), up: Math.min(620, d * .22) * (Math.min(a.y, to.y) < 200 ? 1 : .3) }; ctl.enabled = false; }
    if (location.hash.slice(1) !== cur && !jump) history.replaceState(null, '', '#' + cur);
  };
  $('places').innerHTML = PLACES.map(p => `<button data-id="${p[0]}" aria-pressed="false">${SHORT[p[0]]}</button>`).join(''); $('places').onclick = e => { const b = e.target.closest('button'); if (b) { touched = true; go(b.dataset.id); } };
  const setHour = h => { hour = h; $('hour').value = h; const m = Math.round(h * 60); $('clock').textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); sky.set(h); sky.aim(ctl.target, cam.position.distanceTo(ctl.target), true); };
  let hq = 0; $('hour').oninput = e => { const h = +e.target.value; cancelAnimationFrame(hq); hq = requestAnimationFrame(() => setHour(h)); };
  $('fair').onclick = () => { const on = $('fair').getAttribute('aria-pressed') !== 'true'; $('fair').setAttribute('aria-pressed', on); U.fair.value = on ? 1 : 0; if (on && hour < 18.6) setHour(19); };
  const stop = () => { touched = true; ctl.autoRotate = false; if (fly) { fly = null; ctl.enabled = true; } }; R.domElement.addEventListener('pointerdown', stop); R.domElement.addEventListener('wheel', stop, { passive: true });
  R.domElement.addEventListener('keydown', e => { const s = cam.position.distanceTo(ctl.target) * .08, f = ctl.target.clone().sub(cam.position).setY(0).normalize(), r = V(-f.z, 0, f.x), m = { ArrowUp: f, ArrowDown: f.clone().negate(), ArrowRight: r, ArrowLeft: r.clone().negate() }[e.key]; if (m) { stop(); m.multiplyScalar(s); cam.position.add(m); ctl.target.add(m); e.preventDefault(); } });
  addEventListener('hashchange', () => { touched = true; go(location.hash.slice(1)); });

  const tags = LABELS.map(([t, x, y, z]) => { const e = document.createElement('b'); e.textContent = t; $('labels').append(e); return { e, p: V(x, y, z) }; }), pv = V(0, 0, 0);
  const label = () => { const w = W, h = H, used = [], low = h; for (const g of tags) { pv.copy(g.p).project(cam); const d = cam.position.distanceTo(g.p), x = (pv.x + 1) / 2 * w, y = (1 - pv.y) / 2 * h; let on = pv.z < 1 && d > 60 && d < Math.min(3600, 700 + cam.position.y * 9) && x > 40 && x < w - 40 && y > 110 && y < low - 10 && cam.position.y > 24 && !inside; if (on) { const c = cam.position, ex = g.p.x - c.x, ez = g.p.z - c.z, t = -(c.x * ex + c.z * ez) / (ex * ex + ez * ez); if (t > 0 && t < 1 && Math.hypot(c.x + ex * t, c.z + ez * t) < 52 && c.y + (g.p.y - c.y) * t < 112) on = false; } if (on) for (const [a, b] of used) if (Math.abs(a - x) < 120 && Math.abs(b - y) < 30) on = false; if (on) used.push([x, y]); g.e.style.opacity = on ? 1 : 0; if (on) g.e.style.transform = `translate(${x.toFixed(1)}px,${(y - 18).toFixed(1)}px) translate(-50%,-100%)`; } };
  let ratio = Math.min(devicePixelRatio, 2), W = 0, H = 0, free = 1;
  const size = () => { const w = innerWidth, wide = w >= 820, h = wide ? innerHeight : Math.max(200, innerHeight - $('ui').offsetHeight), side = wide ? 428 : 0; if (w === W && h === H && R.getPixelRatio() === ratio) return; W = w; H = h; free = (W - side) / H; R.setPixelRatio(ratio); R.setSize(W, H, false); R.domElement.style.height = H + 'px'; rt.setSize(Math.round(W * ratio * .5), Math.round(H * ratio * .5)); cam.aspect = W / H; side ? cam.setViewOffset(W, H, -side / 2, 0, W, H) : cam.clearViewOffset(); cam.updateProjectionMatrix(); U.lamp.value = H * ratio / 900; if (window.ready) R.render(scene, cam); }; addEventListener('resize', size); size();
  new ResizeObserver(size).observe($('ui'));

  setHour(q.has('h') ? +q.get('h') : 16.25); go(location.hash.slice(1) || 'temple', true); size(); go(cur, true); ctl.autoRotate = !calm && cur === 'temple';
  let last = performance.now(), slow = 0, n = 0;
  const step = dt => {
    U.time.value += calm ? 0 : dt; if (!calm) tf.tick(dt);
    if (fly) { fly.t = Math.min(1, fly.t + dt / fly.T); const s = fly.t < .5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; cam.position.lerpVectors(fly.a, fly.b, s); cam.position.y += Math.sin(s * Math.PI) * fly.up; ctl.target.lerpVectors(fly.ta, fly.tb, s); cam.lookAt(ctl.target); if (fly.t === 1) { fly = null; ctl.enabled = true; } }
    else ctl.update(dt);
    ctl.target.y = Math.max(ctl.target.y, 0); cam.position.y = Math.max(cam.position.y, 1.6); const d = cam.position.distanceTo(ctl.target); cam.near = Math.max(.3, Math.min(d, cam.position.y * 1.5) * .02); cam.far = 40000; cam.updateProjectionMatrix(); sky.aim(ctl.target, d); fu.tent.visible = U.fair.value > .5; for (const o of small3) o.visible = cam.position.distanceTo(o.boundingSphere.center) - o.boundingSphere.radius < o.userData.far; mirror(); if (n++ % 2 === 0) label(); R.render(scene, cam);
  };
  const frame = now => { const dt = Math.min(.1, (now - last) / 1000); last = now; if (document.hidden) return; step(dt); slow = slow * .95 + dt * .05; if (n % 90 === 0 && n > 90) { if (slow > .036 && ratio > .85) { ratio *= .82; size(); } } };
  if (q.has('shot')) { window.api = { fu, sg, cam, ctl, R, scene, U, setHour, go: id => go(id, true), view: (p, t, fov = 42) => { cam.fov = fov; cam.position.set(...p); ctl.target.set(...t); ctl.update(); }, tl: (x, y, z) => T(x, y, z).toArray(), step, look: tm.look, tf, draw: (dt = 0) => { step(dt); label(); return [R.info.render.triangles, R.info.render.calls, R.info.memory.textures]; } }; api.draw(); }
  else R.setAnimationLoop(frame);
  load.style.setProperty('--p', 100); load.style.opacity = 0; setTimeout(() => load.remove(), 750); window.ready = 1;
}
start().catch(e => { console.error(e); fail('โหลดเมืองไม่ครบ ลองเปิดหน้านี้ใหม่อีกครั้งนะครับ'); });
