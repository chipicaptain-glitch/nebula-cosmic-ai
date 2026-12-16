// Space Horizon — game shell: hangar, flight scene, HUD, map, missions.
import * as THREE from 'three';
import * as P from './physics.js';
import { PROGRAMS, createAP, apStep, guide } from './autopilot.js';
import { vesselModel, partModel, setLegs, setWings, MAT } from './parts3d.js';

const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
const fmtDist = m => !isFinite(m) ? '—' : Math.abs(m) >= 1e6 ? (m / 1000).toLocaleString('th-TH', { maximumFractionDigits: 0 }) + ' กม.' : Math.abs(m) >= 10000 ? (m / 1000).toFixed(1) + ' กม.' : m.toFixed(0) + ' ม.';
const fmtTime = t => { if (t == null || !isFinite(t)) return '—'; t = Math.max(0, t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = Math.floor(t % 60); return h ? `${h}ชม ${m}น` : m ? `${m}น ${s}ว` : `${s} วินาที`; };

// ---------- renderer ----------
const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true }); }
catch (e) { $('loading').textContent = 'เบราว์เซอร์นี้ไม่รองรับ WebGL จึงเล่นเกมไม่ได้'; throw e; }
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const pmrem = new THREE.PMREMGenerator(renderer);
import('./roomenv.js').then(m => { const env = pmrem.fromScene(new m.RoomEnvironment(), .04).texture; hScene.environment = env; fScene.environment = env; fScene.environmentIntensity = .35; TH = thumbs(); renderPalette(); });
function resize() { renderer.setSize(innerWidth, innerHeight, false); [hCam, fCam].forEach(c => { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); }); }

const loader = new THREE.TextureLoader();
const tex = (u, srgb = true) => new Promise(res => loader.load(u, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t); }, undefined, () => res(null)));
const [earthMap, earthSpec, earthClouds, moonMap] = await Promise.all([tex('tex/earth_atmos_2048.jpg'), tex('tex/earth_specular_2048.jpg', false), tex('tex/earth_clouds_1024.png'), tex('tex/moon_1024.jpg')]);
[earthMap, earthSpec, moonMap].forEach(t => t && (t.wrapS = THREE.RepeatWrapping));

// ---------- audio (optional) ----------
let audio = null;
function initAudio() {
  if (audio) return; try {
    const ctx = new AudioContext(), len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
    const g = ctx.createGain(); g.gain.value = 0; src.connect(f).connect(g).connect(ctx.destination); src.start(); audio = { ctx, g, f };
  } catch { audio = null; }
}
function thunk() { if (!audio) return; const { ctx } = audio, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 90; o.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + .3); g.gain.value = .4; g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .35); o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + .4); }

// =====================================================================
// HANGAR
// =====================================================================
const hScene = new THREE.Scene();
hScene.background = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0b1730'); gr.addColorStop(.6, '#2c4f86'); gr.addColorStop(1, '#e3a670'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const hCam = new THREE.PerspectiveCamera(40, 1, .1, 5000);
hScene.add(new THREE.HemisphereLight(0xbcd4ff, 0x3a2a20, 1.1));
const hSun = new THREE.DirectionalLight(0xfff0dd, 2.6); hSun.position.set(30, 50, 25); hSun.castShadow = true; hSun.shadow.mapSize.set(2048, 2048); Object.assign(hSun.shadow.camera, { left: -30, right: 30, top: 40, bottom: -10, far: 200 }); hScene.add(hSun);
const concrete = new THREE.MeshStandardMaterial({ color: 0x8a8d92, roughness: .9 });
{ const gnd = new THREE.Mesh(new THREE.CircleGeometry(400, 64), new THREE.MeshStandardMaterial({ color: 0x5b6b45, roughness: 1 })); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; hScene.add(gnd); }
function padModel() {
  const g = new THREE.Group(); const pad = new THREE.Mesh(new THREE.CylinderGeometry(9, 10, 2, 48), concrete); pad.position.y = -1; pad.receiveShadow = pad.castShadow = true; g.add(pad);
  const tower = new THREE.Group(); const h = 38; for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.25, h, .25), MAT.dark); p.position.set(i % 2 ? .9 : -.9, h / 2, i < 2 ? .9 : -.9); tower.add(p); }
  for (let y = 2; y < h; y += 2.5) { const b = new THREE.Mesh(new THREE.BoxGeometry(2, .12, 2), MAT.dark); b.position.y = y; tower.add(b); const x = new THREE.Mesh(new THREE.BoxGeometry(.1, 3.2, .1), MAT.dark); x.position.set(.9, y + 1.2, 0); x.rotation.x = .7; tower.add(x); }
  tower.position.set(-7.5, 0, 0); tower.traverse(o => o.castShadow = true); g.add(tower); return g;
}
hScene.add(padModel());
let design = store.get('sh_design', null) || { name: 'Orbiter', stack: P.PRESETS.orbiter.stack.map(p => ({ ...p })) };
let selected = design.stack.length - 1;
let hModel = null, hSel = null; const hOrbit = { th: .6, ph: .25, d: 30, auto: true };
function rebuildHangar() {
  if (hModel) hScene.remove(hModel.group);
  hModel = vesselModel(design.stack); const H = hModel.lay.height;
  let low = 0; hModel.lay.items.forEach(it => { low = Math.min(low, it.bottom); if (it.boosters) low = Math.min(low, it.bottom - .6); });
  hModel.group.position.y = -low; hModel.group.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  hScene.add(hModel.group); setLegs(hModel.rigs, false);
  hOrbit.d = Math.max(16, H * 1.5); hOrbit.ty = (H) / 2;
  if (hSel) { hScene.remove(hSel); hSel = null; }
  const obj = hModel.parts.get(selected); if (obj) { hSel = new THREE.BoxHelper(obj, 0x41d1ff); hScene.add(hSel); }
  renderStackList(); renderStats(); store.set('sh_design', design);
}
// palette thumbnails
function thumbs() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(128, 128); r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
  const out = {};
  for (const t of Object.keys(P.PARTS)) {
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.4)); const L = new THREE.DirectionalLight(0xffffff, 2.2); L.position.set(3, 4, 5); sc.add(L);
    if (hScene.environment) sc.environment = hScene.environment;
    const m = partModel(t); if (t === 'solar') { const w = new THREE.Mesh(new THREE.BoxGeometry(5, .05, 1.1), MAT.solar); w.position.y = -.25; m.add(w); }
    if (t === 'legs') [-1, 1].forEach(s => { const l = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 2.4), MAT.dark); l.position.set(s * 1.6, -1.2, 0); l.rotation.z = s * .4; m.add(l); });
    sc.add(m); const box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()).length();
    const cam = new THREE.PerspectiveCamera(30, 1, .01, 100); cam.position.copy(c).add(new THREE.Vector3(.5, .35, 1).normalize().multiplyScalar(s * 1.75)); cam.lookAt(c);
    r.render(sc, cam); out[t] = r.domElement.toDataURL();
  }
  r.dispose(); return out;
}
let TH = {};
function renderPalette() {
  const cats = {}; Object.entries(P.PARTS).forEach(([k, p]) => (cats[p.cat] ||= []).push([k, p]));
  $('pal').innerHTML = Object.entries(cats).map(([c, list]) => `<div class="cat">${c}</div><div class="grid">${list.map(([k, p]) => `<button class="pb" data-t="${k}" title="${p.en} · ${p.dry} กก.${p.fuel ? ' · เชื้อเพลิง ' + p.fuel + ' กก.' : ''}${p.thrust ? ' · แรงขับ ' + p.thrust / 1000 + ' kN · Isp ' + p.ispV + ' วินาที' : ''}"><img src="${TH[k] || ''}" alt="">${p.name}</button>`).join('')}</div>`).join('');
}
$('pal').addEventListener('click', e => { const b = e.target.closest('.pb'); if (!b) return; const at = selected >= 0 ? selected + 1 : design.stack.length; design.stack.splice(at, 0, { t: b.dataset.t }); selected = at; rebuildHangar(); });
function renderStackList() {
  $('sl').innerHTML = design.stack.map((p, i) => { const P0 = P.PARTS[p.t]; const tank = !!P0.fuel;
    return `<div class="sl ${i === selected ? 'sel' : ''} ${P0.sep ? 'sep' : ''}" data-i="${i}"><span class="n">${P0.name}${p.boosters ? ' + บูสเตอร์ ×2' : ''}</span>${tank ? `<button data-a="b" title="ติด/ถอดบูสเตอร์ข้าง">${p.boosters ? '−B' : '+B'}</button>` : ''}<button data-a="u" aria-label="ขึ้น">▲</button><button data-a="d" aria-label="ลง">▼</button><button data-a="x" aria-label="ลบ">✕</button></div>`; }).join('') || '<div style="color:var(--dim)">ยังไม่มีชิ้นส่วน เลือกจากแผงด้านซ้าย</div>';
}
$('sl').addEventListener('click', e => {
  const row = e.target.closest('.sl'); if (!row) return; const i = +row.dataset.i, a = e.target.dataset.a, st = design.stack;
  if (a === 'x') { st.splice(i, 1); selected = Math.min(i, st.length - 1); }
  else if (a === 'u' && i > 0) { [st[i - 1], st[i]] = [st[i], st[i - 1]]; selected = i - 1; }
  else if (a === 'd' && i < st.length - 1) { [st[i + 1], st[i]] = [st[i], st[i + 1]]; selected = i + 1; }
  else if (a === 'b') { st[i].boosters = !st[i].boosters; selected = i; }
  else selected = i;
  rebuildHangar();
});
function renderStats() {
  const errs = P.validate(design.stack); let html = '<h2>ข้อมูลจรวด</h2>';
  if (design.stack.length) { const v = P.createVessel(design.stack); html += `<div class="row"><span>มวลรวม</span><b>${(P.mass(v) / 1000).toFixed(2)} ตัน</b></div><div class="row"><span>ความสูง</span><b>${v.lay.height.toFixed(1)} ม.</b></div>`; }
  if (errs.length) html += errs.map(e => `<div class="err">⚠ ${e}</div>`).join('');
  else {
    const st = P.stageStats(design.stack).map(x => isEasy() ? { ...x, dvV: x.dvV * P.EASY.ispMul } : x), tot = st.reduce((a, x) => a + x.dvV, 0);
    html += `<table><tr><td>ขั้น</td><td>Δv (สุญญากาศ)</td><td>TWR</td></tr>${st.map(x => `<tr><td>${x.label}</td><td>${x.dvV.toFixed(0)} ม./ว</td><td style="color:${x.twr < 1 ? 'var(--amber)' : 'inherit'}">${x.twr.toFixed(2)}</td></tr>`).join('')}</table>
    <div class="row" style="margin-top:6px"><span>Δv รวม</span><b style="color:var(--cyan)">${tot.toFixed(0)} ม./วินาที</b></div>
    <div style="color:var(--dim);font-size:12px;margin-top:4px">${isEasy() ? 'โหมดง่าย: Δv รวมผลเครื่องยนต์ประหยัด 1.5 เท่าแล้ว<br>' : ''}ขึ้นวงโคจรต้องใช้ราว 3,000 · ไปดวงจันทร์และกลับราว 5,500 ม./วินาที${st[0] && st[0].twr < 1.1 ? '<br><span class="err">TWR ขั้นแรกต่ำ จรวดอาจยกตัวไม่ขึ้น</span>' : ''}</div>`;
  }
  $('stats').innerHTML = html; $('launchBtn').disabled = errs.length > 0; $('launchBtn').style.opacity = errs.length ? .5 : 1;
}
function fillPresetUI() {
  $('preset').innerHTML = '<option value="">— จรวดสำเร็จรูป —</option>' + Object.entries(P.PRESETS).map(([k, p]) => `<option value="${k}">${p.name}</option>`).join('');
  const saves = store.get('sh_saves', {}); $('loadSel').innerHTML = '<option value="">— จรวดที่บันทึกไว้ —</option>' + Object.keys(saves).map(n => { const o = document.createElement('option'); o.value = n; o.textContent = n; return o.outerHTML; }).join('');
}
$('preset').onchange = e => { const p = P.PRESETS[e.target.value]; if (!p) return; design = { name: p.name, stack: p.stack.map(x => ({ ...x })) }; selected = design.stack.length - 1; rebuildHangar(); e.target.value = ''; };
$('saveBtn').onclick = () => { const n = $('saveName').value.trim() || 'จรวดของฉัน'; const saves = store.get('sh_saves', {}); saves[n] = design.stack; store.set('sh_saves', saves); fillPresetUI(); toast(`บันทึก "${n}" แล้ว`); };
$('loadSel').onchange = e => { const saves = store.get('sh_saves', {}); const st = saves[e.target.value]; if (Array.isArray(st) && st.every(p => P.PARTS[p.t])) { design = { name: e.target.value, stack: st.map(x => ({ ...x })) }; selected = st.length - 1; rebuildHangar(); } e.target.value = ''; };
$('clearBtn').onclick = () => { design.stack = []; selected = -1; rebuildHangar(); };

// =====================================================================
// FLIGHT SCENE
// =====================================================================
const fScene = new THREE.Scene();
const fCam = new THREE.PerspectiveCamera(55, 1, .1, 2e9);
const SUN = new THREE.Vector3(-.45, .75, .5).normalize();
const sunLight = new THREE.DirectionalLight(0xfff4e6, 3.2); sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048);
Object.assign(sunLight.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 400 }); fScene.add(sunLight, sunLight.target);
const amb = new THREE.AmbientLight(0x7788aa, .08); fScene.add(amb);
const skyGroup = new THREE.Group(); fScene.add(skyGroup);
const stars = (() => { const n = 4000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(5e8); pos.set([v.x, v.y, v.z], i * 3); const b = .4 + Math.random() ** 3 * .6; col.set([b, b, b * (1 + Math.random() * .2)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false })); })();
skyGroup.add(stars);
const glowTex = (c1, c2) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, c1); gr.addColorStop(.25, c2); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,255,240,1)', 'rgba(255,220,160,.5)'), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
sunSprite.scale.setScalar(6e7); sunSprite.position.copy(SUN).multiplyScalar(4e8); skyGroup.add(sunSprite);

// Earth texture orientation: launch site (28.5°N, 80.6°W) → physics +Y, east → +X
const toLocal = (lat, lon) => { const th = (90 - lat) * Math.PI / 180, ph = (lon + 180) / 360 * TAU; return new THREE.Vector3(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)); };
const earthQ = (() => { const up = toLocal(28.2, -81.6), east = toLocal(28.2, -81.5).sub(up).normalize(), north = new THREE.Vector3().crossVectors(east, up).negate();
  // local basis [east, up, north] -> physics basis [x, y, -z]
  const ml = new THREE.Matrix4().makeBasis(east, up, north.clone().negate().negate()); const mp = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1));
  return new THREE.Quaternion().setFromRotationMatrix(mp.multiply(ml.transpose())); })();
const moonQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(.3, 2.2, 0));

function planetGroup(body, map, spec, q) {
  const B = P.BODIES[body], g = new THREE.Group();
  const sph = new THREE.Mesh(new THREE.SphereGeometry(1, 256, 128), new THREE.MeshPhongMaterial({ map, specularMap: spec || null, specular: spec ? 0x3a4654 : 0x111111, shininess: spec ? 18 : 4 }));
  sph.scale.setScalar(B.R - (body === 'earth' ? 40 : 12)); sph.quaternion.copy(q); if (body === 'earth') sph.material.color.setScalar(1.25); g.add(sph); g.userData.sphere = sph;
  // high-detail cap that follows the craft (uv from the same texture)
  const segR = 60, segA = 96, n = (segR + 1) * (segA + 1);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const idx = []; for (let i = 0; i < segR; i++) for (let j = 0; j < segA; j++) { const a = i * (segA + 1) + j, b = a + segA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } geo.setIndex(idx);
  const cap = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ map, specularMap: spec || null, specular: spec ? 0x3a4654 : 0x111111, shininess: spec ? 18 : 4 })); cap.receiveShadow = true; cap.frustumCulled = false;
  if (body === 'earth') cap.material.color.setRGB(1.7, 2.1, 1.35);
  cap.userData = { ang: body === 'earth' ? .05 : .12, center: null, segR, segA, q, R: B.R };
  g.add(cap); g.userData.cap = cap;
  return g;
}
function recenterCap(cap, dir) {
  const { ang, segR, segA, q, R } = cap.userData; const u = dir.clone().normalize();
  const e1 = new THREE.Vector3().crossVectors(u, Math.abs(u.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize(), e2 = new THREE.Vector3().crossVectors(u, e1);
  const pos = cap.geometry.attributes.position, nor = cap.geometry.attributes.normal, uv = cap.geometry.attributes.uv; const qi = q.clone().invert(); const d = new THREE.Vector3(), l = new THREE.Vector3();
  const uvOf = v => { l.copy(v).applyQuaternion(qi); let uu = Math.atan2(l.z, -l.x) / TAU; if (uu < 0) uu += 1; return [uu, 1 - Math.acos(Math.max(-1, Math.min(1, l.y))) / Math.PI]; };
  const uc = uvOf(u)[0];
  for (let i = 0; i <= segR; i++) { const th = ang * Math.pow(i / segR, 1.6); for (let j = 0; j <= segA; j++) { const ph = j / segA * TAU, k = i * (segA + 1) + j;
    d.copy(u).multiplyScalar(Math.cos(th)).addScaledVector(e1, Math.sin(th) * Math.cos(ph)).addScaledVector(e2, Math.sin(th) * Math.sin(ph));
    pos.setXYZ(k, d.x * R, d.y * R, d.z * R); nor.setXYZ(k, d.x, d.y, d.z); let [uu, vv] = uvOf(d); uu += Math.round(uc - uu); uv.setXY(k, uu, vv); } }
  pos.needsUpdate = nor.needsUpdate = uv.needsUpdate = true; cap.geometry.computeBoundingSphere(); cap.userData.center = u.clone();
}
const earthG = planetGroup('earth', earthMap, earthSpec, earthQ), moonG = planetGroup('moon', moonMap, null, moonQ);
fScene.add(earthG, moonG);
const clouds = new THREE.Mesh(new THREE.SphereGeometry(P.BODIES.earth.R + 3000, 192, 96), new THREE.MeshLambertMaterial({ map: earthClouds, transparent: true, opacity: .85, depthWrite: false }));
clouds.quaternion.copy(earthQ); earthG.add(clouds);
const atmo = new THREE.Mesh(new THREE.SphereGeometry(P.BODIES.earth.R * 1.045, 128, 64), new THREE.ShaderMaterial({
  uniforms: { L: { value: SUN }, op: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 n; varying vec3 wn; void main(){ n=normalize(normalMatrix*normal); wn=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 L; uniform float op; varying vec3 n; varying vec3 wn; void main(){ float i=pow(clamp(.78-dot(n,vec3(0,0,1.)),0.,1.),3.); float day=smoothstep(-.3,.4,dot(wn,L)); gl_FragColor=vec4(vec3(.32,.6,1.)*i*day*op*2.4,1.); }'
}));
earthG.add(atmo);
const pad = padModel(); pad.position.set(0, P.BODIES.earth.R, 0); earthG.add(pad);
// moon orbit line (around Earth)
const moonOrbit = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 256 }, (_, i) => new THREE.Vector3(Math.cos(i / 256 * TAU) * P.BODIES.moon.a, Math.sin(i / 256 * TAU) * P.BODIES.moon.a, 0))), new THREE.LineBasicMaterial({ color: 0x8090a8, transparent: true, opacity: .5 }));
earthG.add(moonOrbit);
const ghost = new THREE.Mesh(new THREE.SphereGeometry(P.BODIES.moon.R, 48, 24), new THREE.MeshBasicMaterial({ color: 0x8899bb, wireframe: true, transparent: true, opacity: .35 })); ghost.visible = false; fScene.add(ghost);
const trajLines = [0, 1, 2].map(k => { const l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: [0x41d1ff, 0xffa64d, 0xc0c8d8][k], transparent: true, opacity: .95, depthTest: true })); l.frustumCulled = false; fScene.add(l); return l; });

// ---------- flight state ----------
let mode = 'menu', S = null, VM = null, vesselRoot = null, inner = null, flames = [], debris = [], paused = false, warpIdx = 0, mapMode = false, camMode = 0, lastPredict = 0, pred = null, boom = null, flightStack = null;
const WARPS = [1, 2, 3, 4, 10, 50, 100, 1000, 10000, 50000];
const camOrbit = { th: .25, ph: .12, d: 30 }, mapOrbit = { th: 0, ph: .5, d: 4e6, focus: 'body' };
const missions = [
  { id: 'm1', name: 'บินครั้งแรก', desc: 'บินให้สูงกว่า 5 กม.', ok: s => P.altitude(s) > 5000 && s.body === 'earth' },
  { id: 'm2', name: 'สู่อวกาศ', desc: 'บินพ้นชั้นบรรยากาศ (60 กม.)', ok: s => s.body === 'earth' && P.altitude(s) > 60000 },
  { id: 'm3', name: 'เข้าวงโคจร', desc: 'ทำให้ Pe สูงกว่า 60 กม.', ok: s => s.body === 'earth' && !s.landed && el(s).pe > 60000 && el(s).e < 1 },
  { id: 'm4', name: 'กลับบ้านอย่างปลอดภัย', desc: 'บินขึ้นสูงกว่า 5 กม. แล้วลงจอดบนโลก', ok: s => s.landed && s.body === 'earth' && s.maxAltEarth > 5000 },
  { id: 'm5', name: 'มุ่งหน้าดวงจันทร์', desc: 'เข้าสู่เขตแรงโน้มถ่วงดวงจันทร์', ok: s => s.body === 'moon' },
  { id: 'm6', name: 'โคจรรอบดวงจันทร์', desc: 'Pe รอบดวงจันทร์สูงกว่า 5 กม.', ok: s => s.body === 'moon' && !s.landed && el(s).e < 1 && el(s).pe > 5000 },
  { id: 'm7', name: 'ลงจอดบนดวงจันทร์', desc: 'ลงจอดบนดวงจันทร์อย่างนุ่มนวล', ok: s => s.landed && s.body === 'moon' },
  { id: 'm8', name: 'กลับจากดวงจันทร์', desc: 'ลงจอดบนดวงจันทร์แล้วกลับมาลงจอดบนโลก', ok: s => s.landed && s.body === 'earth' && s.wasOnMoon },
];
let done = new Set(store.get('sh_missions', []));
let diff = store.get('sh_diff', 'easy'), ap = null, curGuide = null, guideKey = '';
const isEasy = () => diff === 'easy';
function setDiff(d) { diff = d; store.set('sh_diff', d); document.querySelectorAll('[data-diff]').forEach(b => b.classList.toggle('on', b.dataset.diff === d)); $('diffDesc').innerHTML = d === 'easy'
  ? 'มี<b>นักบินอัตโนมัติ</b>กดปุ่มเดียวบินให้ · มีลูกศรนำทาง · เครื่องยนต์ประหยัดเชื้อเพลิง 1.5 เท่า · ลงจอดแรงได้ถึง 12 ม./ว (20 ถ้ากางขา) · ร่มไม่ขาด · หมุนยานไวขึ้น'
  : 'ฟิสิกส์เต็มรูปแบบ บินเองทั้งหมด · มีข้อความและลูกศรนำทางบอกว่าต้องทำอะไรต่อ · ลงจอดต้องช้ากว่า 6 ม./ว (12 ถ้ากางขา)'; if (mode === 'hangar') renderStats(); }
let elCache = null, elT = -1; const el = s => { if (elT !== s.t || !elCache) { elCache = P.elements(s.body, s.r, s.vel); elT = s.t; } return elCache; };

function startFlight(stack) {
  flightStack = stack.map(p => ({ ...p })); S = P.newFlight(flightStack, { easy: isEasy() }); ap = null; guideKey = ''; renderAP(); S.maxAltEarth = 0; S.wasOnMoon = false;
  if (vesselRoot) fScene.remove(vesselRoot); debris.forEach(d => fScene.remove(d.obj)); debris = []; if (boom) { fScene.remove(boom); boom = null; }
  VM = vesselModel(flightStack); inner = VM.group; vesselRoot = new THREE.Group(); vesselRoot.add(inner); fScene.add(vesselRoot);
  inner.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  flames = []; const flameMat = (c) => new THREE.MeshBasicMaterial({ map: flameTex(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  VM.lay.items.forEach(it => { const Pt = P.PARTS[it.t]; if (!Pt.engine) return; const r = it.t === 'engM' ? 1.0 : it.t === 'engV' ? 1.15 : it.t === 'ion' ? .5 : .5;
    const f = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .3, 1, 32, 1, true), flameMat(it.t === 'ion' ? 'blue' : 'fire')); f.geometry.translate(0, -.5, 0); f.position.y = -it.h; f.visible = false; VM.parts.get(it.i).add(f); flames.push({ f, i: it.i, r, ion: it.t === 'ion' }); });
  VM.boosters.forEach((b, i) => b.children.filter(c => c.isGroup).forEach(bm => { const f = new THREE.Mesh(new THREE.CylinderGeometry(.5, .2, 1, 24, 1, true), flameMat('fire')); f.geometry.translate(0, -.5, 0); f.position.y = -P.BOOSTER.h; f.visible = false; bm.add(f); flames.push({ f, booster: i, r: .5 }); }));
  warpIdx = 0; mapMode = false; paused = false; camOrbit.d = Math.max(25, S.v.lengthAlive * 1.8); camOrbit.th = .25; camOrbit.ph = .12;
  earthG.userData.cap.userData.center = null; moonG.userData.cap.userData.center = null;
  setMode('flight'); renderSasModes(); renderMissions(); toast('กด Space เพื่อจุดเครื่องยนต์ แล้วกด Shift หรือ Z เพื่อเร่งเครื่อง'); initAudio();
}
const flameTexCache = {};
function flameTex(kind) {
  if (flameTexCache[kind]) return flameTexCache[kind]; const c = document.createElement('canvas'); c.width = 32; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  if (kind === 'blue') { gr.addColorStop(0, 'rgba(230,250,255,1)'); gr.addColorStop(.3, 'rgba(110,210,255,.8)'); gr.addColorStop(1, 'rgba(20,60,255,0)'); }
  else { gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(.15, 'rgba(255,225,140,1)'); gr.addColorStop(.45, 'rgba(255,140,40,.75)'); gr.addColorStop(1, 'rgba(160,30,0,0)'); }
  g.fillStyle = gr; g.fillRect(0, 0, 32, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return flameTexCache[kind] = t;
}

// global position of craft (physics frame, Earth-centred)
const G = () => P.add(P.bodyPos(S.body, S.t), S.r);
const v3 = a => new THREE.Vector3(a[0], a[1], a[2]);

function doStage() {
  if (!S || S.crashed) return; const v = S.v; const before = new Set(P.aliveIds(v));
  const next = v.events[v.nextEvent]; const bIdx = next && next.type === 'drop' && v.sections[next.sec].boosters ? v.sections[next.sec].boosters.attachedTo : -1;
  const e = P.stage(v); if (!e) { toast('ไม่มีขั้นเหลือแล้ว'); return; }
  if (e.type === 'ignite') { if (S.throttle === 0) S.throttle = 1; toast('🔥 จุดเครื่องยนต์!'); }
  if (e.type === 'drop') { detach(VM.boosters.get(bIdx)); toast('ปลดบูสเตอร์'); }
  if (e.type === 'decouple') { const after = new Set(P.aliveIds(v)); detachMany([...before].filter(i => !after.has(i))); toast('แยกท่อน'); }
  thunk();
}
function detachMany(ids) {
  ids.forEach(i => { const o = VM.parts.get(i); if (o) detach(o); const b = VM.boosters.get(i); if (b) detach(b); });
}
function detach(obj) {
  if (!obj || !obj.parent) return; obj.updateWorldMatrix(true, false); const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3(); obj.matrixWorld.decompose(wp, wq, ws);
  obj.parent.remove(obj); fScene.add(obj); obj.position.copy(wp); obj.quaternion.copy(wq);
  obj.traverse(o => { if (o.isMesh && o.material && o.material.blending === THREE.AdditiveBlending) o.visible = false; });
  const g = G(); const push = v3(P.nose(S)).multiplyScalar(-2.5);
  debris.push({ obj, pos: [g[0] + wp.x, g[1] + wp.y, g[2] + wp.z], vel: P.add(P.add(S.vel, P.bodyVel(S.body, S.t)), [push.x, push.y, push.z]), age: 0, spin: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(.6) });
}

// ---------- input ----------
const keys = new Set();
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  keys.add(e.code); if (mode !== 'flight') return;
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  const act = { Space: doStage, KeyT: () => toggle('sas'), KeyR: () => toggle('rcs'), KeyP: chute, KeyG: legs, KeyM: () => setMap(!mapMode), KeyC: cycleCam, Comma: () => warp(-1), Period: () => warp(1), Escape: () => setPause(!paused), KeyZ: () => S.throttle = 1, KeyX: () => S.throttle = 0 }[e.code];
  if (act) act();
  if (ap && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyZ', 'KeyX', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight'].includes(e.code)) cancelAP('ยกเลิกนักบินอัตโนมัติ คุณควบคุมเองแล้ว');
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
document.querySelectorAll('#touch [data-k]').forEach(b => { const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); keys.add(k); if (ap) cancelAP('ยกเลิกนักบินอัตโนมัติ คุณควบคุมเองแล้ว'); if (k === 'KeyZ') S.throttle = 1; if (k === 'KeyX') S.throttle = 0; });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => keys.delete(k))); });
if (matchMedia('(pointer:coarse)').matches) $('touch').classList.remove('hide');
function inputVec() {
  const k = c => keys.has(c) ? 1 : 0;
  return { pitch: k('KeyS') - k('KeyW'), yaw: k('KeyA') - k('KeyD'), roll: k('KeyE') - k('KeyQ'), tx: k('KeyL') - k('KeyJ'), ty: k('KeyI') - k('KeyK'), tz: k('KeyN') - k('KeyH') };
}
function toggle(w) { if (!S) return; S[w] = !S[w]; toast(`${w.toUpperCase()} ${S[w] ? 'เปิด' : 'ปิด'}`); if (w === 'rcs' && S.rcs && !S.v.rcsCount) toast('ยานนี้ไม่มีชุด RCS'); }
function renderAP() {
  $('apPanel').classList.toggle('hide', !isEasy() || mode !== 'flight');
  $('apBtns').innerHTML = PROGRAMS.map(([k, n]) => `<button data-p="${k}" class="${ap && ap.prog === k ? 'on' : ''}">${n}</button>`).join('') + (ap ? '<button data-p="stop" class="warn">หยุด</button>' : '');
}
function startAP(k) {
  if (k === 'stop') return cancelAP('หยุดนักบินอัตโนมัติ');
  const a = createAP(k, S); if (a.fail) { toast('🤖 ' + a.fail); return; }
  ap = a; if (paused) setPause(false); toast('🤖 นักบินอัตโนมัติ: ' + PROGRAMS.find(p => p[0] === k)[1]); renderAP(); renderSasModes();
}
function cancelAP(msg) { if (!ap) return; ap = null; if (S) { S.sasMode = 'stab'; if (WARPS[warpIdx] > 4) warpIdx = 0; } toast(msg); renderAP(); renderSasModes(); }
function chute() { if (!S.v.hasChute) return toast('ยานนี้ไม่มีร่มชูชีพ'); if (S.chute !== 'stowed') return; S.chute = 'open'; S.chuteOpen = 0; toast('กางร่มชูชีพ'); }
function legs() { if (!S.v.hasLegs) return toast('ยานนี้ไม่มีขาลงจอด'); S.legs = !S.legs; setLegs(VM.rigs, S.legs); toast(S.legs ? 'กางขาลงจอด' : 'เก็บขาลงจอด'); }
function warp(d) {
  let n = Math.max(0, Math.min(WARPS.length - 1, warpIdx + d)); const W = WARPS[n];
  if (W > 4) { const B = P.BODIES[S.body]; const alt = P.altitude(S);
    if (S.throttle > 0 && !S.landed) { toast('ดับเครื่องก่อนเร่งเวลามากกว่า 4×'); n = Math.min(n, 3); }
    else if (B.atm && alt < B.atm.top && !S.landed) { toast('เร่งเวลาสูงไม่ได้ขณะอยู่ในชั้นบรรยากาศ'); n = Math.min(n, 3); } }
  warpIdx = n;
}
function setPause(p) { paused = p; $('pauseBtn').textContent = p ? '▶' : '❚❚'; if (p) showDialog('หยุดชั่วคราว', 'กด Esc หรือปุ่มด้านล่างเพื่อเล่นต่อ', [['เล่นต่อ', () => setPause(false)], ['เริ่มใหม่', () => startFlight(flightStack)], ['กลับโรงประกอบ', () => setMode('hangar')]]); else hideDialog(); }
function cycleCam() { camMode = (camMode + 1) % 2; toast(camMode ? 'กล้อง: ติดตัวยาน' : 'กล้อง: ไล่ตาม (ขอบฟ้าคงที่)'); }
function setMap(on) { mapMode = on; if (on) { mapOrbit.d = S.body === 'earth' ? P.BODIES.earth.R * 4.5 : P.BODIES.moon.R * 6; mapOrbit.ph = 1.2; mapOrbit.th = 0; lastPredict = 0; } $('bMap').classList.toggle('on', on); }

// pointer camera control
let drag = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); if (mode === 'hangar') hOrbit.auto = false; });
canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = (e.clientX - drag.x) / 200, dy = (e.clientY - drag.y) / 200; drag = { x: e.clientX, y: e.clientY };
  const o = mode === 'hangar' || mode === 'menu' ? hOrbit : mapMode ? mapOrbit : camOrbit; o.th -= dx; o.ph = Math.max(-1.45, Math.min(1.45, o.ph + dy)); });
canvas.addEventListener('pointerup', () => drag = null);
canvas.addEventListener('wheel', e => { e.preventDefault(); const o = mode === 'hangar' ? hOrbit : mapMode ? mapOrbit : camOrbit; o.d *= Math.exp(e.deltaY * .0012); if (o === camOrbit) o.d = Math.max(6, Math.min(5000, o.d)); if (o === mapOrbit) o.d = Math.max(P.BODIES[S.body].R * 1.3, Math.min(6e7, o.d)); if (o === hOrbit) o.d = Math.max(6, Math.min(200, o.d)); }, { passive: false });

// ---------- UI wiring ----------
function setMode(m) {
  mode = m; $('menu').classList.toggle('hide', m !== 'menu'); $('hangar').classList.toggle('hide', m !== 'hangar'); $('hud').classList.toggle('hide', m !== 'flight');
  hideDialog(); renderAP(); if (m === 'hangar') { rebuildHangar(); hOrbit.auto = true; } if (audio && m !== 'flight') audio.g.gain.value = 0;
}
$('mPlay').onclick = () => setMode('hangar');
$('mQuick').onclick = () => startFlight(P.PRESETS.orbiter.stack);
$('mHelp').onclick = $('bHelp').onclick = () => $('help').classList.remove('hide');
$('helpClose').onclick = () => $('help').classList.add('hide');
$('menuBtn').onclick = () => setMode('menu');
$('launchBtn').onclick = () => { if (!P.validate(design.stack).length) startFlight(design.stack); };
$('bStage').onclick = doStage; $('bSas').onclick = () => toggle('sas'); $('bRcs').onclick = () => toggle('rcs'); $('bChute').onclick = chute; $('bLegs').onclick = legs;
$('bMap').onclick = () => setMap(!mapMode); $('bCam').onclick = cycleCam; $('bExit').onclick = () => setMode('hangar');
$('wUp').onclick = () => warp(1); $('wDown').onclick = () => warp(-1); $('pauseBtn').onclick = () => setPause(!paused);
const SAS = [['dir', 'ตามเป้า ◆'], ['stab', 'คงทิศ'], ['pro', 'โปรเกรด'], ['retro', 'รีโทรเกรด'], ['radout', 'ออกนอก'], ['radin', 'เข้าใน'], ['normal', 'นอร์มอล'], ['anti', 'แอนตินอร์มอล']];
function renderSasModes() { $('sasModes').innerHTML = SAS.map(([k, n]) => `<button data-m="${k}" class="${S && S.sasMode === k ? 'on' : ''}">${n}</button>`).join(''); }
$('sasModes').addEventListener('click', e => { const m = e.target.dataset.m; if (!m) return; if (ap) cancelAP('ยกเลิกนักบินอัตโนมัติ'); S.sasMode = m; S.sas = true; if (m === 'dir' && curGuide) S.sasDir = curGuide.dir; renderSasModes(); });
$('apBtns').addEventListener('click', e => { const k = e.target.dataset.p; if (k && S) startAP(k); });
document.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => setDiff(b.dataset.diff));
function toast(msg) { const d = document.createElement('div'); d.textContent = msg; $('toast').prepend(d); setTimeout(() => d.remove(), 5000); while ($('toast').children.length > 4) $('toast').lastChild.remove(); }
function showDialog(t, body, btns) { $('dT').textContent = t; $('dB').innerHTML = body; $('dBtns').innerHTML = ''; btns.forEach(([n, f]) => { const b = document.createElement('button'); b.textContent = n; b.onclick = f; $('dBtns').append(b); }); $('dialog').classList.remove('hide'); }
function hideDialog() { $('dialog').classList.add('hide'); }
function renderMissions() {
  const cur = missions.find(m => !done.has(m.id));
  $('mission').innerHTML = `<h2>ภารกิจ ${done.size}/${missions.length}</h2>` + missions.map(m => `<div class="${done.has(m.id) ? 'done' : m === cur ? 'cur' : ''}" style="${m === cur || done.has(m.id) ? '' : 'color:var(--dim)'}">${done.has(m.id) ? '✔' : m === cur ? '▶' : '·'} ${m.name}${m === cur ? `<div style="font-size:12px;color:var(--dim)">${m.desc}</div>` : ''}</div>`).join('');
}
function checkMissions() {
  for (const m of missions) if (!done.has(m.id) && m.ok(S)) { done.add(m.id); store.set('sh_missions', [...done]); toast(`🏆 ภารกิจสำเร็จ: ${m.name}`); renderMissions(); }
}

// ---------- labels ----------
const labelPool = []; let labelUsed = 0;
function label(text, worldPos, cls) {
  const p = worldPos.clone().project(fCam); if (p.z > 1 || p.z < -1) return;
  let d = labelPool[labelUsed]; if (!d) { d = document.createElement('div'); $('labels').append(d); labelPool.push(d); } labelUsed++;
  d.className = 'lbl ' + cls; d.textContent = text; d.style.display = ''; d.style.left = ((p.x + 1) / 2 * innerWidth) + 'px'; d.style.top = ((1 - p.y) / 2 * innerHeight) + 'px';
}

// ---------- simulation tick ----------
let acc = 0, lastEvents = 0;
function simulate(realDt) {
  const W = WARPS[warpIdx]; const input = inputVec();
  // throttle keys
  if (keys.has('ShiftLeft') || keys.has('ShiftRight')) S.throttle = Math.min(1, S.throttle + realDt * .7);
  if (keys.has('ControlLeft') || keys.has('ControlRight')) S.throttle = Math.max(0, S.throttle - realDt * .7);
  if (W <= 4) {
    acc += realDt * W; let n = 0; while (acc >= .02 && n < 400) { P.step(S, .02, input); acc -= .02; n++; afterStep(); if (ap) apStep(ap, S, doStage); }
  } else {
    acc = 0; const T = realDt * W, B = P.BODIES[S.body], rl = P.len(S.r); const per = 2 * Math.PI * Math.sqrt(rl ** 3 / B.mu);
    const n = Math.min(3000, Math.ceil(T / Math.min(5, per / 500))), dt = T / n; const body0 = S.body;
    for (let i = 0; i < n; i++) { P.step(S, dt, {}); afterStep();
      if (ap) { apStep(ap, S, doStage); if (!ap.coast || ap.done) { warpIdx = 0; break; } }
      const alt = P.altitude(S), vs = P.dot(S.vel, P.norm(S.r)), B2 = P.BODIES[S.body];
      if ((B2.atm && alt < B2.atm.top + 2000 && vs < 0 && !S.landed) || (!B2.atm && alt < 8000 && vs < -5) || S.crashed) { warpIdx = 0; if (!ap) toast('หยุดเร่งเวลา: ใกล้พื้นผิวหรือชั้นบรรยากาศ'); break; }
      if (S.body !== body0) { warpIdx = Math.min(warpIdx, 5); break; }
    }
  }
}
// autopilot: finish, and pick a time-warp level for long coasts
const AP_WARP = { coast: 10, wait: 1000, escape: 1000, fall: 1000, reentry: 1000, cruise: 10000, return: 10000 };
function apFrame() {
  if (!ap) return;
  if (ap.done) { toast((ap.fail ? '🤖 ⚠ ' : '🤖 ✔ ') + ap.msg); ap = null; if (WARPS[warpIdx] > 4) warpIdx = 0; renderAP(); renderSasModes(); return; }
  if (!ap.coast) { warpIdx = ap.phase === 'ascent' && S.t - ap.t0 < 8 ? 0 : 3; return; } // burns run at up to 4× (same fixed physics step)
  const B = P.BODIES[S.body], alt = P.altitude(S), vs = P.dot(S.vel, P.norm(S.r));
  let want = AP_WARP[ap.phase] || 4;
  if ((B.atm && alt < B.atm.top + 2000 && vs < 0) || (!B.atm && alt < 8000 && vs < -5)) want = 4;
  if (ap.phase === 'reentry' && B.atm && alt < B.atm.top + 2000) want = 4;
  const idx = WARPS.indexOf(want); if (idx >= 0) warpIdx = idx;
}
function afterStep() {
  if (S.body === 'earth') S.maxAltEarth = Math.max(S.maxAltEarth, P.altitude(S));
  if (S.landed && S.body === 'moon') S.wasOnMoon = true;
}

// ---------- per-frame visuals ----------
const tmp = new THREE.Vector3();
function updateFlightVisuals(realDt) {
  const g = G(), gv = v3(g); labelUsed = 0;
  const earthPos = v3([-g[0], -g[1], -g[2]]), ms = P.moonState(S.t), moonPos = v3(P.sub(ms.pos, g));
  earthG.position.copy(earthPos); moonG.position.copy(moonPos);
  // caps
  const B = P.BODIES[S.body], alt = P.altitude(S), up = v3(P.norm(S.r));
  for (const [grp, body] of [[earthG, 'earth'], [moonG, 'moon']]) { const cap = grp.userData.cap, near = S.body === body && alt < (body === 'earth' ? 45000 : 20000);
    cap.visible = near; if (near && (!cap.userData.center || cap.userData.center.angleTo(up) > cap.userData.ang * .25)) recenterCap(cap, up); }
  pad.visible = S.body === 'earth' && alt < 80000;
  // sky & atmosphere
  const day = Math.max(0, Math.min(1, up.dot(SUN) * 3 + .35));
  const inAtm = S.body === 'earth' ? Math.max(0, 1 - alt / 50000) : 0;
  const sky = new THREE.Color(0x000000).lerp(new THREE.Color(0x5d9be0), inAtm * day);
  fScene.background = mapMode ? new THREE.Color(0x02040a) : sky;
  stars.material.opacity = mapMode ? 1 : Math.max(0, 1 - inAtm * day * 1.6);
  atmo.material.uniforms.op.value = S.body === 'earth' ? Math.min(1, Math.max(0, (alt - 15000) / 30000)) : 1;
  clouds.material.opacity = S.body === 'earth' ? Math.min(.85, Math.max(0, (alt - 6000) / 15000)) : .85;
  amb.intensity = .06 + inAtm * day * .5;
  // vessel
  const vq = new THREE.Quaternion(S.q[0], S.q[1], S.q[2], S.q[3]);
  vesselRoot.quaternion.copy(vq); inner.position.y = -S.v.comY; vesselRoot.visible = !S.crashed;
  const p0 = B.atm ? P.density(S.body, alt) / B.atm.rho0 : 0;
  const s = S.v.sections[S.v.sections.length - 1]; const alive = new Set(P.aliveIds(S.v));
  flames.forEach(fl => { let on = false, k = 0;
    if (fl.booster !== undefined) { on = !!(s && s.boosters && s.boosters.lit && s.boosters.fuel > 0 && s.boosters.attachedTo === fl.booster); k = 1; }
    else { on = S.v.ignited && S.throttle > 0 && s && s.ids.includes(fl.i) && (fl.ion ? S.v.ec > 0 : s.fuel > 0); k = S.throttle; }
    fl.f.visible = on && !S.crashed; if (on) { const L = (fl.r * 6 + 4) * (.4 + .6 * k) * (1 + (1 - p0) * .6) * (.92 + Math.random() * .16); fl.f.scale.set(1 + (1 - p0) * 1.4, L, 1 + (1 - p0) * 1.4); } });
  // chute canopy
  if (VM.rigs.chute) { const c = VM.rigs.chute; const open = S.chute === 'open' && alive.has(VM.rigs.chuteIdx); c.visible = open; if (open) { const full = alt < 2500 && P.density(S.body, alt) > 0 ? 1 : .22; c.scale.setScalar(Math.max(.05, S.chuteOpen) * 14 * full); } }
  setWings(VM.rigs, (B.atm && alt < B.atm.top) ? 0 : 1);
  // debris
  debris = debris.filter(d => { d.age += realDt * WARPS[warpIdx]; if (d.age > 60) { fScene.remove(d.obj); return false; }
    const dt = Math.min(realDt * WARPS[warpIdx], 1); const gacc = P.gravAcc(P.BODIES.earth.mu, d.pos); const mrel = P.sub(d.pos, ms.pos); const gm = P.gravAcc(P.BODIES.moon.mu, mrel);
    d.vel = P.add(d.vel, P.mul(P.add(gacc, gm), dt)); const rho = P.density('earth', P.len(d.pos) - P.BODIES.earth.R); if (rho > 0) d.vel = P.mul(d.vel, 1 / (1 + rho * .002 * P.len(d.vel) * dt)); d.pos = P.add(d.pos, P.mul(d.vel, dt));
    if (P.len(d.pos) < P.BODIES.earth.R) { fScene.remove(d.obj); return false; }
    d.obj.position.set(d.pos[0] - g[0], d.pos[1] - g[1], d.pos[2] - g[2]); d.obj.rotateOnAxis(d.spin.clone().normalize(), d.spin.length() * dt); return true; });
  // explosion
  if (S.crashed && !boom) { boom = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,250,220,1)', 'rgba(255,120,30,.8)'), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); boom.userData.t = 0; fScene.add(boom); }
  if (boom) { boom.userData.t += realDt; const t = boom.userData.t; boom.scale.setScalar(10 + t * 60); boom.material.opacity = Math.max(0, 1 - t / 2.5); boom.position.set(0, 0, 0); }
  // light & shadows follow craft
  sunLight.position.copy(SUN).multiplyScalar(150); sunLight.target.position.set(0, 0, 0);
  skyGroup.position.copy(fCam.position);
  // cameras
  if (mapMode) {
    const focus = S.body === 'moon' ? moonPos : earthPos; const o = mapOrbit;
    fCam.position.copy(focus).addScaledVector(new THREE.Vector3(Math.cos(o.ph) * Math.sin(o.th), -Math.cos(o.ph) * Math.cos(o.th), Math.sin(o.ph)).normalize(), o.d);
    fCam.up.set(0, 0, 1); fCam.lookAt(focus); fCam.near = Math.max(10, o.d * 1e-4); fCam.far = 3e9; fCam.updateProjectionMatrix();
  } else {
    const o = camOrbit; let e1, e2, uu;
    if (camMode === 1) { uu = v3(P.nose(S)); e1 = new THREE.Vector3(1, 0, 0).applyQuaternion(vq); e2 = new THREE.Vector3(0, 0, 1).applyQuaternion(vq); }
    else { uu = up.clone(); e1 = new THREE.Vector3().crossVectors(uu, new THREE.Vector3(0, 0, 1)); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0); e1.normalize(); e2 = new THREE.Vector3().crossVectors(e1, uu); }
    const dir = e2.clone().multiplyScalar(Math.cos(o.ph) * Math.cos(o.th)).addScaledVector(e1, Math.cos(o.ph) * Math.sin(o.th)).addScaledVector(uu, Math.sin(o.ph));
    fCam.position.copy(dir.multiplyScalar(o.d)); fCam.up.copy(uu); fCam.lookAt(0, 0, 0); fCam.near = .3; fCam.far = 2e9; fCam.updateProjectionMatrix();
    // keep camera above ground
    const camAlt = P.len(P.add(S.r, [fCam.position.x, fCam.position.y, fCam.position.z])) - B.R; if (camAlt < 2) fCam.position.addScaledVector(up, 2 - camAlt);
  }
  // map overlays
  moonOrbit.visible = mapMode; if (!mapMode) { trajLines.forEach(l => l.visible = false); ghost.visible = false; }
  if (mapMode) {
    const now = performance.now(); if (now - lastPredict > 300) { pred = P.predict(S); lastPredict = now; trajLines.forEach((l, k) => { const sg = pred.segs[k]; if (!sg || sg.pts.length < 2) { l.userData.body = null; l.visible = false; return; } l.geometry.dispose(); l.geometry = new THREE.BufferGeometry().setFromPoints(sg.pts.map(v3)); l.userData.body = sg.body; }); }
    const encPos = pred && pred.encounter && S.body === 'earth' ? v3(P.sub(P.moonState(pred.encounter.t).pos, g)) : moonPos;
    trajLines.forEach(l => { l.visible = !!l.userData.body; if (l.userData.body) l.position.copy(l.userData.body === 'moon' ? encPos : earthPos); });
    if (encPos !== moonPos) { label('◌ ดวงจันทร์ ณ จุดพบกัน', encPos.clone().add(new THREE.Vector3(0, 0, P.BODIES.moon.R * 1.4)), 'body'); ghost.visible = true; ghost.position.copy(encPos); } else ghost.visible = false;
    label('โลก', earthPos.clone().add(new THREE.Vector3(0, 0, P.BODIES.earth.R * 1.15)), 'body'); label('ดวงจันทร์', moonPos.clone().add(new THREE.Vector3(0, 0, P.BODIES.moon.R * 1.3)), 'body');
    label('▲ ยานของคุณ', new THREE.Vector3(0, 0, 0), 'ship');
    const E = el(S); if (!S.landed && P.len(E.h) > 1e3) { const center = S.body === 'moon' ? moonPos : earthPos, eh = E.e > 1e-4 ? v3(P.norm(E.evec)) : up.clone(), R = P.BODIES[S.body].R;
      label(`Pe ${fmtDist(E.pe)}`, center.clone().addScaledVector(eh, E.pe + R), 'pe');
      if (E.e < 1) label(`Ap ${fmtDist(E.ap)}`, center.clone().addScaledVector(eh, -(E.ap + R)), 'ap'); }
    if (pred && pred.encounter) toastOnce('enc', '✨ วิถีโคจรนี้จะเข้าสู่เขตแรงโน้มถ่วงดวงจันทร์');
  }
  if (!mapMode && !S.crashed) { const d = ap ? (S.sasMode === 'dir' ? S.sasDir : null) : curGuide && curGuide.dir; if (d) label('◆', v3(P.norm(d)).multiplyScalar(Math.max(60, camOrbit.d * 1.5)), 'tgt'); }
  for (let i = labelUsed; i < labelPool.length; i++) labelPool[i].style.display = 'none';
  // audio
  if (audio) { const mt = P.maxThrust(S.v) || 1; audio.g.gain.value = paused ? 0 : Math.min(.5, S.thrust / mt * .45) * (.3 + .7 * Math.max(p0, .15)); }
}
const onceSet = new Set(); function toastOnce(k, m) { if (onceSet.has(k)) return; onceSet.add(k); toast(m); setTimeout(() => onceSet.delete(k), 30000); }

// ---------- HUD ----------
let hudT = 0;
function updateHUD() {
  const v = S.v, B = P.BODIES[S.body], alt = P.altitude(S) - v.bottomDist, up = P.norm(S.r), sp = P.len(S.vel), vs = P.dot(S.vel, up), hs = Math.sqrt(Math.max(0, sp * sp - vs * vs));
  const E = el(S), n = P.nose(S), tilt = Math.acos(Math.max(-1, Math.min(1, P.dot(n, up)))) * 180 / Math.PI, m = P.mass(v);
  const vertical = hs < 2;
  $('tBody').textContent = B.name; $('tTime').textContent = fmtTime(S.t); $('tWarp').textContent = WARPS[warpIdx] + '×';
  const rows = [['ความสูง', fmtDist(alt)], ['ความเร็ว', sp.toFixed(1) + ' ม./ว'], ['ความเร็วแนวดิ่ง', (vs >= 0 ? '+' : '') + vs.toFixed(1) + ' ม./ว'], ['ความเร็วแนวนอน', hs.toFixed(1) + ' ม./ว'],
    ['Ap (จุดสูงสุด)', S.landed || vertical ? '—' : E.e >= 1 ? 'หลุดวงโคจร' : fmtDist(E.ap)], ['Pe (จุดต่ำสุด)', S.landed || vertical ? '—' : fmtDist(E.pe)],
    ['ถึง Ap อีก', !S.landed && E.tAp != null ? fmtTime(E.tAp) : '—'], ['มุมเอียงจากแนวดิ่ง', tilt.toFixed(0) + '°'],
    ['แรงดันอากาศ (q)', (S.q_dyn / 1000).toFixed(1) + ' kPa'], ['แรง G', (S.thrust / m / 9.81).toFixed(2) + ' g']];
  if (S.body === 'earth' && !S.landed && E.e < 1 && E.pe < 60000 && E.ap > 60000) { const r = E.ap + B.R, vAp = Math.sqrt(B.mu * (2 / r - 1 / E.a)); rows.push(['Δv ปรับวงกลมที่ Ap', (Math.sqrt(B.mu / r) - vAp).toFixed(0) + ' ม./ว']); }
  $('tele').innerHTML = rows.map(([a, b]) => `<div class="row"><span>${a}</span><b>${b}</b></div>`).join('');
  // resources
  const s = v.sections[v.sections.length - 1]; const mono = v.sections.reduce((a, x) => a + x.mono, 0), monoMax = v.sections.reduce((a, x) => a + x.monoMax, 0);
  const eng = s ? s.ids.map(i => P.PARTS[v.stack[i].t]).filter(e => e.engine && !e.ecUse) : [];
  let dv = 0; if (eng.length && s.fuel > 0) { const F = eng.reduce((a, e) => a + e.thrust, 0), md = eng.reduce((a, e) => a + e.thrust / (e.ispV * P.G0), 0); dv = F / (md * P.G0) * P.G0 * Math.log(m / (m - s.fuel)); }
  const g = B.mu / P.len(S.r) ** 2, twr = P.maxThrust(v, P.density(S.body, alt), B.atm ? B.atm.rho0 : 1) / (m * g);
  const bar = (name, x, max, col) => max > 0 ? `<div class="row"><span>${name}</span><b>${x.toFixed(0)} / ${max.toFixed(0)}</b></div><div class="bar"><i style="width:${Math.max(0, x / max * 100)}%;background:${col}"></i></div>` : '';
  $('res').innerHTML = `<h2>ขั้นที่ ${v.sections.length} · ${(m / 1000).toFixed(2)} ตัน</h2>` + (s ? bar('เชื้อเพลิง (กก.)', s.fuel, s.fuelMax, 'var(--amber)') : '') + (s && s.boosters ? bar('บูสเตอร์ (กก.)', s.boosters.fuel, s.boosters.fuelMax, '#ff7a45') : '')
    + bar('โมโนโพรเพลแลนต์ RCS', mono, monoMax, '#c7d6ff') + bar('ไฟฟ้า', v.ec, v.ecMax, 'var(--green)')
    + `<div class="row"><span>Δv ขั้นนี้</span><b style="color:var(--cyan)">${dv.toFixed(0)} ม./ว</b></div><div class="row"><span>TWR</span><b>${twr.toFixed(2)}</b></div>`
    + `<div class="row"><span>ขั้นถัดไป</span><b>${({ ignite: 'จุดเครื่อง', drop: 'ปลดบูสเตอร์', decouple: 'แยกท่อน' })[v.events[v.nextEvent]?.type] || '—'}</b></div>`;
  $('thrBar').style.height = `calc(${S.throttle * 100}% - 16px * ${S.throttle})`; $('thrL').textContent = Math.round(S.throttle * 100) + '%';
  $('bSas').classList.toggle('on', S.sas); $('bRcs').classList.toggle('on', S.rcs); $('bLegs').classList.toggle('on', S.legs); $('bChute').classList.toggle('on', S.chute === 'open');
  // alarms
  const al = [];
  if (s && S.throttle > 0 && s.fuelMax > 0 && s.fuel / s.fuelMax < .1 && s.fuel > 0) al.push('เชื้อเพลิงใกล้หมด');
  if (S.q_dyn > 35000) al.push('แรงดันอากาศสูง');
  if (S.heat > 1) al.push('ความร้อนสูงจากการเสียดสีอากาศ');
  if (v.ecMax > 0 && v.ec <= 0) al.push('ไฟฟ้าหมด ระบบควบคุมทิศทางใช้ไม่ได้');
  if (!S.landed && alt < 800 && vs < -(S.easy ? (S.legs ? 20 : 12) : (S.legs ? 12 : 6))) al.push('ความเร็วลงจอดสูงเกินไป!');
  if (S.chute === 'torn') al.push('ร่มชูชีพขาด');
  $('alarm').textContent = al.join(' · ');
}

// ---------- guidance ----------
let lastSasMode = '';
function updateGuide() {
  curGuide = guide(S); if (S.sasMode !== lastSasMode) { lastSasMode = S.sasMode; renderSasModes(); }
  if (S.sasMode === 'dir' && !ap) S.sasDir = curGuide.dir;
  const txt = ap ? `🤖 ${ap.msg || 'กำลังทำงาน…'}` : `👉 ${curGuide.text}`;
  $('guide').textContent = txt; $('guide').classList.toggle('alert', !ap && !!curGuide.alert); $('hud').style.setProperty('--gh', ($('guide').offsetHeight + 4) + 'px');
  if (!ap && curGuide.alert && guideKey !== curGuide.text) { if (WARPS[warpIdx] > 4) { warpIdx = 0; toast('หยุดเร่งเวลา: ถึงเวลาต้องทำอะไรบางอย่าง'); } }
  guideKey = curGuide.alert ? curGuide.text : '';
}

// ---------- events → toasts / dialogs ----------
function handleEvents() {
  while (lastEvents < S.events.length) { const e = S.events[lastEvents++]; toast(e.msg); }
  if (S.crashed && !S.crashShown) { S.crashShown = true; warpIdx = 0; setTimeout(() => showDialog('💥 ยานถูกทำลาย', `ความสูงสูงสุด ${fmtDist(S.maxAlt)} · ภารกิจสำเร็จ ${done.size}/${missions.length}<br><span style="color:var(--dim)">เคล็ดลับ: ${S.easy ? 'ลดความเร็วให้ต่ำกว่า 12 ม./วินาที (20 ถ้ากางขา) หรือกด «ลงจอดอัตโนมัติ»' : 'ลดความเร็วให้ต่ำกว่า 6 ม./วินาที ก่อนแตะพื้น หรือกางขาลงจอดเพื่อให้รับได้ถึง 12 ม./วินาที · หรือลองโหมดง่าย'}</span>`, [['ลองใหม่', () => startFlight(flightStack)], ['กลับโรงประกอบ', () => setMode('hangar')]]), 1400); }
  if (S.landed && S.body === 'earth' && S.maxAltEarth > 5000 && !S.homeShown) { S.homeShown = true; showDialog('🎉 กลับถึงโลกอย่างปลอดภัย', `ความสูงสูงสุด ${fmtDist(S.maxAlt)} · ภารกิจสำเร็จ ${done.size}/${missions.length}`, [['บินต่อ', hideDialog], ['กลับโรงประกอบ', () => setMode('hangar')]]); }
}

// =====================================================================
// MAIN LOOP
// =====================================================================
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  try { tick(now); } catch (e) { console.error(e); }
}
function tick(now) {
  const realDt = Math.min(.1, (now - last) / 1000); last = now;
  if (mode === 'flight' && S) {
    if (!paused) { simulate(realDt); apFrame(); }
    updateFlightVisuals(paused ? 0 : realDt);
    if ((hudT += realDt) > .1) { hudT = 0; updateHUD(); updateGuide(); handleEvents(); checkMissions(); }
    renderer.render(fScene, fCam);
  } else {
    if (hOrbit.auto) hOrbit.th += realDt * .15;
    const ty = hOrbit.ty || 5; hCam.position.set(Math.sin(hOrbit.th) * Math.cos(hOrbit.ph) * hOrbit.d, ty + Math.sin(hOrbit.ph) * hOrbit.d, Math.cos(hOrbit.th) * Math.cos(hOrbit.ph) * hOrbit.d); hCam.lookAt(0, ty, 0);
    if (hSel) hSel.update();
    renderer.render(hScene, hCam);
  }
}
addEventListener('resize', resize); resize();
TH = thumbs(); renderPalette(); fillPresetUI(); setDiff(diff); rebuildHangar();
$('loading').classList.add('hide'); setMode('menu');
window.__sh = { get S() { return S; }, startFlight, doStage, setMap, P, warp, get mode() { return mode; }, setMode, setDiff, startAP, get ap() { return ap; }, get warpIdx() { return warpIdx; } };
requestAnimationFrame(frame);
