// The player: on foot, swimming, climbing, getting in and out of vehicles, health and weapons.
import * as P from './plan.js';
import { G } from './state.js';
import { newBody, outfit, OUTFITS, mask, animate } from './people.js';
import { slide, fall, floorAt, walkBody } from './body.js';
import { PI, clamp, lerp, sat, smooth, damp, angDamp, wrapA, approach } from './util.js';

export const GUNS = {
  fist: { name: 'Fists', dmg: 17, rate: .4, range: 1.9 },
  pistol: { name: 'Pistol', dmg: 25, rate: .24, range: 70, mag: 12, spread: .012, aim: 1, reload: 1.1, snd: 'pistol', kick: .8 },
  smg: { name: 'Rattler SMG', dmg: 12, rate: .085, range: 55, mag: 30, spread: .034, aim: 2, reload: 1.5, auto: 1, snd: 'smg', kick: .4 },
  cracker: { name: 'Firecrackers', dmg: 60, rate: .8, range: 24, thrown: 1 },
};
export const ORDER = ['fist', 'pistol', 'smg', 'cracker'];

export class Player {
  constructor() { Object.assign(this, newBody(outfit(OUTFITS[0]))); this.state = 'foot'; this.car = null; this.hp = 100; this.armor = 0; this.stam = 1; this.gun = 'fist'; this.ammo = { pistol: 0, smg: 0, cracker: 0 }; this.has = { fist: 1 }; this.magN = { pistol: 0, smg: 0 }; this.cool = 0; this.reloadT = 0; this.air = 0; this.hurtT = 9; this.vx = this.vz = 0; this.hand = [0, 0, 0]; this.punch = this.throwT = this.flinch = this.kick = this.guard = 0; this.hitN = 0; this.down = 0; this.downT = 0; this.isPlayer = true; this.r = .32; this.lockT = null; this.oxy = 1; this.wetT = 0; }
  dress(k) { this.outfitN = k; this.look = outfit(OUTFITS[k]); }
  teleport(x, z, yaw = 0, y) { this.leaveNow(); this.x = x; this.z = z; this.y = floorAt(x, z, y ?? 50); this.yaw = yaw; this.vy = this.sp = this.vx = this.vz = 0; this.state = 'foot'; this.down = 0; if (G.cam) G.cam.snap(yaw); }
  leaveNow() { const c = this.car; if (c) { c.driver = null; c.drive(0, 0, 0); c.siren = false; this.car = null; } this.inCar = null; }
  get alive() { return this.hp > 0; }
  pos() { return this.car || this; }

  step(dt, I) {
    this.cool = Math.max(0, this.cool - dt); this.hurtT += dt; this.flinch = Math.max(0, this.flinch - dt * 3); this.kick = Math.max(0, this.kick - dt * 7); this.punch = Math.max(0, this.punch - dt); this.throwT = Math.max(0, this.throwT - dt); this.guard = Math.max(0, this.guard - dt); this.lockHold = Math.max(0, (this.lockHold || 0) - dt);
    if (this.hp > 0 && this.hp < 50 && this.hurtT > 7) this.hp = Math.min(50, this.hp + 5 * dt);
    if (this.reloadT > 0) { this.reloadT -= dt; if (this.reloadT <= 0) this.fillMag(); }
    this['on_' + this.state](dt, I); this.held = this.heldMask(); animate(this, dt, G.t);
  }
  heldMask() { if (this.carry) return mask('box'); if (this.state !== 'foot' && this.state !== 'drive') return 0; if (this.gun === 'pistol') return mask('pistol'); if (this.gun === 'smg') return mask('smg'); return 0; }

  /* on foot */
  on_foot(dt, I) {
    const cam = G.cam, cy = cam ? cam.yaw : 0, m = Math.min(1, Math.hypot(I.mx, I.my)), fx = Math.sin(cy), fz = Math.cos(cy); let wx = 0, wz = 0; if (m > .08) { wx = (fx * I.my - fz * I.mx) / Math.max(1, Math.hypot(I.mx, I.my)); wz = (fz * I.my + fx * I.mx) / Math.max(1, Math.hypot(I.mx, I.my)); }
    const depth = G.env.level - P.ground(this.x, this.z, this.y + .9).h, onFloor = this.y <= (this.floor ?? this.y) + .06; if (depth > 1.15 && G.env.level > this.y + .95) { this.state = 'swim'; this.vy = 0; G.fx?.splash(this.x, G.env.level, this.z, 1); G.snd?.play('splash'); return; }
    const wade = smooth(.25, 1.1, depth), run = I.sprint && m > .5 && this.stam > .02 && !this.carry && !this.aimOn; this.stam = clamp(this.stam + (run && this.sp > 3 ? (this.tea > G.t ? 0 : -dt / 11) : dt / 6), 0, 1); if (this.stam <= .02) this.puff = 1; if (this.puff) { this.puff -= dt; if (this.puff <= 0 || !I.sprint) this.puff = 0; }
    const gun = GUNS[this.gun]; this.aimOn = I.aim && this.gun !== 'fist' && !this.carry; const lock = this.aimAt(I); if (I.fireHit || (I.fire && gun.auto)) this.attack(lock, I); const facing = this.aimOn || this.lockHold > 0; this.aim = facing && gun.aim && this.gun !== 'cracker' ? gun.aim : 0; if (this.gun === 'fist' && this.lockHold > 0) this.guard = .5;
    const want = m < .08 ? 0 : (m < .55 ? 1.75 : run && !this.puff ? 7.3 : 4.5) * (facing ? .62 : 1) * (this.carry ? .72 : 1) * (1 - .55 * wade), ctl = onFloor ? (want > this.sp ? 9 : 12) : 2.4; this.vx = damp(this.vx, wx * want / (m || 1) * (m > .08 ? 1 : 0), ctl, dt); this.vz = damp(this.vz, wz * want / (m || 1) * (m > .08 ? 1 : 0), ctl, dt);
    if (facing) { const t = this.aimYaw; this.yaw = angDamp(this.yaw, t, 20, dt); } else if (Math.hypot(this.vx, this.vz) > .35) this.yaw = angDamp(this.yaw, Math.atan2(this.vx, this.vz), 12, dt);
    const hit = slide(this, this.vx * dt, this.vz * dt); if (hit.hit || hit.car) { const vn = this.vx * hit.nx + this.vz * hit.nz; if (vn < 0) { this.vx -= vn * hit.nx; this.vz -= vn * hit.nz; } }
    if (I.jumpHit && onFloor && !this.climb(wx, wz)) { this.vy = 5.9; this.y += .03; G.snd?.play('jump'); } const v0 = this.vy; fall(this, dt); if (this.landV !== undefined) { if (this.landV < -12 && depth < .5) { this.hurt((-this.landV - 12) * 9, 'fall'); this.flinch = 1; } if (this.landV < -5) G.snd?.play('land'); this.landV = undefined; }
    this.air = this.y > this.floor + .06 ? this.air + dt : 0; this.sp = Math.hypot(this.vx, this.vz); const fwd = this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw); this.ph += (fwd < -.3 ? -1 : 1) * this.sp * dt * (this.sp > 3 ? 1.95 : 2.75); const st = Math.floor(this.ph / PI); if (st !== this.stp && this.air === 0 && this.sp > .8) { this.stp = st; G.snd?.step(this.sp, depth > .08); if (depth > .08) G.fx?.splash(this.x, G.env.level, this.z, .22); }
    this.anim = this.air > .12 ? 'air' : this.carry ? 'carry' : this.sp > .15 ? 'walk' : this.idleAnim || 'idle'; if (this.sp > .3) this.idleAnim = null;
    if (I.reloadHit) this.reload(); if (I.gunStep) this.swap(I.gunStep); if (I.gunPick) this.pick(I.gunPick); if (I.useHit) this.use();
  }
  use() { if (G.prompt && !G.prompt.off) { G.prompt.run(); return; } const c = this.nearCar(); if (c) this.enter(c); }
  /** Best vehicle within reach. */
  nearCar() { if (this.carry && !G.story?.carryOk) return null; let b = null, bd = 3.4; for (const c of G.cars) { if (c.dead || c.drown || c.fire || c.locked || c.type === 'bus' && c.driver) continue; const d = c.gap(this.x, this.z) + (c.driver ? .4 : 0) - (c.mine ? .6 : 0) - (G.story?.ctx?.task?.enter === c || G.story?.ctx?.need === c ? 2.2 : 0); if (d < bd && Math.abs(c.y - this.y) < 2.6) { bd = d; b = c; } } return b; }
  climb(wx, wz) {
    const S = Math.hypot(wx, wz) > .2 ? wx / Math.hypot(wx, wz) : Math.sin(this.yaw), C = Math.hypot(wx, wz) > .2 ? wz / Math.hypot(wx, wz) : Math.cos(this.yaw); let best = null; for (const c of P.near(this.x + S * .7, this.z + C * .7, 1)) { if (!c.box || c.off || c.y1 < this.y + .48 || c.y1 > this.y + 2.5 || c.y0 > this.y + 1.4) continue; const X = this.x + S * .85 - c.x, Z = this.z + C * .85 - c.z; if (Math.abs(X * c.c - Z * c.s) < c.hx + .12 && Math.abs(X * c.s + Z * c.c) < c.hz + .12 && (!best || c.y1 > best.y1)) best = c; } if (!best) return this.vault(S, C);
    const reach = best.thin ? 1.15 : .95, tx = this.x + S * reach, tz = this.z + C * reach, ty = floorAt(tx, tz, best.y1 + .1); for (const c of P.near(tx, tz, .2)) if (c !== best && c.box && !c.off && c.y1 > ty + .5 && c.y0 < ty + 1.5) { const X = tx - c.x, Z = tz - c.z; if (Math.abs(X * c.c - Z * c.s) < c.hx + .15 && Math.abs(X * c.s + Z * c.c) < c.hz + .15) return false; }
    this.goClimb(tx, ty, tz, Math.max(best.y1, ty), Math.atan2(S, C)); return true;
  }
  /** Slide over a bonnet or a parked scooter when there is room on the far side. */
  vault(S, C) {
    for (const c of G.cars) { if (c.s.H > 2.05 || c.speed > 3 || c.s.boat || Math.abs(c.y - this.y) > 1 || c.gap(this.x + S * .75, this.z + C * .75) > 0) continue; for (let d = 1; d < 6.2; d += .25) { const x = this.x + S * d, z = this.z + C * d; if (c.gap(x, z) < .45) continue; const y = floorAt(x, z, this.y + .6); if (Math.abs(y - this.y) > 1.2 || G.env.level - y > 1) return false; for (const o of G.cars) if (o !== c && o.gap(x, z) < .4) return false; for (const q of P.near(x, z, .4)) if (!q.off && q.y1 > y + .5 && q.y0 < y + 1.5 && (q.box ? Math.abs((x - q.x) * q.c - (z - q.z) * q.s) < q.hx + .35 && Math.abs((x - q.x) * q.s + (z - q.z) * q.c) < q.hz + .35 : Math.hypot(x - q.x, z - q.z) < q.r + .35)) return false; if (!P.clearLine(this.x, c.y + c.s.H + .3, this.z, x, c.y + c.s.H + .3, z)) return false; this.goClimb(x, y, z, c.y + Math.min(c.s.H, 1.5) * (c.s.bike ? .7 : 1), Math.atan2(S, C)); this.cl.T = .42 + d * .06; G.snd?.play('thump'); return true; } } return false;
  }
  goClimb(x, y, z, top, yaw) { this.cl = { x0: this.x, y0: this.y, z0: this.z, x, y, z, top, t: 0, T: .28 + Math.max(0, top - this.y) * .2 }; this.yaw = yaw; this.state = 'climb'; this.vx = this.vz = this.vy = 0; G.snd?.play('jump'); }
  on_climb(dt) { const c = this.cl; c.t += dt / c.T; const k = sat(c.t), up = smooth(0, .62, k), f = smooth(.45, 1, k); this.y = lerp(lerp(c.y0, c.top, up), c.y, smooth(.7, 1, k)); this.x = lerp(c.x0, c.x, f); this.z = lerp(c.z0, c.z, f); this.anim = k < .6 ? 'handsup' : 'air'; this.sp = 0; if (k >= 1) { this.state = 'foot'; this.y = c.y; this.vy = 0; } }
  on_swim(dt, I) {
    const cy = G.cam ? G.cam.yaw : 0, m = Math.min(1, Math.hypot(I.mx, I.my)), L = G.env.level; let wx = Math.sin(cy) * I.my - Math.cos(cy) * I.mx, wz = Math.cos(cy) * I.my + Math.sin(cy) * I.mx; const fast = I.sprint && this.stam > .02; this.stam = clamp(this.stam + (fast && m > .3 ? -dt / 14 : dt / 8), 0, 1);
    const want = m > .1 ? (fast ? 3.4 : 2.1) * m : 0, l = Math.hypot(wx, wz) || 1; this.vx = damp(this.vx, wx / l * want, 3, dt); this.vz = damp(this.vz, wz / l * want, 3, dt); this.sp = Math.hypot(this.vx, this.vz); if (this.sp > .4) this.yaw = angDamp(this.yaw, Math.atan2(this.vx, this.vz), 5, dt); const out = P.offshore(this.x, this.z); if (out > 0) { const [hx, hz] = P.homeward(this.x, this.z), k = Math.min(1, out / 15) * 4.2 * dt; this.x += hx * k; this.z += hz * k; } const h = slide(this, this.vx * dt, this.vz * dt); this.y = damp(this.y, L - 1.42 + Math.sin(G.t * 1.8) * .04, 6, dt); this.anim = 'swim'; this.wetT = 20; this.aim = 0; this.lockHold = 0;
    const gh = P.ground(this.x, this.z, this.y + 1.4).h; if (L - gh < 1.05) { this.state = 'foot'; this.y = Math.max(this.y, gh); return; }
    if (m > .3 || I.jumpHit) { const S = Math.sin(this.yaw), C = Math.cos(this.yaw); for (const r of [.75, 1.15]) { const tx = this.x + S * r, tz = this.z + C * r, g = P.ground(tx, tz, 50), y = g.h; if (y > L - .7 && y < L + 2.9 && (g.kind !== P.K.DECK || y < L + 1.5)) { let ok = true; for (const c of P.near(tx, tz, .25)) if (!c.off && c.y1 > y + .5 && c.y0 < y + 1.4 && !c.thin && (c.box ? Math.abs((tx - c.x) * c.c - (tz - c.z) * c.s) < c.hx + .2 && Math.abs((tx - c.x) * c.s + (tz - c.z) * c.c) < c.hz + .2 : Math.hypot(tx - c.x, tz - c.z) < c.r + .25)) ok = false; if (ok) { this.ledge = (this.ledge || 0) + dt; if (this.ledge > .22 || I.jumpHit) { this.ledge = 0; this.goClimb(tx + S * .3, y, tz + C * .3, y, this.yaw); } return; } } } } this.ledge = 0;
    if (Math.random() < this.sp * dt * 2.4) G.fx?.splash(this.x + Math.sin(this.yaw) * .5, L, this.z + Math.cos(this.yaw) * .5, .3); if (I.useHit) { const c = this.nearCar(); if (c && (c.s.boat || c.depth < .9)) this.enter(c); }
  }

  /* vehicles */
  door(c, side = -1) { const s = c.s; return c.at(side * (s.W / 2 + .42), 0, s.bike ? -.2 : s.boat ? 0 : s.three ? .3 : s.id === 'bus' ? s.L / 2 - 1.4 : (s.zf || 0) * .2); }
  enter(c) { this.state = 'enter'; this.inCar = c; this.en = { c, t: 0, at: 0, side: c.gap(this.x, this.z) < .8 && ((this.x - c.x) * Math.cos(c.yaw) - (this.z - c.z) * Math.sin(c.yaw)) > 0 && (c.s.bike || c.s.boat || c.s.three) ? 1 : -1 }; this.aim = 0; this.vx = this.vz = 0; c.holdT = 2; }
  on_enter(dt, I) {
    const e = this.en, c = e.c; e.t += dt; if (c.dead || c.fire && c.fire < 1 || c.speed > 9 || c.gap(this.x, this.z) > 6) { this.state = 'foot'; this.inCar = null; return; } c.holdT = 1; const d = this.door(c, e.side), dx = d[0] - this.x, dz = d[2] - this.z, l = Math.hypot(dx, dz);
    if (!e.at) { const sp = c.s.boat ? 5.5 : 5; if (l < .35 || e.t > 1.5) { e.at = .001; if (c.driver && c.driver !== 'player') { G.onJack?.(c); } G.snd?.play('door'); } else { this.x += dx / l * Math.min(l, sp * dt); this.z += dz / l * Math.min(l, sp * dt); this.y = damp(this.y, Math.max(floorAt(this.x, this.z, this.y + .3), c.s.boat ? c.y - .1 : -9), 14, dt); this.yaw = angDamp(this.yaw, Math.atan2(dx, dz), 14, dt); this.sp = 4.2; this.ph += dt * 9; this.anim = 'walk'; } return; }
    e.at += dt; const s = this.seat(c), k = smooth(0, .34, e.at); this.x = lerp(this.x, s[0], k * .5); this.y = lerp(this.y, s[1], k * .5); this.z = lerp(this.z, s[2], k * .5); this.yaw = angDamp(this.yaw, c.yaw, 12, dt); this.anim = this.seatPose(c); this.sp = 0; if (e.at > .36) this.board(c);
  }
  board(c) { if (c.driver && c.driver !== 'player') G.onJack?.(c); this.state = 'drive'; this.car = this.inCar = c; c.driver = 'player'; c.mode = 'free'; c.ai = null; c.parked = false; c.sleep = false; c.used = true; c.keep = G.t; c.steer = 0; this.gunOut = false; this.aim = 0; this.lockHold = 0; if (c.s.boat) this.wetT = 0; G.snd?.play('start'); G.onBoard?.(c); }
  seat(c) { const s = c.s; if (s.id === 'gnat') return c.at(0, .0, -.32); if (s.id === 'putter') return c.at(0, .22, -.02); if (s.id === 'heron') return c.at(.32, .02, -2.75); if (s.boat) return c.at(-.42, .1, -.5); return c.at(-.38, .1, 0); }
  seatPose(c) { const i = c.s.id; return i === 'gnat' ? 'scooter' : i === 'putter' ? 'scooter' : i === 'heron' ? 'tiller' : c.s.boat ? 'boat' : 'car'; }
  on_drive(dt, I) {
    const c = this.car; if (!c) { this.state = 'foot'; return; } const s = c.s; let thr = I.gas, brk = I.brake, st = -I.steer;
    if (c.drown) { this.exit(true); return; } c.drive(this.hold ? 0 : thr, this.hold ? 1 : brk, st, I.hand); if (this.hold && c.fwd < .5) c.drive(0, 0, 0, true); c.lights = G.env.dark; c.keep = G.t; if (I.horn) { if (c.horn <= 0) G.snd?.horn(c); c.horn = .15; } this.sp = 0; const q = this.seat(c); this.x = q[0]; this.y = q[1]; this.z = q[2]; this.yaw = c.yaw; this.steer = st; this.anim = this.seatPose(c); this.pv = .3; this.aim = 0;
    if (I.useHit && !this.hold) { if (G.prompt && G.prompt.drive) G.prompt.run(); else this.exit(); }
    // one-handed shooting from the window
    if (I.gunStep) this.swap(I.gunStep); const lock = this.aimAt(I); if ((I.fireHit || I.fire && GUNS[this.gun].auto) && this.gun !== 'fist' && this.gun !== 'cracker') this.attack(lock, I);
  }
  /** Is there room to stand at a point? */
  room(x, y, z) { for (const q of P.near(x, z, .3)) if (!q.off && q.y1 > y + .5 && q.y0 < y + 1.5) { const X = x - q.x, Z = z - q.z; if (q.box ? Math.abs(X * q.c - Z * q.s) < q.hx + .28 && Math.abs(X * q.s + Z * q.c) < q.hz + .28 : Math.hypot(X, Z) < q.r + .28) return false; } return true; }
  exit(force = false) {
    const c = this.car; if (!c) return; const v = c.speed, side = c.s.L / 2, W = c.s.W / 2; let spot = null; if (c.s.boat) spot = this.ashore(c); else for (const [l, f] of [[-W - .5, .3], [W + .5, .3], [-W - .5, -side * .6], [W + .5, -side * .6], [0, -side - .7], [0, side + .7]]) { const p = c.at(l, 0, f), y = floorAt(p[0], p[2], c.y + 1.2); if ((y > c.y - 3 || force) && this.room(p[0], y, p[2])) { spot = [p[0], y, p[2]]; break; } }
    if (!spot && c.s.boat) for (const l of [-W - .5, W + .5]) { const p = c.at(l, 0, .3); if (this.room(p[0], G.env.level - 1.3, p[2])) { spot = [p[0], G.env.level - 1.3, p[2]]; break; } }
    if (!spot) spot = [c.x, c.y + c.s.H + .1, c.z]; const vx = c.vx, vz = c.vz; this.leaveNow(); c.exitT = G.t; this.x = spot[0]; this.y = spot[1]; this.z = spot[2]; this.yaw = c.yaw; this.vy = 0; this.pv = .95; this.state = 'foot'; this.vx = this.vz = 0; this.steer = 0; G.snd?.play('door'); if (v > 7.5) { this.knock(vx * .75, vz * .75, clamp((v - 7) * 1.7, 0, 45)); } G.onLeave?.(c);
  }
  /** Stepping out of a boat: the nearest dry spot within a stride of the hull, a pier, a quay or a flooded pavement. */
  ashore(c) {
    const q = this.seat(c), L = c.s.L / 2, W = c.s.W / 2, wet = G.env.level - .8; let b = null, bd = 1e9; const look = (l, f, out) => { const p = c.at(l, 0, f), y = floorAt(p[0], p[2], c.y + 2.1); if (y < wet) return; const d = Math.hypot(p[0] - q[0], p[2] - q[2]) + out + Math.max(0, y - c.y); if (d < bd && this.room(p[0], y, p[2])) { bd = d; b = [p[0], y, p[2]]; } };
    for (const o of [.5, 1.2, 2, 2.8]) { for (const f of [-.8, -.4, 0, .4, .8]) { look(-W - o, f * L, o); look(W + o, f * L, o); } look(0, L + o, o); look(0, -L - o, o); } return b;
  }
  thrown(c) { if (this.state !== 'drive') return; const vx = c.vx, vz = c.vz; this._thr = 1; this.exit(true); this.knock(vx * .8 + Math.sin(c.yaw) * 3, vz * .8 + Math.cos(c.yaw) * 3, 0); this.vy = 3.5; }
  blown(c) { this.leaveNow(); this.state = 'foot'; this.pv = .95; this.knock((Math.random() - .5) * 8, (Math.random() - .5) * 8, 0); this.vy = 5; this.hurt(100, 'blast'); }
  knock(vx, vz, dmg) { if (this.state === 'drive') return; this.state = 'down'; this.down = 1; this.downT = 0; this.vx = vx; this.vz = vz; this.vy = Math.max(this.vy, 2); this.y += .05; const f = vx * Math.sin(this.yaw) + vz * Math.cos(this.yaw); this.downDir = f > 0 ? -1 : 1; this.carryDrop?.(); if (dmg) this.hurt(dmg, 'knock'); }
  on_down(dt) { this.downT += dt; const k = Math.exp(-(this.y <= (this.floor ?? 0) + .05 ? 3.4 : .3) * dt); this.vx *= k; this.vz *= k; slide(this, this.vx * dt, this.vz * dt, .3); fall(this, dt); this.landV = undefined; this.sp = 0; const deep = G.env.level - P.ground(this.x, this.z, this.y + .9).h > 1.15 && this.y < G.env.level - .9; if (deep && this.hp > 0) { this.down = 0; this.state = 'swim'; return; } if (this.hp <= 0) return; if (this.downT > 1.25 && Math.hypot(this.vx, this.vz) < 1.2) { this.down = 0; this.snap = 7; this.state = 'foot'; this.vx = this.vz = 0; setTimeoutG(.5, () => (this.snap = 15)); } }
  on_scene(dt) { fall(this, dt); this.sp = damp(this.sp, 0, 8, dt); this.vx = this.vz = 0; this.anim = this.sceneAnim || 'idle'; this.aim = 0; }
  on_out(dt) { this.on_down(dt); }

  hurt(n, by, from) {
    if (this.hp <= 0 || this.safe || n <= 0) return; n *= G.easy ? .55 : .85; if (this.armor > 0 && by !== 'fall' && by !== 'drown') { const a = Math.min(this.armor, n * .7); this.armor -= a; n -= a; } this.hp -= n; this.hurtT = 0; this.flinch = Math.max(this.flinch, clamp(n / 25, .15, 1)); G.view && (G.view.kick = 1); G.ui?.hurt(n, from); if (n > 4) G.snd?.play('hurt'); G.cam?.shake(clamp(n * .008, .02, .3));
    if (this.hp <= 0) { this.hp = 0; if (this.state === 'drive') { const c = this.car; this.exit(true); c && (c.vx *= .6); } this.state = 'down'; this.down = 1; this.downT = 0; this.downDir = Math.random() < .5 ? 1 : -1; G.onOut?.(by); }
  }
  heal(n) { this.hp = Math.min(100, this.hp + n); }

  /* weapons */
  list() { return ORDER.filter(k => this.has[k] && (k === 'fist' || this.ammo[k] + (this.magN[k] || 0) > 0 || k !== 'cracker')); }
  swap(d) { const l = this.list(), i = Math.max(0, l.indexOf(this.gun)); this.pick(l[(i + d + l.length) % l.length]); }
  pick(k) { if (!this.has[k] || k === this.gun) return; this.gun = k; this.reloadT = 0; this.cool = Math.max(this.cool, .18); G.snd?.play('swap'); if (GUNS[k].mag && !this.magN[k]) this.reload(); }
  give(k, n) { const first = !this.has[k]; this.has[k] = 1; if (k !== 'fist') this.ammo[k] = Math.min(k === 'cracker' ? 12 : 400, this.ammo[k] + n); if (GUNS[k].mag && !this.magN[k]) { this.gunFill = k; const g = GUNS[k], m = Math.min(g.mag, this.ammo[k]); this.magN[k] = m; this.ammo[k] -= m; } if (first) this.gun = k; }
  reload() { const g = GUNS[this.gun]; if (!g.mag || this.reloadT > 0 || this.magN[this.gun] >= g.mag || !this.ammo[this.gun]) return; this.reloadT = g.reload; G.snd?.play('reload'); }
  fillMag() { const g = GUNS[this.gun]; if (!g.mag) return; const n = Math.min(g.mag - this.magN[this.gun], this.ammo[this.gun]); this.magN[this.gun] += n; this.ammo[this.gun] -= n; this.reloadT = 0; }
  /** Work out what the player is pointing at. Locks softly onto people near the crosshair. */
  aimAt(I) {
    const cam = G.cam, gun = GUNS[this.gun], touch = I.touch || I.pad; this.target = null; if (!cam) { this.aimYaw = this.yaw; return null; } const ex = this.x, ey = this.y + (this.state === 'drive' ? 1.1 : 1.35), ez = this.z, wantLock = this.aimOn || I.fire || I.fireHit || this.lockHold > 0, range = gun.thrown ? 26 : this.gun === 'fist' ? 3.4 : gun.range * .8; let best = null, bs = 1e9; if (!wantLock) return null;
    for (const p of G.peds) { if (p.down || p.gone || p.friend && !p.foe) continue; const dx = p.x - ex, dz = p.z - ez, d = Math.hypot(dx, dz); if (d > range || d < .2) continue; const a = Math.abs(wrapA(Math.atan2(dx, dz) - (this.gun === 'fist' && !this.aimOn && this.sp > .3 ? Math.atan2(this.vx, this.vz) : cam.yaw))), hostile = p.foe || p.cop && G.police.level > 0; const lim = this.gun === 'fist' ? 1.9 : hostile ? (touch ? .85 : this.aimOn ? .14 : .5) : touch ? .3 : .07; if (a > lim) continue; const s = a * (hostile ? 9 : 22) + d * .12 + (p === this.lockT ? -1.2 : 0) + (hostile ? 0 : 4); if (s < bs && P.clearLine(ex, ey, ez, p.x, p.y + 1.2, p.z)) { bs = s; best = p; } }
    this.lockT = best; this.target = best; if (best) { this.aimYaw = Math.atan2(best.x - ex, best.z - ez); this.aimP = Math.atan2(best.y + 1.2 - ey, Math.hypot(best.x - ex, best.z - ez)); } else { this.aimYaw = cam.yaw; this.aimP = -cam.pitch; } return best;
  }
  attack(t, I) {
    if (this.cool > 0 || this.hp <= 0 || this.carry) return; const g = GUNS[this.gun]; if (this.gun === 'fist') { if (this.state !== 'foot') return; this.cool = g.rate; this.punch = .34; this.hitN++; this.lockHold = 1.1; G.snd?.play('swing'); if (t) this.yaw = this.aimYaw; else this.aimYaw = this.yaw; G.combat.punch(this, t); return; }
    if (this.gun === 'cracker') { if (!this.ammo.cracker) return; this.cool = g.rate; this.throwT = .5; this.ammo.cracker--; this.lockHold = .7; G.combat.toss(this, t); if (!this.ammo.cracker) setTimeoutG(.6, () => this.pick('fist')); return; }
    if (this.reloadT > 0) return; if (!this.magN[this.gun]) { if (this.ammo[this.gun]) this.reload(); else { this.cool = .35; G.snd?.play('click'); } return; } this.magN[this.gun]--; this.cool = g.rate; this.lockHold = 1; this.kick = g.kick; if (this.state === 'foot' && Math.abs(wrapA(this.yaw - this.aimYaw)) > .5) this.yaw = this.aimYaw; G.combat.shoot(this, g, t); if (!this.magN[this.gun] && this.ammo[this.gun]) this.reload();
  }
}
/** Run something later on the game clock. */
const queue = []; export function setTimeoutG(s, f) { queue.push([G.t + s, f]); }
export function runTimers() { for (let k = queue.length - 1; k >= 0; k--) if (G.t >= queue[k][0]) { const f = queue[k][1]; queue.splice(k, 1); f(); } }
export function clearTimers() { queue.length = 0; }
