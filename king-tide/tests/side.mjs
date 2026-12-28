// Everything outside the story, one scenario per process:  node tests/side.mjs <name>
import { Bot, boot, G, P, DT } from './bot.mjs';
import { blank } from '../js/input.js';
import { Car } from '../js/vehicle.js';
import { SHOPS } from '../js/shops.js';
import { load, fresh } from '../js/save.js';
import { MISSIONS } from '../js/missions.js';
import { missing } from './words.mjs';

const all = MISSIONS.map(m => m.id), V = process.argv.includes('-v');
let bad = 0; const ok = (c, t) => { if (!c) bad++; if (!c || V) console.log(`  ${c ? 'ok  ' : 'BAD '} ${t}`); return c; };
const start = (s = {}) => { const sim = boot({ done: ['soup', 'borrow', 'race'], money: 3000, ...s }); const b = new Bot(sim, { verbose: V }); b.run(.2); return b; };
const sit = (type, u, v, yaw = 0, o = {}) => { const [x, z] = P.toWorld(u, v); G.player.leaveNow(); G.player.teleport(x, z, yaw, 50); const c = new Car(type, x, z, yaw, o); c.used = true; c.keep = G.t; G.cars.push(c); G.player.board(c); return c; };
const press = (b, k) => { const I = blank(); I[k] = true; b.t += DT; b.sim.step(DT, I); };
const idle = (b, sec, until) => { for (let k = 0; k < sec / DT; k++) { b.t += DT; b.sim.step(DT, blank()); b.check(); if (until?.()) return true; } return !until; };

const S = {
  hulls() { // boats stay in the water: under the canal bridges on the highest tide, along the walls, and off again after running up a bank
    const b = start(), p = G.player; G.traffic.density = 0; G.traffic.clear(); G.police.off = true; G.env.tideAuto = false; const turn = (c, y) => -Math.max(-1, Math.min(1, ((y - c.yaw + 9 * Math.PI) % (2 * Math.PI) - Math.PI) * 2));
    const boat = (type, u, v, yaw, tide, vel = 6) => { G.env.tide = tide; G.env.setTide(tide > .5, 9999); for (let k = 0; k < 30; k++) { G.env.tide = tide; G.env.step(DT, false); } G.traffic.clear(); p.state = 'foot'; const c = sit(type, u, v, yaw); c.vx = Math.sin(yaw) * vel; c.vz = Math.cos(yaw) * vel; return c; };
    const sail = (c, sec, tide, f) => { let hi = -9, k = 0; for (; k < sec / DT; k++) { G.env.tide = tide; p.hp = 100; const I = blank(); if (f(I, ...P.toLogic(c.x, c.z))) break; b.t += DT; b.sim.step(DT, I); hi = Math.max(hi, c.y - G.env.level); } return [hi, k * DT]; };
    let n = 0, through = 0, top = -9; for (const h of P.HUMPS) for (const type of ['heron', 'marlin']) for (const [off, ang] of [[0, 0], [2.6, 0], [-2.6, 0], [0, .35], [-3, .35], [3, -.35]]) { const U = P.UL[h.i], V = P.VL[h.j], u = h.ax ? U - 20 : U + off, v = h.ax ? V + off : V - 20, along = (a, b) => (h.ax ? P.yawU(a, b) : P.yawV(a, b)), far = (a, b) => (h.ax ? a - U : b - V), c = boat(type, u, v, along(u, v) + ang, 1), [hi, t] = sail(c, 9, 1, (I, a, b) => { I.gas = .7; I.steer = turn(c, along(a, b) + (far(a, b) < -9 ? ang : 0)); return far(a, b) > 14; }); top = Math.max(top, hi); if (!ang) { n++; if (t < 8.9) through++; } }
    ok(top < .5, `no boat is lifted onto a canal bridge at king tide, highest ${top.toFixed(2)} m above the water`); ok(through === n, `${through} of ${n} boats go straight through under the canal bridges at king tide`);
    top = -9; for (const tide of [0, .4]) for (const [u, v, ang] of [[-225, 80, 1.57], [-225, 90, .8], [-200, 45, 2.4], [-300, 45, .5]]) { const c = boat('heron', u, v, P.yawV(u, v) + ang, tide); top = Math.max(top, sail(c, 6, tide, I => { I.gas = 1; })[0]); } ok(top < .5, `canal walls hold a boat, highest ${top.toFixed(2)} m above the water`);
    top = -9; let slow = 0; for (const tide of [0, .5, 1]) for (const type of ['heron', 'marlin']) for (const [v, s] of [[60, 1], [150, 1], [150, -1], [-90, 1], [-160, -1]]) { const u = P.riverC(v), yaw = P.yawV(u, v) + s * Math.PI / 2, c = boat(type, u, v, yaw, tide); top = Math.max(top, sail(c, 9, tide, I => { I.gas = 1; })[0]); const [x, z] = [c.x, c.z]; slow = Math.max(slow, sail(c, 12, tide, I => { I.brake = 1; return Math.hypot(c.x - x, c.z - z) > 6; })[1]); } ok(top < 1.3, `full throttle does not take a boat up a bank, highest ${top.toFixed(2)} m above the water`); ok(slow < 9, `and it backs off again in ${slow.toFixed(1)} s at most`);
    top = -999; let home = -999; for (const [u, v, a] of [[0, -560, Math.PI], [5, 500, 0], [-590, 0, -Math.PI / 2], [700, -200, Math.PI / 2]]) { const c = boat('marlin', u, v, P.yawV(0, 0) + a, 0, 12); sail(c, 25, 0, I => { I.gas = 1; top = Math.max(top, P.offshore(c.x, c.z)); }); home = Math.max(home, P.offshore(c.x, c.z)); } ok(top > 0 && top < 60, `out at sea the current stops a boat, ${top.toFixed(0)} m past the line at most`); ok(home < 0, 'and brings it back towards town');
  },
  shove() { // somebody who goes on pushing a vehicle that is already beaten must not hold up the story
    for (const [id, k, done, want] of [['king', 3, all.filter(m => m !== 'king'), 'chase'], ['shake', 0, ['soup', 'borrow', 'race'], 'stop'], ['float', 1, all.filter(m => m !== 'king' && m !== 'float'), 'stop']]) {
      const b = start({ done }), p = G.player; G.story.start(id, k); b.run(240, () => G.story.ctx?.task?.[want] && p.car && G.story.ctx.task[want] !== p.car); const M = G.story.ctx, t = M?.task?.[want]; if (!ok(t && p.car, `${id}: got to the chase`)) continue; const c = p.car, text = M.text, S = Math.sin(t.yaw), C = Math.cos(t.yaw), v = Math.max(12, t.speed), back = (t.s.L + c.s.L) / 2 + .15; c.x = t.x - S * back; c.z = t.z - C * back; c.y = t.y; c.yaw = t.yaw; for (const q of [c, t]) { q.vx = S * v; q.vz = C * v; q.w = 0; } t.hp = 20; let n = 0;
      for (; n < 20 / DT && M.text === text && !G.locked && !G.story.block && t.driver; n++) { const I = blank(), a = Math.atan2(t.x - c.x, t.z - c.z) - c.yaw; I.gas = 1; I.steer = -Math.max(-1, Math.min(1, ((a + 9 * Math.PI) % (2 * Math.PI) - Math.PI) * 3)); p.hp = 100; c.hp = Math.max(c.hp, 60); b.t += DT; b.sim.step(DT, I); if (G.story.ctx !== M) break; } ok(n * DT < 8 && G.story.ctx === M, `${id}: the story goes on ${(n * DT).toFixed(1)} s after the win, still being pushed`);
    }
  },
  firststep() { // the first thing anybody does is push forward: that has to lead ashore, not into the river
    for (const done of [[], ['soup', 'borrow']]) {
      const sim = boot({ done }), p = G.player; let wet = false; G.cam.snap(p.yaw);
      for (let k = 0; k < 7 / DT; k++) { const I = blank(); I.my = 1; sim.step(DT, I); if (p.state === 'swim') wet = true; }
      const [u, v] = P.toLogic(p.x, p.z); ok(!wet && u < -46, `pushing forward from the start with ${done.length} jobs done ends at ${u.toFixed(1)}, ${v.toFixed(1)}${wet ? ', after a swim' : ''}`);
    }
  },
  shops() {
    const b = start({ money: 60000, done: all, tideKey: true }); G.player.hp = 40;
    for (const s of SHOPS) {
      G.player.leaveNow(); if (s.drive) sit('meridian', ...P.toLogic(s.x, s.z), s.yaw); else G.player.teleport(s.x, s.z, 0, 5); idle(b, .5); const p = G.shops.prompt();
      if (!ok(p && p.run, `${s.name} (${s.k}) offers something: ${p?.text}`)) continue; if (s.t === 'coat') { const c = G.player.car; c.hurt(60); G.police.crime(3, 2, true); G.police.seen = false; p.run(); idle(b, 2.5); ok(c.hp === c.s.hp && !G.police.level, `respray at ${s.k} repairs and clears the heat (hp ${c.hp}, heat ${G.police.level})`); continue; }
      b.shopItems = null; p.run(); const l = b.shopItems; ok(l?.length > 1, `${s.k} has ${l?.length} items`); for (const i of l || []) { ok(i.name && !/undefined|NaN/.test(i.name + i.note + (i.cost ?? '') + (i.pay ?? '')), 'item text: ' + i.name + ' | ' + i.note); if (i.run && i.name !== 'Do a delivery run') { const m = G.save.money; i.run(); idle(b, i.close ? 2.6 : .1); ok(isFinite(G.save.money) && G.save.money <= m + 60000, 'bought ' + i.name + ' ' + (m - G.save.money)); if (G.story.active) { G.story.stop(); } if (i.close && s.drive && !G.player.car) break; } }
    }
    ok(G.save.outfits.length > 3, 'outfits owned: ' + G.save.outfits.length); ok(G.player.has.smg && G.player.armor === 100, 'weapons and vest bought');
  },
  taxi() {
    const b = start(); sit('taxi', 170, 82, P.yawV(170, 82)); const m = G.save.money, n = G.save.taxi; const think = b.think.bind(b); b.think = () => { const h = G.jobs.hail; if (G.story.active) return think(); if (!G.player.car && G.player.state === 'foot' && !G.locked && b.t > next) { next = b.t + 20; const e = P.nearestEdge(G.player.x, G.player.z), [u, v] = P.lanePt(e.e, 1, 0, e.c); b.pl = null; b.mine = null; sit('taxi', u, v, P.laneYaw(e.e, 1, e.c)); } const I = blank(); b.skip -= DT; return h && G.player.car ? b.drive(I, ...near(h), 4, { stop: 1 }) : b.hold(I); }; let next = 5; const near = h => { const q = P.nearestEdge(h.x, h.z); const e = q.e, o = e.lanes - 1, [ax, az] = P.toWorld(...P.lanePt(e, 1, o, q.c)), [bx, bz] = P.toWorld(...P.lanePt(e, 0, o, q.c)); return Math.hypot(ax - h.x, az - h.z) < Math.hypot(bx - h.x, bz - h.z) ? [ax, az] : [bx, bz]; };
    ok(b.run(420, () => G.save.taxi >= n + 2), `two fares finished in ${b.t.toFixed(0)} s, earned $${G.save.money - m}`);
  },
  courier() { // a second go is allowed here too
    let won = false, note = ''; for (let go = 0; go < 2 && !won; go++) {
      const b = start(), s = SHOPS.find(q => q.k === 'noodle'); G.player.teleport(s.x, s.z, 0, 5); idle(b, .3); const m = G.save.money; ok(G.jobs.courier(s), 'the run starts');
      won = b.run(300, () => G.save.courier > 0 || b.fails > 0) && !b.fails; note = won ? `all bowls delivered in ${b.t.toFixed(0)} s, earned $${G.save.money - m}` : `not delivered: ${b.failText || 'out of time'}`;
    } ok(won, note);
  },
  races() { // like a person, the robot may try a race a second time
    for (const [id, type] of [['river', 'kestrel'], ['hill', 'kestrel'], ['glass', 'vanta'], ['crook', 'marlin']]) {
      let won = false, note = ''; for (let go = 0; go < 2 && !won; go++) {
        const b = start(), r = G.jobs.races.find(q => q.id === id); sit(type, ...P.toLogic(r.x, r.z), 0); idle(b, .5); const p = G.jobs.prompt(); if (!p?.run) { note = `${r.name} cannot be entered: ${p?.text}`; continue; } const m = G.save.money; p.run();
        won = b.run(260, () => !G.story.active) && G.save.races[id] > 20; note = `${r.name}: ${b.log.filter(l => /place/.test(l)).pop()?.trim() || 'no result ' + (b.failText || '')}, best ${G.save.races[id]?.toFixed(1)} s, money ${G.save.money - m}`; if (!won) console.log('  lost once: ' + note);
      } ok(won, note);
    }
  },
  police() {
    for (const L of [1, 2, 3, 4, 5]) { const b = start({ has: { fist: 1, pistol: 1 }, ammo: { pistol: 90, smg: 0, cracker: 0 }, mag: { pistol: 12, smg: 0 } }); sit('brawler', 250, 82, P.yawV(250, 82)); G.police.crime(0, L, true); let units = 0, seen = 0, heli = 0, top = 0; b.think = function () { const I = blank(); this.skip -= DT; if (!G.player.alive || G.locked) return I; return this.lose(I); }; const out = b.run(75, () => { units = Math.max(units, G.police.units.length); if (G.police.seen) seen += DT; if (G.police.copter) heli = 1; top = Math.max(top, G.police.level); return G.police.level === 0; }); ok(units > 0, `heat ${L}: up to ${units} units, seen ${seen.toFixed(0)} s, helicopter ${heli ? 'yes' : 'no'}, ${out ? 'shaken off after ' + b.t.toFixed(0) + ' s' : 'still chased after 75 s'}`); if (L >= 4) ok(heli, 'helicopter joins at heat ' + L); }
    { const b = start(); G.player.teleport(...P.toWorld(250, 80), 0, 50); G.police.crime(0, 2, true); const m = G.save.money; ok(idle(b, 60, () => G.locked === 'pinched'), 'standing still gets you arrested'); idle(b, 5); ok(G.player.alive && !G.locked && !G.police.level && G.save.money < m, `released near the station, fine $${m - G.save.money}`); }
    { const b = start({ hp: 100 }); G.player.hurt(500, 'shot'); idle(b, 7); ok(G.player.alive && !G.locked && G.player.hp > 90 && Math.min(...['clinic', 'clinic2'].map(k => Math.hypot(P.SITES[k].x - G.player.x, P.SITES[k].z - G.player.z))) < 25, 'wakes up at the clinic with full health'); }
  },
  boats() {
    const b = start(), m = G.save.money; for (const q of P.PAPER) { G.player.teleport(q.x, q.z, 0, q.y + 1); idle(b, .4); } ok(G.save.boats.length === P.PAPER.length, `${G.save.boats.length} of ${P.PAPER.length} paper boats can be picked up`); ok(G.save.money - m === P.PAPER.length * 50 + 5000, 'paid $' + (G.save.money - m));
  },
  jumps() {
    const b = start(); for (const r of P.RAMPS) { const S = Math.sin(r.yaw), C = Math.cos(r.yaw), c = sit('kestrel', ...P.toLogic(r.x - S * 24, r.z - C * 24), r.yaw); c.vx = S * 25; c.vz = C * 25; for (let k = 0; k < 60 * 8 && !(G.save.jumps[r.name] && k > 200); k++) { const I = blank(); I.gas = 1; const tx = r.x + S * 60, tz = r.z + C * 60; I.steer = -Math.max(-1, Math.min(1, Math.atan2(Math.sin(Math.atan2(tx - c.x, tz - c.z) - c.yaw), Math.cos(Math.atan2(tx - c.x, tz - c.z) - c.yaw)) * 2)); b.sim.step(DT, c.air > 0 || Math.hypot(c.x - r.x, c.z - r.z) < 70 ? I : blank()); } ok(G.save.jumps[r.name] > 9, `${r.name}: ${G.save.jumps[r.name]?.toFixed(1)} m`); G.player.leaveNow(); }
  },
  tide() {
    const b = start({ done: all, tideKey: true }); sit('meridian', -98, 82, P.yawV(-98, 82)); idle(b, 2); const e = G.env, l0 = e.level; e.setTide(true, 90); const t0 = b.t; ok(idle(b, 90, () => e.level > P.KING - .06), `the river rises from ${l0.toFixed(2)} to ${e.level.toFixed(2)} in ${(b.t - t0).toFixed(0)} s`); ok(idle(b, 40, () => G.jobs.crates.length > 1), `salvage floats in: ${G.jobs.crates.length} crates`); const wet = G.cars.filter(c => c.depth > .2).length; ok(true, `${wet} vehicles are wading`); const c = G.jobs.crates[0]; if (c) { const m = G.save.money; G.player.leaveNow(); G.player.teleport(c.x, c.z, 0, 50); idle(b, 1.2); ok(G.save.crates > 0 && G.save.money > m, 'a crate can be picked up'); } ok(idle(b, 200, () => e.level < l0 + .3), `and it drains again by ${(b.t - t0).toFixed(0)} s`); ok(G.player.alive, 'the player is fine');
  },
  save() {
    const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } }; const b = start({ money: 4321 }); G.player.give('pistol', 30); G.player.teleport(...P.toWorld(170, 80), 1, 50); idle(b, 1); G.shops.sleep(7.2); idle(b, 3); const s = load(); ok(s && s.money === G.save.money && s.has.pistol && s.done.length === 3, 'saved and read back: ' + (s ? `$${s.money}, ${s.done.length} missions` : 'nothing')); const c = boot(s), d = new Bot(c, {}); d.run(1); ok(Math.hypot(G.player.x - s.x, G.player.z - s.z) < 6 && G.player.has.pistol, 'continues where it stopped'); mem[Object.keys(mem)[0]] = '{broken'; ok(load() === null || load()?.v, 'a damaged save is ignored'); mem[Object.keys(mem)[0]] = JSON.stringify({ v: 1, money: 'x' }); let r = null; try { r = load(); if (r) boot(r); ok(!r || isFinite(G.save.money), 'a nonsense save cannot break the game'); } catch (e) { ok(false, 'nonsense save crashed: ' + e.message); }
  },
  /** Mash every button for a while in different places, looking for crashes. */
  chaos() {
    const seed = +(process.argv.find(a => /^\d+$/.test(a)) || 1); let r = seed * 7919 + 13; const R = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); const b = start({ done: all.slice(0, seed % 11), has: { fist: 1, pistol: 1, smg: 1, cracker: 1 }, ammo: { pistol: 300, smg: 300, cracker: 12 }, mag: { pistol: 12, smg: 30 }, tideKey: true }); let I = blank(), n = 0, places = 0; const P0 = G.player;
    for (let k = 0; k < 60 * 240; k++) { if (--n < 0) { n = 10 + R() * 70; I = blank(); I.mx = R() * 2 - 1; I.my = R() * 2 - .6; I.sprint = R() < .5; I.gas = R() < .75 ? 1 : 0; I.brake = R() < .15 ? 1 : 0; I.steer = R() < .5 ? R() * 2 - 1 : 0; I.hand = R() < .1; I.fire = R() < .25; I.aim = R() < .2; I.horn = R() < .05; I.lx = (R() - .5) * 8; } const J = Object.assign(blank(), I); if (R() < .02) J.useHit = true; if (R() < .02) J.jumpHit = true; if (R() < .03 && I.fire) J.fireHit = true; if (R() < .004) J.gunStep = 1; if (R() < .05) J.skipHit = true; if (R() < .0012) { const q = P.NODES[Math.floor(R() * P.NODES.length)]; places++; if (P0.alive && !G.locked && !G.story.block) { if (R() < .3) sit(['gnat', 'heron', 'bus', 'putter', 'bastion', 'vanta'][Math.floor(R() * 6)], q.u + 3, q.v + 4); else P0.teleport(...P.toWorld(q.u + 9, q.v + 9), 0, 50); } } if (R() < .0006) G.police.crime(3, Math.floor(R() * 6), true); if (R() < .0004) G.env.setTide(!G.env.tideTarget, 60); b.t += DT; b.sim.step(DT, J); b.check(); if (G.story.failed && R() < .01) R() < .5 ? G.story.retry() : G.story.quit(); if (Math.abs(P0.pos().y) > 90) { ok(false, 'player left the world at ' + P.toLogic(P0.pos().x, P0.pos().z)); break; } if (!isFinite(P0.hp + G.save.money)) { ok(false, 'health or money is not a number'); break; } }
    ok(true, `four minutes of mashing, seed ${seed}: ${places} places, ${G.cars.length} vehicles, ${G.peds.length} people, state ${P0.state}`);
  },
};
const name = process.argv[2]; if (!S[name]) { console.log('scenarios: ' + Object.keys(S).join(' ')); process.exit(1); } const t = performance.now(); try { S[name](); } catch (e) { bad++; console.log('  CRASH ' + (e.stack || e).split('\n').slice(0, 4).join('\n    ')); } for (const w of missing()) ok(false, 'no Thai for: ' + w); console.log(`${bad ? 'FAIL' : 'PASS'} ${process.argv.slice(2).filter(a => a[0] !== '-').join(' ')} (${((performance.now() - t) / 1000).toFixed(1)} s${bad ? ', ' + bad + ' problems' : ''})`); process.exit(bad ? 1 : 0);
