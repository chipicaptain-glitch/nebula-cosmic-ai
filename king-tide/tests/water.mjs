// Can a swimmer always get out of the water? Drops the player all over the river, the canals and the docks, at normal and
// at king tide, and swims for the nearest bank:  node tests/water.mjs [part/of]
import { boot, G, P, DT } from './bot.mjs';
import { blank } from '../js/input.js';
const [part, of] = (process.argv[2] || '1/1').split('/').map(Number), step = 9; boot({ done: ['soup'], money: 100 }); G.traffic.density = 0; G.traffic.clear(); G.crowd2.clear(); G.cars.length = 0; G.peds.length = 0; G.police.off = true;
const p = G.player, dry = (x, z, L) => { const g = P.ground(x, z, 50); return g.h > L - .7 && g.h < L + 2.9 && (g.kind !== P.K.DECK || g.h < L + 1.5); };
let n = 0, bad = 0, worst = 0, k = 0; for (const L of [P.SEA, P.KING]) for (let u = -486; u <= 500; u += step) for (let v = -426; v <= 426; v += step) {
  if (k++ % of !== part - 1) continue; const [x, z] = P.toWorld(u, v), g = P.ground(x, z, L + .6); if (L - g.h < 1.3) continue; if (P.near(x, z, .4).some(c => !c.off && c.y1 > L && c.y0 < L && (c.box ? Math.abs((x - c.x) * c.c - (z - c.z) * c.s) < c.hx + .4 && Math.abs((x - c.x) * c.s + (z - c.z) * c.c) < c.hz + .4 : Math.hypot(x - c.x, z - c.z) < c.r + .4))) continue;
  n++; G.env.level = L; p.car = null; p.down = 0; p.hp = 100; p.x = x; p.z = z; p.y = L - 1.42; p.vx = p.vz = p.vy = 0; p.state = 'swim'; p.stam = 1; let t = 0, head = 0, side = 0, px = x, pz = z, mark = 0, tries = 0;
  const aim = () => { let best = 1e9, h = 0; for (let a = 0; a < 32; a++) { const q = a / 32 * Math.PI * 2; for (let d = 1; d < 140; d += 1) if (dry(p.x + Math.sin(q) * d, p.z + Math.cos(q) * d, L)) { if (d < best) { best = d; h = q; } break; } } return h; }; head = aim();
  while (t < 110 && p.state !== 'foot') { t += DT; const I = blank(); I.my = 1; I.sprint = true; if (side > 0) side -= DT; if (t - mark > 1) { if (p.state === 'swim' && Math.hypot(p.x - px, p.z - pz) < .7) { tries++; side = 1.5 + Math.random() * 2; head = aim() + (Math.random() < .5 ? -1 : 1) * (.7 + Math.random() * 1.1); } else if (side <= 0) head = aim(); mark = t; px = p.x; pz = p.z; } G.cam.yaw = head; p['on_' + p.state](DT, I); }
  worst = Math.max(worst, t); if (p.state !== 'foot') { bad++; if (bad < 12) console.log(`  stuck: ${u},${v} at ${L === P.SEA ? 'normal' : 'king'} tide, ended at ${P.toLogic(p.x, p.z).map(q => q.toFixed(0))} after ${tries} tries`); }
}
console.log(`${bad ? 'FAIL' : 'PASS'} water ${part}/${of}: ${n} places, ${bad} with no way out, slowest ${worst.toFixed(0)} s`); process.exit(bad ? 1 : 0);
