// What only an admin's own figure can do: fly, run very fast, be a giant or a mouse, go unseen, walk through walls, take any car.
// Others see it through the fields every player already sends: `a` says fly or hide, `s` carries the size of somebody on foot. They are believed only from an id in the admins' list.
import { town, clamp } from './areas.js';

const lim = (v, a, b) => Math.min(b, Math.max(a, v)), near = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), RING = town ? 62 : -99, ROOF = 170;
export const BIG = 6.5, TINY = .28;
/** Size as one number between -1 and 1, and back. */
export const pack = k => k > 1 ? lim((k - 1) / 8, 0, 1) : lim((k - 1) / .9, -1, 0), unpack = s => s > 0 ? 1 + 8 * s : 1 + .9 * s;
export const LIST = [['fly', 'บิน', 'wing', 'กดค้างขึ้นหรือลง ปุ่มวิ่งคือบินเร็ว'], ['fast', 'วิ่งเร็วมาก', 'run', 'เร็วขึ้น 3 เท่า'], ['big', 'ตัวยักษ์', 'grow', 'สูงราว 11 เมตร'], ['tiny', 'ตัวจิ๋ว', 'shrink', 'สูงครึ่งเมตร'], ['hide', 'หายตัว', 'ghost', 'คนอื่นไม่เห็นเราเลย'], ['walls', 'ทะลุกำแพง', 'enter', 'เดินผ่านตึกได้'], ['cars', 'รถฟรีทุกคัน', 'car', 'เรียกได้โดยไม่ต้องซื้อ']];

/** A figure in the air: lean 0 stands, 1 lies along the way it goes. Call after its clip has moved. */
export const soar = (p, x, y, z, yaw, lean, bank, k) => {
  const r = p.root, a = lean * 1.28, h = .95 * k; r.rotation.order = 'YXZ'; r.rotation.set(a, yaw, bank); r.position.set(x - Math.sin(yaw) * Math.sin(a) * h, y + (1 - Math.cos(a)) * h, z - Math.cos(yaw) * Math.sin(a) * h); if (p.level > 1) return; r.updateMatrixWorld(true);
  const hi = p.high, up = lim(lean * 1.4 - .3, 0, 1), arm = (n, e, X, Y, Z) => p.reach(`B_${n}_UpperArm`, `B_${n}_Forearm`, `B_${n}_Hand`, X * e, Y, Z, [e, -.2, -.6]); arm('L', 1, .42 - .2 * up, hi * (.98 + .92 * up), .10 + .12 * up); arm('R', -1, .42 + .06 * up, hi * (.98 - .1 * up), .10 - .16 * up);
};

export function makePowers(G, { storms }) {
  const { net, me, view, inp, keys, world, sound, toast } = G, on = new Set(); let vx = 0, vy = 0, vz = 0, lean = 0, bank = 0, size = 1, told = false;
  const may = () => !!net.admin && net.admin.r !== 'wait', racing = () => !!G.life()?.race, has = k => on.has(k) && may() && !racing();
  const roof = (x, z, y) => { const b = world.inside(x, z); return b && b.h > 1.5 && y > b.h - .5 ? b.h : 0; }, ground = (x, z, y) => Math.max(world.floor(x, z, y), roof(x, z, y));
  const land = () => { on.delete('fly'); me.fly = false; me.vy = Math.min(0, vy); me.air = 1; me.p.root.rotation.order = 'YXZ'; };
  const rise = () => { if (racing()) { toast('แข่งให้จบก่อนนะ'); return false; } if (G.rooms()?.here) { toast('ออกไปข้างนอกก่อนถึงจะบินได้'); return false; } if (Math.hypot(me.x, me.z) < RING + 4) { toast('ตรงองค์พระขอไม่บินนะ เดินออกมาอีกหน่อย', 3600); return false; } if (me.car) { me.car.vx = me.car.vz = 0; me.car.air = 0; G.leave(true); } on.add('fly'); me.fly = true; me.emote = 0; vx = vz = 0; vy = 5; me.y += .1; sound.whoosh(.8); if (!told) { told = true; toast(G.small || matchMedia('(pointer: coarse)').matches ? 'กดค้างที่ขึ้นหรือลง ปุ่มวิ่งคือบินเร็ว' : 'Space ขึ้น  X ลง  Shift บินเร็ว  V เลิกบิน', 4600); } return true; };
  const toggle = k => {
    if (!may()) return false; if (k === 'fly') { if (me.fly) land(); else rise(); } else if (on.has(k)) on.delete(k); else { on.add(k); if (k === 'big') on.delete('tiny'); if (k === 'tiny') on.delete('big'); }
    G.pad(); return on.has(k); };
  /** Takes the place of walking while in the air. */
  const fly = dt => {
    if (!has('fly')) { land(); return false; } const fx = Math.sin(view.yaw), fz = Math.cos(view.yaw), ix = -inp.x, iy = inp.y, m = Math.min(1, Math.hypot(ix, iy)), quick = inp.run || keys.has('ShiftLeft') || keys.has('ShiftRight'), top = (quick ? 42 : 15) * (on.has('fast') ? 1.7 : 1) * m, l = Math.hypot(ix, iy) || 1, gx = (fx * iy - fz * ix) / l, gz = (fz * iy + fx * ix) / l, lift = (inp.up || keys.has('Space') ? 1 : 0) - (inp.down || keys.has('KeyX') ? 1 : 0), e = Math.min(1, dt * 3.2);
    vx += (gx * top - vx) * e; vz += (gz * top - vz) * e; vy += (lift * (quick ? 22 : 10) - vy) * Math.min(1, dt * 4.5); const v = Math.hypot(vx, vz), n = Math.max(1, Math.ceil(v * dt / .5)); let y = Math.min(ROOF, me.y + vy * dt); const top_ = roof(me.x, me.z, me.y);
    for (let i = 0; i < n; i++) { const x = me.x + vx * dt / n, z = me.z + vz * dt / n, h = on.has('walls') ? [x, z, 0] : world.push(x, z, .45, top_ ? Math.max(y, top_ + .06) : y); if (h[2]) { const q = vx * h[3] + vz * h[4]; if (q < 0) { vx -= q * h[3]; vz -= q * h[4]; } } [me.x, me.z] = clamp(h[0], h[1]); }
    const r = Math.hypot(me.x, me.z); if (r < RING) { me.x *= RING / r; me.z *= RING / r; } const f = ground(me.x, me.z, Math.max(y, me.y)); if (y <= f + .02) { y = f; if (vy < 0 && lift < 0) { me.y = y; me.v = 0; land(); me.air = 0; me.vy = 0; G.pad(); sound.step(true); return false; } vy = Math.max(0, vy); }
    me.y = y; me.v = v; me.air = 0; me.vy = 0; const turn = v > 1.5 ? near(me.yaw, Math.atan2(vx, vz)) : 0; me.yaw += turn * Math.min(1, dt * 7); lean += (lim(v / 24, 0, 1) - lean) * Math.min(1, dt * 4); bank += (lim(-turn * .8, -.5, .5) * lean - bank) * Math.min(1, dt * 4);
    const p = me.p; p.play('idle'); p.tick(dt, .7); soar(p, me.x, me.y + (v < 2 ? Math.sin(performance.now() / 600) * .05 : 0), me.z, me.yaw, lean, bank, size); return true;
  };
  /* the size I am heading for; a room or a car always takes the ordinary one */
  const want = () => me.car || G.rooms()?.here || racing() ? 1 : has('big') ? BIG : has('tiny') ? TINY : storms.o.size;
  const tick = dt => { if (me.fly && !may()) { land(); G.pad(); } const w = want(); size += (w - size) * Math.min(1, dt * 4); if (Math.abs(size - w) < .004) size = w; if (me.p.root.scale.x !== size) me.p.root.scale.setScalar(size); };
  const line = () => LIST.filter(([k]) => has(k)).map(a => a[1]).join(' · ');
  return { on, has, toggle, fly, tick, ground, line, may, get size() { return size; }, get lean() { return lean; }, pace: () => (has('fast') ? 3 : 1) * size ** .62, tell: () => ({ a: has('hide') ? 'hide' : me.fly ? 'fly' : '', s: me.car ? 0 : Math.round(pack(size) * 1000) / 1000 }) };
}
