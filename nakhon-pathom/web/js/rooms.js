// Going inside: which rooms stand open right now, how the walker, the camera and the lamplight behave in them, and who is there.
// Only the few rooms next to the player exist. A street door is cut out of the wall and walked through; where that cannot be done
// (temples, buildings modelled by hand, doors with no pavement in front) the green button leads into a closed room far under the ground.
import * as THREE from 'three';
import { Doors, SELLS } from './doors.js';
import { build, guess } from './inside.js';
import { HOLES } from './city.js';
import { HAND } from './landmarks.js';
import { Person } from './people.js';
import { FOOD, menuOf, give, pose } from './food.js';
import { WEAR } from './gear.js';
import { Parts, mat } from './kit.js';

const DEEP = -40, STEP = .05, HOME = 0, TEMPLE = 1, ROW = 2, BLOCK = 3, lim = (v, a, b) => Math.min(b, Math.max(a, v));
export const deep = d => d.hand || d.use === TEMPLE || d.poor;
/** From the town to a door's own frame (x along the wall, z inwards) and back. */
const loc = (d, x, z) => { x -= d.x; z -= d.z; return [z * d.nx - x * d.nz, -(x * d.nx + z * d.nz)]; }, out = (d, x, z) => [d.x - d.nz * x - d.nx * z, d.z + d.nx * x - d.nz * z];

/** On a chair h high: feet on the floor, hands in the lap or on the table. */
export const seated = (p, h, dt, table) => { const c = p.kit.moves.clips.sit; h += .1; p.play('sit', .2); p.seat = h - c.R[1] / 5000 * p.k; p.tick(dt); for (const [q, e] of [['L', 1], ['R', -1]]) { p.reach(`B_${q}_Thigh`, `B_${q}_Calf`, `B_${q}_Foot`, e * .12, .09, .36 + .04 * e, [e * .3, .6, 1]); p.reach(`B_${q}_UpperArm`, `B_${q}_Forearm`, `B_${q}_Hand`, e * (table ? .17 : .11), table ? .8 : h + .1, table ? .33 : .3, [e * .9, -.6, -.3]); } };

export function makeRooms(G, signs, PRICE) {
  const { scene, world, me, view, small, crowd, toast, sound } = G, doors = new Doors(world, signs, b => HAND.has(b.b[4] + ',' + b.b[5])), MAX = small ? 3 : 6, FAR = small ? 15 : 26, open = [], pool = { keep: [], sit: [] };
  let here = null, sit = null, from = null, told = false, close = null, n = 0, near = [], dim = 0, wide = 0, busy = null; const shops = doors.shops.filter(s => SELLS.has(s.kind));
  const inn = () => here && (here.shut || loc(here.d, me.x, me.z)[1] > .02) ? here : null;

  /* ---------- opening and closing ---------- */
  const goods = r => r.ids?.map(k => FOOD[k] ? { name: FOOD[k].name, price: FOOD[k].price } : { name: WEAR[k].name, price: PRICE[k] });
  const make = d => { const old = open.find(r => r.d === d); if (old) return old; const kind = d.kind || guess(d), ids = menuOf(kind, d.name, d.seed), shut = !!deep(d), r = build(d, goods({ ids }), shut); r.ids = ids; r.shut = shut; r.y = shut ? DEEP : STEP; r.grow = shut ? 1 : 0; r.group.position.set(d.x, r.y, d.z); scene.add(r.group); open.push(r); return r; };
  const drop = r => { open.splice(open.indexOf(r), 1); for (const L of [pool.keep, pool.sit]) for (const q of L) if (q.r === r) { q.r = null; if (q.p) q.p.root.visible = false; } r.dispose(); };
  const plan = () => {
    const calm = !me.car || Math.abs(me.v) < 3; near = G.life()?.race || me.y > 6 ? [] : doors.near(me.x, me.z, FAR); const fx = Math.sin(view.yaw), fz = Math.cos(view.yaw), rank = d => { const dx = d.x - me.x, dz = d.z - me.z, l = Math.hypot(dx, dz) || 1; return l - (d.name ? 3 : 0) - (SELLS.has(d.kind) ? 1.5 : 0) + ((dx * fx + dz * fz) / l < -.25 && l > 4 ? 7 : 0) + ((me.x - d.x) * d.nx + (me.z - d.z) * d.nz < -.5 ? 12 : 0); };
    const want = near.filter(([, d]) => !deep(d)).map(([, d]) => d).sort((a, b) => rank(a) - rank(b)).slice(0, MAX); for (const r of [...open]) if (r !== here && !want.includes(r.d) && (r.shut || open.length > MAX || Math.hypot(r.d.x - me.x, r.d.z - me.z) > FAR + 5)) drop(r);
    if (calm && !inn() && !G.sheet()) { const d = want.find(d => !open.some(r => r.d === d)); if (d) { if (open.length >= MAX) { const r = open.filter(r => r !== here && !want.includes(r.d))[0]; if (r) drop(r); } if (open.length < MAX + 1) make(d); } }
    close = null; let bd = 1e9; if (!me.car && !inn()) for (const [l, d] of near) { const reach = d.poor ? 9 : deep(d) ? 6 : 3.2, k = l + (d.poor ? 5 : deep(d) ? 1 : 0); if (l < reach && k < bd && (deep(d) || (me.x - d.x) * d.nx + (me.z - d.z) * d.nz > 0)) { bd = k; close = d; } }
    if (!told && close && !G.busy()) { told = true; toast('ทุกตึกเข้าได้ เดินเข้าประตูได้เลย', 4200); }
  };
  /* doors that are not open yet: a leaf in a frame, so that a house has its door from afar */
  const leaves = [['#7a4b2b', '#8f5e37', HOME], ['#cfd6d6', '#5a6166', BLOCK]].map(([c, f, use]) => { const P = new Parts(); P.box(2, 1, .02, c, 0, 0, .02); for (const y of [.08, .52]) for (const s of [-1, 1]) P.box(.66, .36, .015, f === '#5a6166' ? '#dfe6e6' : '#6b4024', s * .45, y, .034); P.box(.14, 1.03, .06, f, -1.02, 0, .02).box(.14, 1.03, .06, f, 1.02, 0, .02).box(2.18, .04, .06, f, 0, 1, .02).box(.05, .05, .05, '#d9c27a', .8, .46, .05); const m = new THREE.InstancedMesh(P.geometry(), mat({ roughness: .7 }, { emit: 'totalEmissiveRadiance += diffuseColor.rgb * .05;' }), 48); m.frustumCulled = false; m.count = 0; m.receiveShadow = true; m.use = use; scene.add(m); return m; }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P0 = new THREE.Vector3(), S0 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const hang = () => { const L = me.car && Math.abs(me.v) > 9 ? [] : doors.near(me.x, me.z, small ? 34 : 60); for (const m of leaves) { let k = 0; for (const [, d] of L) { if (k >= 48) break; if (d.use !== m.use || d.hand || open.some(r => r.d === d && !r.shut)) continue; m.setMatrixAt(k++, M.compose(P0.set(d.x + d.nx * .015, .03, d.z + d.nz * .015), Q.setFromAxisAngle(UP, Math.atan2(d.nx, d.nz)), S0.set(d.hw, d.hh, 1))); } m.count = k; m.instanceMatrix.needsUpdate = true; } };

  /* ---------- walking about inside ---------- */
  const slide = (r, x, z, R) => {
    const d = r.d, p = r.pass; for (let k = 0; k < 4; k++) { let moved = false; const box = (a, b, c, e) => { const qx = lim(x, a, b), qz = lim(z, c, e), dx = x - qx, dz = z - qz, l = Math.hypot(dx, dz); if (l >= R) return; moved = true; if (l > 1e-5) { x = qx + dx / l * R; z = qz + dz / l * R; return; } const s = [x - a, b - x, z - c, e - z], i = s.indexOf(Math.min(...s)); if (i === 0) x = a - R; else if (i === 1) x = b + R; else if (i === 2) z = c - R; else z = e + R; };
      if (r.shut) z = Math.max(z, r.zf + R); else { box(d.x0 - 6, -p, -.02, r.zf); box(p, d.x1 + 6, -.02, r.zf); } if (z > r.zf) { x = lim(x, d.x0 + R, d.x1 - R); z = Math.min(z, d.d - R); } for (const q of r.B) box(q[0], q[1], q[2], q[3]); if (!moved) break; } return [x, z];
  };
  /* doorways are narrow for a thumb on glass: whoever walks at one is led to its middle */
  const lead = (r, a, b) => { const f = Math.cos(me.yaw - r.d.yaw), w = r.pass - .24; return Math.abs(a) > w && Math.abs(a) < r.pass + .6 && (f > .6 && b > -1.1 && b < .2 || f < -.6 && b > 0 && b < 1.1) ? a - Math.sign(a) * Math.min(Math.abs(a) - w, .045) : a; };
  /** Stands in for World.push while walking. */
  const push = (x, z, R, y) => {
    if (here) { let [a, b] = loc(here.d, x, z); if (!here.shut) a = lead(here, a, b); if (here.shut || b > -.5 && (b > 0 || Math.abs(a) < here.pass + .4)) { const q = slide(here, a, b, .23), o = out(here.d, ...q); return [...o, q[0] !== a || q[1] !== b ? 1 : 0, 0, 0]; } here = null; }
    else if (y < 1.2 && y > -1) for (const r of open) if (!r.shut && r.grow > .5) { let [a, b] = loc(r.d, x, z); if (b < -1.1 || b > 1.2 || Math.abs(a) > r.pass + .6) continue; const a0 = a; a = lead(r, a, b); if (a !== a0) [x, z] = out(r.d, a, b); if (b > -.5 && b < 1.2 && Math.abs(a) < r.pass + .3) { here = r; const o = out(r.d, ...slide(r, a, b, .23)); return [...o, 0, 0, 0]; } }
    return world.push(x, z, R, y);
  };
  const floor = () => inn() ? here.y : null, blocked = (x, z, y) => !here && world.blocked(x, z, y);
  /** The part of the line from o along v (length d) that lies in a room: [from, to, where it must stop]. */
  const sight = (o, v, d) => {
    for (const r of here ? [here] : open) { if (r.shut && r !== here) continue; const D = r.d, [x, z] = loc(D, o.x, o.z), y = o.y - r.y; if (!here && (z > 0 || z < -4)) continue; const vx = v.z * D.nx - v.x * D.nz, vz = -(v.x * D.nx + v.z * D.nz), gate = t => Math.abs(x + vx * t) < r.pass - .05 && y + v.y * t > .02 && y + v.y * t < D.hh - .08; let a = 0;
      const far = () => { const T = [vx > 0 ? (D.x1 - .14 - x) / vx : vx < 0 ? (D.x0 + .14 - x) / vx : 1e9, v.y > 0 ? (r.h - .14 - y) / v.y : v.y < 0 ? (.12 - y) / v.y : 1e9, vz > 0 ? (D.d - .14 - z) / vz : 1e9]; let t = Math.min(...T.map(t => t < 0 ? 0 : t)); for (const q of r.B) { if (q[4] < 1.25) continue; const ex = vx || 1e-9, ez = vz || 1e-9, t0 = Math.max(Math.min((q[0] - x) / ex, (q[1] - x) / ex), Math.min((q[2] - z) / ez, (q[3] - z) / ez)), t1 = Math.min(Math.max((q[0] - x) / ex, (q[1] - x) / ex), Math.max((q[2] - z) / ez, (q[3] - z) / ez)); if (t1 > Math.max(t0, 0) && t0 > a && y + v.y * t0 < q[4]) t = Math.min(t, t0 - .1); } return t; };
      if (z > r.zf) { const t = far(), f = vz < 0 ? (r.zf - z) / vz : 1e9; if (f < t) return !r.shut && gate(f) ? [0, f + .5, d] : [0, f - .14, f - .14]; return [0, t, t]; }
      if (vz <= 0) { if (here) return [0, .4, d]; continue; } a = Math.max(0, -z / vz); if (a > d) return here ? [0, .4, d] : null; if (!gate(a)) { if (here) return [0, .3, Math.max(.3, a - .1)]; continue; } const t = far(); return [Math.max(0, a - .45), t, t]; } return null;
  };

  /* ---------- in and out by the button ---------- */
  const arrive = (r, x, z, yaw) => { const [a, b] = out(r.d, x, z); G.cut(); here = r; me.x = a; me.z = b; me.y = r.y; me.vy = me.v = 0; me.air = 0; me.yaw = view.yaw = yaw; view.pitch = .1; };
  const go = d => { if (!d) return; from = [me.x, me.z, me.y]; const r = make(d); r.grow = 1; sound.hit?.(420, 3, .12, .16); arrive(r, 0, Math.min(1.05, d.d * .4), d.yaw); if (r.name) toast(r.name, 1600); };
  const leave = () => { if (!here) return; const r = here, d = r.d; stand(); here = null; const p = deep(d) && from && Math.hypot(from[0] - d.x, from[1] - d.z) < 14 ? from : [...out(d, 0, -1), 0]; G.cut(); me.x = p[0]; me.z = p[1]; me.y = world.floor(p[0], p[1], Math.max(0, p[2]) + .3); me.vy = me.v = 0; me.yaw = view.yaw = d.yaw + Math.PI; sound.hit?.(320, 3, .12, .16); if (r.shut) drop(r); };
  /** On the pavement before a shop, facing it. */
  const front = d => { here = null; const q = deep(d) ? out(d, 0, -1.2) : out(d, 0, -1.6), h = world.push(q[0], q[1], .3, 0); G.stand(h[0], h[1], d.yaw); plan(); if (deep(d)) close = d; };

  /* ---------- chairs ---------- */
  const settle = (p, r, s, dt, table) => { const [x, z] = out(r.d, s.x, s.z); p.root.position.set(x, r.y, z); p.root.rotation.set(0, r.d.yaw + s.yaw, 0); seated(p, s.y, dt, table); };
  const take = s => { sit = s; me.emote = 0; me.v = 0; const [x, z] = out(here.d, s.x, s.z); me.x = x; me.z = z; me.yaw = here.d.yaw + s.yaw; }, stand = () => { if (!sit) return; const s = sit; sit = null; me.p.seat = 0; if (here) { const f = [[.55, 0], [-.55, 0], [0, -.55], [0, .6]].map(([a, b]) => slide(here, s.x + a * Math.cos(s.yaw) + b * Math.sin(s.yaw), s.z - a * Math.sin(s.yaw) + b * Math.cos(s.yaw), .23)).sort((a, b) => Math.abs(Math.hypot(a[0] - s.x, a[1] - s.z) - .55) - Math.abs(Math.hypot(b[0] - s.x, b[1] - s.z) - .55))[0]; [me.x, me.z] = out(here.d, ...f); me.p.play('idle', .2); } };
  const chair = () => { if (!here || sit) return null; const [x, z] = loc(here.d, me.x, me.z); let b = null, bd = .85; for (const s of here.seats) { const l = Math.hypot(s.x - x, s.z - z); if (l < bd && !pool.sit.some(q => q.r === here && q.s === s)) { bd = l; b = s; } } return b; };

  /* ---------- shopkeepers and guests ---------- */
  /* nobody's back right in front of the lens */
  const clear = p => Math.hypot(p.root.position.x - G.cam.position.x, p.root.position.z - G.cam.position.z) > .75;
  const person = L => { const q = { r: null, p: null, s: null }; L.push(q); const k = crowd.looks[((L === pool.keep ? 1 : 2) + pool.keep.length + pool.sit.length * 2) % crowd.looks.length] || crowd.looks[0]; Person.make(k, G.TINTS[(L.length * 3 + 1) % G.TINTS.length]).then(p => { q.p = p; p.root.visible = false; scene.add(p.root); }).catch(() => 0); return q; };
  const staff = () => {
    const L = open.filter(r => r.grow > .5 && (r === here || Math.hypot(r.d.x - me.x, r.d.z - me.z) < (small ? 9 : 14)) && !me.car).sort((a, b) => (b === here) - (a === here) || Math.hypot(a.d.x - me.x, a.d.z - me.z) - Math.hypot(b.d.x - me.x, b.d.z - me.z)), K = L.filter(r => r.keep).slice(0, 2), T = L.filter(r => r.seats.length > 2 && !['class', 'ward', 'living', 'flat', 'lobby', 'church'].includes(r.kind)).slice(0, 1);
    for (const [P, R, max] of [[pool.keep, K, 2], [pool.sit, T.flatMap(r => { const n = Math.min(small ? 2 : 4, Math.round(r.seats.length / 3)), o = []; for (let i = 0; i < n; i++) o.push([r, r.seats[Math.floor(((r.d.seed * 13 + i * .381) % 1) * r.seats.length)]]); return o.filter((a, i) => o.findIndex(b => b[1] === a[1]) === i); }), small ? 2 : 4]]) {
      const key = P === pool.keep ? r => r : a => a[1]; for (const q of P) { const i = R.findIndex(a => key(a) === (P === pool.keep ? q.r : q.s)); if (i < 0 && q.r) { q.r = q.s = null; if (q.p) { q.p.root.visible = false; give(q.p, null); } } }
      for (const a of R) { if (P.some(q => key(a) === (P === pool.keep ? q.r : q.s))) continue; let q = P.find(q => !q.r); if (!q && P.length < max) q = person(P); if (!q) break; if (P === pool.keep) q.r = a; else { [q.r, q.s] = a; q.meal = null; } } }
  };
  const folk = dt => {
    for (const q of pool.keep) { const p = q.p, r = q.r; if (!p || !r) continue; const [x, z] = out(r.d, r.keep.x, r.keep.z), l = Math.hypot(x - me.x, z - me.z); p.root.position.set(x, r.y, z); p.root.visible = clear(p); p.root.rotation.set(0, r.d.yaw + r.keep.yaw, 0); p.lod(l < 7 ? 0 : 1); p.lit(1); p.play(r === here && l < 2.6 ? 'talk' : 'idle'); p.tick(dt); }
    for (const q of pool.sit) { const p = q.p, r = q.r; if (!p || !r) continue; const l = Math.hypot(r.d.x - me.x, r.d.z - me.z); p.lod(l < 9 ? 0 : 1); p.lit(1); settle(p, r, q.s, dt, q.s.tab); p.root.visible = clear(p); const L = r.ids?.filter(k => FOOD[k]); if (L?.length && q.s.tab) { if (!q.meal) give(p, q.meal = L[Math.floor((q.s.x * 7 + q.s.z * 13 + 99) % L.length)]); if (l < 14 && pose(p, dt, true) === 'done') give(p, q.meal); } }
  };
  /* a soft shadow under everybody indoors, where the sun does not draw one */
  const blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'varying vec2 u; void main() { u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main() { float a = 1. - length(u); gl_FragColor = vec4(.05, .04, .03, smoothstep(0., .9, a) * .5); }' }), 8); blob.frustumCulled = false; blob.count = 0; blob.renderOrder = 1; scene.add(blob);
  const shade = () => { let k = 0; const put = (x, y, z, s) => k < 8 && blob.setMatrixAt(k++, M.makeScale(s, 1, s).setPosition(x, y + .012, z)); if (inn() && !sit) put(me.x, here.y, me.z, .85); for (const q of pool.keep) if (q.r && q.p) { const o = q.p.root.position; put(o.x, o.y, o.z, .85); } blob.count = k; blob.instanceMatrix.needsUpdate = true; };

  /* ---------- every frame ---------- */
  const tick = dt => {
    n++; if (here) { const [x, z] = loc(here.d, me.x, me.z), d = here.d; if (me.car || x < d.x0 - 1 || x > d.x1 + 1 || z < -1.2 || z > d.d + 1 || here.shut !== me.y < -20) { if (me.car) stand(); sit = null; const r = here; here = null; if (r.shut) drop(r); if (me.y < -20) me.y = world.floor(me.x, me.z, 2); } } if (sit && (!here || Math.hypot(G.inp.x, G.inp.y) > .3 || G.inp.jump || me.emote > 0)) { stand(); G.inp.jump = false; }
    if (n % 5 === 0) plan(); if (n % 30 === 0) hang(); if (n % 12 === 0) staff(); folk(dt); shade();
    let k = 0; for (const r of open) { r.grow = Math.min(1, r.grow + dt * 2.2); const e = r.grow * r.grow * (3 - 2 * r.grow), d = r.d; if (r === here || Math.hypot(d.x - me.x, d.z - me.z) < 12) for (const f of r.fans) f.rotation.y += dt * 5; if (r.shut || k > 5) continue; const roll = d.use === ROW || d.use > BLOCK; HOLES.uHa.value[k].set(d.x, d.z, d.nx, d.nz); HOLES.uHb.value[k++].set(d.hw * (roll ? 1 : e), (d.hh + STEP) * (roll ? e : 1)); } HOLES.uHn.value = k; for (; k < 6; k++) HOLES.uHb.value[k].set(0, 0);
    const i = inn(); dim += ((i ? 1 : 0) - dim) * Math.min(1, dt * 6); wide += ((i && !me.car ? 1 : 0) - wide) * Math.min(1, dt * 4); if (me.p !== busy || dim > .001 || me.p.lamp) { busy = me.p; me.p.lamp = dim > .001; me.p.lit(me.p.lamp ? dim : 0); }
  };
  /** The one thing to do here. */
  const use = () => {
    const r = inn(); if (!r) return close && !me.car ? ['เข้าไปข้างใน', () => go(close)] : null; const [x, z] = loc(r.d, me.x, me.z), buy = r.ids && [['eat', 'cafe', 'bar'].includes(r.kind) ? 'สั่งอาหาร' : 'ซื้อของ', () => G.open('shop', 'here')], desk = r.desk && Math.hypot(r.desk.x - x, r.desk.z - z) < 1.7, c = chair(); if (sit) return buy && !G.holding() ? buy : ['ลุกขึ้น', stand];
    if (buy && desk) return buy; if (c) return ['นั่ง', () => take(c)]; return buy || null;
  };
  return { doors, shops, open, tick, push, floor, blocked, sight, use, go, leave, front, plan, settle: dt => { if (sit && here) { settle(me.p, here, sit, dt, sit.tab); me.p.root.updateMatrixWorld(true); return true; } return false; }, get here() { return inn(); }, get sit() { return sit; }, get wide() { return wide; }, get close() { return close; },
    reset: () => { here = null; if (me.y < -20) me.y = 0; if (sit) { sit = null; me.p.seat = 0; } },
    /** Is this person (another player) in the closed room I am in? Then draw them down here too. */
    down: o => { if (!here?.shut) return 0; const [x, z] = loc(here.d, o.x, o.z), d = here.d; return x > d.x0 && x < d.x1 && z > 0 && z < d.d ? here.y : 0; }, roof: o => open.some(r => { if (r.shut && r !== here) return false; const [x, z] = loc(r.d, o.x, o.z), d = r.d; return x > d.x0 && x < d.x1 && z > 0 && z < d.d; }), shopNear: k => shops.filter(s => !k || s.kind === k).map(s => [Math.hypot(s.x - me.x, s.z - me.z), s]).sort((a, b) => a[0] - b[0]) };
}
