// Everyone on foot: passers-by with routes and moods, brawlers, officers and mission characters.
import * as P from './plan.js';
import { G } from './state.js';
import { newBody, passer, look, animate, mask } from './people.js';
import { slide, walkBody, fall, floorAt } from './body.js';
import { GUNS } from './player.js';
import { PI, TAU, clamp, lerp, sat, smooth, damp, wrapA, angDamp, rng, hash2 } from './util.js';

/* ---------------- pavements as a walking network ---------------- */
export const CORN = [];
{
  const add = (u, v) => { const [x, z] = P.toWorld(u, v); CORN.push({ id: CORN.length, u, v, x, z, l: [] }); return CORN.length - 1; }, join = (a, b, cross) => { CORN[a].l.push({ n: b, cross }); CORN[b].l.push({ n: a, cross }); };
  for (const b of P.BLOCKS) { const q = P.blockLoop(b), c = [add(q.u0, q.v0), add(q.u1, q.v0), add(q.u1, q.v1), add(q.u0, q.v1)]; for (let k = 0; k < 4; k++) { join(c[k], c[(k + 1) % 4]); CORN[c[k]].b = b.id; } }
  // river promenades
  for (const s of [-1, 1]) { let last = -1; for (let j = 0; j < P.NV; j++) for (const e of [-1, 1]) { if (j === 0 && e < 0 || j === P.NV - 1 && e > 0) continue; if (j === 6 && s < 0) { if (e > 0) { last = add(s * 89.6, 45 + 12); CORN[last].b = -2 - s; } continue; } const n = add(s * 89.6, P.VL[j] + e * (P.vhw(j) + 2.5)); CORN[n].b = -2 - s; if (last >= 0 && e < 0) join(last, n); last = n; } }
  // crossings: two corners facing each other over one street
  for (let a = 0; a < CORN.length; a++) for (let b = a + 1; b < CORN.length; b++) { const A = CORN[a], B = CORN[b]; if (A.b === B.b && A.b >= 0) continue; const du = Math.abs(A.u - B.u), dv = Math.abs(A.v - B.v), ax = dv < 4.5 && du > 10 && du < 25 ? 1 : du < 4.5 && dv > 10 && dv < 25 ? 0 : -1; if (ax < 0) continue; const mu = (A.u + B.u) / 2, mv = (A.v + B.v) / 2; let ok = true; for (const t of [.2, .5, .8]) { const k = P.ground(...P.toWorld(lerp(A.u, B.u, t), lerp(A.v, B.v, t))).kind; if (k !== P.K.ROAD && k !== P.K.WALK && k !== P.K.DECK) ok = false; } if (!ok) continue; let nd = null, bd = 30; for (const n of P.NODES) { const d = Math.hypot(n.u - mu, n.v - mv); if (n.type === 1 && d < bd) { bd = d; nd = n; } } if (nd) join(a, b, { n: nd, ax }); }
}
const R = rng(90210);

export class Ped {
  constructor(lk, x, z, yaw = 0, o = {}) { Object.assign(this, newBody(lk)); this.x = x; this.z = z; this.y = P.ground(x, z, o.y ?? 1e9).h; this.yaw = yaw; this.hp = 45; this.state = 'roam'; this.punch = this.throwT = this.flinch = this.kick = this.guard = this.cool = 0; this.hitN = 0; this.down = 0; this.downT = 0; this.T = 0; this.stuck = 0; this.side = 0; this.kx = this.kz = 0; this.pace = R.range(1.2, 1.7); this.off = R.range(-.7, .6); this.hand = [0, 0, 0]; this.held = 0; this.dmgK = .4; this.miss = .05; this.bt = R.range(.3, 1); this.acc = 0; this.mood = R(); Object.assign(this, o); }
  get alive() { return this.hp > 0; }
  step(dt) {
    this.cool = Math.max(0, this.cool - dt); this.punch = Math.max(0, this.punch - dt); this.flinch = Math.max(0, this.flinch - dt * 3); this.kick = Math.max(0, this.kick - dt * 7); this.throwT = Math.max(0, this.throwT - dt); this.guard = Math.max(0, this.guard - dt);
    if (this.inCar) { this.ride(); } else if (this.down) this.lie(dt); else { this.aim = 0; if (this.gun && this.gun !== 'fist') this.held = 0; (this.brain || this['do_' + this.state] || this.do_stand).call(this, dt); }
    if (this.gone) return; animate(this, dt, G.t);
  }
  ride() { const c = this.inCar, s = c.s, l = this.seatN ? .4 : -.38, f = this.seatN > 1 ? -1.1 : 0, q = c.s.id === 'gnat' ? c.at(0, 0, this.seatN ? -.78 : -.32) : c.s.id === 'putter' ? c.at(this.seatN ? .3 : 0, this.seatN ? .3 : .22, this.seatN ? -.75 : -.02) : c.s.id === 'heron' ? c.at(this.seatN ? 0 : .32, .02, this.seatN ? 1 - this.seatN : -2.75) : s.boat ? c.at(-l * 1.1, .1, -.5 - f) : c.at(l, .1, f); this.x = q[0]; this.y = q[1]; this.z = q[2]; this.yaw = c.yaw; this.pv = .3; this.anim = this.seatN && (s.boat || s.open) ? 'sit' : s.id === 'gnat' || s.id === 'putter' ? 'scooter' : s.id === 'heron' ? 'tiller' : s.boat ? 'boat' : 'car'; this.sp = 0; this.steer = c.st || 0; }
  /** Walk towards a point, slipping round corners and keeping out of canals. */
  moveTo(tx, tz, v, dt, turn) {
    let yaw = Math.atan2(tx - this.x, tz - this.z); if (this.side > 0) { this.side -= dt; yaw = this.sideYaw; } const wade = G.env.level - this.y; if (wade > .25) v *= 1 - .5 * smooth(.25, 1, wade);
    if (v > .1) { const drop = q => { const h = P.ground(this.x + Math.sin(q) * .95, this.z + Math.cos(q) * .95, this.y + .9).h; return G.env.level - h > 1.05 || this.y - h > 1.7; }; if (drop(yaw)) { const s = this.turnS ||= R.chance(.5) ? 1 : -1; if (!drop(yaw + s * .9)) yaw += s * .9; else if (!drop(yaw - s * .9)) { yaw -= s * .9; this.turnS = -s; } else if (!drop(yaw + s * 1.8)) yaw += s * 1.8; else v = 0; } }
    const r = walkBody(this, v, yaw, dt, turn || (v > 3 ? 9 : 6)); if (r.hit || r.car) { const S = Math.sin(yaw), C = Math.cos(yaw), into = -(S * r.nx + C * r.nz); if (into > .3) { this.stuck += dt; if (this.stuck > .1 && this.side <= 0) { let a = -r.nz, b = r.nx, d = S * a + C * b; if (Math.abs(d) < .15) d = (this.sd > .5 ? 1 : -1); if (d < 0) { a = -a; b = -b; } this.sideYaw = Math.atan2(a + r.nx * .25, b + r.nz * .25); this.side = .35 + this.stuck * .8 + R() * .3; if (this.stuck > 2.5) { this.sideYaw += PI; this.side = 1.2; this.stuck = 0; } } } } else this.stuck = Math.max(0, this.stuck - dt * .5); this.anim = 'walk'; return r;
  }

  /* ---- ordinary behaviour ---- */
  do_stand(dt) { this.sp = 0; fall(this, dt); if (this.kx || this.kz) { slide(this, this.kx * dt, this.kz * dt); const k = Math.exp(-6 * dt); this.kx *= k; this.kz *= k; } this.anim = this.act || 'idle'; if (this.face) { const d = Math.hypot(this.face.x - this.x, this.face.z - this.z); if (d < (this.faceR || 6)) this.yaw = angDamp(this.yaw, Math.atan2(this.face.x - this.x, this.face.z - this.z), 5, dt); } if (this.T > 0) { this.T -= dt; if (this.T <= 0 && this.then) { this.state = this.then; this.then = null; this.act = null; this.held &= ~mask('phone'); } } }
  do_sit(dt) { this.sp = 0; this.anim = this.act || 'sit'; }
  do_roam(dt) {
    const rain = G.env.rain > .25; if (!this.rt) this.attach(); const r = this.rt; if (!r) { this.do_stand(dt); return; } const A = CORN[r.a], B = CORN[r.b], [u, v] = P.toLogic(this.x, this.z), L = Math.hypot(B.u - A.u, B.v - A.v), du = (B.u - A.u) / L, dv = (B.v - A.v) / L, k = (u - A.u) * du + (v - A.v) * dv; this.held = rain && this.mood < .55 ? mask('brolly') : 0;
    if (r.wait) { // at the kerb
      this.sp = damp(this.sp, 0, 10, dt); fall(this, dt); this.anim = this.held ? 'brolly' : 'idle'; this.yaw = angDamp(this.yaw, Math.atan2(B.x - this.x, B.z - this.z), 4, dt); r.wt += dt; r.ck = (r.ck || 0) - dt; if (r.ck < 0) { r.ck = .4; if (this.safeCross(r.cross, A, B)) r.wait = false; else if (r.wt > 16) this.nextLink(r.b, r.a, true); } return;
    }
    if (k > L - 1.1) { this.nextLink(r.a, r.b); return; } const f = clamp(k + 2.6, 0, L), side = this.off * (r.cross ? .5 : 1), tu = A.u + du * f - dv * side, tv = A.v + dv * f + du * side, [tx, tz] = P.toWorld(tu, tv); this.moveTo(tx, tz, r.cross ? 2.1 : rain && this.mood > .8 ? 3.7 : this.pace, dt); if (this.held) this.anim = 'brolly'; if (this.held && this.sp < .1) this.anim = 'brolly';
    if (!r.cross && R() < dt * .012) { this.state = 'stand'; this.act = R.pick(['phone', 'phone', 'talk', 'film']); if (this.act !== 'talk') this.held = mask('phone'); this.T = R.range(4, 10); this.then = 'roam'; if (this.act === 'talk') this.act = 'idle'; } if (this.stuck > 1.8) { this.stuck = 0; this.nextLink(r.b, r.a, true); }
  }
  attach() { let b = null, bd = 1e9; for (const c of CORN) { const d = (c.x - this.x) ** 2 + (c.z - this.z) ** 2; if (d < bd && c.l.length) { bd = d; b = c; } } if (!b || bd > 22500) { this.rt = null; return; } const l = b.l.filter(q => !q.cross), q = (l.length ? l : b.l)[0]; this.rt = { a: q.n, b: b.id, cross: null }; }
  nextLink(a, b, noCross) { const C = CORN[b]; let l = C.l.filter(q => q.n !== a && (!noCross || !q.cross)); if (!l.length) l = C.l; const cr = l.filter(q => q.cross), st = l.filter(q => !q.cross), q = cr.length && (R.chance(.38) || !st.length) ? R.pick(cr) : R.pick(st.length ? st : l); this.rt = { a: b, b: q.n, cross: q.cross || null, wait: !!q.cross, wt: 0 }; }
  safeCross(c, A, B) { if (!c) return true; const t = G.t0 ?? G.t; if (c.n.signal) return P.signal(c.n.id, c.ax, t) === 0 && P.signal(c.n.id, c.ax, t + 6) === 0; const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; for (const o of G.cars) if (o.speed > 2 && Math.hypot(o.x - mx, o.z - mz) < 20) return false; return true; }
  hear(x, z, what, by) {
    if (this.down || this.inCar || this.friend || this.deaf) return; if (this.foe) { if (by?.isPlayer || this.alert) this.wake(by); return; } if (this.cop) return; const d = Math.hypot(this.x - x, this.z - z); if (what === 'fight') { if (this.state === 'flee') return; if (this.mood < .4) this.flee(x, z, 5); else if (this.state !== 'stand' || this.act !== 'film') { this.state = 'stand'; this.act = 'film'; this.held = mask('phone'); this.T = 4 + R() * 4; this.then = 'roam'; this.face = by; this.faceR = 20; } return; }
    if (this.state === 'flee') { this.dx = x; this.dz = z; this.T = Math.max(this.T, 5); return; } if (d < 14 && this.mood > .72) { this.state = 'cower'; this.T = 5 + R() * 5; this.dx = x; this.dz = z; } else this.flee(x, z, 7 + R() * 7); if (this.mood < .35) G.snd?.scream(this);
  }
  flee(x, z, T) { this.state = 'flee'; this.dx = x; this.dz = z; this.T = T; this.fy = Math.atan2(this.x - x, this.z - z) + R.range(-.5, .5); this.face = null; this.act = null; this.held = 0; this.rt = null; this.pv = .95; }
  do_flee(dt) { this.T -= dt; const y = Math.atan2(this.x - this.dx, this.z - this.dz); this.fy = angDamp(this.fy ?? y, y, .8, dt); this.moveTo(this.x + Math.sin(this.fy) * 9, this.z + Math.cos(this.fy) * 9, 5.1 + this.mood, dt); if (this.T <= 0) { this.state = 'roam'; this.rt = null; } }
  do_cower(dt) { this.sp = 0; fall(this, dt); this.anim = 'cower'; this.T -= dt; if (this.T <= 0) this.flee(this.dx, this.dz, 6); }

  /* ---- hurt and knocked down ---- */
  hurt(n, by, kx = 0, kz = 0, gun = null) {
    if (this.gone || this.safe) return; this.hp -= n; this.flinch = clamp(n / 20, .3, 1); this.kx += kx; this.kz += kz; this.lastBy = by; this.combo = G.t - (this.hitAt || -9) < 2.2 ? (this.combo || 0) + 1 : 1; this.hitAt = G.t; G.onHurt?.(this, by, n, gun); if (this.hp <= 0 || gun === 'blast' || !gun && this.combo >= 4 && !this.tough) { if (!this.down) this.knock(kx * 2.2, kz * 2.2, 0, by); if (this.hp <= 0) this.out(by); return; } if (this.down) return; if (n > 3 && R.chance(.5)) G.snd?.grunt(this);
    if (this.foe || this.cop) { this.wake(by); return; } if (this.friend) return; if (!gun && by?.isPlayer && this.mood > .7) { this.foe = true; this.brave = 1; this.state = 'fight'; this.alert = true; this.foeT = by; } else this.flee(by ? by.x : this.x + 1, by ? by.z : this.z, 9);
  }
  out(by) { if (this.ko) return; this.ko = true; this.hp = 0; this.koAt = G.t; this.held = 0; G.onKO?.(this, by); }
  knock(vx, vz, dmg, by) { if (this.down) { this.vx2 = vx; this.vz2 = vz; } if (this.inCar) return; const f = vx * Math.sin(this.yaw) + vz * Math.cos(this.yaw); this.down = 1; this.downT = 0; this.downDir = f > 0 ? 1 : -1; this.vx2 = vx; this.vz2 = vz; this.vy = clamp(Math.hypot(vx, vz) * .28, 1.2, 5.5); this.y += .05; this.aim = 0; this.act = null; this.held = 0; this.pv = .95; if (dmg) this.hurt(dmg, by, 0, 0, 'car'); }
  lie(dt) { this.downT += dt; const g = this.y <= (this.floor ?? this.y) + .05, k = Math.exp(-(g ? 3.6 : .3) * dt); this.vx2 = (this.vx2 || 0) * k; this.vz2 = (this.vz2 || 0) * k; slide(this, this.vx2 * dt, this.vz2 * dt, .3, false); fall(this, dt); this.sp = 0; this.kx = this.kz = 0; if (this.hp > 0 && this.downT > (this.tough ? 1.3 : 2.4)) { this.down = 0; this.snap = 7; this.combo = 0; this.kx = this.kz = 0; if (this.foe || this.cop) this.wake(this.lastBy); else this.flee(this.lastBy ? this.lastBy.x : this.x + 1, this.lastBy ? this.lastBy.z : this.z, 10); } else if (this.downT > .8) this.snap = 15; if (G.env.level > this.y + .7) { this.y = Math.max(this.y, G.env.level - .35); } }

  /* ---- fighting ---- */
  wake(by) { if (this.alert && this.state === 'fight') return; const first = !this.alert; this.alert = true; if (this.brain && !this.wakeAll) return; this.state = 'fight'; this.brain = null; this.act = null; this.face = null; if (first) { G.onAlert?.(this); for (const p of G.peds) if (p !== this && p.foe && !p.alert && !p.down && p.gang === this.gang && Math.hypot(p.x - this.x, p.z - this.z) < 26) p.wake(by); } }
  do_guard(dt) { // watchful: walks a beat or stands, notices the player
    if (this.beat && !this.sus) { const q = this.beat[this.bi || 0]; if (Math.hypot(q[0] - this.x, q[1] - this.z) < 1) { this.bw = (this.bw ?? 2.5) - dt; this.do_stand(dt); if (this.bw < 0) { this.bw = 2 + R() * 2; this.bi = ((this.bi || 0) + 1) % this.beat.length; } } else this.moveTo(q[0], q[1], 1.35, dt); } else this.do_stand(dt); const p = G.player, b = p.pos(), dx = b.x - this.x, dz = b.z - this.z, d = Math.hypot(dx, dz); this.look2 = (this.look2 || 0) - dt; if (this.look2 < 0) { this.look2 = .15; const a = Math.abs(wrapA(Math.atan2(dx, dz) - this.yaw)), rg = (this.sight || 19) * (p.state === 'drive' ? .8 : p.sp > 5 ? 1.15 : p.sp > 2 ? 1 : .72) * (G.env.uNight > .5 ? .85 : 1); this.sees = p.alive && (d < 3.2 || d < rg && a < 1.05) && P.clearLine(this.x, this.y + 1.55, this.z, b.x, b.y + 1.2, b.z); } this.sus = clamp((this.sus || 0) + (this.sees ? dt * clamp(2.6 - d * .09, .7, 3) : -dt * .5), 0, 1); if (this.sus > .25) { this.yaw = angDamp(this.yaw, Math.atan2(dx, dz), 6, dt); if (this.sus > .3 && !this.huh) { this.huh = 1; G.snd?.play('huh'); } } else this.huh = 0; if (this.sus >= 1) this.wake(p);
  }
  chase(tx, tz, v, dt) { // straight when the way is clear, otherwise along the trail the player left
    this.ct = (this.ct || 0) - dt; if (this.ct < 0) { this.ct = .35 + R() * .2; const y = this.y + .9; this.via = null; if (!P.clearLine(this.x, y, this.z, tx, (this.ty ?? this.y) + .9, tz)) { const T = G.trail || []; for (let k = T.length - 1; k >= Math.max(0, T.length - 70); k--) { const q = T[k]; if (Math.abs(q[1] - this.y) < 6 && P.clearLine(this.x, y, this.z, q[0], q[1] + .9, q[2])) { this.via = q; break; } } } } const g = this.via; g ? this.moveTo(g[0], g[2], v, dt) : this.moveTo(tx, tz, v, dt); }
  do_fight(dt) {
    const p = this.foeT && !this.foeT.isPlayer ? this.foeT : G.player, b = p.isPlayer ? p.pos() : p, dx = b.x - this.x, dz = b.z - this.z, d = Math.hypot(dx, dz), g = GUNS[this.gun || 'fist']; if (p.isPlayer ? !p.alive : p.down || p.gone) { this.do_stand(dt); this.anim = 'idle'; if (!p.isPlayer) this.foeT = null; return; } this.ty = b.y; if (this.gun && this.gun !== 'fist') this.held = mask(this.gun);
    if (this.brave && d > 24) { this.foe = false; this.brave = 0; this.alert = false; this.state = 'roam'; this.rt = null; return; } this.lt = (this.lt || 0) - dt; if (this.lt < 0) { this.lt = .25; this.clear = P.clearLine(this.x, this.y + 1.45, this.z, b.x, b.y + 1.2, b.z); }
    if (g.mag) { // armed
      if (this.clear && d < (this.range || 24)) { this.aim = g.aim; this.yaw = angDamp(this.yaw, Math.atan2(dx, dz), 9, dt); this.aimYaw = this.yaw; this.aimP = Math.atan2(b.y - this.y, d); this.mt = (this.mt || 0) - dt; if (this.mt < 0) { this.mt = .8 + R() * 1.8; this.mv = d < 6 ? -1.6 : d > 16 ? 1.9 : 0; this.ms = R.chance(.6) ? R.range(-1.9, 1.9) : 0; } const S = Math.sin(this.yaw), C = Math.cos(this.yaw), m = Math.hypot(this.mv, this.ms); slide(this, (S * this.mv + C * this.ms) * dt, (C * this.mv - S * this.ms) * dt); fall(this, dt); this.sp = damp(this.sp, m, 6, dt); this.ph += (this.mv < 0 ? -1 : 1) * this.sp * dt * 2.75; this.anim = this.sp > .15 ? 'walk' : 'idle'; if (this.kx || this.kz) { slide(this, this.kx * dt, this.kz * dt); this.kx *= .9; this.kz *= .9; }
        this.bt -= dt; if (this.bt < 0 && Math.abs(wrapA(Math.atan2(dx, dz) - this.yaw)) < .2) { if (!(this.burst > 0)) this.burst = g.auto ? R.int(4, 7) : R.int(1, 3); this.burst--; this.bt = this.burst > 0 ? g.rate * (g.auto ? 1.3 : 1.9) : R.range(.9, 2) * (this.slow || 1); const v = p.isPlayer ? (p.car ? p.car.speed * .5 : p.sp) : 0; this.miss = (.03 + v * .007) * (G.easy ? 1.5 : 1); this.kick = g.kick; G.combat.shoot(this, g, p); } } else this.chase(b.x, b.z, 5, dt);
      return;
    }
    if (p.isPlayer && p.state === 'drive') { if (d > 3) this.chase(b.x, b.z, 5.4, dt); else { this.do_stand(dt); this.guard = .3; this.yaw = angDamp(this.yaw, Math.atan2(dx, dz), 8, dt); if (this.cool <= 0 && p.car.gap(this.x, this.z) < 1.2) { this.cool = 1.2; this.punch = .34; this.hitN++; p.car.hurt(3); G.snd?.play('thump'); } } return; }
    if (d > 1.5) { this.chase(b.x, b.z, d > 4 ? 5.6 : 3.4, dt); if (d < 4) this.guard = .3; } else { this.sp = damp(this.sp, 0, 12, dt); fall(this, dt); if (this.kx || this.kz) { slide(this, this.kx * dt, this.kz * dt); const k = Math.exp(-6 * dt); this.kx *= k; this.kz *= k; } this.anim = 'idle'; this.guard = .4; this.yaw = angDamp(this.yaw, Math.atan2(dx, dz), 11, dt); if (this.cool <= 0 && this.flinch < .3) { this.cool = R.range(.75, 1.5) * (this.slow || 1); this.punch = .34; this.hitN++; G.snd?.play('swing'); G.combat.punch(this, p); } }
  }

  /* ---- directed by missions ---- */
  goTo(x, z, v = 1.6, then = null) { this.brain = dt => { if (Math.hypot(x - this.x, z - this.z) < .7) { this.brain = null; this.state = 'stand'; then?.(); return; } this.moveTo(x, z, v, dt); }; return this; }
  walkPath(l, v = 1.6, then = null) { let k = 0; this.brain = dt => { const q = l[k]; if (Math.hypot(q[0] - this.x, q[1] - this.z) < 1) { if (++k >= l.length) { this.brain = null; this.state = 'stand'; then?.(); } return; } this.moveTo(q[0], q[1], v, dt); }; this.left = () => l.length - k; return this; }
  follow(gap = 2.6) { this.brain = dt => { const p = G.player, b = p.pos(), d = Math.hypot(b.x - this.x, b.z - this.z); if (p.state === 'drive' && d < 8 && !p.car.s.bike | 0 && p.car.speed < 3) { const s = p.car.at(p.car.s.W / 2 + .5, 0, 0); if (Math.hypot(s[0] - this.x, s[2] - this.z) < 1.2 || d < 2.4) { this.board(p.car, 1); return; } this.moveTo(s[0], s[2], 5, dt); return; } if (d > gap) this.chase(b.x, b.z, d > 7 ? 6.6 : d > 4 ? 4.4 : 2, dt); else this.do_stand(dt); }; return this; }
  board(c, seat = 1) { this.inCar = c; this.seatN = seat; (c.riders ||= []).push(this); this.sp = 0; }
  leave(side = 1) { const c = this.inCar; if (!c) return; const s = c.at(side * (c.s.W / 2 + .55), 0, this.seatN > 1 ? -1 : .1); this.inCar = null; c.riders = (c.riders || []).filter(p => p !== this); this.x = s[0]; this.z = s[2]; this.y = floorAt(s[0], s[2], c.y + .6); this.pv = .95; this.vy = 0; this.seatN = 0; }
}

/* ---------------- who is where ---------------- */
const SPOTS = [];
{
  const r = rng(515), at = (x, z, yaw, o = {}) => SPOTS.push({ x, z, yaw, ...o });
  for (const s of P.STALLS) { const c = Math.cos(s.th), n = Math.sin(s.th), p = (a, b) => [s.x + a * c + b * n, s.z - a * n + b * c]; at(...p(0, -1.55), s.th, { act: 'cook', apron: 1 }); if (r.chance(.6)) at(...p(r.range(-1, 1), 2.1), s.th + PI, { act: r.pick(['idle', 'talk', 'film', 'talk']) }); }
  for (const p of P.PROPS) { if (p.t === 'bench' && r.chance(.36)) at(p.x + Math.cos(p.th) * r.range(-.4, .4), p.z - Math.sin(p.th) * r.range(-.4, .4), p.th, { act: r.pick(['sit', 'sit', 'drink']), sit: 1 }); if (p.t === 'stool' && r.chance(.45)) at(p.x, p.z, r.range(0, TAU), { act: r.pick(['drink', 'sit', 'drink']), sit: 1 }); }
  const ring = (s, n, rad, act, o) => { for (let k = 0; k < n; k++) { const a = k / n * TAU + r.range(-.3, .3), q = rad * r.range(.8, 1.2); at(s.x + Math.sin(a) * q, s.z + Math.cos(a) * q, a + PI + r.range(-.3, .3), { act: r.pick(act), ...o }); } };
  ring(P.SITES.banyan, 7, 9, ['dance', 'dance', 'cheer', 'film', 'talk']); ring(P.SITES.square, 5, 7, ['cheer', 'talk', 'idle', 'film']); ring(P.SITES.lookout, 5, 8, ['film', 'talk', 'idle']); ring(P.SITES.beach, 9, 16, ['cheer', 'talk', 'film', 'dance', 'idle']); ring(P.SITES.market, 5, 4, ['talk', 'film', 'talk', 'idle']);
  for (const k of ['noodle', 'noodle2', 'noodle3']) { const s = P.SITES[k], c = Math.cos(s.yaw), n = Math.sin(s.yaw); for (const a of [-3.2, 3.2]) at(s.x + a * c, s.z - a * n, s.yaw + r.range(-.4, .4), { act: r.pick(['talk', 'phone', 'idle']) }); }
  for (const a of [-5, 5]) { const s = P.SITES.police; at(s.x + a, s.z + 1, s.yaw, { act: 'idle', cop: 1 }); }
}
export class Crowd {
  constructor() { this.want = 34; this.t = 0; this.off = false; this.density = 1; for (const s of SPOTS) s.ped = null; }
  clear() { G.peds.length = 0; for (const s of SPOTS) s.ped = null; }
  fill(x, z) { for (let k = 0; k < 80 && this.count() < this.want * this.density; k++) this.walker(x, z, 8); this.spots(x, z, true); for (const p of G.peds) if (p.state === 'roam') for (let k = 0; k < 6; k++) p.step(1 / 20); }
  count() { let n = 0; for (const p of G.peds) if (p.pool && !p.ko) n++; return n; }
  walker(x, z, r0 = 34) {
    if (!this.hood || G.t - this.ht > 1.5 || Math.hypot(x - this.hx, z - this.hz) > 25) { this.ht = G.t; this.hx = x; this.hz = z; this.hood = CORN.filter(c => c.l.length && Math.abs(c.x - x) < 175 && Math.abs(c.z - z) < 175); } if (!this.hood.length) return null; const A = R.pick(this.hood); const l = A.l.filter(q => !q.cross), q = R.pick(l.length ? l : A.l), B = CORN[q.n]; if (q.cross) return null; const f = R(), [X, Z] = P.toWorld(lerp(A.u, B.u, f), lerp(A.v, B.v, f)), d = Math.hypot(X - x, Z - z); if (d < r0 || d > 92 || r0 > 20 && d < 75 && G.traffic?.seen(X, Z, d)) return null; if (G.env.level - P.ground(X, Z).h > .7) return null; const D = P.districtAt(X, Z), p = new Ped(passer(R, D), X, Z, 0, { pool: 1 }); p.rt = { a: A.id, b: B.id, cross: null }; p.yaw = Math.atan2(B.x - A.x, B.z - A.z); p.sp = p.pace; G.peds.push(p); return p;
  }
  spots(x, z, first) { let n = 0; for (const s of SPOTS) if (s.ped) n++; for (const s of SPOTS) { const d = Math.hypot(s.x - x, s.z - z); if (s.ped) { if (s.ped.gone || s.ped.state !== s.st) s.ped = null; continue; } if (d > 78 || n > 26 * this.density + 4 || s.used && G.t - s.used < 120 || (!first && d < 60 && G.traffic?.seen(s.x, s.z, d))) continue; const D = P.districtAt(s.x, s.z), lk = s.cop ? look('cop') : passer(R, D); if (s.apron) lk.mask |= mask('apron'); const p = new Ped(lk, s.x, s.z, s.yaw, { state: s.sit ? 'sit' : 'stand', act: s.act, spot: s, cop: s.cop ? 1 : 0, hp: s.cop ? 80 : 45, gun: s.cop ? 'pistol' : undefined }); if (s.act === 'film' || s.act === 'phone') p.held = mask('phone'); s.st = p.state; s.ped = p; s.used = 0; G.peds.push(p); n++; } }
  step(dt) {
    const p = G.player, X = p.x, Z = p.z; if (!this.off) { this.t -= dt; if (this.t < 0) { this.t = .15; const w = this.want * this.density * (G.env.time < 5 ? .35 : G.env.rain > .5 ? .7 : 1); if (this.count() < w) for (let k = 0; k < 4; k++) if (this.walker(X, Z)) break; this.st = ((this.st || 0) + 1) % 5; if (!this.st) this.spots(X, Z); } }
    const L = G.peds; for (let k = L.length - 1; k >= 0; k--) { const q = L[k], d = Math.hypot(q.x - X, q.z - Z); if (!q.keep && !q.inCar && (d > 112 || q.ko && (d > 45 && G.t - q.koAt > 6 || G.t - q.koAt > 40) || q.leaveNow && d > 30 && !G.traffic?.seen(q.x, q.z, d))) { q.gone = true; if (q.spot) { q.spot.ped = null; if (q.state !== q.spot.st) q.spot.used = G.t; } } if (q.gone) { L.splice(k, 1); continue; } if (d > 55 && !q.keep) { q.acc += dt; if (q.acc < .045) continue; q.step(Math.min(.12, q.acc)); q.acc = 0; } else q.step(dt); }
    this.traffic(dt);
  }
  /** Cars against people: dodge, bump, or be knocked over. */
  traffic(dt) {
    const pl = G.player; for (const c of G.cars) {
      const v = c.speed; if (v < 1.2 || c.s.boat && v < 3) continue; const ux = c.vx / v, uz = c.vz / v; for (const p of G.peds) { if (p.inCar || p.gone || Math.abs(p.x - c.x) > 16 || Math.abs(p.z - c.z) > 16 || Math.abs(p.y - c.y) > 1.7) continue; if (p.down) { if (p.downT > .3 && v > 3 && c.gap(p.x, p.z) < -.1 && !p.runOver) { p.runOver = 1; c.vy = Math.max(c.vy, .6); G.snd?.play('thump'); } continue; } this.meet(c, p, v, ux, uz, dt); } if (pl.state !== 'drive' && pl.state !== 'down' && pl.state !== 'enter' && pl.alive && Math.abs(pl.x - c.x) < 6 && Math.abs(pl.z - c.z) < 6 && Math.abs(pl.y - c.y) < 1.5 && c.gap(pl.x, pl.z) < .42) { const dx = pl.x - c.x, dz = pl.z - c.z, ap = (c.vx * dx + c.vz * dz) / (Math.hypot(dx, dz) || 1); if (ap > 3 && !(c.exitT && G.t - c.exitT < 1.2)) { pl.knock(c.vx * .8, c.vz * .8, clamp((ap - 2) * 4.2, 3, 95)); G.snd?.play('thump'); if (c.mode === 'rail') G.traffic.disturb(c, 3); } }
    }
  }
  meet(c, p, v, ux, uz, dt) {
    const dx = p.x - c.x, dz = p.z - c.z, al = dx * ux + dz * uz, off = dx * uz - dz * ux, g = c.gap(p.x, p.z); if (g < .3) { const ap = al / (Math.hypot(dx, dz) || 1) * v; if (ap > 2.7) { const k = v * .85; p.knock(ux * k + uz * off * .8, uz * k - ux * off * .8, 0, c.driver === 'player' ? G.player : c.driver); const dm = clamp((ap - 2.5) * 5.5, 4, 120); p.hurt(dm, c.driver === 'player' ? G.player : c.driver, 0, 0, 'car'); if (!p.down) p.knock(ux * k, uz * k, 0); c.vx *= 1 - .05 / c.s.mass; c.vz *= 1 - .05 / c.s.mass; G.snd?.play('thump'); if (c.driver === 'player') { G.cam?.shake(.12); G.onRunOver?.(p, v); if (c.s.bike && v > 14 && Math.random() < .35) G.player.thrown(c); } } return; }
    if (v > 5 && al > 0 && al < v * .95 + 2 && Math.abs(off) < c.s.W / 2 + .75 && !(p.dodge > G.t) && !p.keep && p.state !== 'sit') { p.dodge = G.t + 1.6; if (p.mood < .84) { const s = off >= 0 ? 1 : -1; p.kx += uz * s * 7; p.kz += -ux * s * 7; p.flinch = .5; if (p.state === 'stand' || p.state === 'roam') { if (Math.random() < .3) G.snd?.scream(p); if (p.state === 'stand') p.flee(c.x, c.z, 3); } } }
  }
}
