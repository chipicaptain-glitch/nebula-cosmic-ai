// Moving people about: collisions, steps, ledges, swimming. Shared by the player, passers-by and officers.
import * as P from './plan.js';
import { G } from './state.js';
import { clamp, angDamp, damp } from './util.js';

/** Height a person at (x, z) with feet near y would stand on, counting box tops. */
export function floorAt(x, z, y) {
  let h = P.ground(x, z, y + .9).h; for (const c of P.near(x, z, .3)) { if (!c.box || c.y1 > y + .5 || c.y1 <= h) continue; const dx = x - c.x, dz = z - c.z; if (Math.abs(dx * c.c - dz * c.s) < c.hx + .12 && Math.abs(dx * c.s + dz * c.c) < c.hz + .12) h = c.y1; }
  return h;
}
const out = { hit: null, nx: 0, nz: 0, car: null };
/** Slide a person by (dx, dz), keeping them out of walls and vehicles. */
export function slide(b, dx, dz, r = .32, cars = true) {
  b.x += dx; b.z += dz; out.hit = out.car = null;
  for (let it = 0; it < 2; it++) {
    for (const c of P.near(b.x, b.z, r + .1)) {
      if (c.off || c.y1 < b.y + .48 || c.y0 > b.y + 1.65) continue; let ox, oz, d; const X = b.x - c.x, Z = b.z - c.z;
      if (c.box) { const lx = X * c.c - Z * c.s, lz = X * c.s + Z * c.c, qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz); let ax = lx - qx, az = lz - qz; d = Math.hypot(ax, az); if (d >= r) continue; if (d < 1e-5) { const px = c.hx - Math.abs(lx), pz = c.hz - Math.abs(lz); if (px < pz) { ax = lx < 0 ? -1 : 1; az = 0; d = -px; } else { az = lz < 0 ? -1 : 1; ax = 0; d = -pz; } } else { ax /= d; az /= d; } ox = ax * c.c + az * c.s; oz = -ax * c.s + az * c.c; }
      else { d = Math.hypot(X, Z) - c.r; if (d >= r) continue; const l = d + c.r || 1; ox = X / l; oz = Z / l; }
      b.x += ox * (r - d); b.z += oz * (r - d); out.hit = c; out.nx = ox; out.nz = oz;
    }
    if (cars) for (const c of G.cars) {
      if (Math.abs(c.x - b.x) > c.r + r || Math.abs(c.z - b.z) > c.r + r || Math.abs(c.y - b.y) > 1.8 || c === b.inCar || c.ghost) continue; const S = Math.sin(c.yaw), C = Math.cos(c.yaw), X = b.x - c.x, Z = b.z - c.z, lx = X * C - Z * S, lz = X * S + Z * C, hx = c.s.W / 2, hz = c.s.L / 2, qx = clamp(lx, -hx, hx), qz = clamp(lz, -hz, hz); let ax = lx - qx, az = lz - qz, d = Math.hypot(ax, az); if (d >= r) continue;
      if (d < 1e-5) { const px = hx - Math.abs(lx), pz = hz - Math.abs(lz); if (px < pz) { ax = lx < 0 ? -1 : 1; az = 0; d = -px; } else { az = lz < 0 ? -1 : 1; ax = 0; d = -pz; } } else { ax /= d; az /= d; } const ox = ax * C + az * S, oz = -ax * S + az * C; b.x += ox * (r - d); b.z += oz * (r - d); out.car = c; out.nx = ox; out.nz = oz;
    }
  }
  return out;
}
/** Walk or run towards a heading with smoothing, gravity and steps. want: speed, yaw: heading. */
export function walkBody(b, want, yaw, dt, turn = 11) {
  b.sp = damp(b.sp, want, want > b.sp ? 7 : 10, dt); if (want > .05) b.yaw = angDamp(b.yaw, yaw, turn, dt); const S = Math.sin(b.yaw), C = Math.cos(b.yaw), r = slide(b, S * b.sp * dt + (b.kx || 0) * dt, C * b.sp * dt + (b.kz || 0) * dt); if (b.kx || b.kz) { const k = Math.exp(-5 * dt); b.kx *= k; b.kz *= k; }
  fall(b, dt); b.ph += b.sp * dt * (b.sp > 3 ? 1.95 : 2.75) / (b.look.scale || 1); return r;
}
export function fall(b, dt) { const h = floorAt(b.x, b.z, b.y); if (b.y > h + .02 || b.vy > 0) { b.vy -= 17 * dt; b.y += b.vy * dt; if (b.y <= h) { const v = b.vy; b.y = h; b.vy = 0; b.landV = v; } } else { b.y = b.y < h - .02 ? Math.min(h, b.y + 5 * dt + (h - b.y) * .35) : h; b.vy = 0; } b.floor = h; }
export const depthAt = b => G.env.level - P.ground(b.x, b.z, b.y + .9).h;
