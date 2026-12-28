// Punches, gunfire, firecrackers and explosions. People are knocked out, never gory.
import * as P from './plan.js';
import { G } from './state.js';
import { PI, clamp, lerp, wrapA, smooth } from './util.js';
import { setTimeoutG } from './player.js';

/** Where a ray first meets a person standing at p. Returns distance or -1. */
function rayBody(x, y, z, dx, dy, dz, max, p) {
  const h = Math.hypot(dx, dz); if (h < 1e-4) return -1; const ux = dx / h, uz = dz / h, X = p.x - x, Z = p.z - z, along = X * ux + Z * uz; if (along < 0 || along / h > max) return -1; const side = Math.abs(X * uz - Z * ux); if (side > .36) return -1; const t = along / h, Y = y + dy * t, low = p.down ? .5 : p.anim === 'cower' ? 1.1 : 1.85; return Y > p.y - .1 && Y < p.y + low ? t : -1;
}
function rayCar(x, y, z, dx, dy, dz, max, c) {
  const S = Math.sin(c.yaw), C = Math.cos(c.yaw), X = x - c.x, Z = z - c.z, lx = X * C - Z * S, lz = X * S + Z * C, ldx = dx * C - dz * S, ldz = dx * S + dz * C; let a = 0, b = max; for (const [o, d, h] of [[lx, ldx, c.s.W / 2], [lz, ldz, c.s.L / 2]]) { if (Math.abs(d) < 1e-7) { if (Math.abs(o) > h) return -1; continue; } let p = (-h - o) / d, q = (h - o) / d; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); if (a > b) return -1; } const Y = y + dy * a; return Y > c.y && Y < c.y + c.s.H * .92 ? a : -1;
}
export class Combat {
  constructor() { this.noise = null; }
  /** First thing along a ray: {t, ped, car, wall}. */
  ray(x, y, z, dx, dy, dz, max, skip, skipCar) {
    let t = P.raycast(x, y, z, dx, dy, dz, max), ped = null, car = null; const wall = t < max; for (const c of G.cars) { if (c === skipCar || Math.abs(c.x - x) > t + 6 || Math.abs(c.z - z) > t + 6) continue; const k = rayCar(x, y, z, dx, dy, dz, t, c); if (k > 0 && k < t) { t = k; car = c; } }
    for (const p of G.peds) { if (p === skip || p.gone || p.inCar) continue; const k = rayBody(x, y, z, dx, dy, dz, t, p); if (k > 0 && k < t) { t = k; ped = p; car = null; } } const pl = G.player; if (pl !== skip && pl.alive && pl.state !== 'drive') { const k = rayBody(x, y, z, dx, dy, dz, t, pl); if (k > 0 && k < t) { t = k; ped = pl; car = null; } }
    // ground
    if (dy < -.002) for (let s = 2; s < t; s += 2) { const g = Math.max(P.ground(x + dx * s, z + dz * s, y + dy * s + 1).h, -9); if (y + dy * s < g) { t = s; ped = car = null; return { t, ped, car, wall: true, ground: true }; } if (y + dy * s < G.env.level) { return { t: s, ped: null, car: null, wall: true, water: true }; } }
    return { t, ped, car, wall };
  }
  shoot(a, g, target) {
    const car = a.state === 'drive' ? a.car : a.inCar || null, h = a.hand; let ox, oy, oz; const yaw = a.aimYaw ?? a.yaw; if (car) { const p = car.at(-car.s.W / 2 - .1, 1.05, .3); ox = p[0]; oy = p[1]; oz = p[2]; } else if (h && Math.hypot(h[0] - a.x, h[2] - a.z) < 1.4) { ox = h[0] + Math.sin(yaw) * .18; oy = h[1] + .05; oz = h[2] + Math.cos(yaw) * .18; } else { ox = a.x + Math.sin(yaw) * .5; oy = a.y + 1.4; oz = a.z + Math.cos(yaw) * .5; }
    // aim from the shoulder so walls right in front of the muzzle still count
    const sx = car ? ox : a.x, sy = car ? oy : a.y + 1.42, sz = car ? oz : a.z; let tx, ty, tz; if (target) { tx = target.x + (target.vx || 0) * .05; ty = target.y + (target.down ? .3 : target.state === 'drive' ? 1 : 1.2); tz = target.z + (target.vz || 0) * .05; } else if (a.isPlayer && G.cam) { const c = G.cam, cp = Math.cos(c.pitch), dx = Math.sin(c.yaw) * cp, dy = -Math.sin(c.pitch), dz = Math.cos(c.yaw) * cp, w = this.ray(c.x + dx * (c.d + .4), c.y + dy * (c.d + .4), c.z + dz * (c.d + .4), dx, dy, dz, g.range, a, car), t = w.t + c.d + .4; tx = c.x + dx * t; ty = c.y + dy * t; tz = c.z + dz * t; } else { tx = sx + Math.sin(yaw) * 40; ty = sy; tz = sz + Math.cos(yaw) * 40; }
    let dx = tx - sx, dy = ty - sy, dz = tz - sz; const d = Math.hypot(dx, dy, dz) || 1, sp = (a.miss ?? g.spread) * (a.isPlayer && a.aimOn ? .55 : 1) + (car ? .02 : 0); dx = dx / d + (Math.random() - .5) * 2 * sp; dy = dy / d + (Math.random() - .5) * 1.4 * sp; dz = dz / d + (Math.random() - .5) * 2 * sp; const n = Math.hypot(dx, dy, dz); dx /= n; dy /= n; dz /= n;
    const r = this.ray(sx, sy, sz, dx, dy, dz, g.range, a, car), hx = sx + dx * r.t, hy = sy + dy * r.t, hz = sz + dz * r.t; if (G.fx) { G.fx.muzzle(ox, oy, oz, dx, dz); G.fx.tracer([ox, oy, oz], [hx, hy, hz]); if (r.water) G.fx.impact(hx, G.env.level, hz, 'water'); else if (r.ped) G.fx.impact(hx, hy, hz, 'body'); else if (r.car) G.fx.impact(hx, hy, hz, 'car'); else if (r.wall) G.fx.impact(hx - dx * .06, hy, hz - dz * .06, 'wall'); }
    G.snd?.shot(g.snd, ox, oy, oz, a.isPlayer); const fall = 1 - .45 * smooth(g.range * .35, g.range, r.t), dmg = g.dmg * (a.dmgK ?? 1) * fall; if (r.ped) this.strike(r.ped, dmg, a, dx * 2.4, dz * 2.4, g); else if (r.car) { r.car.hurt(dmg * (a.isPlayer ? .55 : .38), a); r.car.sleep = false; if (r.car.driver === 'player' && Math.random() < .3) G.player.hurt(dmg * .35, 'shot', a); else if (r.car.driver && r.car.driver !== 'player') G.onCarShot?.(r.car, a); } else if (r.wall && !r.ground && !r.water) { for (const c of P.near(hx + dx * .2, hz + dz * .2, .3)) if (c.brk && c.prop && G.props && Math.hypot(c.x - hx, c.z - hz) < 1) { if (c.prop.t !== 'lamp') G.props.hit(c.prop, dx * 4, dz * 4); break; } }
    if (a.isPlayer) { G.cam?.shake(g.kick * .05); G.input?.rumble?.(.35); } this.alarm(ox, oz, 48, a, 'shot'); G.onShot?.(a, r); return r;
  }
  punch(a, t) {
    const dmg = 17 * (a.dmgK ?? 1); setTimeoutG(.13, () => { if (a.down || a.gone || a.isPlayer && !a.alive) return; let b = t; const near = p => { const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz); return d < 1.75 && Math.abs(p.y - a.y) < 1.2 && (d < .5 || Math.abs(wrapA(Math.atan2(dx, dz) - a.yaw)) < 1.25) ? d : 9; }; if (!b || near(b) > 8) { b = null; let bd = 8; const l = a.isPlayer ? G.peds : [G.player]; for (const p of l) { if (p.down || p.gone || p === a) continue; const d = near(p); if (d < bd) { bd = d; b = p; } } } if (!b || b.down || b.isPlayer && b.state === 'drive') { if (a.isPlayer) for (const c of G.cars) if (c.gap(a.x + Math.sin(a.yaw) * .7, a.z + Math.cos(a.yaw) * .7) < .25) { G.snd?.play('thump'); c.hurt(1); c.alarmT = c.driver ? 0 : 6; break; } return; }
      const k = 1.6; this.strike(b, dmg * (a.isPlayer && (a.hitN % 4) === 0 ? 1.6 : 1), a, Math.sin(a.yaw) * k, Math.cos(a.yaw) * k, null); G.snd?.play('punch'); if (a.isPlayer) G.cam?.shake(.04); this.alarm(a.x, a.z, 12, a, 'fight'); });
  }
  strike(b, dmg, by, kx, kz, gun) { if (b.isPlayer) { b.hurt(dmg, gun ? 'shot' : 'fist', by); return; } b.hurt(dmg, by, kx, kz, gun); }
  toss(a, t) {
    setTimeoutG(.24, () => { const yaw = t ? Math.atan2(t.x - a.x, t.z - a.z) : a.aimYaw ?? a.yaw, d = t ? clamp(Math.hypot(t.x - a.x, t.z - a.z), 3, 26) : 15, v = Math.sqrt(d * 15) * .98; G.shots.push({ x: a.x + Math.sin(yaw) * .4, y: a.y + 1.75, z: a.z + Math.cos(yaw) * .4, vx: Math.sin(yaw) * v * .8, vy: v * .52, vz: Math.cos(yaw) * v * .8, t: 0, by: a, pops: 0 }); G.snd?.play('throw'); });
  }
  step(dt) {
    for (let k = G.shots.length - 1; k >= 0; k--) {
      const s = G.shots[k]; s.t += dt; const g = P.ground(s.x, s.z, s.y + .3).h, w = G.env.level; if (s.t < 1.15 || s.pops === 0 && s.t < 1.3) {
        s.vy -= 15 * dt; const nx = s.x + s.vx * dt, nz = s.z + s.vz * dt; if (P.raycast(s.x, s.y, s.z, s.vx / 30, 0, s.vz / 30, Math.hypot(s.vx, s.vz) * dt + .1) < Math.hypot(s.vx, s.vz) * dt) { s.vx *= -.35; s.vz *= -.35; } else { s.x = nx; s.z = nz; } s.y += s.vy * dt; if (s.y < g + .08) { s.y = g + .08; s.vy = Math.abs(s.vy) * .35; s.vx *= .55; s.vz *= .55; } if (s.y < w && w > g + .2) { G.fx?.splash(s.x, w, s.z, .3); G.shots.splice(k, 1); continue; } if (G.fx && Math.random() < dt * 40) G.fx.streak(s.x, s.y + .1, s.z, (Math.random() - .5) * 2, 1.5, (Math.random() - .5) * 2, .2, [2.6, 1.4, .4], .01, .5); continue;
      }
      // a string of bangs, then the big one
      const n = Math.floor((s.t - 1.2) / .075); if (n > s.pops && s.pops < 7) { s.pops = n; G.fx?.pops(s.x + (Math.random() - .5), s.y + .15, s.z + (Math.random() - .5)); G.snd?.at('pop', s.x, s.y, s.z); this.scare(s.x, s.z, 14, s.by); } if (s.t > 1.8) { this.blast(s.x, s.y + .2, s.z, 5, 62, s.by, true); G.shots.splice(k, 1); }
    }
  }
  scare(x, z, r, by) { for (const p of G.peds) if (!p.gone && !p.down && Math.hypot(p.x - x, p.z - z) < r) p.hear?.(x, z, 'bang', by); }
  /** Explosion at a point. src is the vehicle or person responsible. */
  blast(x, y, z, r, dmg, src, small) {
    G.fx?.boom(x, y, z, small ? r * .8 : r); G.snd?.boom(x, y, z, small ? .6 : 1); const pl = G.player, by = src?.isPlayer || src === pl.car || src?.byPlayer ? pl : src; const cd = Math.hypot(pl.x - x, pl.z - z); G.cam?.shake(clamp(1.1 - cd / 45, 0, .6)); if (cd < 40) G.input?.rumble?.(clamp(1.2 - cd / 40, 0, 1));
    for (const p of G.peds) { if (p.gone || p.inCar) continue; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz, p.y - y); if (d < r && P.clearLine(x, y + .4, z, p.x, p.y + 1, p.z)) { const k = 1 - d / r; p.hurt(dmg * (.35 + k), by, dx / (d || 1) * 9 * k, dz / (d || 1) * 9 * k, 'blast'); } }
    if (pl.alive && pl.state !== 'drive' && cd < r && Math.abs(pl.y - y) < r && P.clearLine(x, y + .4, z, pl.x, pl.y + 1, pl.z)) { const k = 1 - cd / r; pl.knock((pl.x - x) / (cd || 1) * 8 * k, (pl.z - z) / (cd || 1) * 8 * k, dmg * (.3 + k * .8)); }
    for (const c of G.cars) { if (c === src) continue; const d = Math.max(.5, c.gap(x, z)); if (d > r * 1.15 || Math.abs(c.y - y) > 5) continue; if (!c.s.boat && !c.flat && !c.dead && !c.robbed && d < r * .8) { c.flat = 1; G.snd?.at?.('pop', c.x, c.y, c.z); } const k = 1 - d / (r * 1.15), l = Math.hypot(c.x - x, c.z - z) || 1, f = 7 * k / c.s.mass; c.sleep = false; c.vx += (c.x - x) / l * f; c.vz += (c.z - z) / l * f; if (!c.s.boat) { c.vy = Math.max(c.vy, 4.5 * k); c.ground = false; } c.w += (Math.random() - .5) * 2 * k; c.hurt(dmg * .95 * k * (small ? .8 : 1), by); if (c.mode === 'rail') G.traffic?.disturb(c, 6); if (by === pl) c.byPlayer = 1; }
    for (const c of P.near(x, z, r * .7).slice()) if (c.brk && c.prop && G.props) { const l = Math.hypot(c.x - x, c.z - z) || 1; if (l < r * .7) G.props.hit(c.prop, (c.x - x) / l * 9, (c.z - z) / l * 9); }
    this.alarm(x, z, 90, by, 'bang'); G.onBlast?.(x, y, z, by);
  }
  /** Tell everyone nearby that something violent happened. */
  alarm(x, z, r, by, what) { for (const p of G.peds) { if (p.gone || p.down || p === by) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < r) p.hear?.(x, z, what, by); } if (what !== 'fight') G.traffic?.panic?.(x, z, r * .7); G.police?.noise?.(x, z, r, by, what); }
}
