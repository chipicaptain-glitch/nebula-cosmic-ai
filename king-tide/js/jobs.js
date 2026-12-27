// Things to do between missions: taxi fares, noodle runs, races, stunt jumps, salvage and paper boats.
import * as P from './plan.js';
import { G } from './state.js';
import { Ped } from './peds.js';
import { raceRun, RACES } from './missions.js';
import { SPEC } from './models.js';
import { PAINTS } from './paint.js';
import { autosave } from './save.js';
import { PI, TAU, clamp, lerp, money, dist } from './util.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)];
const PRIZE = { river: 600, hill: 800, glass: 1000, crook: 900 }, ENTRY = { river: 100, hill: 150, glass: 200, crook: 150 };
const FIELD = { river: ['pocket', 'meridian', 'kestrel'], hill: ['brawler', 'kestrel', 'meridian'], glass: ['vanta', 'kestrel', 'vanta'], crook: ['marlin', 'marlin', 'heron'] }, NAMES = [['Saskia', 0x2fb7a8], ['Mango', 0xf0a722], ['Turnstile', 0xb7c4b1]];
const HI = ['Hello! Quick as you can, please.', 'Is this one free? Wonderful.', 'I am late. I am always late.', 'Mind the puddles.', 'Not the bridge with the bump. Actually, yes, the bridge with the bump.'], BYE = ['Lovely. Keep the change.', 'That was fast. Alarmingly fast.', 'Five stars. Four and a half.', 'Here will do. My knees are shaking.'];

/** A random spot beside the road, r0 to r1 metres away. side: how far past the kerb. */
export function kerb(x, z, r0, r1, side = 1.2) {
  for (let k = 0; k < 240; k++) { const e = pick(P.EDGES); if (e.bridge) continue; const c = rnd(e.c0 + e.ta + 6, e.c1 - e.tb - 6), f = Math.random() < .5 ? 1 : 0, [mu, mv] = e.ax ? [e.k, c] : [c, e.k], [X, Z] = P.toWorld(mu, mv), d = Math.hypot(X - x, Z - z); if (d < r0 || d > r1) continue; const hw = (e.lanes === 2 ? P.AVE : P.ST) + side, o = hw * (e.ax ? (f ? 1 : -1) : (f ? -1 : 1)), q = e.ax ? P.toWorld(e.k + o, c) : P.toWorld(c, e.k + o), g = P.ground(q[0], q[1]); if (side > 0 && g.kind !== P.K.WALK || G.env.level - g.h > .5) continue; if (P.near(q[0], q[1], .8).some(b => !b.brk && b.y1 > g.h + .4 && b.y0 < g.h + 1.6 && (b.box ? Math.abs((q[0] - b.x) * b.c - (q[1] - b.z) * b.s) < b.hx + .6 && Math.abs((q[0] - b.x) * b.s + (q[1] - b.z) * b.c) < b.hz + .6 : Math.hypot(q[0] - b.x, q[1] - b.z) < b.r + .6))) continue; const yaw = P.laneYaw(e, f, c); return { x: q[0], z: q[1], y: g.h, road: P.toWorld(...P.lanePt(e, f, 0, c)), yaw: yaw - PI / 2, name: P.streetAt?.(X, Z) || '' }; } return null;
}

export class Jobs {
  constructor() { this.hail = null; this.boats = []; this.crates = []; this.active = false; }
  begin() {
    this.clearHail(); for (const b of this.boats) if (b.mark && G.marks) G.marks.remove(b.mark); for (const r of this.races || []) if (r.mark && G.marks) G.marks.remove(r.mark); const s = G.save;
    this.boats = P.PAPER.map((b, i) => ({ ...b, i })).filter(b => !s.boats.includes(b.i)); for (const b of this.boats) if (G.marks) b.mark = G.marks.add({ x: b.x, z: b.z, y: b.y, kind: 'job', model: 'boat', r: 0, tall: 0, spin: .9, bob: 1 });
    this.races = RACES.map(r => { const [x, z] = P.toWorld(r.boat ? P.riverC(r.start[1]) + r.start[0] : r.start[0], r.start[1]); const y = r.boat ? G.env.level : P.ground(x, z).h; return { ...r, x, z, y, mark: G.marks ? G.marks.add({ x, z, y, kind: 'race', r: 3.4, tall: 24, off: true }) : null }; }); this.crates = []; this.ht = 3; this.jt = 0; this.near = null;
  }
  get open() { return !G.story.active && !G.police.level && !G.locked && G.player.alive; }
  racesOn() { return G.save.done.includes('race'); }
  pause() { this.clearHail(true); }
  clearHail(keepPed) { const h = this.hail; if (!h) return; if (h.mark && G.marks) G.marks.remove(h.mark); if (!keepPed && h.p && !h.p.inCar) { h.p.keep = false; h.p.state = 'roam'; h.p.rt = null; h.p.act = null; } this.hail = null; }

  step(dt) {
    const p = G.player, s = G.save; if (!s) return; const b = p.pos(); this.jump(p.car);
    this.jt -= dt; if (this.jt > 0) return; this.jt = .15; this.paper(b); this.salvage(b); this.taxi(b, .15);
    this.near = null; for (const r of this.races) { const on = this.racesOn() && this.open; if (r.mark) { r.mark.off = !on; if (r.boat) r.mark.y = G.env.level; } if (on && p.car && !!p.car.s.boat === !!r.boat && Math.hypot(b.x - r.x, b.z - r.z) < (r.boat ? 12 : 6)) this.near = r; }
  }
  prompt() { const r = this.near, p = G.player; if (!r || p.state !== 'drive' || !this.open) return null; const best = G.save.races[r.id]; if (p.car.speed > 5) return { text: `Stop to enter: ${r.name}`, off: 1 }; return { text: `Race: ${r.name}, entry ${money(ENTRY[r.id])}`, drive: 1, sub: best ? `Best time ${fmt(best)}` : `First prize ${money(PRIZE[r.id])}`, run: () => this.race(r) }; }

  /* ---- races ---- */
  race(r) {
    const s = G.save, fee = ENTRY[r.id]; if (s.money < fee) { G.ui?.toast('Not enough cash for the entry fee'); G.snd?.play('no'); return; } G.sim.pay(-fee, 'Entry'); const car = G.player.car, type = car.type, col = [car.c1, car.c2, car.boost, car.armor];
    G.story.start({ id: 'race-' + r.id, name: r.name, side: true, pay: 0, cps: [{ w: () => P.toWorld(r.boat ? P.riverC(r.start[1]) + r.start[0] : r.start[0], r.start[1]), u: r.start[0], v: r.start[1], d: r.start[2] }],
      *run(M) { let c = G.player.car; if (!c || c.type !== type || c.dead) { c = M.car(type, r.start[0], r.start[1], r.start[2], { c1: col[0], c2: col[1], exact: 1, live: 1, set: { boost: col[2], armor: col[3], mine: 1 } }); } G.traffic.density = .3; for (const t of [...G.cars]) if (t.ai?.civ && Math.hypot(t.x - c.x, t.z - c.z) < 90) G.traffic.remove(t); yield* raceRun(M, { car: c, course: r, laps: r.laps, rivals: NAMES.map((n, i) => [n[0], FIELD[r.id][i], n[1]]), ease: G.easy ? .74 : .84 }); const prize = [0, PRIZE[r.id], PRIZE[r.id] * .4, PRIZE[r.id] * .2, 0][M.place]; M.pay = Math.round(prize); const old = s.races[r.id]; if (!old || M.time < old) { s.races[r.id] = M.time; M.bonus = `Best time: ${fmt(M.time)}`; } else M.bonus = `Time: ${fmt(M.time)}`; if (M.place === 1) s.raceWins = (s.raceWins || 0) + 1; } });
  }

  /* ---- taxi: someone waves whenever you are in a cab ---- */
  taxi(b, dt) {
    const p = G.player, on = this.open && p.car?.type === 'taxi'; if (!on) { this.clearHail(); this.ht = 2; return; } if (!G.save.seen.taxi) { G.save.seen.taxi = 1; G.ui?.hint('You are driving a cab. People waving at the kerb will pay for a ride.', 6); }
    let h = this.hail; if (h && (h.p.gone || h.p.down || h.p.state === 'flee' || Math.hypot(h.x - b.x, h.z - b.z) > 230)) { this.clearHail(); h = null; this.ht = 3; }
    if (!h) { this.ht -= dt; if (this.ht > 0) return; const q = kerb(b.x, b.z, 45, 130); this.ht = 2; if (!q) return; const w = new Ped(G.passer(P.districtAt(q.x, q.z)), q.x, q.z, q.yaw, { keep: true, state: 'stand', act: 'wave', deaf: true }); G.peds.push(w); this.hail = { p: w, x: q.x, z: q.z, mark: G.marks ? G.marks.add({ x: q.x, z: q.z, y: q.y, kind: 'job', r: 1.4, tall: 22 }) : null }; return; }
    if (Math.hypot(h.x - b.x, h.z - b.z) < 7.5 && p.car.speed < 1.5) this.fare(h);
  }
  fare(h) {
    const c = G.player.car, to = kerb(h.x, h.z, 190, 520, -1.6) || kerb(h.x, h.z, 120, 600, -1.6); if (!to) return; const w = h.p, d = Math.hypot(to.x - h.x, to.z - h.z), t0 = d * 1.35 / 12.5 + 14, name = P.DIST[P.districtAt(to.x, to.z)]?.name || 'the far side'; this.pause(); G.peds.includes(w) || G.peds.push(w);
    G.story.start({ id: 'fare', name: 'Taxi fare', side: true, quiet: true, pay: 0, cps: [{ u: 0, v: 0 }], lost: () => { if (w.inCar) w.leave(1); w.keep = false; w.act = null; w.state = 'roam'; w.rt = null; },
      *run(M) { w.brain = null; const s = c.at(c.s.W / 2 + .5, 0, -.6); let on = false; w.goTo(s[0], s[2], 3.4, () => { on = true; }); let t = 0; M.obj('Wait for your passenger'); yield () => { t += G.dt; return on || t > 3 || Math.hypot(w.x - c.x, w.z - c.z) < 2.2; }; w.brain = null; w.board(c, 1); w.act = null; G.snd?.play('door'); M.say(['Passenger', `${pick(HI)} ${name}, please.`]); M.check(() => c.dead || c.drown, 'Your passenger will be writing to somebody about this.'); M.check(() => G.player.car !== c && (M.off = (M.off || 0) + G.dt) > 9, 'Your passenger gave up on you.'); let left = t0, calm = 1; M.tick = dt => { left -= dt; if (G.player.car === c) M.off = 0; if (c.hitT > .16 && !M.hk) { M.hk = 1; calm = Math.max(0, calm - .16); } else if (c.hitT <= .02) M.hk = 0; }; M.gauge('Tip', () => clamp(left / t0, 0, 1) * calm, { warm: 1 });
        yield* M.go(to.x, to.z, { w: true, r: 7.5, stop: true, car: c, text: `Take your passenger to ${name}`, kind: 'job' }); M.tick = null; const tip = Math.round(clamp(left / t0, 0, 1) * calm * (25 + d * .09)); M.pay = Math.round(18 + d * .11) + tip; G.save.taxi++; M.gauge(null); w.leave(1); w.state = 'stand'; w.act = 'wave'; w.keep = false; w.T = 3; w.then = 'roam'; G.peds.includes(w) || G.peds.push(w); M.say(['Passenger', calm < .4 ? 'I would like to lie down now.' : pick(BYE)]); G.ui?.toast(tip > 4 ? `Fare paid, with a $${tip} tip` : 'Fare paid'); } });
  }

  /* ---- noodle runs, started from any noodle boat ---- */
  courier(from) {
    const n = 5, stops = []; let at = from; for (let k = 0; k < n; k++) { const q = kerb(at.x, at.z, 110, 260, -1.8); if (q) { stops.push(q); at = q; } } if (stops.length < 3) { G.ui?.toast('No orders right now'); return false; } const o = P.ground(from.x, from.z);
    G.story.start({ id: 'courier', name: 'Noodle run', side: true, pay: 0, cps: [{ w: () => [from.x + Math.sin(from.yaw || 0) * 2, from.z + Math.cos(from.yaw || 0) * 2], u: 0, v: 0 }],
      *run(M) { const [su, sv] = P.toLogic(from.x + Math.sin(from.yaw || 0) * 4.2, from.z + Math.cos(from.yaw || 0) * 4.2), c = M.car('gnat', su, sv, 1, { c1: PAINTS[2], set: { mine: 1 } }); let got = 0, cash = 0; const need = k => (k ? dist(stops[k - 1].x, stops[k - 1].z, stops[k].x, stops[k].z) : dist(from.x, from.z, stops[0].x, stops[0].z)) * 1.4 / 13 + 9; M.timer(need(0) + 8, 'The order went cold.'); for (let k = 0; k < stops.length; k++) { yield* M.go(stops[k].x, stops[k].z, { w: true, r: 6.5, text: `Deliver the noodles, ${k} of ${stops.length} done`, kind: 'job', ring: 4 }); got++; const left = M.clock.left, tip = Math.round(clamp(left, 0, 25) * 1.6); cash += 30 + tip; G.snd?.play('cash'); G.ui?.toast(tip > 12 ? `Still steaming. $${30 + tip}` : `Delivered. $${30 + tip}`); if (k + 1 < stops.length) { M.clock.left = Math.min(left, 14) + need(k + 1); } } M.timer(null); M.pay = cash; M.bonus = `${got} bowls delivered`; G.save.courier++; } });
    return true;
  }

  /* ---- stunt jumps ---- */
  jump(c) {
    if (!c || c.s.boat) { this.rp = null; return; } if (c.rampT > .4) { let b = null, bd = 12; for (const r of P.RAMPS) { const d = Math.hypot(r.x - c.x, r.z - c.z); if (d < bd) { bd = d; b = r; } } this.rp = b; this.rt = G.t; } if (!c.landed) return; const air = c.landed, len = c.jumpLen; c.landed = 0; const s = G.save, r = this.rp && G.t - this.rt < 5 ? this.rp : null; this.rp = null; if (len > (s.stats.jump || 0)) s.stats.jump = len;
    if (r && air > .7 && len > 9) { const first = !s.jumps[r.name], best = len > (s.jumps[r.name] || 0) + .5; if (best) s.jumps[r.name] = len; if (first) { G.sim.pay(250, 'Stunt'); G.ui?.banner(r.name, `${len.toFixed(1)} m, ${air.toFixed(1)} s in the air. Jump ${Object.keys(s.jumps).length} of ${P.RAMPS.length}`, 'good'); G.snd?.play('win2'); if (Object.keys(s.jumps).length === P.RAMPS.length) { G.sim.pay(1500, 'All jumps'); G.ui?.toast('Every stunt jump in the city. $1,500 bonus', 5); } } else { G.ui?.toast(`${len.toFixed(1)} m jump${best ? ', a new best' : ''}`); if (best) G.sim.pay(40, 'Stunt'); } }
    else if (air > 1.05 && len > 14) { G.ui?.toast(`${air.toFixed(1)} seconds of air, ${len.toFixed(0)} m`); G.sim.pay(Math.round(len), 'Air time'); }
  }

  /* ---- paper boats ---- */
  paper(b) { const p = G.player; if (!p.alive || G.story.block) return; for (let k = this.boats.length - 1; k >= 0; k--) { const q = this.boats[k]; if (Math.hypot(q.x - b.x, q.z - b.z) > (p.car ? 3 : 1.7) || Math.abs(q.y - b.y) > 3) continue; if (q.mark) G.marks.remove(q.mark); this.boats.splice(k, 1); const s = G.save; s.boats.push(q.i); const n = s.boats.length; G.sim.pay(50, 'Paper boat'); G.snd?.play('boat'); G.fx?.confetti(q.x, q.y + .6, q.z); G.ui?.toast(`Paper boat ${n} of ${P.PAPER.length}`, 3.5); if (n === P.PAPER.length) { G.sim.pay(5000, 'All paper boats'); G.ui?.banner('Good luck, all of it', 'You found every paper boat. $5,000', 'good'); G.snd?.play('win'); } autosave(); } }

  /* ---- salvage floats in on a king tide ---- */
  salvage(b) {
    const e = G.env, wet = e.level > P.KING - .5; if (!wet) { if (this.crates.length) { for (const c of this.crates) c.life = 0; this.crates = []; } return; } this.crates = this.crates.filter(c => G.drops.includes(c)); this.ct = (this.ct || 0) - .15; if (this.crates.length >= 7 || this.ct > 0) return; this.ct = 1; const q = this.wetSpot(b); if (!q) return;
    const n = 60 + Math.floor(Math.random() * 9) * 10, d = G.sim.drop('crate', q[0], q[1], n, { life: 400, y: 9, take: c => { const s = G.save; s.crates++; G.sim.pay(n, 'Salvage'); G.fx?.splash(c.x, G.env.level, c.z, .8); if (Math.random() < .3) { const w = pick(['cracker', 'pistol']); if (G.player.has[w] || w === 'cracker') { G.player.give(w, w === 'cracker' ? 2 : 18); G.ui?.toast(w === 'cracker' ? 'Salvage, and two dry firecrackers' : 'Salvage, and some dry ammunition'); return true; } } G.ui?.toast('Salvage crate'); if (!s.seen.crate) { s.seen.crate = 1; G.ui?.hint('King tides wash salvage crates into the streets. Grab them before the water goes down.', 6); } return true; } }); this.crates.push(d);
  }
  wetSpot(b) { for (let k = 0; k < 24; k++) { const e = pick(P.EDGES), c = rnd(e.c0 + e.ta, e.c1 - e.tb), [x, z] = P.toWorld(...P.lanePt(e, k % 2, 0, c)), d = Math.hypot(x - b.x, z - b.z); if (d < 26 || d > 150) continue; const w = G.env.level - P.ground(x, z).h; if (w > .22 && w < 6 && !G.drops.some(o => Math.hypot(o.x - x, o.z - z) < 25)) return [x, z]; } return null; }
}
export const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
