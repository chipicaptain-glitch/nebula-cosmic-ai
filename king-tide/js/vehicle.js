// Vehicle physics: slip-based arcade handling, jumps, collisions, flooding and damage.
import * as P from './plan.js';
import { G } from './state.js';
import { SPEC } from './models.js';
import { PAINTS, FIXED } from './paint.js';
import { PI, clamp, lerp, sat, smooth, damp, wrapA, angDamp } from './util.js';

const g0 = 16;                 // a little heavier than real, so jumps stay snappy
let nextId = 1;
const curve = a => Math.sin(1.5 * Math.atan(8.5 * a));

// points along a boat's hull (share of its length, share of its width) and the eight directions round a point
const HULL = [[.47, 0], [.3, .42], [.3, -.42], [-.3, .42], [-.3, -.42], [-.47, 0]], ROSE = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [Math.sin(k * PI / 4), Math.cos(k * PI / 4)]);
export class Car {
  constructor(type, x, z, yaw, o = {}) {
    const s = this.s = SPEC[type], f = FIXED[type], n = nextId++; this.id = n; this.type = type; this.x = x; this.z = z; this.yaw = yaw; this.y = P.ground(x, z, o.y ?? 1e9).h; if (s.boat) this.y = G.env ? G.env.level : P.SEA; this.vy0 = this.y;
    this.vx = this.vz = this.vy = this.w = this.pitch = this.roll = this.steer = this.spin = 0; this.lean = this.dive = 0; this.lift = [0, 0, 0, 0]; this.thr = this.brk = this.st = 0; this.hb = false;
    this.hp = s.hp; this.dmg = 0; this.fire = 0; this.dead = false; this.wet = 0; this.depth = 0; this.ground = true; this.air = 0; this.slip = 0; this.rev = false; this.mode = 'free'; this.driver = null; this.lights = false; this.brake = false; this.siren = false; this.horn = 0; this.age = 0; this.still = 0; this.hitT = 0; this.sleep = false;
    this.c1 = o.c1 || (f ? f[0] : PAINTS[(n * 7) % PAINTS.length]); this.c2 = o.c2 || (f ? f[1] : PAINTS[(n * 5 + 3) % PAINTS.length]); this.k2 = (s.L * s.L + s.W * s.W) / 12 * 1.15; this.r = Math.hypot(s.L, s.W) / 2; this.boost = 1; Object.assign(this, o.set || {});
  }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get fwd() { return this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw); }
  /** World position of a point given in body coordinates (left, up, forward). */
  at(l, u, f) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.x + l * c + f * s, this.y + u, this.z - l * s + f * c]; }
  /** Distance from a point to the body outline. */
  gap(x, z) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), dx = x - this.x, dz = z - this.z, l = Math.abs(dx * c - dz * s) - this.s.W / 2, f = Math.abs(dx * s + dz * c) - this.s.L / 2; return Math.hypot(Math.max(l, 0), Math.max(f, 0)) + Math.min(Math.max(l, f), 0); }
  drive(thr, brk, st, hb = false) { this.thr = thr; this.brk = brk; this.st = st; this.hb = hb; this.sleep = false; }
  step(dt) {
    this.age += dt; this.hitT = Math.max(0, this.hitT - dt); this.horn = Math.max(0, this.horn - dt);
    if (this.sleep && !this.fire) return;
    this.s.boat ? this.stepBoat(dt) : this.stepCar(dt);
    if (this.speed < .08 && Math.abs(this.w) < .03 && this.thr === 0 && this.ground && !this.s.boat) { this.still += dt; if (this.still > .6 && !this.fire) { this.sleep = true; this.vx = this.vz = this.w = 0; } } else this.still = 0;
    if (this.fire > 0) { this.fire -= dt; this.fxFire(dt); if (this.fire <= 0) this.explode(); }
    else if (!this.dead && this.hp < this.s.hp * .3 && G.fx) { this.smokeT = (this.smokeT || 0) - dt; if (this.smokeT < 0) { this.smokeT = .12; const p = this.at(0, this.s.boat ? .8 : (this.s.y2 || .6) + .35, this.s.L * (this.s.bike ? 0 : .34)); G.fx.smoke(p[0], p[1], p[2], this.hp < this.s.hp * .14 ? .12 : .45, .7); } }
  }
  fxFire(dt) { this.smokeT = (this.smokeT || 0) - dt; if (this.smokeT < 0 && G.fx) { this.smokeT = .04; const p = this.at((Math.random() - .5) * .7, .85, this.s.L * .3 + (Math.random() - .5) * .5); G.fx.flame(p[0], p[1], p[2]); G.fx.smoke(p[0], p[1] + .5, p[2], .07, 1); } }
  stepCar(dt) {
    const s = this.s, S = Math.sin(this.yaw), C = Math.cos(this.yaw), lf = s.zf, lr = -s.zr, L = lf + lr, env = G.env;
    let vf = this.vx * S + this.vz * C, vl = this.vx * C - this.vz * S; const v = Math.abs(vf), wet = env ? env.wet : 0;
    // ground under the four wheels
    this.rampT = Math.max(0, (this.rampT || 0) - dt);
    const tw = s.bike ? .12 : s.W / 2 - .2, yq = this.y + .85; let hs = this._h || (this._h = [0, 0, 0, 0]), kind = 0, low = 1e9;
    for (let k = 0; k < 4; k++) { const l = k % 2 ? tw : -tw, f = k < 2 ? lf : -lr, gr = P.ground(this.x + l * C + f * S, this.z - l * S + f * C, yq); hs[k] = gr.h; if (gr.ramp) this.rampT = .5; if (k === 0) kind = gr.kind; low = Math.min(low, gr.h); }
    const hf = (hs[0] + hs[1]) / 2, hr = (hs[2] + hs[3]) / 2, h = (hf + hr) / 2, slope = clamp((hf - hr) / L, -1.2, 1.2), level = env ? env.level : P.SEA; this.kind = kind;
    this.depth = Math.max(0, level - Math.max(h, this.y)); const deep = level - h > 1.05 && level - this.y > .3 || level > this.y + 1.05;
    // steering, throttle and brakes
    this.grip = this.ground || this.air < .1;
    const mu = s.grip * (kind === P.K.BANK || kind === P.K.COAST ? .72 : 1) * (1 - .14 * wet) * (this.flat ? .8 : 1) * (this.grip ? 1 : 0), lim = Math.min(s.bike ? .62 : s.three ? .66 : .6, Math.atan(L * s.grip * 19 / Math.max(9, v * v)) + .02);
    this.steer = damp(this.steer, clamp(this.st, -1, 1) * lim, v > 14 ? 9 : 12, dt);
    let ax = 0; this.brake = false; const dead = this.dead || deep || this.drown, flood = smooth(.18, .75, this.depth), top = s.top * this.boost * (this.flat ? .5 : 1) * (1 - .62 * flood) * (kind === P.K.BANK || kind === P.K.COAST ? .72 : 1), acc = s.acc * (this.boost > 1 ? 1.12 : 1) * (1 - .45 * flood);
    if (this.grip) {
      const fwdIn = this.thr - this.brk;
      if (!dead && fwdIn > .02) { if (vf < -.8) { ax = 13 * s.grip * fwdIn; this.brake = true; } else ax = fwdIn * acc * Math.max(0, 1 - (vf / top) ** 2) * (vf < 7 ? 1.12 : 1); }
      else if (!dead && fwdIn < -.02) { if (vf > .8) { ax = 13.5 * s.grip * fwdIn * (1 - .15 * wet); this.brake = true; } else ax = fwdIn * acc * .75 * Math.max(0, 1 - (vf / 9.5) ** 2); }
      const drag = (this.thr || this.brk ? .25 : dead || !this.driver ? 2.6 : 1.1) + .0016 * v * v + (vf > top ? (vf - top) * 1.1 : 0) + flood * 3.2 + (kind === P.K.BANK || kind === P.K.COAST ? 1 : 0); ax -= clamp(vf * 8, -drag, drag);
      if (this.hb) { ax -= clamp(vf * 6, -5.2, 5.2); this.brake = true; } ax -= slope * g0 * .55 * (v > .5 || Math.abs(slope) > .12 ? 1 : 0);
    } else ax = -.0009 * vf * v;
    // tyres
    let ay = 0, aw = 0; const d = this.steer, b = smooth(1.6, 4.4, v);
    if (this.grip) {
      const sv = vf < 0 ? -1 : 1, af = Math.atan2(vl + this.w * lf, Math.max(v, 2)) - d * sv, ar = Math.atan2(vl - this.w * lr, Math.max(v, 2)), push = clamp(Math.abs(ax) / (mu * 17 + .01), 0, .72), rear = this.hb ? .34 : 1.1 * Math.sqrt(1 - push * push * (ax > 0 ? .55 : .3));
      const F = -mu * 20 * lr / L * curve(af), Rr = -mu * 20 * lf / L * rear * curve(ar); ay = (F * Math.cos(d) + Rr) * b; aw = (lf * F * Math.cos(d) - lr * Rr) / this.k2 * b + (this.hb && v > 5 ? this.st * 2.6 * sv : 0); this.slip = b * Math.max(Math.abs(ar) - .1, 0) + (this.hb && v > 5 ? .22 : 0);
      this.w += aw * dt; this.w = lerp(damp(this.w, vf * Math.tan(d) / L, 14, dt), damp(this.w, 0, this.hb ? .5 : 1.4, dt), b); const kl = lerp(11, .25, b); ay -= vl * kl * (1 - Math.exp(-dt * kl)) / (dt * kl + 1e-6);
      this.w = clamp(this.w, -3.4, 3.4);
    } else { this.w = damp(this.w, 0, .5, dt); this.slip = 0; }
    this.vx += (S * ax + C * ay) * dt; this.vz += (C * ax - S * ay) * dt; this.ay = ay; this.ax = ax;
    if (this.ground && this.thr === 0 && v < .25 && !this.brk) { this.vx *= Math.exp(-9 * dt); this.vz *= Math.exp(-9 * dt); this.w *= Math.exp(-9 * dt); }
    this.yaw = wrapA(this.yaw + this.w * dt); this.x += this.vx * dt; this.z += this.vz * dt; vf = this.vx * S + this.vz * C;
    // height: stick to the ground unless it drops away faster than gravity
    const yN = this.y + this.vy * dt - .5 * g0 * dt * dt;
    if (deep) { // sinking in the river
      this.ground = h > level - 1.6; this.vy = damp(this.vy, -.55, 1.6, dt); this.y = Math.max(h, this.y + this.vy * dt); this.vx *= Math.exp(-1.9 * dt); this.vz *= Math.exp(-1.9 * dt); this.w *= Math.exp(-1.5 * dt); this.sink = (this.sink || 0) + dt; if (this.sink > .7) this.drown = true; if (this.driver === 'player' && G.fx && Math.random() < dt * 9) G.fx.splash(this.x, level, this.z, .5); this.pitch = damp(this.pitch, this.y > h + .3 ? .22 : -slope, 1.2, dt);
    } else if (this.ground ? yN <= h || clamp(slope * vf, -14, 14) >= this.vy - g0 * dt - .14 : yN <= h) {
      const vg = clamp(slope * vf, -14, 14); if (!this.ground) { const imp = vg - this.vy; if (this.air > .12 && imp > 2.5) { this.dive = clamp(imp * .012, 0, .12); G.snd?.thud(this, imp); G.fx?.dust(this.x, h, this.z, imp * .1); } if (imp > 12 && this.air > .3) this.hurt((imp - 12) * 4); if (this.air > .45) { this.landed = this.air; this.jumpLen = Math.hypot(this.x - this.jx, this.z - this.jz); } this.air = 0; }
      this.ground = true; this.sink = 0; this.y = h; this.vy = vg;
    } else { if (this.ground) { this.jx = this.x; this.jz = this.z; } this.ground = false; this.air += dt; this.vy -= g0 * dt; this.y = Math.max(yN, h); }
    // body attitude
    const hl = (hs[1] + hs[3]) / 2, hR = (hs[0] + hs[2]) / 2, gp = this.ground ? -Math.atan(slope) : clamp(-this.vy * .022, -.3, .4), gr = this.ground && !s.bike ? Math.atan((hl - hR) / (2 * tw)) : 0;
    this.pitch = damp(this.pitch, gp, this.ground ? 16 : 2.4, dt); this.roll = damp(this.roll, gr, this.ground ? 16 : 2, dt); this.dive = damp(this.dive, this.ground ? clamp(-ax * .0042, -.05, .06) : 0, 6, dt); this.lean = damp(this.lean, s.bike ? -Math.atan(clamp(vf * this.w, -14, 14) / 13) * .82 : clamp(vf * this.w * .0052, -.085, .085), 7, dt);
    this.vy0 = this.ground ? damp(this.vy0, this.y, 22, dt) : this.y; if (Math.abs(this.vy0 - this.y) > .3) this.vy0 = this.y + clamp(this.vy0 - this.y, -.3, .3); this.spin = (this.spin + vf / s.r * dt) % (PI * 2);
    for (let k = 0; k < 4; k++) { const f = k < 2 ? lf : -lr, l = k % 2 ? tw : -tw, pl = this.y - Math.tan(this.pitch) * f + Math.tan(this.roll) * l; this.lift[k] = this.ground ? clamp(hs[k] - pl, -.09, .1) : damp(this.lift[k], -.09, 8, dt); }
    this.collide(); if (this.depth > .12 && v > 2.5 && G.fx) G.fx.wake(this, level, dt); if (this.slip > .13 && this.ground && v > 4 && G.fx) G.fx.skid(this, dt);
  }
  stepBoat(dt) {
    const s = this.s, S = Math.sin(this.yaw), C = Math.cos(this.yaw), env = G.env, level = env ? env.level : P.SEA; let vf = this.vx * S + this.vz * C, vl = this.vx * C - this.vz * S; const v = Math.abs(vf);
    const e = s.L * .36, bed = f => P.bedH(this.x + S * f, this.z + C * f, this.y + .6), hb = bed(e), hm = bed(0), hs = bed(-e), h = Math.max(hb, hm, hs), dep = level - h, beach = smooth(s.draft + .12, s.draft - .22, dep); this.depth = dep; this.beached = beach > .6;
    this.steer = damp(this.steer, this.st, 5, dt); const fwd = this.dead ? 0 : this.thr - this.brk; let ax = fwd > 0 ? fwd * s.acc * this.boost * Math.max(0, 1 - (vf / (s.top * this.boost)) ** 2) : fwd * s.acc * .55 * Math.max(0, 1 - (vf / 6) ** 2) * (vf < 0 ? 1 : 1.6);
    // aground: out of the water the screw has no grip, so a boat never climbs a bank, and going back down is easy
    const slope = beach > .3 && Math.abs(hb - hs) > .12 ? Math.sign(fwd * (hb - hs)) : 0; if (slope > 0) ax *= smooth(-.55, -.1, dep); ax -= vf * (.16 + beach * (slope < 0 ? 2.4 : 5)) + Math.sign(vf) * .002 * vf * vf; this.brake = false;
    this.w = damp(this.w, this.steer * (.35 + Math.abs(fwd) * .75) * smooth(0, 6, v + Math.abs(fwd) * 2.2) * (vf < -.5 ? -1 : 1) * 1.35 * (1 - beach * .7), 3.4, dt); const ay = -vl * (1.05 + beach * 6);
    this.vx += (S * ax + C * ay) * dt; this.vz += (C * ax - S * ay) * dt; this.yaw = wrapA(this.yaw + this.w * dt); this.x += this.vx * dt; this.z += this.vz * dt;
    const t = G.t, bob = Math.sin(t * 1.3 + this.id) * .05 + Math.sin(t * 2.1 + this.id * 2) * .03, keel = s.draft * .9 - .1, lb = Math.max(level, hb + keel), ls = Math.max(level, hs + keel), want = Math.max((lb + ls) / 2, hm + keel) + (dep > s.draft ? bob - .02 : 0); this.y = damp(this.y, want, 7, dt); this.vy = 0; this.ground = true; this.vy0 = this.y;
    this.pitch = damp(this.pitch, -clamp(vf / s.top, 0, 1) * .12 + Math.sin(t * 1.1 + this.id) * .015 - clamp(Math.atan2(lb - ls, e * 2), -.3, .3), 3, dt); this.roll = damp(this.roll, Math.sin(t * .9 + this.id * 3) * .025, 3, dt); this.lean = damp(this.lean, -clamp(this.w * v * .012, -.25, .25), 4, dt);
    const out = P.offshore(this.x, this.z); if (out > 0) { const [hx, hz] = P.homeward(this.x, this.z), k = Math.min(1.5, out / 45) * 1.3 * s.acc * this.boost * dt; this.vx += hx * k; this.vz += hz * k; this.w += clamp(wrapA(Math.atan2(hx, hz) - this.yaw), -1, 1) * Math.min(1, out / 30) * 5 * dt; }
    this.quays(); this.collide(); if (v > 2 && G.fx) G.fx.boatWake(this, level, dt);
  }
  /** Quay walls, jetties and the feet of bridges. The bed jumps up there by more than any slope does, so the hull is pushed back and slides along. */
  quays() {
    const s = this.s, S = Math.sin(this.yaw), C = Math.cos(this.yaw), y = this.y;
    for (const [f, l] of HULL) {
      const x = this.x + S * f * s.L + C * l * s.W, z = this.z + C * f * s.L - S * l * s.W, h = P.bedH(x, z, y + .6); if (h < y + .35) continue;
      let nx = 0, nz = 0; for (const [a, b] of ROSE) if (P.bedH(x + a * .7, z + b * .7, y + .6) < h - 1) { nx += a; nz += b; } const n = Math.hypot(nx, nz); if (n < .3) continue; nx /= n; nz /= n;
      let d = .1; while (d < .8 && P.bedH(x + nx * d, z + nz * d, y + .6) >= h - 1) d += .1; this.bump({ nx, nz, d, cx: x, cz: z }, 0, 0, 0, .15, 'quay');
    }
  }
  /** Push out of walls and posts, losing the right amount of speed. */
  collide() {
    const s = this.s, l = P.near(this.x, this.z, this.r + .5).slice(); for (const c of l) {
      if (c.off || c.ramp && this.rampT > 0 || this.y + .28 > c.y1 || this.y + s.H * .8 < c.y0 || c === this.skip) continue; const hit = c.box ? boxBox(this, c) : boxCyl(this, c); if (!hit) continue;
      if (c.brk) { const v = this.speed; if (G.t - (c.at ?? -9) > .2) c.from = G.t; c.at = G.t; const shove = v <= 1.6 && this.thr + this.brk > .3 && G.t - c.from > .4; if (v > 1.6 || shove) { if (G.props) { if (shove) { const f = (this.thr > this.brk ? 1 : -1) * 2.2; G.props.hit(c.prop, Math.sin(this.yaw) * f, Math.cos(this.yaw) * f); } else G.props.hit(c.prop, this.vx, this.vz); } else c.off = 1; const k = 1 - clamp(.055 / s.mass, .01, .3) * (c.prop.t === 'lamp' || c.prop.t === 'signal' || c.prop.t === 'planter' ? 2.2 : 1); this.vx *= k; this.vz *= k; if (s.bike && c.prop.t !== 'cone') this.w += (Math.random() - .5) * 2; G.snd?.clank(this, c.prop.t); if (this.driver === 'player') G.onSmash?.(c.prop); continue; } }
      this.bump(hit, 0, 0, 0, .22, c);
    }
  }
  /** Resolve one contact against something moving at (ox, oz) or a wall (ox = oz = 0). */
  bump(h, ox, oz, invM, e, what) {
    const { nx, nz, d, cx, cz } = h; this.x += nx * d; this.z += nz * d; const rx = cx - this.x, rz = cz - this.z, vx = this.vx + this.w * rz - ox, vz = this.vz - this.w * rx - oz, vn = vx * nx + vz * nz; if (vn >= 0) return 0;
    const rn = rz * nx - rx * nz, j = -(1 + e) * vn / (1 + rn * rn / this.k2); this.vx += nx * j; this.vz += nz * j; this.w += rn * j / this.k2 * .8; const tx = -nz, tz = nx, vt = vx * tx + vz * tz, jt = clamp(-vt * .4, -.28 * j, .28 * j); this.vx += tx * jt; this.vz += tz * jt; this.w = clamp(this.w, -4, 4); this.hit(-vn, cx, cz, what); return j;
  }
  hit(dv, cx, cz, what) {
    if (dv < 2.2) return; if (this.hitT <= 0 || dv > (this.lastDv || 0) * 1.5) { this.hitT = .18; this.lastDv = dv; G.snd?.crash(this, dv); if (G.fx) { G.fx.sparks(cx, this.y + .55, cz, dv); } } if (this.driver === 'player') { G.cam?.shake(clamp(dv * .022, .03, .5)); G.input?.rumble?.(clamp(dv / 20, .1, 1)); if (dv > 13 && G.player) G.player.hurt((dv - 13) * (this.s.open ? 3.2 : 1.7), 'crash'); if (this.s.bike && dv > 9 && G.player) G.player.thrown(this); }
    if (dv > 4) this.hurt((dv - 4) * 2.3, what); this.mode === 'rail' && G.traffic?.disturb(this, dv);
  }
  /** Come to a stop, whichever way it is moving. Boats have no brakes, so they need the other gear. */
  halt() { this.drive(this.fwd < -.4 ? .7 : 0, this.fwd > .4 ? 1 : 0, 0, true); }
  hurt(n, by) { if (this.dead || this.safe) return; if (this.armor) n *= this.armor; if (this.driver === 'player') n *= (this.s.boat ? .42 : .55) * (G.save?.tough ? .8 : 1) * (G.easy ? .7 : 1); this.hp -= n; this.dmg = clamp(1 - this.hp / this.s.hp, 0, 1) * .9; if (this.hp <= 0 && !this.fire && !this.s.boat) { this.fire = 3.6; if (this.driver === 'player') G.ui?.hint('Your ride is on fire. Get out!', 3); } else if (this.hp <= 0 && this.s.boat && !this.fire) this.fire = 3; }
  explode() {
    this.fire = 0; if (this.dead) return; this.dead = true; this.dmg = 1; this.hp = 0; const k = .035; this.c1 = [k, k, k]; this.c2 = [k, k, k]; this.lights = this.siren = false; this.vy = this.s.boat ? 0 : 5; this.ground = false; this.w += (Math.random() - .5) * 2; this.sleep = false; this.wreckT = 0; const out = this.driver; G.combat?.blast(this.x, this.y + .6, this.z, 7.5, 95, this); if (out === 'player') G.player.blown(this);
  }
}

/* ---------------- contact tests, all in plan view ---------------- */
const ax4 = [[0, 0], [0, 0], [0, 0], [0, 0]], res = { nx: 0, nz: 0, d: 0, cx: 0, cz: 0 };
/** Car (or anything with x, z, yaw, s.W, s.L) against a box {x, z, c, s, hx, hz}. Normal points out of the box. */
export function boxBox(a, b) {
  const S = Math.sin(a.yaw), C = Math.cos(a.yaw), aw = a.s.W / 2, al = a.s.L / 2, dx = a.x - b.x, dz = a.z - b.z; ax4[0][0] = C; ax4[0][1] = -S; ax4[1][0] = S; ax4[1][1] = C; ax4[2][0] = b.c; ax4[2][1] = -b.s; ax4[3][0] = b.s; ax4[3][1] = b.c;
  let best = 1e9, nx = 0, nz = 0; for (let k = 0; k < 4; k++) { const [px, pz] = ax4[k], ra = aw * Math.abs(C * px - S * pz) + al * Math.abs(S * px + C * pz), rb = b.hx * Math.abs(b.c * px - b.s * pz) + b.hz * Math.abs(b.s * px + b.c * pz), q = dx * px + dz * pz, o = ra + rb - Math.abs(q); if (o <= 0) return null; if (o < best - 1e-4) { best = o; const g = q < 0 ? -1 : 1; nx = px * g; nz = pz * g; } }
  // contact point: average of the corners that poke into the other shape
  let n = 0, cx = 0, cz = 0; for (const e of [-1, 1]) for (const f of [-1, 1]) { const x = a.x + e * aw * C + f * al * S, z = a.z - e * aw * S + f * al * C, u = x - b.x, w = z - b.z; if (Math.abs(u * b.c - w * b.s) <= b.hx + .02 && Math.abs(u * b.s + w * b.c) <= b.hz + .02) { cx += x; cz += z; n++; } const X = b.x + e * b.hx * b.c + f * b.hz * b.s, Z = b.z - e * b.hx * b.s + f * b.hz * b.c, U = X - a.x, W = Z - a.z; if (Math.abs(U * C - W * S) <= aw + .02 && Math.abs(U * S + W * C) <= al + .02) { cx += X; cz += Z; n++; } }
  if (n) { cx /= n; cz /= n; } else { cx = a.x - nx * aw; cz = a.z - nz * aw; } res.nx = nx; res.nz = nz; res.d = best; res.cx = cx; res.cz = cz; return res;
}
export function boxCyl(a, c, pad = 0) {
  const S = Math.sin(a.yaw), C = Math.cos(a.yaw), dx = c.x - a.x, dz = c.z - a.z, l = dx * C - dz * S, f = dx * S + dz * C, w = a.s.W / 2, L = a.s.L / 2, r = c.r + pad, ql = clamp(l, -w, w), qf = clamp(f, -L, L); let ox = ql - l, oz = qf - f, d = Math.hypot(ox, oz), nl, nf, dep;
  if (d > r) return null; if (d > 1e-5) { nl = ox / d; nf = oz / d; dep = r - d; } else { const pl = w - Math.abs(l), pf = L - Math.abs(f); if (pl < pf) { nl = l > 0 ? -1 : 1; nf = 0; dep = pl + r; } else { nl = 0; nf = f > 0 ? -1 : 1; dep = pf + r; } }
  res.nx = nl * C + nf * S; res.nz = -nl * S + nf * C; res.d = dep; res.cx = a.x + ql * C + qf * S; res.cz = a.z - ql * S + qf * C; return res;
}
const bx = { x: 0, z: 0, c: 1, s: 0, hx: 1, hz: 1 };
/** Two vehicles meeting. Shares the impulse by weight. */
export function carCar(a, b) {
  if (Math.abs(a.x - b.x) > a.r + b.r || Math.abs(a.z - b.z) > a.r + b.r || Math.abs(a.y - b.y) > 2.2) return false; bx.x = b.x; bx.z = b.z; bx.c = Math.cos(b.yaw); bx.s = Math.sin(b.yaw); bx.hx = b.s.W / 2; bx.hz = b.s.L / 2; const h = boxBox(a, bx); if (!h) return false;
  const { nx, nz, d, cx, cz } = h; if (a.prize && b.driver === 'player') G.onRub?.(a, b, cx, cz); else if (b.prize && a.driver === 'player') G.onRub?.(b, a, cx, cz); const ma = a.s.mass * (a.heavy || 1), mb = b.s.mass * (b.heavy || 1), ka = mb / (ma + mb), kb = 1 - ka; a.sleep = b.sleep = false; a.x += nx * d * ka; a.z += nz * d * ka; b.x -= nx * d * kb; b.z -= nz * d * kb;
  const ax = cx - a.x, az = cz - a.z, bX = cx - b.x, bz = cz - b.z, vx = a.vx + a.w * az - b.vx - b.w * bz, vz = a.vz - a.w * ax - b.vz + b.w * bX, vn = vx * nx + vz * nz; if (vn >= 0) return true;
  const ra = az * nx - ax * nz, rb = bz * nx - bX * nz, j = -1.25 * vn / (1 / ma + 1 / mb + ra * ra / (ma * a.k2) + rb * rb / (mb * b.k2)); a.vx += nx * j / ma; a.vz += nz * j / ma; a.w = clamp(a.w + ra * j / (ma * a.k2) * .8, -4, 4); b.vx -= nx * j / mb; b.vz -= nz * j / mb; b.w = clamp(b.w - rb * j / (mb * b.k2) * .8, -4, 4);
  const da = j / ma, db = j / mb; if (da > 1.2 || db > 1.2) { a.lastHit = b; b.lastHit = a; const push = Math.max(da, db); a.hit(Math.max(da, push * .35), cx, cz, b); b.hit(Math.max(db, push * .35), cx, cz, a); if ((a.driver === 'player') !== (b.driver === 'player')) G.onRam?.(a.driver === 'player' ? b : a, push); } return true;
}
/** Is there room to put a vehicle here? */
export function clearSpot(type, x, z, yaw, pad = .4) { const s = SPEC[type], a = { x, z, yaw, s: { W: s.W + pad, L: s.L + pad } }, y = P.ground(x, z).h; for (const c of P.near(x, z, s.L / 2 + 1).slice()) { if (c.y0 > y + 1.8 || c.y1 < y + .3) continue; if (c.box ? boxBox(a, c) : boxCyl(a, c)) return false; } for (const o of G.cars) if (Math.hypot(o.x - x, o.z - z) < s.L / 2 + o.r + pad) return false; return true; }
