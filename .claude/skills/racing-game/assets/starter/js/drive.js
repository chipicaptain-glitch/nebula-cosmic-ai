// How the cars move: one set of rules for the player and the rivals. Also runs in Node.
// Arcade physics: made to be fun and steady on a phone, not a simulation.
import { lim, turn } from './lap.js';

/** pace: share of the ideal cornering speed the rivals dare. help: how much the car helps the player. */
export const LEVELS = { easy: { pace: .72, help: 1, spread: .07, tie: .12 }, mid: { pace: .83, help: .5, spread: .07, tie: .10 }, hard: { pace: .97, help: 0, spread: .06, tie: .05 } };
/** Drift: seconds at a good angle for each spark colour, and the seconds of push it gives when let go. */
export const SPARK = [.45, 1.15, 2.1], PUSH = [0, .8, 1.35, 2];

/** Fills in what a car's data leaves out. */
export function spec(car) {
  const S = car.shape, wide = car.half || Math.max(...S.wide.map(p => p[1]));
  return { lock: 5.6, slide: .76, scrub: 3.2, roll: .003, eye: 1.3, ...car.drive, r: car.size || [wide, (S.z1 - S.z0) / 2], R: S.R };
}

export class Car {
  constructor(data, lap) { this.data = data; this.C = spec(data); this.T = lap; this.at = {}; this.inp = { steer: 0, gas: 0, brake: 0, drift: false, boost: false }; }
  /** On the grid; slot 0 is in front. */
  grid(slot) {
    const s = -4 - slot * 7.5 - this.C.r[1], d = (slot % 2 ? -1 : 1) * this.T.at(s).hw * .42, p = this.T.at(s, d);
    Object.assign(this, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: 0, vz: 0, v: 0, w: 0, hold: 1, slip: 0, side: d, rel: 0, prog: s, place: slot + 1, laps: [], lapT: 0, done: 0, best: 0,
      nitro: .4, boosting: 0, dr: 0, flip: 0, charge: 0, tier: 0, burst: 0, draft: 0, hit: 0, scrape: 0, wrong: 0, stuck: 0, shift: 0, pass: 0, passT: 0, spin: 0, steerShow: 0, pitch: 0, roll: 0, slope: 0, braking: false, fired: 0 });
    this.T.locate(this.x, this.z, undefined, this.at); this.s = this.at.s; return this;
  }
  release() { this.burst = Math.max(this.burst, PUSH[this.tier]); if (this.tier) this.fired = this.tier; this.dr = this.charge = this.tier = 0; }

  step(dt) {
    const C = this.C, i = this.inp; let fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), v = this.vx * fx + this.vz * fz, l = this.vx * fz - this.vz * fx; const was = v;   // v forward, l to the left
    /* engine, brakes, turbo */
    const nos = i.boost && this.nitro > 0 && v > 2; this.burst = Math.max(0, this.burst - dt); if (nos) this.nitro = Math.max(0, this.nitro - dt * .34);
    this.boosting = nos || this.burst > 0 ? 1 : Math.max(0, this.boosting - dt * 3); const top = C.top * (1 + .17 * this.boosting + .05 * this.draft);
    if (i.gas > 0 && v < top) v += (v < 0 ? C.brake : C.acc * i.gas * Math.max(0, 1 - (v / top) ** 2) * (1 + .12 * this.draft) + (nos ? 7.5 : this.burst > 0 ? 10 : 0)) * dt; else if (v > top) v -= Math.min(v - top, 9 * dt);
    if (i.brake > 0) v = v > .5 ? Math.max(.4, v - C.brake * i.brake * dt) : Math.max(-6, v - 7 * i.brake * dt);
    v -= Math.sign(v) * Math.min(Math.abs(v), (i.gas ? .1 : 1.6 + Math.abs(v) * .06) * dt); this.braking = i.brake > 0 && v > 1;
    /* turning: tight when slow, limited by grip when fast */
    const sp = Math.abs(v), grip = C.grip * (1 + Math.min(.16, sp * sp * 4e-5));
    if (!this.dr && i.drift && v > 9 && Math.abs(i.steer) > .22) { this.dr = Math.sign(i.steer); this.flip = 0; } else if (this.dr && (!i.drift || v < 6)) this.release();
    if (this.dr) {
      /* drifting: the car travels along its own curve and the nose points further in. Steer in: wider angle, tighter curve. Steer out: straighter; keep it there and the tail swings across. */
      const q = this.dr, S = Math.hypot(this.vx, this.vz), go = Math.atan2(this.vx, this.vz), hand = i.steer * q, now = turn(go, this.yaw) * q, aim = hand >= 0 ? .5 + (C.slide - .5) * hand : .5 + .36 * hand, b = now + (aim - now) * (1 - Math.exp(-dt * (now < aim ? 4.6 : 3.4)));
      this.flip = hand < -.55 ? this.flip + dt : 0; if (this.flip > .3) { this.dr = -q; this.flip = 0; }
      const go2 = go + q * grip / Math.max(S, 6) * lim(.6 + .62 * hand, -.06, 1.22) * dt, tail = Math.sin(Math.max(0, b)), V = Math.max(3, S + (v - was) * (1 - .25 * tail) - (1.2 + tail * ((i.gas > 0 ? C.scrub : C.scrub + 5) + Math.max(0, S - C.top * .45) * .9)) * dt);
      this.w = lim(turn(this.yaw, go2 + b * q) / dt, -4.2, 4.2); this.yaw += this.w * dt; this.vx = Math.sin(go2) * V; this.vz = Math.cos(go2) * V; this.hold = .3;
      this.charge += dt * lim(Math.abs(this.slip) / .5, 0, 1.3); this.tier = SPARK.filter(t => this.charge > t).length;
    } else {
      this.hold += (1 - this.hold) * Math.min(1, dt * 2.6); const most = Math.min(sp / C.lock, grip * 1.06 / Math.max(sp, 4)) * Math.sign(v || 1), slip = sp > 3 ? Math.atan2(-l, sp) : 0, want = i.steer * most - (this.hold < .95 ? slip * 2.6 * (1 - this.hold) : 0);
      this.w += (want - this.w) * Math.min(1, dt * 11); this.yaw += this.w * dt; this.vx = fx * v + fz * l; this.vz = fz * v - fx * l; fx = Math.sin(this.yaw); fz = Math.cos(this.yaw); v = this.vx * fx + this.vz * fz; l = this.vx * fz - this.vz * fx;
      const cut = Math.min(Math.abs(l) * (1 - Math.exp(-dt * 13 * this.hold ** 2)), grip * (.5 + .9 * this.hold) * dt * 1.25); v += Math.sign(v) * cut * Math.min(1, Math.abs(l) / (sp + 1)) * .8; l -= Math.sign(l) * cut; this.vx = fx * v + fz * l; this.vz = fz * v - fx * l;          // tyres turn sliding back into rolling
    }
    this.x += this.vx * dt; this.z += this.vz * dt; const o = this.T.locate(this.x, this.z, this.at.i, this.at); this.walls(o, dt);
    fx = Math.sin(this.yaw); fz = Math.cos(this.yaw); v = this.v = this.vx * fx + this.vz * fz; l = this.vx * fz - this.vz * fx; this.slip = Math.hypot(v, l) > 3 ? Math.atan2(-l, Math.abs(v)) : 0; this.sliding = Math.abs(this.slip) > .16 && sp > 8;
    this.nitro = Math.min(1, this.nitro + dt * (this.sliding ? .05 + Math.abs(this.slip) * .22 : .012));
    /* progress round the lap */
    let ds = o.s - this.s; ds -= Math.round(ds / this.T.L) * this.T.L; this.s = o.s; this.prog += ds; this.side = o.d; this.wrong = Math.cos(this.rel) < -.25 && v > 2 ? this.wrong + dt : 0;
    /* only for the eye */
    const ease = (k, to, r) => { this[k] += (to - this[k]) * Math.min(1, dt * r); }; this.y = o.y; this.spin += v * dt; ease('slope', Math.atan(-o.slope * Math.cos(this.rel)), 14); ease('pitch', -lim((v - was) / dt, -28, 18) * .0016, 7); ease('roll', this.w * v * C.roll, 7); ease('steerShow', lim(i.steer * .42 - this.slip * .8, -.6, .6), 12);
  }
  /** Barriers: slide along them, lose speed by how hard they were hit, and point the nose down the road again. */
  walls(o, dt) {
    const C = this.C, rel = this.rel = turn(Math.atan2(o.tx, o.tz), this.yaw), half = Math.abs(Math.sin(rel)) * C.r[1] * .92 + Math.abs(Math.cos(rel)) * C.r[0], room = o.hw - half; this.scrape = Math.max(0, this.scrape - dt * 6); this.hit = Math.max(0, this.hit - dt * 5); if (Math.abs(o.d) <= room) return;
    const q = Math.sign(o.d), over = Math.abs(o.d) - room, into = (this.vx * o.nx + this.vz * o.nz) * q, along = this.vx * o.tx + this.vz * o.tz; this.x -= o.nx * q * over; this.z -= o.nz * q * over; o.d -= q * over; this.scrape = 1; this.touch = q;
    if (into > 0) { const back = into * (into > 3 ? 1.22 : 1.02) * q, loss = along * (Math.min(.55, into * .022) + dt * .22); this.vx -= o.nx * back + o.tx * loss; this.vz -= o.nz * back + o.tz * loss; if (into > 2) this.hit = Math.max(this.hit, Math.min(1, into / 12)); if (into > 4.5) this.dr = this.charge = this.tier = 0; }
    if (Math.abs(rel) < 1.35 && Math.abs(along) > 1.5) { this.yaw -= rel * Math.min(1, dt * (3 + Math.max(0, into) * .5)); this.w *= 1 - Math.min(.8, dt * 8); }
  }
}

/** Cars push each other apart; each one is three circles in a row. */
export function contact(L) {
  for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
    const A = L[a], B = L[b]; if ((A.x - B.x) ** 2 + (A.z - B.z) ** 2 > 36) continue; const ra = A.C.r[0], rb = B.C.r[0], ha = A.C.r[1] - ra, hb = B.C.r[1] - rb, sa = Math.sin(A.yaw), ca = Math.cos(A.yaw), sb = Math.sin(B.yaw), cb = Math.cos(B.yaw); let deep = 0, nx = 0, nz = 0, oa = 0, ob = 0;
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const ex = A.x + sa * ha * i - B.x - sb * hb * j, ez = A.z + ca * ha * i - B.z - cb * hb * j, d = Math.hypot(ex, ez), p = ra + rb - d; if (p > deep && d > 1e-4) { deep = p; nx = ex / d; nz = ez / d; oa = i * ha; ob = j * hb; } } if (!deep) continue;
    A.x += nx * deep / 2; A.z += nz * deep / 2; B.x -= nx * deep / 2; B.z -= nz * deep / 2; const into = (B.vx - A.vx) * nx + (B.vz - A.vz) * nz; if (into > 0) { const j = into * .58; A.vx += nx * j; A.vz += nz * j; B.vx -= nx * j; B.vz -= nz * j; if (into > 1.5) A.hit = B.hit = Math.max(A.hit, B.hit, Math.min(1, into / 10)); }
    A.w += lim((nx * ca - nz * sa) * oa * deep * 1.6, -.5, .5); B.w -= lim((nx * cb - nz * sb) * ob * deep * 1.6, -.5, .5);
  }
}
/** Places in the race, and the tow behind another car. */
export function order(L) {
  const R = [...L].sort((a, b) => a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.prog - a.prog);
  R.forEach((c, i) => { c.place = i + 1; let t = 0; for (const o of L) { const g = o.prog - c.prog; if (o !== c && g > 3 && g < 17 && Math.abs(o.side - c.side) < 1.5 && c.v > 18) t = Math.max(t, 1 - (g - 3) / 16); } c.draft += (t - c.draft) * .08; }); return R;
}
/** A rival at the wheel. lead: the player, so that the field stays a little closer together. */
export function think(c, L, level, lead, dt) {
  const T = c.T, C = c.C, R = c.line ||= T.line(C), n = T.n, v = Math.max(c.v, 0), at = m => ((c.at.i + Math.round(m / T.ds)) % n + n) % n; let pace = level.pace - level.spread * (c.skill || 0); if (lead && lead !== c && !lead.done) pace *= 1 + lim((lead.prog - c.prog) / 800, -level.tie, .07);
  /* leave room for others, and go round the slow ones */
  let want = 0, slow = Infinity; for (const o of L) { if (o === c) continue; let g = o.prog - c.prog; g -= Math.round(g / T.L) * T.L; const near = C.r[1] + o.C.r[1], gap = Math.abs(o.side - c.side), wide = C.r[0] + o.C.r[0] + .35; if (g < -near * .8 || g > near + 3 + Math.max(0, v - o.v) * 1.1 + v * .16 || gap > wide + .5) continue;
    const hw = T.hw[o.at.i] - C.r[0] - .4, left = hw - o.side, right = hw + o.side, q = c.passT > 0 && c.pass ? c.pass : left > right ? 1 : -1; if (g > near * .35) { c.pass = q; c.passT = .8; } if (g > near * .5 && Math.max(left, right) < wide + .3) slow = Math.min(slow, Math.max(3, o.v - .5)); if (g > near * .5 && g < near + 1.2 && gap < wide - .3) slow = Math.min(slow, o.v - .3);
    want = lim(o.side + (g > near * .5 ? q : Math.sign(c.side - o.side) || q) * (wide + .25), -hw, hw) - R.off[at(4)]; }
  c.passT = Math.max(0, c.passT - dt); if (!c.passT) c.pass = 0; c.shift += (want - c.shift) * Math.min(1, dt * (want ? 3.2 : 1.1));
  c.inp.steer = aim(c, R, at(5.5 + v * .3), c.shift, C.r[0] + .35); c.inp.drift = false;
  let V = Math.min(R.v[at(2)], R.v[at(v * .12 + 1)]) * Math.sqrt(pace) * .985; if (Math.abs(c.shift) > .8) V *= .97; V = Math.min(V, slow, C.top * (.8 + .2 * pace)); const e = V - v; c.inp.gas = e > .4 ? 1 : e > -.6 ? .45 : 0; c.inp.brake = e < -1.6 ? lim(-e / 5, .25, 1) : 0; c.inp.boost = c.nitro > .55 && Math.abs(R.k[at(30)]) < .004 && Math.abs(R.k[at(70)]) < .006 && e > 4 || c.inp.boost && c.nitro > .05 && e > 3;
  if (v < 1.6) { c.stuck += dt; if (c.stuck > 1.6) { c.inp.steer *= -1; c.inp.gas = 0; c.inp.brake = 1; if (c.stuck > 2.8) c.stuck = 0; } } else if (v > 4) c.stuck = 0;
}
/** Steering that takes the car to a point further along the line. */
function aim(c, R, a, shift, edge) { const T = c.T, C = c.C, v = Math.max(c.v, 4), hw = Math.max(.3, T.hw[a] - edge), p = T.at(T.s[a], lim(R.off[a] + shift, -hw, hw), c.tmp ||= {}), need = 2 * Math.sin(turn(c.yaw, Math.atan2(p.x - c.x, p.z - c.z))) / Math.hypot(p.x - c.x, p.z - c.z) * v, most = Math.min(Math.max(c.v, 1.5) / C.lock, C.grip * 1.06 / v); return lim(need / most - c.w / most * .06, -1, 1); }
/** Help for the player: a hand on the wheel, and brakes in time for the corner. k from 0 (none) to 1. */
export function assist(c, k) {
  if (!k) return; const T = c.T, R = c.line ||= T.line(c.C), n = T.n, v = Math.max(c.v, 0), at = m => (c.at.i + Math.round(m / T.ds)) % n, own = c.inp.steer;
  if (c.dr) { const edge = T.hw[c.at.i] - Math.abs(c.side) - c.C.r[1] * .7; if (edge < 1.2 && Math.sign(c.side) !== c.dr) c.inp.steer = lim(own + c.dr * k * .5, -1, 1); else if (edge < 1.2) c.inp.steer = lim(own - c.dr * k * .8, -1, 1); }
  else if (Math.cos(c.rel) > .3) { const auto = aim(c, R, at(6 + v * .34), c.side * .6 - R.off[at(6 + v * .34)] * .6, 1.6); c.inp.steer = lim(own + auto * k * (Math.abs(own) < .1 ? .42 : Math.sign(own) === Math.sign(auto) ? .8 : .3), -1, 1); }
  const V = Math.min(R.v[at(v * .18 + 2)], R.v[at(4)]); if (k > .8 && !c.inp.boost && v > V + 2.5) { c.inp.brake = Math.max(c.inp.brake, lim((v - V - 2) / 7, 0, .8)); c.inp.gas = 0; }
}
/** Back on the middle of the road, facing the right way. */
export function rescue(c) { const p = c.T.at(c.s); Object.assign(c, { x: p.x, z: p.z, yaw: p.yaw, vx: 0, vz: 0, w: 0, stuck: 0, dr: 0, charge: 0, tier: 0, hold: 1, wrong: 0 }); c.T.locate(c.x, c.z, undefined, c.at); c.s = c.at.s; }
