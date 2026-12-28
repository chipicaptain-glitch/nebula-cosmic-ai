// Checks the city plan on its own: no graphics needed.
import * as P from '../js/plan.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const t0 = Date.now();
// 1. the warp is exactly invertible
for (let k = 0; k < 2000; k++) { const u = Math.random() * 1200 - 600, v = Math.random() * 1000 - 500, [x, z] = P.toWorld(u, v), [a, b] = P.toLogic(x, z); ok(Math.hypot(a - u, b - v) < 1e-6, 'warp'); }
// 2. every street point is on a road surface and clear of solid things
let blocked = 0, samples = 0;
for (const e of P.EDGES) for (const f of [0, 1]) for (let l = 0; l < e.lanes; l++) for (let c = e.c0 + e.ta; c <= e.c1 - e.tb; c += 3) {
  const [u, v] = P.lanePt(e, f, l, c), [x, z] = P.toWorld(u, v), g = P.ground(x, z); samples++;
  ok(g.kind === P.K.ROAD || g.kind === P.K.DECK, `lane off road e${e.id} kind ${g.kind} at ${u.toFixed(0)},${v.toFixed(0)}`);
  const y = g.h;
  for (const b of P.near(x, z, 1.4)) {
    if (b.y1 < y + .3 || b.y0 > y + 1.5) continue;
    const dx = x - b.x, dz = z - b.z;
    const hit = b.box ? Math.abs(dx * b.c - dz * b.s) < b.hx + .95 && Math.abs(dx * b.s + dz * b.c) < b.hz + .95 : Math.hypot(dx, dz) < b.r + .95;
    if (hit) { blocked++; if (blocked < 9) console.log('blocked lane', e.id, u.toFixed(1), v.toFixed(1), JSON.stringify({ box: b.box, r: b.r, p: b.prop?.t, bid: b.bid, thin: b.thin })); }
  }
}
ok(!blocked, `${blocked} blocked lane points of ${samples}`);
// Junctions are clear as well: nothing solid stands in the road except the railway pillars.
let junk = 0; for (const n of P.NODES.filter(q => q.type === 1)) for (let a = -10; a <= 10; a += 1.25) for (let b = -10; b <= 10; b += 1.25) {
  const [x, z] = P.toWorld(n.u + a, n.v + b), g = P.ground(x, z); if (g.kind !== P.K.ROAD && g.kind !== P.K.DECK) continue;
  for (const c of P.near(x, z, .6)) { if (c.brk || c.y1 < g.h + .3 || c.y0 > g.h + 1.5 || P.RAIL.piers.some(q => Math.hypot(q.x - c.x, q.z - c.z) < .2)) continue; const dx = x - c.x, dz = z - c.z; if (c.box ? Math.abs(dx * c.c - dz * c.s) < c.hx + .25 && Math.abs(dx * c.s + dz * c.c) < c.hz + .25 : Math.hypot(dx, dz) < c.r + .25) { if (junk++ < 9) console.log('blocked junction', n.u, n.v, 'at', (n.u + a).toFixed(1), (n.v + b).toFixed(1), JSON.stringify({ box: c.box, p: c.prop?.t, hx: c.hx, hz: c.hz, thin: c.thin })); } }
}
ok(!junk, `${junk} blocked junction points`);
// 3. every road junction can reach every other one
const roads = P.NODES.filter(n => n.type === 1), seen = new Set([roads[0].id]), q = [roads[0].id];
while (q.length) for (const l of P.links(q.pop())) if (!seen.has(l.n)) { seen.add(l.n); q.push(l.n); }
ok(seen.size === roads.length, `network connected ${seen.size}/${roads.length}`);
// 4. routes work between random places, and are continuous
for (let k = 0; k < 200; k++) {
  const a = roads[Math.random() * roads.length | 0], b = roads[Math.random() * roads.length | 0];
  const [x0, z0] = P.toWorld(a.u, a.v), [x1, z1] = P.toWorld(b.u, b.v), r = P.route(x0, z0, x1, z1);
  ok(r.length > 0, 'route'); for (let i = 1; i < r.length; i++) ok(Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]) < 16, 'route gap ' + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]));
}
// 5. buildings do not overlap streets
let over = 0;
for (const b of P.B) { if (b.ghost) continue; const c = Math.cos(b.th), s = Math.sin(b.th); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const lx = i * b.w / 2, lz = j * b.d / 2, x = b.x + lx * c + lz * s, z = b.z - lx * s + lz * c, k = P.ground(x, z).kind; if (k === P.K.ROAD || k === P.K.CANAL) { over++; } } }
ok(over === 0, over + ' building corners on a road or canal');
// 6. named places are reachable on foot: not inside anything
for (const [n, s] of Object.entries(P.SITES)) {
  const g = P.ground(s.x, s.z), y = g.h; let hit = null;
  for (const b of P.near(s.x, s.z, .5)) { if (b.y1 < y + .3 || b.y0 > y + 1.6) continue; const dx = s.x - b.x, dz = s.z - b.z; if (b.box ? Math.abs(dx * b.c - dz * b.s) < b.hx + .4 && Math.abs(dx * b.s + dz * b.c) < b.hz + .4 : Math.hypot(dx, dz) < b.r + .4) hit = b; }
  if (!['king', 'banyan', 'ship', 'kwanBoat'].includes(n)) ok(!hit, `site ${n} is inside something ${JSON.stringify(hit && { p: hit.prop?.t, bid: hit.bid, cont: hit.cont })}`);
}
console.log(`plan: ${P.B.length} buildings, ${P.PROPS.length} props, ${P.COL.length} colliders, ${P.EDGES.length} street segments, ${P.PARKS.length} parking spots, ${P.CONTAINERS.length} containers, ${P.BLOCKS.length} blocks (${Date.now() - t0} ms)`);
const byT = {}; P.PROPS.forEach(p => byT[p.t] = (byT[p.t] || 0) + 1); console.log(JSON.stringify(byT));
// 7. ramps rise smoothly, face the right way, and have a clear run-up and landing.
for (const r of P.RAMPS) {
  const S = Math.sin(r.yaw), C = Math.cos(r.yaw), h = d => P.ground(r.x + S * d, r.z + C * d).h;
  ok(h(r.l / 2 - .3) - h(-r.l / 2 + .3) > 1, 'ramp climbs: ' + r.name);
  for (let d = -r.l / 2 - 16; d < r.l / 2 + 26; d += 1.5) for (const o of [-1.6, 0, 1.6]) { const x = r.x + S * d + C * o, z = r.z + C * d - S * o, y = P.ground(x, z).h; for (const c of P.near(x, z, .9).slice()) { if (c.y1 < y + .6 || c.y0 > y + 2 || c.brk || Math.abs(d) < r.l / 2 + .6) continue; const X = x - c.x, Z = z - c.z; ok(c.box ? Math.abs(X * c.c - Z * c.s) > c.hx + .5 || Math.abs(X * c.s + Z * c.c) > c.hz + .5 : Math.hypot(X, Z) > c.r + .5, `ramp ${r.name} blocked at ${d.toFixed(1)}`); } }
}
for (const b of P.PAPER) { const g = P.ground(b.x, b.z); ok(g.kind !== P.K.ROAD && g.kind !== P.K.CANAL && g.h > P.SEA, 'paper boat on dry ground ' + b.u + ',' + b.v); }
// 8. nobody sinks into a river bank where a jetty runs into it, and the step up is one a person can take
for (const p of P.PLATS.slice(1)) for (let v = p.v0 + .3; v < p.v1; v += .6) { let last = null; for (let u = p.u0 + .1; u < p.u1; u += .25) { const [x, z] = P.toWorld(u, v), h = P.ground(x, z, 50).h; ok(h >= P.soil(u, v) - .02, `jetty at ${p.v0} buries people at ${u.toFixed(1)},${v.toFixed(1)}`); if (last !== null && p.u1 - p.u0 > 8) ok(Math.abs(h - last) < .4, `jetty at ${p.v0} has a high step at ${u.toFixed(1)},${v.toFixed(1)}`); last = h; } }
console.log(bad ? `${bad} problems` : 'plan OK'); process.exit(bad ? 1 : 0);
