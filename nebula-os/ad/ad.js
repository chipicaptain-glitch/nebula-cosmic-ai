import * as THREE from 'three';
const W = 1080, H = 1920, $ = s => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), L = (a, b, k) => a + (b - a) * k, P = (t, a, b) => cl((t - a) / (b - a));
const io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, out = x => 1 - Math.pow(1 - x, 4), inn = x => x * x * x, sm = x => x * x * (3 - 2 * x);
const back = x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); // เด้งเลยเล็กน้อย
const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- เรนเดอร์ ---------- */
const gl = document.createElement('canvas'), R = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const o2 = $('#out').getContext('2d'), S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, W / H, .1, 400);

/* ---------- แสงสตูดิโอ ---------- */
const pm = new THREE.PMREMGenerator(R);
const studio = (amb, L) => { const s = new THREE.Scene(); s.background = new THREE.Color(...amb); L.forEach(([x, y, z, w, h, c, i]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }); return pm.fromScene(s, .012).texture; };
const ENV = {
  dark: studio([.010, .022, .028], [[-7, 5, 2, 1.6, 12, '#bfeaf0', 14], [8, -1, 3, 1.2, 12, '#ff8a55', 14], [0, 9, -4, 9, 1.4, '#dff6ff', 9], [3, 5, -8, 1.2, 7, '#8fe3e6', 7], [-4, -5, -7, 5, .8, '#ff9d6e', 6]]),
  day: studio([.34, .33, .32], [[-7, 4, 4, 5, 9, '#ffffff', 5], [8, 2, 1, 1.6, 12, '#fff1e0', 9], [0, 10, 1, 12, 4, '#ffffff', 4], [2, -9, 2, 10, 3, '#8a8078', .6], [0, 0, -10, 16, 14, '#777', .7]]),
  night: studio([.02, .03, .06], [[-7, 4, 3, 1.6, 12, '#a9c8ff', 6], [8, 3, 1, 1.2, 12, '#ffd9b8', 5], [0, 10, 0, 10, 2, '#cfe0ff', 3]])
};

/* ---------- ตัวเครื่อง (1 หน่วย = 100 พิกเซลจอ) ---------- */
const SW = 3.9, SH = 8.44, rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2, k = r * .47; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.bezierCurveTo(x + w - r + r - k, y, x + w, y + k, x + w, y + r); s.lineTo(x + w, y + h - r); s.bezierCurveTo(x + w, y + h - k, x + w - k, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.bezierCurveTo(x + k, y + h, x, y + h - k, x, y + h - r); s.lineTo(x, y + r); s.bezierCurveTo(x, y + k, x + k, y, x + r, y); return s; };
const flat = (w, h, r) => { const g = new THREE.ShapeGeometry(rr(w, h, r), 24), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; };
const D = .40, ti = new THREE.MeshPhysicalMaterial({ color: '#c9bcae', metalness: 1, roughness: .27, envMapIntensity: 1.15 }), tiD = new THREE.MeshPhysicalMaterial({ color: '#8d8176', metalness: 1, roughness: .42 });
const frameG = new THREE.ExtrudeGeometry(rr(4.13, 8.67, .665), { depth: D - .11, bevelEnabled: true, bevelThickness: .055, bevelSize: .052, bevelSegments: 5, curveSegments: 26 }); frameG.translate(0, 0, -(D - .11) / 2);
const blackM = new THREE.MeshPhysicalMaterial({ color: '#020303', roughness: .06, metalness: 0, clearcoat: 1, clearcoatRoughness: .03 }), frontG = flat(4.13, 8.67, .665), scrG = flat(SW, SH, .56), glassM = new THREE.MeshPhysicalMaterial({ color: '#000', roughness: .035, metalness: 0, ior: 1.5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: .8 });
const backM = new THREE.MeshPhysicalMaterial({ color: '#0e3f4a', roughness: .38, metalness: .25, clearcoat: .55, clearcoatRoughness: .28 });
const lensM = new THREE.MeshPhysicalMaterial({ color: '#04070a', roughness: .04, metalness: .1, clearcoat: 1 }), irisM = new THREE.MeshPhysicalMaterial({ color: '#1a3d63', roughness: .12, metalness: .9, envMapIntensity: 1.6 });
const domeM = new THREE.MeshPhysicalMaterial({ color: '#000', roughness: .02, ior: 1.7, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 420], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 1.5 });
const cyl = (r, h, m, seg = 64) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); c.rotation.x = Math.PI / 2; return c; };
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const btnG = (h) => { const g = new THREE.ExtrudeGeometry(rr(.13, h, .06), { depth: .05, bevelEnabled: true, bevelThickness: .015, bevelSize: .012, bevelSegments: 3 }); return g; };

function makePhone() {
  const g = new THREE.Group(), z = D / 2; g.add(new THREE.Mesh(frameG, ti));
  g.add(at(new THREE.Mesh(frontG, blackM), 0, 0, z + .002));
  const sm2 = new THREE.MeshBasicMaterial({ color: '#000', toneMapped: false, transparent: true }), scr = at(new THREE.Mesh(scrG, sm2), 0, 0, z + .006); g.add(scr);
  const glass = at(new THREE.Mesh(frontG, glassM.clone()), 0, 0, z + .012); glass.renderOrder = 3; g.add(glass);
  // รอยนิ้ว
  const dot = at(new THREE.Mesh(new THREE.CircleGeometry(.23, 40), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false })), 0, 0, z + .02), ring = at(new THREE.Mesh(new THREE.RingGeometry(.225, .25, 48), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false })), 0, 0, .002); dot.add(ring); dot.renderOrder = 4; ring.renderOrder = 5; g.add(dot);
  // ปุ่มข้าง + เส้นเสา
  const B = (x, y, h, s) => { const b = new THREE.Mesh(btnG(h), ti); b.rotation.y = s * Math.PI / 2; b.position.set(x, y, 0); g.add(b); }; B(2.105, 1.15, 1.15, 1); B(-2.105, 2.0, .62, -1); B(-2.105, 1.2, .62, -1);
  [[1, 3.2], [-1, 3.2], [1, -3.2], [-1, -3.2]].forEach(([s, y]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.012, .055, D - .1), tiD); m.position.set(s * 2.114, y, 0); g.add(m); });
  // ลำโพง/พอร์ตด้านล่าง
  const hole = new THREE.MeshBasicMaterial({ color: '#0a0a0a' }), dn = (m, x) => { m.rotation.x = Math.PI / 2; m.position.set(x, -4.3885, 0); g.add(m); };
  for (let i = 0; i < 5; i++) [-1, 1].forEach(s => dn(new THREE.Mesh(new THREE.CircleGeometry(.034, 20), hole), s * (.62 + i * .13))); dn(new THREE.Mesh(new THREE.ShapeGeometry(rr(.46, .12, .058)), hole), 0);
  // ฝาหลัง
  const bk = new THREE.Mesh(frontG, backM); bk.rotation.y = Math.PI; bk.position.z = -z - .002; g.add(bk);
  const isl = new THREE.Group(); isl.position.set(0, 2.55, -z); g.add(isl); isl.add(at(cyl(1.3, .12, ti, 96), 0, 0, -.05), at(cyl(1.23, .13, lensM, 96), 0, 0, -.055));
  const lens = (x, y, r) => { isl.add(at(cyl(r, .13, ti), x, y, -.12), at(cyl(r * .86, .134, lensM), x, y, -.122), at(cyl(r * .56, .137, tiD), x, y, -.122), at(cyl(r * .5, .139, irisM), x, y, -.122), at(cyl(r * .27, .142, lensM), x, y, -.122)); const dm = new THREE.Mesh(new THREE.SphereGeometry(r * 1.25, 48, 24, 0, Math.PI * 2, 0, .76), domeM); dm.rotation.x = -Math.PI / 2; dm.position.set(x, y, -.19 + r * 1.25 * Math.cos(.76)); isl.add(dm); };
  lens(-.52, .42, .42); lens(.52, .42, .42); lens(0, -.55, .42); isl.add(at(cyl(.09, .13, new THREE.MeshBasicMaterial({ color: '#b9ae98' })), .72, -.42, -.07), at(cyl(.05, .13, tiD), -.72, -.42, -.07));
  const lg = new THREE.Group(); lg.position.set(0, -.6, -z - .006); const lm = new THREE.MeshPhysicalMaterial({ color: '#e6d6c4', metalness: 1, roughness: .2 }); lg.add(cyl(.34, .008, lm)); const tr = new THREE.Mesh(new THREE.TorusGeometry(.6, .035, 12, 90), lm); tr.scale.set(1, .34, .15); tr.rotation.z = .4; lg.add(tr); g.add(lg);
  g.userData = { scr: sm2, scrMesh: scr, glass: glass.material, dot, ring }; return g;
}
function rrBox(w, h, r, d) { return new THREE.ExtrudeGeometry(rr(w, h, r), { depth: d, bevelEnabled: false }); }
const phones = [0, 1, 2, 3, 4].map(makePhone); phones.forEach(p => S.add(p)); const PH = phones[0];

// เงาฟุ้งหลังเครื่อง
const shC = document.createElement('canvas'); shC.width = 256; shC.height = 420; { const c = shC.getContext('2d'); c.filter = 'blur(26px)'; c.fillStyle = '#000'; c.beginPath(); c.roundRect(66, 66, 124, 288, 24); c.fill(); }
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.3 * 256 / 124, 8.8 * 420 / 288), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shC), transparent: true, depthWrite: false, toneMapped: false })); shadow.renderOrder = -2; S.add(shadow);

/* ---------- ภาพหน้าจอจริงทีละเฟรม ---------- */
const FR = await (await fetch('/frames.json')).json(), tex = new Map(), TC = {};
for (const k in FR) TC[k] = await (await fetch(`/ui/${k}/touch.json`)).json();
const getTex = async (clip, t) => { const f = cl(Math.round(t * 60), 0, FR[clip] - 1), key = clip + f; if (tex.has(key)) return tex.get(key); const b = await createImageBitmap(await (await fetch(`/ui/${clip}/${String(f).padStart(4, '0')}.jpg`)).blob(), { imageOrientation: 'flipY' }), x = new THREE.Texture(b); x.flipY = false; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; x.needsUpdate = true; tex.set(key, x); if (tex.size > 14) { const [k0, v] = tex.entries().next().value; v.dispose(); v.image.close(); tex.delete(k0); } return x; };
const screen = async (p, clip, t, dim = 1) => { const u = p.userData, x = await getTex(clip, t); if (u.scr.map !== x) { const had = !!u.scr.map; u.scr.map = x; if (!had) u.scr.needsUpdate = true; } u.scr.color.setScalar(dim); let q = TC[clip][cl(Math.round(t * 60), 0, FR[clip] - 1)]; if (q && q.length === 2 && (q[0] === null || Array.isArray(q[0]))) q = q[0]; if (q) { u.dot.position.x = (q[0] - 195) / 100; u.dot.position.y = (422 - q[1]) / 100; u.dot.material.opacity = .3; u.ring.material.opacity = .85; } else u.dot.material.opacity = u.ring.material.opacity = 0; };

/* ---------- ไอคอน 14 แอปเป็นวงแหวน ---------- */
const ids = ['phone', 'messages', 'nebula', 'camera', 'photos', 'music', 'clock', 'calendar', 'weather', 'sky', 'notes', 'calculator', 'settings', 'terminal'], ring = new THREE.Group(); S.add(ring);
const tileG = new THREE.ExtrudeGeometry(rr(.98, .98, .29), { depth: .1, bevelEnabled: true, bevelThickness: .03, bevelSize: .025, bevelSegments: 3, curveSegments: 14 }); tileG.translate(0, 0, -.05); const faceG = flat(.99, .99, .29);
const sideC = { phone: '#0d6b6b', messages: '#e8573c', nebula: '#0b323a', camera: '#d9d4c8', photos: '#d9603f', music: '#6d123b', clock: '#14201f', calendar: '#efece6', weather: '#2f8fd0', sky: '#0e1c3a', notes: '#e2b01c', calculator: '#23292b', settings: '#7f8b89', terminal: '#0c1412' };
for (const id of ids) { const svg = N.iconSvg(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" '), im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 384; c.getContext('2d').drawImage(im, 0, 0, 384, 384); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; const g = new THREE.Group(); g.add(new THREE.Mesh(tileG, new THREE.MeshPhysicalMaterial({ color: sideC[id] || '#333', roughness: .3, clearcoat: .6 })), at(new THREE.Mesh(faceG, new THREE.MeshBasicMaterial({ map: x, toneMapped: false })), 0, 0, .084)); ring.add(g); }

/* ---------- ท้องฟ้าจริง: สูตรฉายเดียวกับแอป จึงต่อเนื่องกับภาพในจอ ---------- */
const D2 = Math.PI / 180, vec = (a, d) => [Math.cos(d * D2) * Math.cos(a * D2), Math.cos(d * D2) * Math.sin(a * D2), Math.sin(d * D2)];
const ROT = Astronomy.Rotation_EQJ_HOR(Astronomy.MakeTime(new Date('2026-12-25T22:00:32+07:00')), new Astronomy.Observer(13.7563, 100.5018, 5)).rot;
const hor = v => [0, 1, 2].map(j => ROT[0][j] * v[0] + ROT[1][j] * v[1] + ROT[2][j] * v[2]);
const SC = SW * 100 / (4 * Math.tan(74 * D2 / 4)); let A0 = 180, B0 = 43;
const prj = p => { const A = A0 * D2, B = B0 * D2, cA = Math.cos(A), sA = Math.sin(A), e = -p[1], f = p[0] * cA + e * sA, r = e * cA - p[0] * sA, F = f * Math.cos(B) + p[2] * Math.sin(B), U = p[2] * Math.cos(B) - f * Math.sin(B); if (F < -.35) return null; const k = 2 * SC / (1 + F); return [r * k / 100, .3376 + U * k / 100]; }; // (.5-.46)*8.44
const bv = c => c < 0 ? '#b9d0ff' : c < .3 ? '#dfe9ff' : c < .6 ? '#fffaf0' : c < 1 ? '#ffeccb' : c < 1.4 ? '#ffd3a1' : '#ffb488';
const sky = new THREE.Group(); S.add(sky); const ST = STARS.stars.map((s, i) => ({ h: hor(vec(s[0], s[1])), m: s[2], c: new THREE.Color(bv(s[3])), z: (rnd(i) - .35) })), nS = ST.length;
const sg = new THREE.BufferGeometry(), sp = new Float32Array(nS * 3), sc = new Float32Array(nS * 4), ss = new Float32Array(nS); ST.forEach((s, i) => { sc.set([s.c.r, s.c.g, s.c.b, 0], i * 4); }); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('col', new THREE.BufferAttribute(sc, 4)); sg.setAttribute('sz', new THREE.BufferAttribute(ss, 1));
const starM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { u: { value: 1 } }, vertexShader: 'attribute vec4 col;attribute float sz;varying vec4 c;uniform float u;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float s=sz*u*projectionMatrix[1][1]*960./-p.z;c=col;c.a*=min(1.,s/2.2);gl_PointSize=clamp(s,2.2,40.)*6.;}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float k=smoothstep(.36,.12,d)+pow(max(0.,1.-d),3.)*.42;if(k<.004)discard;gl_FragColor=vec4(mix(c.rgb,vec3(1.),smoothstep(.25,0.,d)*.7),c.a*k);\n#include <colorspace_fragment>\n}' });
const stars = new THREE.Points(sg, starM); stars.frustumCulled = false; stars.renderOrder = 6; sky.add(stars);
// เส้นกลุ่มดาวเป็นริบบิ้น
const SEG = []; STARS.lines.forEach(([id, Ls]) => Ls.forEach(l => { for (let i = 1; i < l.length; i++) { const a = vec(...l[i - 1]), b = vec(...l[i]), n = 4; for (let k = 0; k < n; k++) { const q = t => a.map((x, j) => x + (b[j] - x) * t); SEG.push([hor(q(k / n)), hor(q((k + 1) / n)), id]); } } }));
const lg = new THREE.BufferGeometry(), lp = new Float32Array(SEG.length * 18), lc = new Float32Array(SEG.length * 24); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('col', new THREE.BufferAttribute(lc, 4));
const lineM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 col;varying vec4 c;void main(){c=col;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec4 c;void main(){gl_FragColor=c;\n#include <colorspace_fragment>\n}' });
const lines = new THREE.Mesh(lg, lineM); lines.frustumCulled = false; lines.renderOrder = 5; sky.add(lines);
// ทางช้างเผือก (จุดเดียวกับในแอป)
const mwC = document.createElement('canvas'); mwC.width = mwC.height = 128; { const c = mwC.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#a9bfe6ff'); g.addColorStop(1, '#a9bfe600'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
const mwT = new THREE.CanvasTexture(mwC); mwT.colorSpace = THREE.SRGBColorSpace; const MW = Array.from({ length: 90 }, (_, i) => { const l = i * 4 * D2, q = N.rng(i + 5), b = (q() - .5) * .12, x = Math.cos(b) * Math.cos(l), y = Math.cos(b) * Math.sin(l), z = Math.sin(b), v = [-.054876 * x + .494109 * y - .867666 * z, -.873437 * x - .44483 * y - .198076 * z, -.483835 * x + .746982 * y + .455984 * z], w = .45 + .55 * Math.pow((1 + Math.cos(l)) / 2, 2), sz = .7 + q() * .6, m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: mwT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.scale.setScalar(SC * .6 * sz / 100); m.renderOrder = 4; sky.add(m); return { h: hor(v), w, m }; });
const cB = new THREE.Color('#8fb8ee'), cO = new THREE.Color('#ff9d6e');
function drawSky({ az, alt, reach, inside, lin, orion, depth, lw = .012 }) { // reach = ระยะที่ดาวล้นออกจากขอบจอ, inside = ความชัดในพื้นที่จอ
  A0 = az; B0 = alt; const edge = (x, y) => Math.max(Math.abs(x) - SW / 2, Math.abs(y) - SH / 2), vis = (x, y) => { const e = edge(x, y); return e < .02 ? inside : cl((reach - e) / 1.6) * (e < .16 ? inside : 1); };
  ST.forEach((s, i) => { const p = prj(s.h); if (!p) { sc[i * 4 + 3] = 0; return; } const z = D / 2 + .03 + s.z * depth, k = 1; sp[i * 3] = p[0] * k; sp[i * 3 + 1] = p[1] * k; sp[i * 3 + 2] = z; ss[i] = cl((5.7 - s.m) * .47, .5, 3.7) / 100 * 1.25; sc[i * 4 + 3] = vis(p[0], p[1]) * cl(1.15 - s.m * .13, .35, 1) * (s.h[2] < -.02 ? .55 : 1); });
  SEG.forEach(([a, b, id], i) => { const p = prj(a), q = prj(b), o = i * 18; let al = 0, c = cB; if (p && q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 5) { const dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1, or = id === 'Ori', w = lw * (or ? 1 + orion * .9 : 1), nx = -dy / n * w, ny = dx / n * w, z = D / 2 + .028; lp.set([p[0] - nx, p[1] - ny, z, q[0] - nx, q[1] - ny, z, q[0] + nx, q[1] + ny, z, p[0] - nx, p[1] - ny, z, q[0] + nx, q[1] + ny, z, p[0] + nx, p[1] + ny, z], o); al = vis((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) * lin * (or ? L(.42, .95, orion) : .34); if (or) c = cB.clone().lerp(cO, orion); } else lp.fill(0, o, o + 18); for (let k = 0; k < 6; k++) lc.set([c.r, c.g, c.b, al], i * 24 + k * 4); });
  MW.forEach(o => { const p = prj(o.h); if (!(o.m.visible = !!p)) return; o.m.position.set(p[0], p[1], D / 2 + .02); o.m.material.opacity = vis(p[0], p[1]) * .13 * o.w; });
  sg.attributes.position.needsUpdate = sg.attributes.col.needsUpdate = sg.attributes.sz.needsUpdate = lg.attributes.position.needsUpdate = lg.attributes.col.needsUpdate = true;
}
const skyAt = t => { const q = TC.sky[cl(Math.round(t * 60), 0, FR.sky - 1)][1] || [180, 43]; return q; };

/* ---------- ตัวหนังสือ ---------- */
const mk = (par, cls, txt, css) => { const d = document.createElement('div'); d.className = cls; const s = document.createElement('span'); s.textContent = txt; d.append(s); Object.assign(d.style, css); $(par).append(d); d.style.display = 'none'; return d; };
const TX = []; // [el, in, out, mode]
const line = (a, b, txt, y, size, css = {}, o = {}) => TX.push({ el: mk(o.back ? '#back' : '#front', o.cls || 'ln', txt, { top: y + 'px', fontSize: size + 'px', ...css }), a, b, ...o });
const texts = t => TX.forEach(({ el, a, b, st = 0, hard, up = 70 }) => { const on = t >= a && t < b; el.style.display = on ? '' : 'none'; if (!on) return; const k = out(P(t, a + st, a + st + .55)), q = hard ? 0 : inn(P(t, b - .28, b)); el.firstChild.style.transform = `translateY(${(1 - k) * up - q * 46}px)`; el.style.opacity = Math.min(cl(k * 1.35), 1 - q); });
line(.5, 3.9, 'มือถือเครื่องเดิม', 112, 128, { color: '#ffe9d2' });
line(4.15, 5.95, 'ท้องฟ้าใหม่ทั้งใบ', 118, 126, { color: '#ffe9d2' });
line(6.1, 7.98, 'ปัดเดียว ถึงทุกอย่าง', 118, 112, { color: '#ffe9d2' });
const M = [['weather', 8, '07:10', 'เช้า เช็กฟ้า', '#66b7e6', '#06263c', '#fff'], ['music', 9, '12:30', 'เที่ยง เปิดเพลง', '#ff9d6e', '#3a1208', '#0f4450'], ['calendar', 10, '14:00', 'บ่าย ดูนัด', '#b0321a', '#fff', '#ffe2cf'], ['photos', 11, '17:45', 'เย็น เก็บภาพ', '#f3c98b', '#3b1a10', '#7a2f4a']];
M.forEach(([, a, tm, tx, , ink, dg]) => { line(a, a + 1, tx, 112, 84, { color: ink }, { hard: 1, up: 40 }); line(a, a + 1, tm, 268, 452, { color: dg }, { back: 1, cls: 'dg', hard: 1, up: 120 }); });
line(12.1, 13.95, '14 แอป ครบตั้งแต่เปิด', 118, 104, { color: '#ffe9d2' });
line(14.1, 15.2, 'พิมพ์สั่ง', 1400, 150, { color: '#3a1208' });
line(15.2, 16.12, 'เครื่องทำให้เลย', 1420, 132, { color: '#3a1208' });
line(16.6, 17.95, 'เห็นเวลาทุกหน้า', 140, 128, { color: '#3a1208' });
line(18.1, 20.0, 'หรี่จอลง', 118, 138, { color: '#ffe9d2' });
line(20.1, 22.3, 'แล้วเงยหน้ามองฟ้า', 118, 116, { color: '#e8f0ff' });
line(23.1, 25.9, 'ดาวจริง 2,309 ดวง', 1370, 118, { color: '#fff' });
line(23.35, 25.9, 'ตรงตำแหน่งจริง ตามเวลานี้', 1540, 74, { color: '#ffb488', fontWeight: 600 });
line(26.15, 27.95, 'เลือกท้องฟ้าของคุณ', 118, 112, { color: '#fff' });
line(28.55, 99, 'Nebula OS', 640, 178, { color: '#fff', letterSpacing: '-3px' }, { up: 90 });
line(28.85, 99, 'เปิดในเบราว์เซอร์ ใช้ได้เลย', 902, 72, { color: '#ffe2cf', fontWeight: 600 });
line(29.3, 99, 'ภาพหน้าจอทั้งหมดบันทึกจากระบบจริง', 1020, 36, { color: '#ffe2cfcc', fontWeight: 500 }, { up: 20 });
const oriL = mk('#front', 'ln', 'กลุ่มดาวนายพราน', { width: 'auto', fontSize: '50px', fontWeight: 600, color: '#ffb488' });
// โลโก้ปิดท้าย
const logo = document.createElement('div'); logo.innerHTML = N.iconSvg('nebula').replace(/<rect[^>]*>/, ''); logo.style.cssText = 'position:absolute;left:330px;top:230px;width:420px;height:420px;display:none'; logo.firstChild.style.cssText = 'width:420px;height:420px;overflow:visible'; $('#front').append(logo);

/* ---------- ฉาก ---------- */
const pose = (p, x, y, z, rx, ry, rz, s = 1) => { p.visible = true; p.position.set(x, y, z); p.rotation.set(rx, ry, rz, 'YXZ'); p.scale.setScalar(s); };
const look = (px, py, pz, lx, ly, lz, fov = 28, roll = 0) => { cam.position.set(px, py, pz); cam.fov = fov; cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(lx, ly, lz); cam.updateProjectionMatrix(); };
const bg = c => $('#bg').style.background = c;
const env = (k, i = 1, ry = 0, rx = 0) => { S.environment = ENV[k]; S.environmentIntensity = i; S.environmentRotation.set(rx, ry, 0); };
const shade = (o, x = -.5, y = -.8, z = -2.6, s = 1) => { shadow.visible = o > 0; shadow.material.opacity = o; shadow.position.set(PH.position.x + x, PH.position.y + y, z); shadow.rotation.z = PH.rotation.z; shadow.scale.setScalar(s); };
const glassK = k => phones.forEach(p => p.userData.glass.opacity = Math.min(1, k * 1.8));
let dof = null; // {f:จุดโฟกัส, a:รูรับแสง}
async function scene(t) {
  phones.forEach(p => p.visible = false); ring.visible = sky.visible = shadow.visible = false; $('#fade').style.background = 'none'; dof = null; glassK(.8); logo.style.display = oriL.style.display = 'none'; $('#front').style.background = 'none'; phones.forEach(p => { p.userData.scr.opacity = 1; });
  if (t < 2) { // หลังเครื่อง: แสงกวาดผ่านเลนส์
    const k = t / 2; bg('radial-gradient(110% 70% at 50% 58%,#15505c,#06191e 72%)'); await screen(PH, 'wake', 0, .8); pose(PH, 0, 0, 0, 0, Math.PI, 0); env('dark', L(.35, 1.7, sm(P(t, 0, .8))), L(-1.9, 1.3, sm(k)), .25);
    look(L(3.0, 1.7, k), L(4.4, 3.5, k), L(6.6, 8.4, k), L(.2, .05, k), L(3.25, 2.95, k), .2, 34, L(.3, .12, k)); dof = { f: V(0, 2.5, .32), a: .10 };
  } else if (t < 4) { // ขอบเครื่อง + จอพัก
    const k = (t - 2) / 2; bg('radial-gradient(120% 80% at 50% 60%,#0b323b,#030d10 72%)'); await screen(PH, 'wake', t, .95); pose(PH, 0, 0, 0, 0, L(-.92, -.5, sm(k)), 0); env('dark', 1.7, L(1.7, -.6, sm(k)), .1); glassK(.055);
    look(L(-.6, -.25, k), L(-1.4, -.3, k), L(9.5, 11.2, k), L(.1, 0, k), L(1.5, .6, k), 0, 34, L(-.2, -.08, k)); dof = { f: V(0, 1.2, .2), a: .10 };
  } else if (t < 8) { // จอติด → ปลดล็อก
    const k = P(t, 4, 6), w = out(P(t, 4, 4.7)), s = P(t, 6, 8), push = sm(P(t, 6, 6.4)) - sm(P(t, 6.4, 7.2)); bg(`radial-gradient(${L(20, 130, w)}% ${L(14, 95, w)}% at 50% 56%,#c25632,#a9482a ${L(30, 60, w)}%,#8b3519)`); await screen(PH, 'wake', t); env('day', 1, L(-.5, .5, (t - 4) / 4));
    pose(PH, 0, L(-1.6, -.74, w), 0, L(.24, .03, w) - push * .16, L(-.75, .36, w) - .56 * sm(P(t, 4.1, 6.1)) + .5 * sm(P(t, 6.15, 8.2)), L(.06, -.015, w)); look(0, 0, L(19, 24, w) - k * .75 - s * .75, 0, 0, 0, 28); shade(.42 * w); glassK(.16);
    const fl = 1 - P(t, 4, 4.22); if (fl > 0) $('#fade').style.background = `rgba(255,214,176,${fl * .75})`;
  } else if (t < 12) { // หนึ่งวัน: ตัดตามจังหวะ
    const i = Math.floor(t - 8), u = t - 8 - i, [clip, , , , c] = M[i], e = out(P(u, 0, .7)); bg(c); await screen(PH, clip, u + .04); env('day', 1, [.5, -.6, .9, -.2][i] + u * .5); glassK(.15);
    const Q = [[.10, .52, -.10], [.16, -.5, .09], [-.10, .42, .13], [.12, -.44, -.12]][i], q = 1 - e * .62 - u * .1; pose(PH, 0, L(-6.2, -2.55, e), 0, Q[0] * q + .02, Q[1] * q, Q[2] * q); look(0, 0, 21.4 - u * .9, 0, 0, 0, 28); shade(.34, .5 * Math.sign(Q[1]), -.7);
  } else if (t < 14) { // วงแหวน 14 แอป
    const u = t - 12, k = out(P(u, 0, 1)); bg('radial-gradient(90% 62% at 50% 56%,#14606c,#07282e 75%)'); await screen(PH, 'home', u); env('day', .85, u * .5); glassK(.15);
    pose(PH, 0, -.75, 0, .05, L(-Math.PI * 2 - .3, -.16 + u * .12, out(P(u, 0, .95))), L(-.1, -.02, k)); look(0, L(3, 1.2, k), L(31, 27, k) - u * .5, 0, -.1, 0, 28); ring.visible = true; ring.position.set(0, -.75, 0); ring.rotation.set(.42, 0, -.3, 'ZXY');
    ring.children.forEach((g, i) => { const b = back(P(u, .02 + i * .028, .62 + i * .028)), a = i / 14 * Math.PI * 2 + u * .95 - 1.2 - (1 - b) * 2, r = 3.2 * b; g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r * 1.12); g.rotation.set(-.42, 0, .3 + Math.sin(u * 2 + i) * .08); g.scale.setScalar(Math.max(.001, b) * .98); });
  } else if (t < 18) { // ผู้ช่วย → ฮาโล
    const u = t - 14, m = io(P(u, 1.95, 2.85)); bg(`linear-gradient(#ffb08a,#ff9264)`); await screen(PH, 'ask', u + .02); env('day', 1, L(-.4, .6, u / 4)); glassK(.13);
    pose(PH, 0, L(L(7, 3.0, out(P(u, 0, .7))), -4.55, m), 0, L(-.2, .16, m), L(.34 - u * .06, -.3 + (u - 2) * .06, m), L(.05, -.05, m)); look(0, 0, L(17.6 - u * .5, 14.6 - u * .75, m), 0, 0, 0, 28); shade(.34, .5, -.6);
  } else if (t < 20) { // หรี่จอ หรี่ทั้งฉาก
    const u = t - 18, d = P(u, .85, 1.75), dk = io(d), e = out(P(u, 0, .7)), c = new THREE.Color('#a9482a').lerp(new THREE.Color('#040a16'), dk); bg('#' + c.getHexString()); await screen(PH, 'dim', u + .02); env('day', L(1, .10, dk), .4 + u * .2); glassK(L(.13, .05, dk));
    pose(PH, 0, L(-5, -1.05, e), 0, .04, L(-.45, -.16, e) + u * .06, L(-.08, .02, e)); look(0, 0, 22.6 - u * .9, 0, 0, 0, 28); shade(.4 * (1 - dk), -.5, -.8);
  } else if (t < 26) { // ดาวล้นออกนอกจอ แล้วพุ่งเข้าไป
    const u = t - 20, st = u + .02, [az, alt] = skyAt(st), sp = P(u, .9, 3.1), dv = io(P(u, 2.1, 4.2)), fadeP = 1 - sm(P(u, 2.5, 3.1)); bg(`linear-gradient(#030712,#0a1a34 ${L(70, 58, sp)}%,#1d3b5a)`); await screen(PH, 'sky', st); env('night', L(.12, .9, sm(P(u, .1, 1.2))), .6 - u * .1); glassK(.16 * fadeP);
    const tilt = 1 - sm(P(u, .3, 2.2)); pose(PH, 0, -.7 * (1 - dv), 0, .04 * tilt, -.12 * tilt, .02 * tilt); PH.userData.scr.opacity = 1; sky.visible = true; sky.position.copy(PH.position); sky.rotation.copy(PH.rotation);
    drawSky({ az, alt, reach: inn(sp) * 14 + sp * 3 - .2, inside: 1 - fadeP, lin: 1, orion: sm(P(u, 2.9, 3.7)), depth: 2.4 * dv, lw: L(.0085, .0055, dv) });
    const ox = OR[0], oy = OR[1]; look(L(0, ox, dv) + Math.sin(u * .5) * .12 * dv, L(0, oy - .62, dv), L(24.4, 9.0 - (u - 4) * .85, dv), L(0, ox, dv), L(0, oy - .62, dv), 0, 28, L(0, -.05, dv) + .07 * dv * (u - 4));
    const sh = sm(P(u, 2.9, 3.4)); if (sh > 0) $('#front').style.background = `linear-gradient(#0c1f3d00 62%,rgba(16,40,72,${.86 * sh}) 73%,rgba(20,48,80,${.92 * sh}) 90%,rgba(24,56,90,${.7 * sh}))`;
    const oa = sm(P(u, 3.3, 3.8)) * (1 - P(u, 5.7, 5.95)); if (oa > 0) { sky.updateMatrixWorld(); cam.updateMatrixWorld(); const q = V(OR[0] + ORL[0], OR[1] + ORL[1], D / 2).applyMatrix4(sky.matrixWorld).project(cam); oriL.style.display = ''; oriL.style.opacity = oa; oriL.style.left = (q.x * .5 + .5) * W + 'px'; oriL.style.top = (.5 - q.y * .5) * H - 36 + 'px'; oriL.style.transform = 'translateX(-50%)'; }
    if (fadeP < 1) { PH.visible = fadeP > .01; hidePhone(1 - fadeP); }
  } else if (t < 28) { // ห้าท้องฟ้า
    const u = t - 26, K = ['p_dawn', 'p_eagle', 'p_orion', 'p_helix', 'p_carina'], C = ['#c96f4a', '#1d5670', '#8c2f52', '#0d5560', '#a9482a']; let q = -.75 * (1 - out(P(u, 0, .35))); for (let i = 1; i < 5; i++) q += io(P(u, i * .375 - .14, i * .375 + .16));
    const lo = Math.floor(cl(q, 0, 4)), c = new THREE.Color(C[lo]).lerp(new THREE.Color(C[Math.min(4, lo + 1)]), cl(q) === q || q > 0 ? cl(q - lo) : 0); bg(`radial-gradient(95% 65% at 50% 56%,#fff2,#0000 70%),#${c.getHexString()}`); env('day', 1, q * .35 - .5); glassK(.15);
    for (let i = 0; i < 5; i++) { const p = phones[i], d = i - q; if (Math.abs(d) > 1.6) continue; await screen(p, K[i], Math.min(.55, u * .28)); pose(p, d * 5.5, -.85 - Math.abs(d) * .25, -Math.abs(d) * 1.6, .02, cl(d, -1, 1) * -.55 + .06, 0); } look(0, 0, 23.6 - u * .3, 0, 0, 0, 28);
  } else { // ปิดท้าย
    const u = t - 28, w = out(P(u, 0, .7)); bg(`radial-gradient(${L(30, 130, w)}% ${L(20, 90, w)}% at 50% 30%,#c25632,#a9482a 55%,#86321a)`); await screen(PH, 'p_carina', Math.min(.55, u * .12)); env('day', 1, u * .16 - .3); glassK(.15);
    pose(PH, 0, L(-1.2, -6.6, w) + u * .11, 0, L(.02, -.34, w) + u * .02, L(-.02, .26, w) - u * .12, 0); look(0, 0, 21, 0, 0, 0, 28); shade(.42, -.3, -.7);
    const a = back(P(u, .15, .8)); logo.style.display = ''; logo.style.opacity = cl(P(u, .15, .4)); logo.style.transform = `scale(${L(.4, 1, a)}) rotate(${L(-28, 0, a) + Math.sin(u) * 1.5}deg)`;
    const fl = 1 - P(u, 0, .2); $('#fade').style.background = fl > 0 ? `rgba(255,220,190,${fl * .7})` : t > 31.45 ? `rgba(3,8,10,${sm(P(t, 31.45, 32))})` : 'none';
  }
}
// ทำให้ตัวเครื่องจางหายตอนพุ่งเข้าจอ
const mats = new Set(); PH.traverse(o => o.material && mats.add(o.material)); let ghost = null;
function hidePhone(k) { ghost = k; }
// จุดกลางของนายพราน ณ มุมกล้องสุดท้ายในแอป
const OR = (() => { const [a, b] = skyAt(5); A0 = a; B0 = b; const q = ['Betelgeuse', 'Rigel', 'Bellatrix', 'Saiph'].map(n => STARS.stars.find(s => s[4] === n)).filter(Boolean).map(s => prj(hor(vec(s[0], s[1])))); return [0, 1].map(i => q.reduce((x, y) => x + y[i], 0) / q.length); })();
const ORL = [0, 1.0];
window.info = { stars: nS, OR, lines: SEG.length };

const RT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 0 }), AC = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false }), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), VSQ = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const addM = new THREE.ShaderMaterial({ uniforms: { x: { value: null }, k: { value: 1 } }, vertexShader: VSQ, fragmentShader: 'varying vec2 v;uniform sampler2D x;uniform float k;void main(){gl_FragColor=min(texture2D(x,v),vec4(24.))*k;}', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false, toneMapped: false });
const outM = new THREE.ShaderMaterial({ uniforms: { x: { value: null } }, vertexShader: VSQ, fragmentShader: 'varying vec2 v;uniform sampler2D x;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){gl_FragColor=texture2D(x,v);gl_FragColor.a=min(1.,gl_FragColor.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)/255.*gl_FragColor.a;}', blending: THREE.NoBlending, depthTest: false, depthWrite: false }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), addM); quad.frustumCulled = false; qs.add(quad);
async function draw(t) {
  ghost = null; await scene(t); texts(t);
  const n = dof ? 16 : 1; o2.globalCompositeOperation = 'source-over'; o2.globalAlpha = 1; o2.clearRect(0, 0, W, H);
  if (ghost !== null) { // เรนเดอร์สองชั้น: เครื่องจาง + ดาวเต็ม
    const v = PH.visible; sky.visible = false; if (v) { R.render(S, cam); o2.globalAlpha = 1 - ghost; o2.drawImage(gl, 0, 0); } PH.visible = false; shadow.visible = false; sky.visible = true; R.render(S, cam); o2.globalAlpha = 1; o2.globalCompositeOperation = 'lighter'; o2.drawImage(gl, 0, 0); return;
  }
  if (!dof) { R.render(S, cam); o2.drawImage(gl, 0, 0); return; }
  const p0 = cam.position.clone(), q0 = cam.quaternion.clone(), f = dof.f, r = V(1, 0, 0).applyQuaternion(q0), u = V(0, 1, 0).applyQuaternion(q0), dist = f.clone().sub(p0).dot(V(0, 0, -1).applyQuaternion(q0)), pj = cam.projectionMatrix.clone();
  R.setRenderTarget(AC); R.clear();
  for (let i = 0; i < n; i++) { const a = i * 2.39996, m = dof.a * Math.sqrt((i + .5) / n), dx = Math.cos(a) * m, dy = Math.sin(a) * m; cam.position.copy(p0).addScaledVector(r, dx).addScaledVector(u, dy); cam.projectionMatrix.copy(pj); cam.projectionMatrix.elements[8] += -dx / dist * pj.elements[0] + (rnd(i) - .5) * 2.4 / W; cam.projectionMatrix.elements[9] += -dy / dist * pj.elements[5] + (rnd(i + 50) - .5) * 2.4 / H; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); R.setRenderTarget(RT); R.clear(); R.render(S, cam); addM.uniforms.x.value = RT.texture; addM.uniforms.k.value = 1 / n; R.setRenderTarget(AC); R.autoClear = false; quad.material = addM; R.render(qs, qc); R.autoClear = true; }
  R.setRenderTarget(null); outM.uniforms.x.value = AC.texture; quad.material = outM; R.render(qs, qc); o2.drawImage(gl, 0, 0); cam.position.copy(p0);
}
window.draw = draw; await document.fonts.load('700 100px Anuphan', 'ก'); await document.fonts.load('600 100px Anuphan', 'ก'); await document.fonts.load('500 40px Anuphan', 'ก'); await document.fonts.load('100px NC', '0'); await document.fonts.ready; window.READY = true;
