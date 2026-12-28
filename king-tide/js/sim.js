// The running world without any drawing: rules, crimes, pick-ups, and what happens when things go wrong.
import * as P from './plan.js';
import { G } from './state.js';
import { Env } from './env.js';
import { U } from './gfx.js';
import { Player, GUNS, runTimers, clearTimers, setTimeoutG } from './player.js';
import { Camera } from './camera.js';
import { Combat } from './combat.js';
import { Traffic } from './traffic.js';
import { Crowd, Ped } from './peds.js';
import { passer, outfit } from './people.js';
import { Police } from './police.js';
import { Story } from './story.js';
import { Jobs } from './jobs.js';
import { Shops } from './shops.js';
import { Car, clearSpot } from './vehicle.js';
import { paint } from './paint.js';
import { fresh, autosave } from './save.js';
import { blank } from './input.js';
import { PI, TAU, clamp, dist, wrapA, smooth, damp, money, rng } from './util.js';

export class Sim {
  constructor(scene, q) {
    G.env = new Env(scene, q); G.combat = new Combat(); G.traffic = new Traffic(); G.crowd2 = new Crowd(); G.police = new Police(); G.player = new Player(); G.cam = new Camera(); G.story = new Story(); G.jobs = new Jobs(); G.shops = new Shops(); G.trail = []; G.drops = []; G.fade = 0; G.fadeTo = 0; G.slow = 1; const R = rng(4711); G.passer = d => passer(R, d); G.lookOf = outfit; this.setQuality(q); this.hooks(); G.sim = this;
  }
  setQuality(q) { G.crowd = q.crowd; G.traffic.want = Math.round(26 * q.crowd); G.crowd2.want = Math.round(34 * q.crowd); }
  /** Begin with a saved game, or from the houseboat jetty. */
  start(save) {
    // wipe whatever the last game left behind
    clearTimers(); if (G.story.ctx) G.story.stop(); G.story.failed = null; G.story.tries = {}; G.locked = null; G.fade = G.fadeTo = 0; G.slow = 1; G.goal = null; G.shots.length = 0; for (const d of G.drops || []) if (d.mark && G.marks) G.marks.remove(d.mark); G.drops = []; G.police.reset(); G.police.off = false; G.gates = 0; G.env.tideAuto = true;
    const s = G.save = save || fresh(), p = G.player; p.leaveNow(); p.state = 'foot'; p.down = 0; p.safe = p.carry = p.bag = p.hold = false; p.sceneAnim = null; G.money = 0; p.has = { ...s.has }; p.ammo = { ...s.ammo }; p.magN = { ...s.mag }; p.armor = s.armor || 0; p.hp = s.hp ?? 100; p.dress(s.outfit || 0); G.env.time = s.time; G.env.day = s.day; const h = P.SITES.start; if (s.x === null || !isFinite(s.x)) p.teleport(h.x, h.z, h.yaw, 3); else p.teleport(s.x, s.z, s.yaw, 50); this.safeSpot(p); G.env.step(0, false); G.traffic.clear(); G.crowd2.clear(); G.traffic.fill(p.x, p.z); G.crowd2.fill(p.x, p.z); G.story.begin(); G.jobs.begin(); G.shops.begin(); G.trail.length = 0; this.scooter(p.pos());
  }
  safeSpot(p) { const g = P.ground(p.x, p.z, p.y + 1); if (g.kind === P.K.CANAL || G.env.level - g.h > 1.2 || P.near(p.x, p.z, .3).some(c => c.box && c.y1 > p.y + .6 && c.y0 < p.y + 1.4 && Math.abs((p.x - c.x) * c.c - (p.z - c.z) * c.s) < c.hx && Math.abs((p.x - c.x) * c.s + (p.z - c.z) * c.c) < c.hz)) { const h = P.SITES.start; p.teleport(h.x, h.z, h.yaw, 3); } }

  step(dt, I) {
    G.dt = dt; G.t += dt; U.uTime.value = G.t; const p = G.player, s = G.save; runTimers(); G.env.dark = U.uNight.value > .34; G.env.uNight = U.uNight.value; G.env.step(dt, !G.story.holdTime); G.story.input = I;
    const J = G.story.block || G.locked ? { ...blank(), lx: I.lx, ly: I.ly, touch: I.touch, pad: I.pad } : I; this.prompts(); p.step(dt, J); G.traffic.step(dt); G.crowd2.step(dt); G.police.step(dt); G.combat.step(dt); G.props?.step(dt); this.drops(dt); G.story.step(dt); G.jobs.step(dt); G.shops.step(dt); G.fx?.step(dt); if (G.cam.mode !== 'free') G.cam.step(dt, J); G.story.camera?.(dt);
    // the trail that chasers follow
    const b = p.pos(), T = G.trail, l = T[T.length - 1]; if (!l || Math.hypot(b.x - l[0], b.z - l[2]) > 1.6) { T.push([b.x, b.y, b.z]); if (T.length > 160) T.shift(); }
    this.sct = (this.sct || 0) - dt; if (this.sct < 0) { this.sct = 1.5; this.scooter(b); }
    if (P.offshore(b.x, b.z) > 0 && !(G.t < this.seaT)) { this.seaT = G.t + 15; G.ui?.toast('Nothing out there but sea. The current takes you back'); }
    // distance and top speed
    if (s) { s.stats.time += dt; if (p.car) { const v = p.car.speed; s.stats[p.car.s.boat ? 'boatKm' : 'km'] += v * dt / 1000; if (v * 3.6 > s.stats.top) s.stats.top = v * 3.6; } this.sv = (this.sv || 0) + dt; if (this.sv > 25) { this.sv = 0; if (p.alive && !G.story.active && !G.jobs.active) autosave(); } }
    G.fade = G.fade < G.fadeTo ? Math.min(G.fadeTo, G.fade + dt * 1.7) : Math.max(G.fadeTo, G.fade - dt * 1.4); if (b.y < -14 || !isFinite(b.x + b.y + b.z)) this.rescue(); this.breath(dt);
  }
  /** Your own scooter is always waiting by the houseboat or by Kwan's pier, so you are never stranded there. */
  scooter(b) { const s = G.save; if (!s.done.length || G.story.active || G.locked) return; for (const [u, v, d] of [[-80, 72, 2], [-61, 5.4, 3]]) { const [x, z] = P.toWorld(u, v), r = Math.hypot(b.x - x, b.z - z); if (r > 85 || r < 14) continue; if (G.cars.some(c => c.mine && !c.dead && !c.drown && !c.s.boat && Math.hypot(c.x - x, c.z - z) < 70) || G.env.level - P.ground(x, z).h > .6 || G.traffic.seen(x, z, r) && r < 60 || !clearSpot('gnat', x, z, P.yawV(u, v), .3)) continue; const c = new Car('gnat', x, z, d % 2 ? P.yawU(u, v) + PI : P.yawV(u, v) + PI, { c1: this.sc ||= paint(0xf0a722), c2: paint(0xf6ecd6) }); c.mine = 1; c.used = true; c.keep = G.t; c.scoot = 1; G.cars.push(c); return; } }
  rescue() { const p = G.player, l = G.trail.find(q => isFinite(q[0])) || [P.SITES.home.x, 0, P.SITES.home.z]; p.teleport(l[0], l[2], 0, 20); }
  breath() { const p = G.player; if (p.state === 'drive' && p.car && p.car.drown) p.exit(true); }
  /** What the action button would do right now. */
  prompts() {
    const p = G.player; let q = null; if (p.alive && !G.locked && !G.story.block) { q = G.story.prompt?.() || G.jobs.prompt() || G.shops.prompt(); if (!q && p.state === 'foot' || q && q.weak && p.state === 'foot') { const c = p.nearCar(); if (c) q = { text: c.driver ? 'Take the ' + c.s.name : (c.s.boat ? 'Board the ' : 'Get in the ') + c.s.name, car: c, run: () => p.enter(c) }; } else if (!q && p.state === 'swim') { const c = p.nearCar(); if (c && (c.s.boat || c.depth < .9)) q = { text: 'Climb aboard', car: c, run: () => p.enter(c) }; } }
    G.prompt = q;
  }

  /* ---- pick-ups ---- */
  drop(kind, x, z, n, o = {}) { const y = Math.max(P.ground(x, z, (o.y ?? 50) + 1).h, -9), d = { kind, x, z, y, n, t: G.t, life: o.life ?? 90, ...o }; d.y = y; if (G.marks) d.mark = G.marks.add({ model: kind === 'gun' ? 'ammo' : kind, x, z, y, r: 0, tall: 0, kind: 'job', spin: 1.4 }); G.drops.push(d); return d; }
  drops() { const p = G.player, b = p.pos(), r = p.car ? 2.6 : 1.35; for (let k = G.drops.length - 1; k >= 0; k--) { const d = G.drops[k], near = p.alive && p.state !== 'down' && Math.abs(b.x - d.x) < r && Math.abs(b.z - d.z) < r && Math.abs(b.y - d.y) < 2.4; if (near && this.take(d) || G.t - d.t > d.life) { if (d.mark) G.marks.remove(d.mark); G.drops.splice(k, 1); d.done?.(near); } } }
  take(d) { const p = G.player, s = G.snd; if (d.kind === 'cash') { this.pay(d.n, 'Found'); return true; } if (d.kind === 'med') { if (p.hp >= 100) return false; p.heal(d.n || 60); s?.play('heal'); G.ui?.toast('Patched up'); return true; } if (d.kind === 'vest') { if (p.armor >= 100) return false; p.armor = 100; s?.play('swap'); G.ui?.toast('Vest on'); return true; } if (d.kind === 'ammo') { p.give(d.gun || 'pistol', d.n || 24); s?.play('reload'); G.ui?.toast(`${GUNS[d.gun || 'pistol'].name} +${d.n || 24}`); return true; } return d.take ? d.take(d) !== false : true; }
  pay(n, why) { const s = G.save; if (!s) return; s.money = Math.max(0, s.money + Math.round(n)); if (n > 0) { s.stats.earned += n; G.snd?.play('cash'); } G.ui?.cash?.(n, why); }

  /* ---- consequences ---- */
  hooks() {
    const pol = () => G.police, S = () => G.save?.stats || {};
    G.onJack = c => { // someone is being pulled out of a vehicle
      const d = c.driver, u = c.unit; if (!d || d === 'player') return; if (u) { for (const q of [...u.crew]) if (q.inCar === c) { q.leave(q.seatN ? 1 : -1); q.knock(-Math.cos(c.yaw) * 2, Math.sin(c.yaw) * 2, 5); } c.unit = null; c.siren = false; G.police.units = G.police.units.filter(q => q !== u); pol().crime(.8, 2, true); c.driver = null; return; }
      if (d instanceof Ped) { d.leave(-1); if (d.foe) d.wake(G.player); else { d.knock(-Math.cos(c.yaw) * 2.4, Math.sin(c.yaw) * 2.4, 2); } } else { const q = c.at(-c.s.W / 2 - .7, 0, .2), p = new Ped(d.look, q[0], q[2], c.yaw + PI / 2, { pool: 1, y: c.y + 1 }); p.lastBy = G.player; p.knock(-Math.cos(c.yaw) * 2.6, Math.sin(c.yaw) * 2.6, 0); p.downT = .9; if (d.cop) { p.cop = 1; p.hp = 70; p.gun = 'pistol'; } if (Math.random() < .5) G.snd?.scream(p); G.peds.push(p); } c.driver = null; c.ai = null; G.story.onJack?.(c); pol().crime(d.cop ? .9 : .42, d.cop ? 2 : 0, !!d.cop); };
    G.onBoard = c => { const p = G.player; if (c.slot) { c.slot.used = G.t; c.slot.car = null; c.slot = null; if (!c.mine && !c.mission) { if (c.type === 'warden') pol().crime(.7, 1); else if (c.s.value > 5000 && !c.alarmed) { c.alarmed = 1; c.alarmT = 9; pol().crime(.35); } else pol().crime(.12); } } if (!c.told) { c.told = 1; G.ui?.ride?.(c.s.name); } G.story.onBoard?.(c); G.snd?.board?.(c); };
    G.onLeave = c => { c.keep = G.t; G.snd?.unboard?.(c); G.story.onLeave?.(c); };
    G.onRunOver = (q, v) => { if (q.foe && !q.cop) return; pol().crime(q.cop ? .9 : v > 9 ? .55 : .3, q.cop ? 2 : 0); };
    G.onHurt = (q, by, n, gun) => { if (!by?.isPlayer || q.friend) { return; } if (q.cop) pol().crime(gun ? .5 : .35, gun && gun !== 'car' ? 2 : 1, true); else if (!q.foe) pol().crime(gun ? .3 : .16); };
    G.onKO = (q, by) => { G.story.onKO?.(q, by); G.jobs.onKO?.(q, by); if (!by?.isPlayer) return; S().ko++; if (q.cop) pol().crime(.7, 2, true); else if (!q.foe || q.brave) pol().crime(.6); else if (!q.noDrop) { this.drop('cash', q.x + .4, q.z + .3, 15 + Math.random() * 45, { y: q.y }); if (q.gun && Math.random() < .75) this.drop('ammo', q.x - .5, q.z, q.gun === 'smg' ? 30 : 14, { y: q.y, gun: q.gun }); } else if (q.gun) this.drop('ammo', q.x - .5, q.z, q.gun === 'smg' ? 30 : 14, { y: q.y, gun: q.gun }); };
    G.onRam = (c, push) => { if (c.prize && push > 1.6) c.hurt(push * 2.3, G.player.car); if (c.type === 'warden' || c.type === 'bastion' || c.type === 'harbor') { if (push > 2.6 && c.driver) pol().crime(.28, 1, true); } else if (push > 8 && c.driver) pol().crime(.14); };
    // leaning on the vehicle you have to stop wears it down as well, only slower than ramming it
    G.onRub = (t, c, x, z) => { const gap = G.t - (t.rubT ?? -9); if (gap <= 0) return; t.rubT = G.t; if (c.thr < .3 || t.speed < 2) return; const k = gap < .3 ? gap : .02; t.hurt(k * 3.4, c); if ((t.rubN = (t.rubN || 0) - k) < 0) { t.rubN = .3; G.fx?.sparks(x, t.y + .5, z, 2); G.snd?.crash(t, 2.2); } };
    G.onSmash = p => { S().smashed++; if (p.t === 'lamp' || p.t === 'signal') pol().crime(.05); if (p.t === 'hydrant') G.geyser = { x: p.x, z: p.z, y: p.y, t: G.t }; };
    G.onShot = a => { if (a.isPlayer) a.shotAt = G.t; };
    G.onCarShot = (c, a) => { if (!a.isPlayer) return; if (c.unit) pol().crime(.4, 2, true); else { if (c.ai) { c.ai.flee = 12; if (c.mode === 'rail') { c.mode = 'free'; c.ai.stun = 0; c.ai.pilot = null; } } G.story.onCarShot?.(c); pol().crime(.2); } };
    G.onBlast = (x, y, z, by) => { if (by === G.player) { pol().crime(.95, 1, true); G.player.shotAt = G.t; } };
    G.onPinched = () => this.caught(); G.onOut = by => this.out(by);
  }
  /** Arrested: lose a cut of the cash and any weapons you were carrying, wake up at the station. */
  caught() {
    const p = G.player, s = G.save; if (G.locked) return; G.locked = 'pinched'; p.safe = true; s.stats.pinched++; if (p.car) { p.car.drive(0, 1, 0, true); } p.sceneAnim = 'handsup'; if (p.state === 'foot' || p.state === 'down') { p.down = 0; p.state = 'scene'; } G.ui?.banner('Pinched', 'The Wardens have you', 'bad'); G.snd?.play('fail'); G.slow = .45; const failed = G.story.fail?.('You were arrested.', true);
    setTimeoutG(1.3, () => { G.fadeTo = 1; }); setTimeoutG(2.1, () => { const fine = Math.min(Math.round(s.money * .1), 800); s.money -= fine; for (const k of ['pistol', 'smg', 'cracker']) { p.ammo[k] = Math.floor(p.ammo[k] / 2); } p.gun = 'fist'; this.wake(P.SITES.police, fine ? `Released. You paid a ${money(fine)} fine.` : 'Released with a warning.'); });
  }
  out(by) {
    const p = G.player, s = G.save; if (G.locked) return; G.locked = 'out'; s.stats.out++; G.ui?.banner('Out cold', by === 'drown' ? 'The river won this one' : '', 'bad'); G.snd?.play('fail'); G.slow = .4; G.story.fail?.('You were knocked out.', true); setTimeoutG(1.5, () => { G.fadeTo = 1; }); setTimeoutG(2.3, () => { const a = P.SITES.clinic, b = P.SITES.clinic2, q = dist(p.x, p.z, a.x, a.z) < dist(p.x, p.z, b.x, b.z) ? a : b, fee = Math.min(Math.round(s.money * .08), 500); s.money -= fee; this.wake(q, fee ? `Patched up at the clinic for ${money(fee)}.` : 'Patched up at the clinic. No charge this time.'); });
  }
  wake(site, text) {
    const p = G.player; G.police.reset(); G.police.off = false; p.leaveNow(); p.hp = 100; p.down = 0; p.safe = false; p.sceneAnim = null; p.carry = false; G.shots.length = 0; const S = Math.sin(site.yaw), C = Math.cos(site.yaw); G.traffic.clear(); G.crowd2.clear(); p.teleport(site.x + S * 3, site.z + C * 3, site.yaw, 50); this.safeSpot(p); if (!G.story.active) G.env.time = (G.env.time + 2) % 24; G.env.step(0, false); G.traffic.fill(p.x, p.z); G.crowd2.fill(p.x, p.z); G.fadeTo = 0; G.locked = null; G.slow = 1; G.trail.length = 0; if (text) G.ui?.toast(text, 5); G.story.woke?.(); autosave();
  }
  /** Move the player somewhere with a short fade. */
  warp(x, z, yaw, then) { G.fadeTo = 1; G.locked = 'warp'; setTimeoutG(.75, () => { const p = G.player; p.teleport(x, z, yaw, 50); G.traffic.clear(); G.crowd2.clear(); then?.(); G.traffic.fill(x, z); G.crowd2.fill(x, z); G.fadeTo = 0; G.locked = null; G.trail.length = 0; }); }
}
