// The race itself: menu, start, camera, controls, screen, finish.
import * as THREE from 'three';
import { GAME, TEAMS, CARS, TRACKS, THEMES, TEXT } from '../data.js';
import { Lap, lim, turn } from './lap.js';
import { Car, LEVELS, think, assist, contact, order, rescue } from './drive.js';
import { CarModel } from './model.js';
import { sky, place } from './scene.js';
import { Marks, Puffs } from './fx.js';
import { sound } from './sound.js';
import { touch, small, level as light, sharp, begin, turned, point, store } from './device.js';

const $ = id => document.getElementById(id), test = new URLSearchParams(location.search).has('test'), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`), clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`, V = (x, y, z) => new THREE.Vector3(x, y, z);
for (const e of document.querySelectorAll('[data-t]')) e.textContent = TEXT[e.dataset.t]; document.title = $('title').textContent = GAME.title; $('sub').textContent = GAME.sub; $('hint').textContent = touch ? TEXT.touch : TEXT.keys; document.body.classList.toggle('touch', touch);

const canvas = $('view'); let R; try { R = new THREE.WebGLRenderer({ canvas, antialias: light < 2, powerPreference: 'high-performance' }); } catch { $('load').textContent = TEXT.nogl; throw Error('no WebGL'); }
R.shadowMap.enabled = light < 2; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; canvas.addEventListener('webglcontextlost', () => { $('load').hidden = false; $('load').textContent = TEXT.lost; $('load').onclick = () => location.reload(); });
begin(); await Promise.race([Promise.all(['500', '600'].map(w => document.fonts.load(`${w} 40px Kanit`, 'กA1'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});

/* ---------- what is chosen ---------- */
const pick = { car: 0, team: 0, track: 0, level: 'easy', laps: GAME.laps, ...store.get('pick', {}) }, best = store.get('best', {}), has = (L, i) => Math.min(L.length - 1, i | 0); pick.car = has(CARS, pick.car); pick.team = has(TEAMS, pick.team); pick.track = has(TRACKS, pick.track); if (!LEVELS[pick.level]) pick.level = 'easy';
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .25, 1400), smoke = new Puffs(small ? 120 : 260), glow = new Puffs(small ? 120 : 260, true), marks = new Marks(small ? 900 : 2400), laps = TRACKS.map(t => new Lap(t)); scene.add(smoke.root, glow.root, marks.root);
let free = 2, T, world, air, cars = [], models = [], me, stage = 'menu', now = 0, start = 0, paused = false, view = 0, results = null, flash = 0, auto = false;

function lay() {          // the place for the chosen lap
  T = laps[pick.track]; if (world?.T === T) return; const th = THEMES[TRACKS[pick.track].theme]; world?.dispose(); if (air) { scene.remove(air.dome, air.sun, air.sun.target, ...scene.children.filter(o => o.isHemisphereLight)); scene.environment.dispose(); } air = sky(scene, R, th); world = place(T, th, GAME.title, small); world.T = T; scene.add(world.root); drawMap();
}
function line() {          // cars on the grid; everybody drives the same kind, so that the race is fair
  for (const m of models) m.dispose(); const kind = CARS[pick.car], others = TEAMS.map((_, i) => i).filter(i => i !== pick.team), n = stage === 'menu' ? 0 : Math.min(GAME.rivals, 7), mine = Math.min(5, n);
  cars = Array.from({ length: n + 1 }, (_, i) => { const c = new Car(kind, T); c.team = TEAMS[i === mine ? pick.team : others[(i > mine ? i - 1 : i) % others.length]]; c.human = i === mine; c.skill = i / 3; c.tyres = [{}, {}]; return c.grid(i); }); me = cars[mine];
  models = cars.map(c => { const m = new CarModel(kind, c.team, { size: small ? 512 : 1024, shadow: true }); scene.add(m.root); m.pose(c); return m; }); marks.clear(); eye.cut = true;
}

/* ---------- menu ---------- */
const chips = (id, list, on, choose) => { $(id).innerHTML = list.map(([k, html, cls = '']) => `<button type="button" class="${cls}" data-k="${esc(k)}" aria-pressed="${String(k) === String(on)}">${html}</button>`).join(''); for (const b of $(id).children) b.onclick = () => { choose(b.dataset.k); store.put('pick', pick); menu(); }; }, shape = L => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let i = 0; i < L.n; i++) { a = Math.min(a, L.x[i]); b = Math.max(b, L.x[i]); c = Math.min(c, L.z[i]); d = Math.max(d, L.z[i]); } const k = 88 / Math.max(b - a, d - c), X = x => 50 + (x - (a + b) / 2) * k, Y = z => 50 + (z - (c + d) / 2) * k; let p = ''; for (let i = 0; i < L.n; i += 5) p += (i ? 'L' : 'M') + X(L.x[i]).toFixed(1) + ' ' + Y(L.z[i]).toFixed(1); return { p: p + 'Z', X, Y, k }; };
function menu() {
  stage = 'menu'; results = null; lay(); line(); world.lights(0); for (const id of ['hud', 'pads', 'result', 'pause', 'count']) $(id).hidden = true; $('menu').hidden = false; sound.mix({ idle: 1 }); const C = CARS[pick.car], most = k => Math.max(...CARS.map(c => c.drive[k]));
  chips('cars', CARS.map((c, i) => [i, `<b>${esc(c.name)}</b><small>${esc(c.note)}</small>`]), pick.car, k => { pick.car = +k; }); chips('teams', TEAMS.map((t, i) => [i, `<i style="background: linear-gradient(115deg, ${t.a} 0 58%, ${t.c} 58% 66%, ${t.b} 66%)"></i><span class="sr">${esc(t.name)}</span>`]), pick.team, k => { pick.team = +k; });
  chips('tracks', TRACKS.map((t, i) => [i, `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${shape(laps[i]).p}"/></svg><span><b>${esc(t.name)}</b><small>${(laps[i].L / 1000).toFixed(2)} ${TEXT.km} ${esc(t.note)}</small></span>`]), pick.track, k => { pick.track = +k; }); chips('levels', Object.keys(LEVELS).map(k => [k, TEXT.levels[k]]), pick.level, k => { pick.level = k; }); chips('laps', [1, 2, 3, 5].map(n => [n, n]), pick.laps, k => { pick.laps = +k; });
  $('stats').innerHTML = [['top', C.drive.top], ['acc', C.drive.acc], ['grip', C.drive.grip]].map(([k, v]) => `<span>${TEXT[k]}<i><b style="width: ${v / most(k) * 100}%"></b></i></span>`).join(''); const b = best[TRACKS[pick.track].id + '/' + C.id]; $('best').textContent = b ? `${TEXT.best} ${clock(b)}` : ''; size();
}

/* ---------- race ---------- */
function go() { sound.start(); stage = 'count'; line(); paused = false; results = null; auto = test && auto; flash = 0; hand.pad = hand.key = 0; start = now + 4.2; for (const id of ['menu', 'result', 'pause']) $(id).hidden = true; $('hud').hidden = false; $('pads').hidden = !touch; $('count').hidden = false; $('count').textContent = ''; lit = 0; size(); canvas.focus({ preventScroll: true }); }
let lit = 0, squeal = 0; const say = (t, s = 1.6) => { $('say').textContent = t; $('say').hidden = false; flash = now + s; };
function tick(dt) {          // one slice of the race, 1/120 s
  const L = LEVELS[pick.level]; now += dt; if (stage === 'menu') return; if (stage === 'count') { const k = lim(5 - Math.ceil((start - now - .4) / .7), 0, 5); if (k > lit) { lit = k; world.lights(k); sound.beep(440); } if (now >= start) { stage = 'race'; world.lights(0); sound.beep(880, .5); $('count').textContent = TEXT.go; } else return; }
  order(cars); for (const c of cars) {
    const bot = !c.human || c.done || auto; if (bot) think(c, cars, c.done ? LEVELS.easy : auto && c.human ? LEVELS.hard : L, me, dt); else { hands(c, dt); assist(c, L.help); } const was = Math.floor(c.prog / T.L); c.step(dt); c.lapT += dt; const at = Math.floor(c.prog / T.L);
    if (at > was && at > c.laps.length) { c.laps.push(c.lapT); c.best = Math.min(c.best || Infinity, c.lapT); c.lapT = 0; if (at >= pick.laps && !c.done) { c.done = now - start; if (c.human) finish(); } else if (c.human) { sound.beep(660, .18, 'triangle'); say(at === pick.laps - 1 ? TEXT.final : `${TEXT.lap} ${at + 1}`); } } else if (was < 0 && at >= 0) c.lapT = 0;
  } contact(cars);
}
function finish() { order(cars); const key = TRACKS[pick.track].id + '/' + CARS[pick.car].id, rec = !auto && (!best[key] || me.best < best[key]); if (rec) { best[key] = me.best; store.put('best', best); } stage = 'result'; results = { t: now, rec, place: me.place }; sound.win(); $('pads').hidden = true; $('hud').hidden = true; $('result').hidden = false; table(); size(); }
function table() { $('r-title').textContent = `${TEXT.place} ${results.place}`; $('r-note').textContent = `${TEXT.best} ${clock(me.best)}${results.rec ? '  ' + TEXT.record : ''}`; $('rows').innerHTML = order(cars).map(c => `<li class="${c.human ? 'me' : ''}"><b>${c.place}</b><i style="background: ${c.team.a}"></i><span>${esc(c.human ? `${TEXT.you} (${c.team.name})` : c.team.name)}</span><em>${c.done ? clock(c.done) : ''}</em></li>`).join(''); }

/* ---------- hands ---------- */
const keys = new Set(), hand = { pad: 0, key: 0, on: false, brake: 0, drift: 0, boost: 0 }, any = (...k) => k.some(c => keys.has(c)) ? 1 : 0;
function hands(c, dt) { const g = [...navigator.getGamepads?.() || []].find(Boolean), b = i => g?.buttons[i]?.value || 0, ax = g && Math.abs(g.axes[0]) > .12 ? -g.axes[0] : 0, k = any('KeyA', 'ArrowLeft') - any('KeyD', 'ArrowRight'), v = dt * (k ? 5.5 : 9), i = c.inp; hand.key += lim(k - hand.key, -v, v); i.steer = lim(hand.on ? hand.pad : ax || hand.key, -1, 1); i.brake = Math.max(any('KeyS', 'ArrowDown'), hand.brake, b(6)); i.drift = !!(any('Space') || hand.drift || b(0)); i.boost = !!(any('ShiftLeft', 'ShiftRight') || hand.boost || b(1)); i.gas = i.brake ? 0 : Math.max(any('KeyW', 'ArrowUp'), b(7), touch || i.boost ? 1 : 0); }
{ const pad = $('steer'), knob = pad.firstElementChild; let id = null; const slide = e => { const r = pad.getBoundingClientRect(), t = turned(), c = t ? (r.top + r.bottom) / 2 : (r.left + r.right) / 2, w = t ? r.height : r.width, x = lim((point(e)[0] - c) / (w * .28), -1, 1); hand.pad = -Math.sign(x) * Math.abs(x) ** 1.25; knob.style.transform = `translateX(${x * w * .3}px)`; };
  pad.onpointerdown = e => { id = e.pointerId; pad.setPointerCapture(id); hand.on = true; slide(e); }; pad.onpointermove = e => { if (e.pointerId === id) slide(e); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, e => { if (e.pointerId !== id) return; id = null; hand.pad = 0; hand.on = false; knob.style.transform = ''; });
  for (const k of ['brake', 'drift', 'boost']) { const b = $('p-' + k); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); b.classList.add('on'); hand[k] = 1; }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('on'); hand[k] = 0; }); } $('game').addEventListener('contextmenu', e => e.preventDefault()); }
const halt = on => { if (stage !== 'race' && stage !== 'count') return; paused = on; $('pause').hidden = !on; if (on) { sound.mix({ idle: 1 }); keys.clear(); $('z-go').focus({ preventScroll: true }); } else canvas.focus({ preventScroll: true }); };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (stage === 'race' || stage === 'count') { if (/^(Arrow|Space)/.test(e.code) && !paused) e.preventDefault(); if (e.repeat) return; keys.add(e.code); if (e.code === 'KeyC') look(); else if (e.code === 'KeyR' && stage === 'race') rescue(me); else if (e.code === 'KeyP' || e.code === 'Escape') halt(!paused); } else if (e.code === 'Enter' && !e.repeat && e.target.tagName !== 'BUTTON') go(); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear()); document.addEventListener('visibilitychange', () => { if (document.hidden) halt(true); });
const look = () => { view = (view + 1) % 3; eye.cut = true; }; $('go').onclick = $('r-again').onclick = $('z-again').onclick = go; $('r-menu').onclick = $('z-menu').onclick = menu; $('z-go').onclick = () => halt(false); $('b-pause').onclick = () => halt(true); $('b-view').onclick = look; $('b-back').onclick = () => stage === 'race' && rescue(me); $('z-sound').onclick = e => { sound.on = !sound.on; e.target.textContent = sound.on ? TEXT.soundOff : TEXT.soundOn; };

/* ---------- camera ---------- */
const eye = { cut: true, yaw: 0, h: 0, shake: 0, at: V(0, 0, 0), goal: V(0, 0, 0) }, tmp = {};
function watch(dt) {
  const c = me, C = c.C, fov = (f, k) => { if (Math.abs(cam.fov - f) > .02) { cam.fov += (f - cam.fov) * Math.min(1, k); cam.updateProjectionMatrix(); } };
  if (stage === 'menu') { const a = c.yaw - (Math.sign(c.side) || 1) * (.75 + Math.sin(now * .2) * .4), d = (C.r[1] * 1.6 + 2.6) * Math.max(1, 1.15 / free); cam.position.set(c.x + Math.sin(a) * d, c.y + 1.25, c.z + Math.cos(a) * d); cam.lookAt(c.x, c.y + .62, c.z); fov(42, 1); eye.cut = true; return; }
  if (stage === 'result') { const o = T.at(c.s + 7 + c.v / 6, (c.side > 0 ? -1 : 1) * 1.8, tmp); eye.at.set(o.x, c.y + 1.4, o.z); cam.position.lerp(eye.at, now - results.t < .05 ? 1 : Math.min(1, dt * 6)); cam.lookAt(c.x, c.y + .6, c.z); fov(48, dt * 3); return; }
  const to = c.yaw - c.slip * .55; if (eye.cut) { eye.yaw = to; eye.h = c.y; } eye.yaw += turn(eye.yaw, to) * Math.min(1, dt * (view ? 9 : 5.2)); let intro = stage === 'count' ? lim((start - now - 2) / 2.2, 0, 1) : 0; intro *= intro * (3 - 2 * intro);
  const y = eye.yaw + intro * 2.6, back = view === 2 ? -.3 : (view ? 2.2 : 3.5) + C.r[1] * (view ? .95 : 1.25) + c.boosting * .7 + intro * 2, up = view === 2 ? C.eye * .92 : C.eye + (view ? .5 : 1) + intro * .4; eye.at.set(c.x - Math.sin(y) * back, 0, c.z - Math.cos(y) * back);
  if (view !== 2) { const o = T.locate(eye.at.x, eye.at.z, c.at.i, tmp), m = o.hw - .3, e = Math.abs(o.d) - m; if (e > 0) { eye.at.x -= o.nx * Math.sign(o.d) * e; eye.at.z -= o.nz * Math.sign(o.d) * e; } eye.h += (o.y * .4 + c.y * .6 - eye.h) * Math.min(1, dt * 9); } else eye.h = c.y;          // the camera never goes through a barrier
  eye.shake = Math.max(eye.shake * Math.exp(-dt * 6), c.hit * .16, c.v / C.top * .012 + c.boosting * .02); eye.at.y = eye.h + up + Math.sin(now * 71) * eye.shake; const f = view === 2 ? 14 : 5.5; eye.goal.set(c.x + Math.sin(eye.yaw) * f, eye.h + (view === 2 ? up - .5 : C.eye * .62), c.z + Math.cos(eye.yaw) * f); if (intro) eye.goal.lerp(V(c.x, c.y + .7, c.z), Math.min(1, intro * 1.4)); cam.position.copy(eye.at); cam.lookAt(eye.goal); fov(58 + Math.min(17, c.v * .24) + c.boosting * 7, eye.cut ? 1 : dt * 4); eye.cut = false;
}

/* ---------- screen ---------- */
let map; function drawMap() { const s = shape(T); map = s; $('map').innerHTML = `<path d="${s.p}"/>` + Array.from({ length: 8 }, () => '<circle r="3.4"/>').join(''); }
function screen() {
  if (stage === 'race' && now > start + .9) $('count').hidden = true; if (flash && now > flash) { flash = 0; $('say').hidden = true; } if (stage === 'result') { if (cars.some(c => c.done > now - start - .05)) table(); return; } if (stage !== 'race' && stage !== 'count') return; $('place').innerHTML = `<b>${me.place}</b>/${cars.length}`; $('lap').textContent = `${TEXT.lap} ${lim(Math.floor(me.prog / T.L) + 1, 1, pick.laps)}/${pick.laps}`; $('time').textContent = clock(stage === 'race' ? me.lapT : 0); $('speed').textContent = Math.round(Math.abs(me.v) * 3.6);
  for (const id of ['tank', 'p-boost']) $(id).style.setProperty('--f', me.nitro); $('tank').dataset.tier = me.tier; [...$('map').querySelectorAll('circle')].forEach((o, i) => { const c = cars[i]; o.style.display = c ? '' : 'none'; if (c) { o.setAttribute('cx', map.X(c.x)); o.setAttribute('cy', map.Y(c.z)); o.setAttribute('fill', c.team.a); o.setAttribute('class', c.human ? 'me' : ''); } }); if (me.human) $('map').append($('map').querySelector('.me') || ''); $('wrong').hidden = me.wrong < 1;
}
function effects(dt) {
  for (const c of cars) { const sx = Math.cos(c.yaw), sz = -Math.sin(c.yaw), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), A = c.data.shape.arch, half = c.C.r[0] - .17, near = Math.hypot(c.x - me.x, c.z - me.z) < 70, slide = lim(Math.abs(c.slip) * 2.2 - .2, 0, 1) * lim(c.v / 12, 0, 1) || (c.braking && c.v > 14 ? .3 : 0);
    [1, -1].forEach((q, i) => { const x = c.x + fx * A[0] + sx * half * q, z = c.z + fz * A[0] + sz * half * q; if (slide > .1 && near) { marks.lay(c.tyres[i], x, c.y + .055, z, sx, sz, .13, slide * .6); if (Math.random() < dt * 34 * slide) smoke.add({ x, y: c.y + .2, z, vx: c.vx * .2 + (Math.random() - .5) * 1.4, vz: c.vz * .2 + (Math.random() - .5) * 1.4, vy: .7, size: .5, grow: 2.8, life: .8, a: .3 }); } else c.tyres[i].last = null;
      if (c.tier && near && Math.random() < dt * 60) glow.add({ x, y: c.y + .14, z, vx: c.vx * .5 + sx * q * 2 + (Math.random() - .5) * 3, vz: c.vz * .5 + sz * q * 2 + (Math.random() - .5) * 3, vy: 1.5 + Math.random() * 2, g: 9, size: .13, grow: 0, life: .35, a: 1, k: c.tier - 1 }); if (c.boosting > .9 && near && Math.random() < dt * 60) glow.add({ x: c.x - fx * c.C.r[1] + sx * .34 * q, y: c.y + .3, z: c.z - fz * c.C.r[1] + sz * .34 * q, vx: c.vx * .8, vz: c.vz * .8, size: .42, grow: -.7, life: .17, a: .95, k: .5, drag: 0 }); });
    if (c.scrape > .9 && c.v > 6 && near && Math.random() < dt * 40) glow.add({ x: c.x + sx * half * c.touch, y: c.y + .4, z: c.z + sz * half * c.touch, vx: c.vx * .6 + (Math.random() - .5) * 4, vz: c.vz * .6 + (Math.random() - .5) * 4, vy: 2, g: 9, size: .11, grow: 0, life: .4, a: 1 }); if (c.human) { if (c.fired) sound.whoosh(c.fired); if (c.hit > .25 && !c.rang) sound.bump(c.hit); c.rang = c.hit > .2; } c.fired = 0; }
  smoke.tick(dt); glow.tick(dt); squeal += (lim(Math.abs(me.slip) * 2 - .25, 0, 1) - squeal) * Math.min(1, dt * 9); let near = 0; for (const c of cars) if (c !== me) near = Math.max(near, 1 - Math.hypot(c.x - me.x, c.z - me.z) / 40); if (stage !== 'menu') sound.mix({ v: Math.abs(me.v) / me.C.top, gas: me.inp.gas, boost: me.boosting, slide: squeal, near: lim(near, 0, 1), base: me.data.id === 'truck' ? 50 : 74 });
}
/** The 3D picture steps aside for the panel in front of it. */
function size() { const w = $('game').clientWidth, h = $('game').clientHeight; document.body.classList.toggle('short', h <= 520); document.body.classList.toggle('tall', h >= 620); const r = sharp(w, h), p = stage === 'menu' ? $('menu') : stage === 'result' ? $('result') : null; R.setPixelRatio(r); R.setSize(w, h, false); cam.aspect = w / h; p && p.offsetWidth < w * .75 ? cam.setViewOffset(w, h, -p.offsetWidth / 2, 0, w, h) : cam.clearViewOffset(); free = (w - (p ? p.offsetWidth : 0)) / h; cam.updateProjectionMatrix(); smoke.h.value = glow.h.value = h * r * .9; } addEventListener('resize', size);

let last = 0, rest = 0; const STEP = 1 / 120;
function frame(dt, draw = true) { if (!paused) { rest += dt; while (rest >= STEP) { tick(STEP); rest -= STEP; } effects(dt); cars.forEach((c, i) => models[i].pose(c)); air.follow(me.x, me.y, me.z); screen(); } watch(paused ? 0 : dt); if (draw) R.render(scene, cam); }
menu(); $('load').hidden = true; if (test) window.api = { get cars() { return cars; }, get me() { return me; }, get stage() { return stage; }, get lap() { return T; }, R, scene, cam, pick, hand, keys, laps, menu, go, halt, frame, look, CARS, TRACKS, set auto(v) { auto = v; }, /** seconds of race without drawing */ run(s) { for (let i = 0; i < s * 60; i++) frame(1 / 60, false); } };
else { const loop = t => { frame(Math.min(.05, (t - last) / 1000 || 0)); last = t; requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
window.ready = true;
