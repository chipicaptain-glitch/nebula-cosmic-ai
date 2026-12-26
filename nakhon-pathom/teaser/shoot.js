// Teaser shots, filmed inside the running game with free cameras.
//   node shoot.js <shot> <from> <to> <out folder> [WxH] [step]        30 frames a second; step 6 = every 6th frame
// Needs playwright; NPM=<folder with three and three-mesh-bvh> serves the libraries from disk instead of the CDN.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const WEB = path.join(__dirname, '../web'), NPM = process.env.NPM, mt = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp', '.csv': 'text/csv' };
const [, , name, from, to, out, size = '1920x1080', step = '1'] = process.argv, [w, h] = size.split('x').map(Number);

/* Every shot runs in the page: it sets the scene and returns k => camera {p: eye, t: target, fov}. Places are [east, north, height] in metres round the stupa. */
const TURN = 9.5 * Math.PI / 180;
const SHOTS = {
  // the walk to the stupa at first light
  dawn: { blur: 1, js: `api.lit(6.75); put(...N(0, 150), Math.PI + 0, 'in'); warm(() => go(.62), 20); return k => { go(.62); const m = me(); return { p: rel(m, 0.12, -3.1 - k * .004, .32 + k * .002), t: rel(m, 0, 12, 7.2), fov: 58 }; };` },
  // up the stairs; the camera rises until the whole dome is in the frame
  climb: { blur: 1, js: `api.lit(7.4); put(...N(0, 108.5), 0, 'in'); warm(() => go(.78), 20); return k => { go(.78); const m = me(), u = ease(k / 144); return { p: rel(m, -.9 * u, -3.4 - 3.4 * u, .7 + .5 * u), t: rel(m, .2 * u, 14, 4.4 + 7.2 * u), fov: 56 + 11 * u }; };` },
  // tuk-tuk past the lens
  pass: { blur: k => k < 14 ? 5 : 16, js: `const d = await drive('tuktuk', 6, [-650, -150], null, 12, 15.2); warm(d, 120); const c = api.me.car, f = [Math.sin(c.yaw), Math.cos(c.yaw)], L = 11.5, q = [c.x + f[0] * L + f[1] * 1.3, c.z + f[1] * L - f[0] * 1.3]; return k => { d(k); const y = c.y; return { p: [q[0], -q[1], y + .55], t: [c.x + f[0] * .8, -(c.z + f[1] * .8), y + 1.0], fov: 50 }; };` },
  // beside the driver
  side: { blur: 4, js: `const d = await drive('tuktuk', 6, [-650, -150], null, 12, 10.5); warm(d, 150); const c = api.me.car; return k => { d(k); return { p: car(c, 3.1, 2.0 - k * .018, 1.25), t: car(c, 0, .35, 1.15), fov: 46 }; };` },
  // motorbike, low behind, the stupa ahead
  bike: { blur: 3, js: `const d = await drive('bike', 3, [-51, -352], [-22, -128], 13, 17.75); warm(d, 60); const c = api.me.car; return k => { d(k); return { p: car(c, .55, -2.7 - k * .01, .62), t: car(c, -.1, 12, 3.4), fov: 62 }; };` },
  // red pickup over the golden bridge, towards the lens
  bridge: { blur: 3, js: `const d = await drive('pickup', 3, [-50.6, -341], [-60, -430], 11, 16.6); warm(d, 1); const c = api.me.car; { const f = [Math.sin(c.yaw), Math.cos(c.yaw)]; c.x = -54.9; c.z = -382; c.vx = f[0] * 9.5; c.vz = f[1] * 9.5; c.y = api.world.floor(c.x, c.z, 8); api.me.x = c.x; api.me.z = c.z; api.me.y = c.y; } warm(d, 8); return k => { d(k); const u = k / 36; return { p: [-57.2, 407, 2.6 + u * .9], t: [-51.5, 360, 4.6], fov: 40 }; };` },
  // places
  rajini: { blur: 1, js: `const g = gate('ราชินี'); api.lit(7.8); put(...g.at(7.5), g.yaw); warm(() => go(.6), 15); return k => { go(.6); const m = me(); return { p: g.at(12.5 - k * .035, -1.6, 1.5), t: g.at(-20, 0, 4.2), fov: 50 }; };` },
  station: { blur: 1, js: `api.lit(9); put(-203, 498, 0); return k => ({ p: [-213 + k * .12, 488, 3], t: [-199, 516, 5.2], fov: 55 });` },
  palace: { blur: 1, js: `api.lit(9.5); put(-1546, -62, 2.4); return k => ({ p: [-1555 + k * .12, -54, 2.4], t: [-1524, -96, 8.5], fov: 52 });` },
  central: { blur: 1, js: `api.lit(17.2); put(-1255, -1477, 2.8); return k => { go(.6); return { p: [-1266 + k * .07, -1462, 1.9], t: [-1245, -1515, 8.5], fov: 55 }; };` },
  phrapathom: { blur: 1, js: `const g = gate('พระปฐมวิทยาลัย'); api.lit(8.4); put(...g.at(8.5), g.yaw); warm(() => go(.6), 15); return k => { go(.6); return { p: g.at(13 - k * .05, 1.8, 1.6), t: g.at(-20, 0, 4.4), fov: 52 }; };` },
  hospital: { blur: 1, js: `api.lit(10); put(1624, -34, Math.PI); return k => ({ p: [1620 + k * .1, -18.5, 5.4], t: [1632, -52, 8.6], fov: 62 });` },
  church: { blur: 1, js: `api.lit(16.2); put(-680, 92, 0); return k => ({ p: [-680 + k * .08, 94, 2.2], t: [-662, 138, 9.5], fov: 55 });` },
  vihara: { blur: 1, js: `api.lit(16.6); put(897, -120, 0); return k => ({ p: [896 - k * .1, -120, 3], t: [857, -93, 8.5], fov: 46 });` },
  // everybody you can be
  cast: { blur: 1, js: `api.lit(8.6); put(...N(9, 190), 0); const P = await people(N(0, 176)); return k => { P.tick(k); const b = ease(k / 66); return { p: N(.5 * (1 - b), 178.3 + 5.1 * b, 1.5), t: N(.5 * (1 - b), 150, 1.9 + 6.7 * b), fov: 40 + 11 * b }; };` },
  // the night the town opens
  night: { blur: 1, js: `api.lit(19.6); put(...N(-.7, 165), 0, 'in'); const c = api.call('tuktuk', 6); { const q = N(-4.2, 164.5); c.x = q[0]; c.z = -q[1]; c.yaw = api.me.yaw + .5; c.y = 0; } return k => { const u = k / 216; return { p: N(0, 173 - 2.5 * u, 1.05 + .2 * u), t: N(27, 60, 34 + 2 * u), fov: 56 }; };` },
};

const HELP = `
  const T = ${TURN}, V3 = api.THREE.Vector3; let sub = 1;
  window.ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  window.N = (e, n, hgt) => { const v = [e * Math.cos(T) + -n * Math.sin(T), -(-e * Math.sin(T) + -n * Math.cos(T))]; return hgt === undefined ? v : [...v, hgt]; };      // the temple's own axes -> map
  window.put = (e, n, yaw, face) => { const m = api.me; m.x = e; m.z = -n; m.y = 0; m.y = api.world.floor(e, -n, 2.5); m.yaw = face === 'in' ? Math.atan2(-e, n) : yaw; api.view.yaw = m.yaw; };
  window.me = () => ({ x: api.me.x, z: api.me.z, y: api.view.y ?? api.me.y, yaw: api.me.yaw });
  window.go = v => { api.inp.sx = 0; api.inp.sy = v; api.view.yaw = api.me.yaw; };
  window.rel = (m, side, front, up) => [m.x + Math.sin(m.yaw) * front - Math.cos(m.yaw) * side, -(m.z + Math.cos(m.yaw) * front + Math.sin(m.yaw) * side), m.y + up];
  window.car = (c, side, front, up) => rel({ x: c.x, z: c.z, y: c.y, yaw: c.yaw }, side, front, up);
  window.warm = (d, n) => { for (let i = 0; i < n; i++) { d(i); api.dry(1 / 30); } };
  window.gate = s => { const g = api.pl.gates.find(g => g[3].includes(s)), a = g[2] * Math.PI / 180, at = (d, o = 0, hgt) => { const v = [g[0] + Math.cos(a) * d - Math.sin(a) * o, g[1] + Math.sin(a) * d + Math.cos(a) * o]; return hgt === undefined ? v : [...v, hgt]; }; return { at, yaw: Math.atan2(-Math.cos(a), Math.sin(a)) }; };
  window.people = async mid => { const { Person } = await import('/js/people.js'), ids = ['m1', 'f1', 'm2', 'f2', 'm3', 'f3', 'm4', 'f4', 'm5', 'f5'], L = []; for (const [i, id] of ids.entries()) { const p = await Person.make(id), q = N((i - 4.5) * .92, 176 + (i % 2 ? .45 : 0)); p.root.position.set(q[0], 0, -q[1]); p.root.rotation.y = Math.PI + T; p.play('idle', 0); for (let k = 0; k < i * 9; k++) p.tick(1 / 30, 1); api.scene.add(p.root); L.push(p); } return { tick: k => { L.forEach((p, i) => { if (k === 2 + (i * 7) % 10 * 2) p.play(i % 3 === 1 ? 'wave' : 'cheer', .18); }); for (const p of L) p.tick(1 / 30, 1); } }; };
  window.drive = async (kind, col, A, B, top, hour) => { api.lit(hour); api.me.x = A[0]; api.me.z = A[1]; api.me.y = 0; if (!B) { const f = api.world.find(...A, 4, 600); A = [f.x, f.z]; api.me.x = f.x; api.me.z = f.z; B = [f.x + Math.sin(f.yaw) * 260, f.z + Math.cos(f.yaw) * 260]; }
    const P = api.world.route(...A, ...B), Q = []; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); for (let s = 0; s < d; s++) Q.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * s / d, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * s / d]); }
    const off = Math.min(1.9, (api.world.find(...A, 0, 600)?.s.r.w || 6) * .22), lane = i => { const a = Q[Math.max(0, Math.min(Q.length - 1, i))], b = Q[Math.min(Q.length - 1, i + 4)] || a, dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1; return [a[0] + dz / n * off, a[1] - dx / n * off, Math.atan2(dx, dz)]; };
    const s = lane(2), c = api.call(kind, col); api.enter(c); c.x = s[0]; c.z = s[1]; c.yaw = s[2]; api.view.yaw = c.yaw; api.me.x = c.x; api.me.z = c.z; let at = 2; c.v = c.v || 0;
    return () => { let bd = 1e9, bi = at; for (let i = at; i < Math.min(Q.length, at + 25); i++) { const d = Math.hypot(Q[i][0] - c.x, Q[i][1] - c.z); if (d < bd) { bd = d; bi = i; } } at = bi; const g = lane(at + Math.round(6 + c.v * .55)), want = Math.atan2(g[0] - c.x, g[1] - c.z); let e = want - c.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); api.inp.sx = Math.max(-1, Math.min(1, e * 2.6)); let near = 99; for (const o of api.cars.cars) { if (!o.car.show) continue; const dx = o.car.x - c.x, dz = o.car.z - c.z, f = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), l = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw); if (f > 0 && Math.abs(l) < 1.7) near = Math.min(near, f); } api.inp.tg = near > 9 + c.v && c.v < top ? 1 : 0; api.inp.tb = near < 6 + c.v * .6 ? .8 : 0; }; };
  const pad = Object.assign(document.createElement('canvas'), { width: ${w}, height: ${h} }), g = pad.getContext('2d');
  // one frame: the world moves on in small steps, and the open-shutter ones are averaged
  window.film = (cam, k, n, draw) => { const all = n > 1 ? n + 1 : 1; for (let j = 0; j < all; j++) { const c = cam(k + j / all); api.dry(1 / 30 / all); if (!draw || j >= n) continue; const C = api.cam; C.position.set(c.p[0], c.p[2], -c.p[1]); C.fov = c.fov; C.up.set(0, 1, 0); C.lookAt(c.t[0], c.t[2], -c.t[1]); C.updateProjectionMatrix(); C.updateMatrixWorld(); if (!api.me.car) api.me.p.root.visible = !window.hide; for (const o of api.things) o.visible = C.position.distanceTo(o.boundingSphere.center) - o.boundingSphere.radius < o.userData.far * 1.6; api.R.render(api.scene, C); g.globalAlpha = 1 / (j + 1); g.drawImage(api.R.domElement, 0, 0, ${w}, ${h}); } return draw ? pad.toDataURL('image/jpeg', .95) : ''; };`;

(async () => {
  const S = SHOTS[name], sv = http.createServer((q, r) => fs.readFile(WEB + decodeURIComponent(q.url.split('?')[0]), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': mt[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d); })).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => console.log('[err]', e.message));
  await p.addInitScript(`{ let s = ${[...name].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0}; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }`);
  if (NPM) await p.route('https://cdn.jsdelivr.net/npm/**', r => r.fulfill({ path: path.join(NPM, r.request().url().split('/npm/')[1].replace(/@[\d.]+/, '')), contentType: 'text/javascript' }));
  await p.goto(`http://localhost:${sv.address().port}/game.html?shot`); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  await p.evaluate(`document.getElementById('enter').click(); ${HELP}`); await p.waitForFunction('api.crowd.L.length > 18', null, { timeout: 30000 }).catch(() => 0);
  await p.evaluate(`(async () => { window.cam = await (async () => { ${S.js} })(); api.crowd.first = true; for (const o of api.crowd.L) { o.p.root.visible = false; o.wait = 0; } for (let i = 0; i < 20; i++) api.crowd.tick(.02, api.me.x, api.me.z, api.view.yaw, [], null); api.crowd.first = false; })()`);
  fs.mkdirSync(out, { recursive: true }); const t0 = Date.now(); let n = 0;
  for (let k = 0; k < +to; k++) { const draw = k >= +from && (k - from) % step === 0, u = await p.evaluate(([k, n, d]) => film(cam, k, n, d), [k, typeof S.blur === 'function' ? S.blur(k) : S.blur, draw]); if (draw) { fs.writeFileSync(`${out}/${name}-${String(k).padStart(4, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64')); n++; } }
  console.log(name, n, 'frames', Math.round((Date.now() - t0) / n), 'ms each'); await b.close(); sv.close();
})().catch(e => { console.log(name, 'STOP', e.message.slice(0, 400)); process.exit(1); });
