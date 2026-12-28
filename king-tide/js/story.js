// The story engine: scripted missions with objectives, checkpoints, conversations and staged scenes.
import * as P from './plan.js';
import { G } from './state.js';
import { Car, clearSpot } from './vehicle.js';
import { Pilot, Hunter, pathTo } from './driver.js';
import { Ped } from './peds.js';
import { look, mask } from './people.js';
import { GUNS, setTimeoutG } from './player.js';
import { paint } from './paint.js';
import { MISSIONS, CALLS, CHATTER } from './missions.js';
import { PI, TAU, clamp, lerp, damp, smooth, wrapA, angDamp, money } from './util.js';
import { autosave } from './save.js';

export const W = (u, v) => P.toWorld(u, v), Y = (u, v, d) => (d % 2 ? P.yawU(u, v) + (d === 3 ? PI : 0) : P.yawV(u, v) + (d === 2 ? PI : 0));
export const OLIVE = paint(0x55604c), WINE = paint(0x7a2f22), GOLD = paint(0xc79a3a), PINE = paint(0x1f3a34);
const dur = t => clamp(1.3 + t.length * .052, 2.1, 7);

/** The nearest spot to (x, z) where a person fits. ref: something they must be able to see, so nobody ends up indoors. */
export function stand(x, z, ref) {
  const y0 = P.ground(x, z).h; for (let k = 0; k < 160; k++) { const a = k * 2.4, r = k * .055, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, g = P.ground(X, Z), y = g.h; if (g.kind === P.K.CANAL || y < P.SEA + .4 || Math.abs(y - y0) > 2.2 && k) continue; let ok = true; for (const c of P.near(X, Z, .45)) { if (c.off || c.y1 < y + .45 || c.y0 > y + 1.7) continue; const dx = X - c.x, dz = Z - c.z; if (c.box ? Math.abs(dx * c.c - dz * c.s) < c.hx + .4 && Math.abs(dx * c.s + dz * c.c) < c.hz + .4 : Math.hypot(dx, dz) < c.r + .4) { ok = false; break; } } if (!ok || G.cars.some(c => c.gap(X, Z) < .5)) continue; if (ref && !P.clearLine(ref.x, y0 + 1.4, ref.z, X, y + 1.4, Z)) continue; return [X, Z, k]; } return [x, z, -1];
}
/** Everything a running mission can do. Steps yield a condition, a number of seconds, or another step. */
export class Ctx {
  constructor(story, def, k) { this.s = story; this.def = def; this.k = k; this.cars = []; this.peds = []; this.marks = []; this.checks = []; this.blips = []; this.task = null; this.t = 0; this.pay = def.pay; this.need = null; }
  cp(k) { this.k = Math.max(this.k, k); const p = G.player; this.kit = { ammo: { ...p.ammo }, mag: { ...p.magN }, has: { ...p.has }, armor: p.armor }; }
  obj(t) { this.text = t; G.ui?.obj(t); }
  car(type, u, v, dir, o = {}) {
    let [x, z] = W(u, v); const yaw = o.yaw ?? Y(u, v, dir); for (let k = G.cars.length - 1; k >= 0; k--) { const c = G.cars[k]; if (c.driver !== 'player' && !c.mission && Math.hypot(c.x - x, c.z - z) < c.r + 4.2) G.traffic.remove(c); } if (!o.exact && !clearSpot(type, x, z, yaw, .2)) for (let k = 1; k < 60; k++) { const a = k * 2.4, r = .5 + k * .14, q = [x + Math.cos(a) * r, z + Math.sin(a) * r]; if (P.ground(q[0], q[1]).kind !== P.K.CANAL && clearSpot(type, q[0], q[1], yaw, .2)) { [x, z] = q; break; } }
    const c = new Car(type, x, z, yaw, { c1: o.c1, c2: o.c2 }); c.mission = 1; c.sleep = !o.live; Object.assign(c, o.set || {}); G.cars.push(c); this.cars.push(c); return c;
  }
  /** Make sure there is something to drive close to (u, v). */
  ride(u, v, dir, type = 'pocket') { const [x, z] = W(u, v); if (G.player.car || G.cars.some(c => !c.s.boat && !c.dead && !c.drown && !c.driver && !c.locked && !c.mission && c.hp > c.s.hp * .4 && Math.hypot(c.x - x, c.z - z) < 24)) return null; const c = this.car(type, u, v, dir, { set: { mine: 1 } }); c.mission = 0; c.used = true; c.keep = G.t; this.cars.pop(); return c; }
  ped(lk, u, v, o = {}) { let [x, z] = o.w ? [u, v] : W(u, v); if (!o.exact) { const q = stand(x, z, o.near); if (q[2]) G.onNudge?.(this.def.id, typeof lk === 'string' ? lk : 'person', u, v, q[2]); [x, z] = q; } const p = new Ped(typeof lk === 'string' ? look(lk) : lk, x, z, o.yaw ?? (o.dir !== undefined ? Y(u, v, o.dir) : 0), { keep: true, friend: true, safe: true, state: 'stand', hp: 100, ...o }); p.rt = null; G.peds.push(p); this.peds.push(p); return p; }
  foe(u, v, o = {}) { const { lk = 'bailiff', ...r } = o; return this.ped(lk, u, v, { friend: false, safe: false, foe: true, gang: 'bailiffs', hp: 58, state: 'guard', dmgK: .42, ...r }); }
  /** A car full of Bailiffs that hunts the player. */
  gang(type, u, v, dir, n = 2, o = {}) {
    const c = this.car(type, u, v, dir, { c1: OLIVE, c2: WINE, live: 1, set: { armor: .8 }, ...o }), crew = []; for (let k = 0; k < n; k++) { const q = this.foe(u, v, { exact: 1, gun: o.gun, hp: 55, ...(o.crew || {}) }); q.alert = true; q.state = 'fight'; q.board(c, k); crew.push(q); } c.driver = crew[0]; c.crew = crew; const h = new Hunter(c, { v: o.v ?? 24 }); let bt = 1.5, idle = 0;
    c.brain = dt => { const p = G.player, b = p.pos(), d = Math.hypot(b.x - c.x, b.z - c.z), inside = crew.filter(q => q.inCar === c && !q.ko); if (!inside.length || c.dead || c.drown) { for (const q of inside) q.leave(q.seatN ? 1 : -1); c.drive(0, 0, 0, true); c.driver = null; return; } if (c.wait) { c.drive(0, 1, 0, true); return; } if (!c.s.boat && !p.car && d < 15) { if (c.speed > 1) c.drive(0, 1, 0); else { for (const q of inside) q.leave(q.seatN ? 1 : -1); c.driver = null; } return; } h.prey = p.car; h.hunt(b.x, b.z, p.car ? [p.car.vx, p.car.vz] : null, dt, { v: Math.min(o.v ?? 24, (p.car ? p.car.speed : 5) + 9), ram: true, y: b.y, prey: p.car }); bt -= dt; if (o.gun && bt < 0 && d < 28 && inside.length > 1) { const q = inside[1]; q.aimYaw = Math.atan2(b.x - c.x, b.z - c.z); q.miss = .06 + (p.car ? p.car.speed * .003 : 0); if (P.clearLine(c.x, c.y + 1.2, c.z, b.x, b.y + 1, b.z)) G.combat.shoot(q, GUNS[o.gun], p); bt = Math.random() < .3 ? 1.8 : .3; } idle = 0; }; c.hunter = h; return c;
  }
  /** A car that drives a route by itself. */
  drives(c, path, v, o = {}) {
    G.onRoute?.(this.def.id, path); const pl = new Pilot(c, { v, ...o }); pl.set(path); c.pilot = pl; c.sleep = false; if (o.heavy) c.heavy = o.heavy; let bad = 0;
    c.brain = dt => {
      o.each?.(c, dt); pl.step(dt); const q = pl.at(pl.i); bad = pl.v > 1 && !pl.done && (c.speed < 1 || Math.hypot(q[0] - c.x, q[1] - c.z) > 7) ? bad + dt : Math.max(0, bad - dt * 2); if (bad < 3) return;
      // wedged somewhere or off the road: put it back on its route, out of sight if at all possible
      const b = G.player.pos(), d = Math.hypot(b.x - c.x, b.z - c.z), k = pl.i + 2, n = pl.at(k), m = pl.at(k + 1); if (bad < 7 && G.traffic.seen(c.x, c.z, d) || Math.hypot(b.x - n[0], b.z - n[1]) < 7 || G.cars.some(e => e !== c && Math.hypot(e.x - n[0], e.z - n[1]) < e.r + c.r)) return;
      bad = 0; c.x = n[0]; c.z = n[1]; c.yaw = Math.atan2(m[0] - n[0], m[1] - n[1]); c.y = c.vy0 = P.ground(c.x, c.z).h; c.vx = Math.sin(c.yaw) * 5; c.vz = Math.cos(c.yaw) * 5; c.w = c.vy = 0; c.ground = true; pl.i = k; pl.back = pl.jam = 0; G.onRescue?.(c);
    }; return pl;
  }
  mark(x, z, o = {}) { const m = { x, z, y: P.ground(x, z, o.y ?? 50).h, r: 3, kind: 'goal', tall: 34, ...o }; if (o.y !== undefined) m.y = o.y; if (G.marks) m.m = G.marks.add(m); this.marks.push(m); return m; }
  unmark(m) { if (!m) return; if (m.m) G.marks.remove(m.m); const i = this.marks.indexOf(m); if (i >= 0) this.marks.splice(i, 1); }
  /** Dot on the map. ref is anything with x and z. */
  blip(ref, kind = 'goal', o = {}) { const b = { ref, kind, ...o }; this.blips.push(b); return b; }
  unblip(b) { const i = this.blips.indexOf(b); if (i >= 0) this.blips.splice(i, 1); }
  /** Fail the mission whenever f becomes true. */
  check(f, text) { const c = { f, text }; this.checks.push(c); return c; }
  uncheck(c) { const i = this.checks.indexOf(c); if (i >= 0) this.checks.splice(i, 1); }
  say(...l) { this.s.say(l); return () => !this.s.queue.length && !this.s.cur; }
  prompt(o) { this.pr = o; } gauge(label, f, o = {}) { G.ui?.gauge(label ? { label, f, ...o } : null); this.gz = label ? { label, f } : null; } timer(sec, text, onEnd) { this.clock = sec === null ? null : { left: sec, text, onEnd }; G.ui?.timer(this.clock); }

  *go(u, v, o = {}) {
    const [x, z] = o.w ? [u, v] : W(u, v), r = o.r || 4; if (o.text) this.obj(o.text); const m = this.mark(x, z, { r: Math.max(1.2, o.ring || Math.min(r, 5)), kind: o.kind || 'goal', ...(o.y !== undefined ? { y: o.y } : {}) }); G.goal = m; this.task = { go: [x, z], r, stop: o.stop, foot: o.foot, car: o.car, boat: o.boat }; this.need = o.car || null;
    yield () => { const p = G.player, b = p.pos(); if (o.when && !o.when()) return false; return p.alive && p.state !== 'down' && Math.hypot(b.x - x, b.z - z) < r && Math.abs(b.y - m.y) < 5 && (!o.stop || (p.car ? p.car.speed : p.sp) < 1.6) && (!o.foot || p.state === 'foot') && (!o.car || p.car === o.car) && (!o.boat || p.car?.s.boat); }; this.need = null; this.unmark(m); if (G.goal === m) G.goal = null; this.task = null;
  }
  *enter(c, text) { this.obj(text); const b = this.blip(c, 'goal'), m = this.mark(c.x, c.z, { r: 2.4, tall: 26 }); m.ref = c; G.goal = c; this.task = { enter: c }; yield () => { m.x = c.x; m.z = c.z; m.y = c.y; if (m.m) { m.m.x = c.x; m.m.z = c.z; m.m.y = c.y; } return G.player.car === c; }; this.unmark(m); this.unblip(b); G.goal = null; this.task = null; }
  *down(list, text) { if (text) this.obj(text); const bl = list.map(p => this.blip(p, 'foe')); G.goal = list[0]; this.task = { fight: list }; yield () => { for (let k = bl.length - 1; k >= 0; k--) if (bl[k].ref.ko || bl[k].ref.gone) { this.unblip(bl[k]); bl.splice(k, 1); } const l = list.filter(p => !p.ko && !p.gone); G.goal = l[0] || null; return !l.length; }; this.task = null; }
  *lose(text = 'Lose the Wardens') { if (!G.police.level) return; this.obj(text); this.task = { lose: 1 }; yield () => G.police.level === 0; this.task = null; }
  /** Walk up to someone or something and press the action button. */
  *use(ref, text, prompt, o = {}) { this.obj(text); const m = this.mark(ref.x, ref.z, { r: o.r || 1.3, y: ref.y, tall: 22 }); G.goal = m; this.task = { use: ref, r: 1.9 }; let hit = false; const near = () => { const p = G.player; return p.state === 'foot' && Math.hypot(p.x - ref.x, p.z - ref.z) < (o.reach || 2.4) && Math.abs(p.y - (ref.y ?? p.y)) < 2.5; }; this.pr = () => (near() ? { text: prompt, run: () => (hit = true) } : null); yield () => { if (m.m && ref.x !== m.x) { m.x = m.m.x = ref.x; m.z = m.m.z = ref.z; } return hit; }; this.pr = null; this.unmark(m); G.goal = null; this.task = null; }
  *scene(npc, lines, o = {}) { yield* this.s.scene(npc, lines, o); }
  /** For waiting until a beaten vehicle stands still. It drags harder and harder, so that shoving it along cannot hold up the story. */
  stopped(c, v = 1) { let t = 0; return () => { t += G.dt; const k = Math.exp(-(1.2 + t * 2.5) * G.dt); c.vx *= k; c.vz *= k; c.w *= k; return c.speed < v; }; }
  *talk(...l) { this.s.say(l); yield () => !this.s.queue.length && !this.s.cur; }
  *fade(f) { G.fadeTo = 1; G.locked = 'scene'; yield .75; f?.(); yield .1; G.fadeTo = 0; G.locked = null; yield .3; }
  put(u, v, dir, o = {}) { const [x, z] = W(u, v); G.player.teleport(x, z, Y(u, v, dir), o.y ?? 50); G.trail.length = 0; }
  /** Park a vehicle somewhere sensible, if nobody is using it. */
  park(c, u, v, dir) { if (G.player.car === c || c.dead || c.drown) return; const [x, z] = W(u, v); c.x = x; c.z = z; c.yaw = Y(u, v, dir); c.y = c.vy0 = P.ground(x, z).h; c.vx = c.vz = c.w = 0; c.pitch = c.roll = 0; }
  give(c) { const p = G.player; p.leaveNow(); p.board(c); G.cam.snap(c.yaw); }
  clean() { for (const m of [...this.marks]) this.unmark(m); this.blips.length = 0; this.checks.length = 0; this.gauge(null); this.timer(null); G.goal = null; for (const c of this.cars) { c.mission = 0; c.brain = null; c.used = true; c.keep = G.t; c.locked = false; if (c.driver && c.driver !== 'player') { c.driver = null; } if (c.crew) for (const q of c.crew) if (q.inCar === c) q.gone = true; } for (const p of this.peds) { if (p.stay) continue; p.keep = false; p.leaveNow = true; p.brain = null; if (p.inCar && p.inCar.driver !== p && G.player.car !== p.inCar) p.gone = true; else if (p.inCar) p.leave(1); if (p.foe) { p.foe = false; p.alert = false; if (!p.ko) p.flee(G.player.x, G.player.z, 14); } else if (!p.ko) { p.state = 'roam'; p.rt = null; p.friend = false; p.safe = false; } } this.pr = null; this.need = null; G.player.carry = false; }
}

export class Story {
  constructor() { this.queue = []; this.cur = null; this.ctx = null; this.gen = null; this.block = false; this.npc = {}; this.shot = null; this.holdTime = false; this.failed = null; }
  get active() { return !!this.ctx; }
  begin() { this.stop(); this.queue.length = 0; this.cur = null; this.failed = null; this.npc = {}; this.givers = { kwan: { ...P.SITES.kwanSpot, name: 'Auntie Kwan' }, dez: { ...P.SITES.dez, name: 'Dez' } }; for (const k in this.givers) { const g = this.givers[k]; if (g.mark && G.marks) G.marks.remove(g.mark); g.y = P.ground(g.x, g.z, 20).h; g.mark = G.marks ? G.marks.add({ x: g.x, z: g.z, y: g.y, kind: 'story', r: 1.6, tall: 60, off: true }) : null; } this.callT = 6; this.refresh(); }
  done(id) { return G.save.done.includes(id); }
  open() { return MISSIONS.filter(m => !this.done(m.id) && (m.after || []).every(a => this.done(a))); }
  next(who) { return this.open().find(m => m.from === who); }
  refresh() { this.avail = this.open(); for (const k in this.givers) { const m = this.avail.find(q => q.from === k); this.givers[k].m = m; } }
  say(l) { for (const [who, text, o] of l) this.queue.push({ who, text, ...o }); }
  hush() { this.queue.length = 0; if (this.cur) { this.cur = null; G.ui?.sub(null); } }

  /** Start a story mission by id, or any scripted side job by its definition. */
  /** Begin a mission at checkpoint k. After two failures the game quietly eases off. */
  start(id, k = 0) {
    const def = typeof id === 'object' ? id : MISSIONS.find(m => m.id === id); if (!def || this.ctx) return; this.hush(); this.failed = null; G.easy = !!G.save.easy || ((this.tries ||= {})[def.id] || 0) >= 2; const M = this.ctx = new Ctx(this, def, k); this.gen = def.run(M, k); this.wait = null; for (const q in this.givers) if (this.givers[q].mark) this.givers[q].mark.off = true; if (k > 0 && def.cps?.[k]?.kit !== false && this.kit) { const p = G.player; p.ammo = { ...this.kit.ammo }; p.magN = { ...this.kit.mag }; p.has = { ...this.kit.has }; p.armor = Math.max(this.kit.armor, 50); } if (k > 0) { G.player.hp = 100; } G.jobs.pause?.(); if (!def.quiet) G.ui?.mission(def.name, k > 0); this.titleT = 0;
  }
  stop() { if (this.ctx) this.ctx.clean(); this.ctx = null; G.easy = !!G.save?.easy; this.gen = null; this.wait = null; this.block = false; this.shot = null; this.holdTime = false; if (G.cam) { G.cam.mode = 'play'; G.cam.first = true; } const p = G.player; if (p && p.state === 'scene' && !G.locked) { p.state = 'foot'; p.sceneAnim = null; } G.traffic && (G.traffic.density = 1, G.traffic.off = false); G.crowd2 && (G.crowd2.density = 1); G.police && (G.police.off = false, G.police.max = 5); if (G.env) { G.env.tideAuto = true; G.env.lock = null; } G.ui?.bars(false); G.ui?.obj(null); this.shopsOk = false; }
  win() { const M = this.ctx, d = M.def, first = !d.side && !this.done(d.id); this.stop(); if (first) G.save.done.push(d.id); if (M.pay) G.sim.pay(M.pay, 'Job'); this.lastSide = !!d.side; if (!d.quiet) { G.ui?.passed(d.name, M.pay, M.bonus); G.snd?.play('win'); } this.refresh(); this.callT = d.side ? Math.max(this.callT, 4) : 7; d.after2?.(M); autosave(); }
  fail(text, silent) { const M = this.ctx; if (!M) return false; this.failed = M.def.quiet ? null : { def: M.def, k: M.k, text }; this.kit = M.kit; this.hush(); const was = M.def; (this.tries ||= {})[was.id] = (this.tries[was.id] || 0) + 1; this.stop(); this.refresh(); if (was.quiet) { if (!silent) { G.ui?.toast(text); G.snd?.play('no'); } was.lost?.(M); return true; } if (!silent) { G.snd?.play('fail'); G.slow = .5; setTimeoutG(.6, () => (G.slow = 1)); G.ui?.failed(was.name, text, () => this.retry(), () => this.quit()); } return true; }
  woke() { const f = this.failed; if (f && !f.shown) { f.shown = 1; const d = f.def; G.ui?.failed(d.name, f.text, () => this.retry(), () => this.quit()); } }
  retry() { const f = this.failed; if (!f) return; this.failed = null; G.police.reset(); G.player.leaveNow(); if (G.player.state === 'down') { G.player.down = 0; G.player.state = 'foot'; } G.player.hp = 100; G.shots.length = 0; const d = f.def; G.fade = 1; G.fadeTo = 1; const q = d.cps[f.k] || d.cps[0]; for (const c of G.cars) if (!c.mine) c.gone = true; G.traffic.clear(); G.crowd2.clear(); this.npc = {}; const [x, z] = q.w ? q.w() : W(q.u, q.v); G.player.teleport(x, z, Y(q.u ?? 0, q.v ?? 0, q.d || 0), q.y ?? 50); G.traffic.fill(x, z); G.crowd2.fill(x, z); this.start(d, f.k); setTimeoutG(.4, () => (G.fadeTo = 0)); }
  quit() { this.failed = null; }

  step(dt) {
    this.folk(dt); this.talk(dt); const M = this.ctx; if (!M) { this.idle(dt); return; } M.t += dt; for (const c of M.checks) if (c.f()) { this.fail(c.text); return; } if (M.clock) { M.clock.left -= dt; if (M.clock.left <= 0) { const c = M.clock; M.timer(null); if (c.onEnd) c.onEnd(); else { this.fail(c.text || 'Out of time.'); return; } } } M.tick?.(dt); if (this.ctx !== M) return;
    // back to the vehicle this step needs
    if (M.need) { const away = G.player.car !== M.need; if (away !== !!M.away) { M.away = away; if (away) { M.ob = M.blip(M.need, 'goal'); G.ui?.obj('Get back in the ' + M.need.s.name); } else { M.unblip(M.ob); G.ui?.obj(M.text); } } } else if (M.away) { M.away = false; M.unblip(M.ob); }
    let n = 0; while (this.ctx === M && n++ < 30) { const w = this.wait; if (typeof w === 'number') { this.wait = w - dt; if (this.wait > 0) break; } else if (typeof w === 'function') { const r = w(); if (!r) break; this.val = r; } this.wait = null; const r = this.gen.next(this.val); this.val = undefined; if (this.ctx !== M) return; if (r.done) { if (r.value !== 'fail') this.win(); return; } this.wait = r.value ?? 0; if (typeof this.wait === 'number' && this.wait > 0) break; }
  }
  /* ---- subtitles ---- */
  talk(dt) { const c = this.cur; if (c) { c.t -= dt; const skip = this.block && c.age > .25 && (this.input?.skipHit || this.input?.okHit); c.age += dt; if (c.t <= 0 || skip) { this.cur = null; G.ui?.sub(null); } else return; } const q = this.queue.shift(); if (q) { q.t = q.d ?? dur(q.text); q.age = 0; this.cur = q; G.ui?.sub(q); G.snd?.voice?.(q.who, q.t, q.text); for (const k in this.npc) { const n = this.npc[k]; if (n) n.act = n.nm === q.who ? 'talk' : n.rest; } } else if (c) for (const k in this.npc) if (this.npc[k]) this.npc[k].act = this.npc[k].rest; }
  /* ---- free roaming ---- */
  idle(dt) { const p = G.player, b = p.pos(); this.callT -= dt; for (const k in this.givers) { const g = this.givers[k]; if (g.mark) g.mark.off = !g.m || !!G.jobs.active || G.police.level > 0; } if (this.callT < 0 && !G.jobs.active && !this.failed && p.alive && !G.locked) { this.callT = 1e9; const m = this.avail[0]; if (m && CALLS[m.id] && !G.save.seen['call-' + m.id]) { G.save.seen['call-' + m.id] = 1; G.snd?.play('phone'); setTimeoutG(1.2, () => { if (!this.ctx) this.say(CALLS[m.id]); }); } if (m && !m.auto) { const g = this.givers[m.from]; G.goal = null; G.ui?.obj(null); this.hint = { x: g.x, z: g.z }; } } }
  prompt() { const M = this.ctx, p = G.player; if (M) { const q = typeof M.pr === 'function' ? M.pr() : M.pr; return q || null; } if (this.failed || G.jobs.active) return null; for (const k in this.givers) { const g = this.givers[k]; if (Math.hypot(p.x - g.x, p.z - g.z) < 3 && Math.abs(p.y - g.y) < 2.5 && p.state === 'foot') { if (G.police.level) return { text: 'Lose the Wardens first', off: 1, weak: 1 }; if (g.m) return { text: `Talk to ${g.name}`, run: () => this.start(g.m.id) }; if (this.queue.length || this.cur) return null; return { text: `Say hello to ${g.name}`, weak: 1, run: () => { const c = CHATTER[k], i = this.ci = ((this.ci || 0) + 1) % c.length; this.say(c[i]); } }; } } return null; }
  /** Keep the regular characters where they belong. */
  folk(dt) {
    this.ft = (this.ft || 0) - dt; if (this.ft > 0) return; this.ft = .4; const b = G.player.pos(), at = (k, lk, s, o) => { const n = this.npc[k], d = Math.hypot(b.x - s.x, b.z - s.z); if (n && (n.gone || !G.peds.includes(n))) this.npc[k] = null; if (!this.npc[k] && d < 95) { const q = new Ped(look(lk), s.x, s.z, s.yaw || 0, { keep: true, friend: true, safe: true, state: 'stand', deaf: true, nm: o.nm, rest: o.rest, act: o.rest, face: G.player, faceR: 7, stay: true, ...(o.set || {}) }); if (o.y !== undefined) q.y = o.y; q.hy = o.y; G.peds.push(q); this.npc[k] = q; } else if (this.npc[k] && d > 125 && !this.block) { this.npc[k].gone = true; this.npc[k] = null; } };
    const K = P.SITES.kwanSpot, D = P.SITES.dez; if (!this.ctx?.noKwan) { const [x, z] = W(P.PLATS[2].u1 - .7, 75.6); at('kwan', 'kwan', { x, z, yaw: P.yawU(-24, 75.6) + PI }, { nm: 'Kwan', rest: 'cook' }); } if (!this.ctx?.noDez) { const [x, z] = W(-184, 236.6); at('dez', 'dez', { x, z, yaw: D.yaw }, { nm: 'Dez', rest: 'idle' }); }
  }
  /* ---- staged conversations ---- */
  *scene(npc, lines, o = {}) {
    const p = G.player, S = this; this.hush(); G.police.off = true; if (p.state === 'drive') { p.car.halt(); let w = 0; yield () => { w += G.dt; if (p.car === null || p.car.speed < .5) return true; if (w > 3) { p.car.vx = p.car.vz = p.car.w = 0; return true; } p.car.halt(); return false; }; if (p.car && !o.inCar) p.exit(true); } this.block = true; G.ui?.bars(true); if (!o.inCar) { p.state = 'scene'; p.sp = 0; p.vx = p.vz = 0; p.sceneAnim = 'idle'; } const n = npc; if (n && !o.inCar) { const a = Math.atan2(p.x - n.x, p.z - n.z), d = Math.hypot(p.x - n.x, p.z - n.z), want = o.gap || 1.7; if (d < want || d > 3.4) { const g = clamp(d, want, 2.4), k = o.side ?? a, nx = n.x + Math.sin(k) * g, nz = n.z + Math.cos(k) * g, h = P.ground(nx, nz, n.y + 1).h; if (Math.abs(h - n.y) < .8) { p.x = nx; p.z = nz; p.y = h; } } p.yaw = Math.atan2(n.x - p.x, n.z - p.z); n.keepYaw = n.yaw; n.yaw = Math.atan2(p.x - n.x, p.z - n.z); }
    G.cam.mode = 'free'; let i = 0; for (const [who, text, x] of lines) { const cue = x || {}; if (cue.do) cue.do(); this.shot = cue.shot ? { ...cue.shot, t: 0 } : n ? this.frame(p, n, i === 0 && !o.close ? 'two' : who === 'Pim' ? 'pim' : 'npc', i) : this.shot; if (n) { n.act = who === 'Pim' ? 'idle' : cue.act || 'talk'; } p.sceneAnim = who === 'Pim' ? 'talk' : 'idle'; if (text) { this.queue.push({ who, text, d: cue.d }); yield 0; yield () => !S.queue.length && !S.cur; } else yield cue.d || 2; i++; }
    if (n) { n.act = n.rest || 'idle'; } this.block = false; this.shot = null; G.cam.mode = 'play'; G.cam.snap(p.car ? p.car.yaw : p.yaw); p.sceneAnim = null; if (!o.inCar && !G.locked) p.state = 'foot'; G.ui?.bars(false); G.police.off = !!o.keepOff; this.input && (this.input.useHit = this.input.jumpHit = this.input.okHit = this.input.fireHit = false);
  }
  /** Work out a camera position for a two-person conversation. */
  frame(a, b, kind, i) {
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, yaw = Math.atan2(b.x - a.x, b.z - a.z), s = (this.sideS ||= Math.random() < .5 ? 1 : -1), y = Math.min(a.y, b.y); let p, l, fov; const from = kind === 'pim' ? b : a, to = kind === 'pim' ? a : b, dir = kind === 'pim' ? yaw + PI : yaw; if (kind === 'two') { const try1 = q => [mx + Math.sin(yaw + q * PI / 2) * 3.5, y + 1.55, mz + Math.cos(yaw + q * PI / 2) * 3.5]; p = try1(s); if (!P.clearLine(mx, y + 1.4, mz, ...p)) { p = try1(-s); this.sideS = -s; } l = [mx, y + 1.25, mz]; fov = 40; } else { const o = s * (kind === 'pim' ? -1 : 1) * .62; p = [from.x - Math.sin(dir) * .95 + Math.sin(dir + PI / 2) * o, from.y + 1.62, from.z - Math.cos(dir) * .95 + Math.cos(dir + PI / 2) * o]; l = [to.x + Math.sin(dir + PI / 2) * o * .12, to.y + 1.46, to.z + Math.cos(dir + PI / 2) * o * .12]; fov = 34; }
    const g = Math.max(P.ground(p[0], p[2], p[1]).h, G.env.level) + .35; if (p[1] < g) p[1] = g; const d = Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]), r = P.raycast(l[0], l[1], l[2], (p[0] - l[0]) / d, (p[1] - l[1]) / d, (p[2] - l[2]) / d, d, .15, true); if (r < d) p = p.map((v, k) => lerp(l[k], v, r / d * .95)); return { p, l, fov, t: 0, push: .05 };
  }
  camera(dt) { const s = this.shot, c = G.cam; if (!s || c.mode !== 'free') return; s.t += dt; const k = s.to ? smooth(0, s.d || 4, s.t) : Math.min(.12, s.t * (s.push || 0) * .4), P0 = s.p, L0 = s.l, P1 = s.to || L0, L1 = s.lto || L0; c.x = lerp(P0[0], P1[0], k); c.y = lerp(P0[1], P1[1], k); c.z = lerp(P0[2], P1[2], k); c.tx = lerp(L0[0], L1[0], s.to ? k : 0); c.ty = lerp(L0[1], L1[1], s.to ? k : 0); c.tz = lerp(L0[2], L1[2], s.to ? k : 0); c.fov = s.fov || 50; c.yaw = Math.atan2(c.tx - c.x, c.tz - c.z); }
  onKO(q, by) { this.ctx?.def.onKO?.(this.ctx, q, by); }
  onSpray(c) { if (this.ctx) this.ctx.sprayed = c; }
}
