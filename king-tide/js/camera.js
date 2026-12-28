// Third-person camera: follows behind, slides along walls, and lets the player look around.
import * as P from './plan.js';
import { G } from './state.js';
import { PI, clamp, lerp, damp, angDamp, wrapA, smooth } from './util.js';

export class Camera {
  constructor() { this.yaw = 0; this.pitch = .12; this.d = 4; this.x = this.y = this.z = 0; this.px = this.py = this.pz = 0; this.look = 9; this.sh = 0; this.fov = 58; this.zoom = 1; this.first = true; this.side = 0; this.mode = 'play'; this.tx = this.ty = this.tz = 0; this.roll = 0; }
  snap(yaw) { if (yaw !== undefined) this.yaw = yaw; this.first = true; }
  shake(a) { this.sh = Math.min(.6, this.sh + a); }
  step(dt, I) {
    if (this.mode === 'free') return; const p = G.player, c = p.car, s = c && c.s; if (I.lx || I.ly) { this.yaw = wrapA(this.yaw - I.lx); this.pitch = clamp(this.pitch + I.ly, c ? -.25 : -.75, 1.25); this.look = 0; } else this.look += dt;
    if (I.camHit) { this.zoom = (this.zoom + 1) % 3; G.ui?.toast(['Close camera', 'Normal camera', 'Far camera'][this.zoom]); } const zm = [.72, 1, 1.45][this.zoom], tall = clamp(1.25 - (G.aspect || 1.7) * .25, .85, 1.18);
    let want, h, fov = 58, back = I.back; if (c) {
      const v = c.speed, vy = v > 5 && c.fwd > 0 ? Math.atan2(c.vx, c.vz) : c.yaw, tgt = c.fwd < -2 && c.thr < c.brk ? c.yaw : c.yaw + wrapA(vy - c.yaw) * .45; if (this.look > (I.touch ? 1 : 1.6)) { this.yaw = angDamp(this.yaw, tgt, lerp(1.6, 4.6, smooth(1, 14, v)), dt); this.pitch = damp(this.pitch, s.boat ? .2 : .17 - clamp(c.pitch, -.2, .2) * .6, 2.4, dt); }
      want = (s.L * .62 + 3.1 + v * .035) * zm * tall; h = s.H * .78 + .42; fov = 58 + smooth(12, 50, v) * 17;
    } else {
      const m = Math.hypot(I.mx, I.my); if (this.look > 1.4 && m > .3 && !p.aimOn && p.state === 'foot' && Math.abs(I.mx) > .1) this.yaw = angDamp(this.yaw, p.yaw, .55 * Math.abs(I.mx) + .12, dt); want = (p.aimOn ? 2.15 : p.state === 'swim' ? 4.6 : 3.7) * (p.aimOn ? 1 : zm) * tall; h = p.state === 'swim' ? 1.98 : 1.5; fov = p.aimOn ? 48 : 58 + smooth(4.8, 7.2, p.sp) * 5;
    }
    this.side = damp(this.side, p.aimOn ? .52 : 0, 9, dt); this.fov = damp(this.fov, fov + (G.aspect < .8 ? 9 : 0), 5, dt); const q = c || p, yy = q.y + (c && !c.ground ? 0 : 0) + h, k = this.first ? 1e9 : 1; const ky = c ? 14 : 12; this.px = k > 1 ? q.x : damp(this.px, q.x, 40, dt); this.pz = k > 1 ? q.z : damp(this.pz, q.z, 40, dt); this.py = k > 1 ? yy : damp(this.py, yy, ky, dt); if (Math.hypot(this.px - q.x, this.pz - q.z) > 1.6) { const l = Math.hypot(this.px - q.x, this.pz - q.z); this.px = q.x + (this.px - q.x) / l * 1.6; this.pz = q.z + (this.pz - q.z) / l * 1.6; }
    const yaw = this.yaw + (back ? PI : 0), cp = Math.cos(this.pitch), dx = -Math.sin(yaw) * cp, dy = Math.sin(this.pitch), dz = -Math.cos(yaw) * cp, sx = -Math.cos(yaw) * this.side, sz = Math.sin(yaw) * this.side; let ox = this.px, oz = this.pz; if (this.side > .02) { const r = P.raycast(ox, this.py, oz, sx / this.side, 0, sz / this.side, this.side, .15); ox += sx / this.side * r; oz += sz / this.side * r; }
    let d = P.raycast(ox, this.py, oz, dx, dy, dz, want, .28, true); for (let t = .6; t < d; t += .6) { const g = P.ground(ox + dx * t, oz + dz * t, this.py + dy * t + 1).h; if (this.py + dy * t < Math.max(g + .28, G.env.level + .3 * Math.min(1, t / 2))) { d = Math.max(.5, t - .5); break; } }
    this.d = this.first ? d : d < this.d ? damp(this.d, d, 26, dt) : damp(this.d, d, 3.6, dt); this.first = false; this.x = ox + dx * this.d; this.y = this.py + dy * this.d; this.z = oz + dz * this.d; const g = Math.max(P.ground(this.x, this.z, this.y + .6).h + .26, G.env.level + .28); if (this.y < g) this.y = g;
    const f = 12; this.tx = ox - dx * f; this.ty = this.py - dy * f; this.tz = oz - dz * f; this.sh = damp(this.sh, 0, 5, dt); if (this.sh > .003 && !G.calm) { const a = this.sh, T = G.t; this.x += Math.sin(T * 71) * a * .3; this.y += Math.sin(T * 83 + 1) * a * .3; this.tx += Math.sin(T * 59 + 2) * a * 1.6; this.ty += Math.sin(T * 67 + 3) * a * 1.6; }
  }
}
