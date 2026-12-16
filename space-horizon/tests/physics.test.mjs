import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/physics.js';

const quatFromTo = (a, b) => { const c = P.cross(a, b), d = P.dot(a, b); return P.qnorm([c[0], c[1], c[2], 1 + d]); };

test('gravity points toward body centre', () => {
  const a = P.gravAcc(P.BODIES.earth.mu, [7e5, 2e5, -1e5]);
  assert.ok(P.dot(a, [7e5, 2e5, -1e5]) < 0);
  assert.ok(Math.abs(P.len(P.cross(a, [7e5, 2e5, -1e5]))) / (P.len(a) * P.len([7e5, 2e5, -1e5])) < 1e-12);
});

test('surface gravity of Earth is 9.81 m/s² (±0.01)', () => {
  assert.ok(Math.abs(P.len(P.gravAcc(P.BODIES.earth.mu, [P.BODIES.earth.R, 0, 0])) - 9.81) < 0.01);
});

test('fuel decreases while burning, never negative, engine stops when empty', () => {
  const s = P.newFlight(P.PRESETS.hopper.stack); P.stage(s.v); s.throttle = 1;
  const f0 = s.v.sections[0].fuel, m0 = P.mass(s.v);
  for (let i = 0; i < 50; i++) P.step(s, 0.02);
  assert.ok(s.v.sections[0].fuel < f0); assert.ok(P.mass(s.v) < m0);
  for (let i = 0; i < 20000 && !s.crashed; i++) P.step(s, 0.02);
  assert.ok(s.v.sections[0].fuel >= 0);
  s.throttle = 1; const F = P.propulsion(s.v, 1, 0, 1, 0.02); assert.equal(F, 0);
});

test('drag opposes airflow and vanishes in vacuum', () => {
  assert.equal(P.density('earth', 80000), 0); assert.equal(P.density('moon', 0), 0);
  const s = P.newFlight(P.PRESETS.hopper.stack); s.landed = false; s.r = [0, P.BODIES.earth.R + 3000, 0]; s.vel = [300, 0, 0];
  P.step(s, 0.02); assert.ok(s.vel[0] < 300);
});

test('circular orbit stays bounded (radius within 0.5% after 3 orbits at dt=0.02s ×1, then warp dt=1s)', () => {
  const s = P.newFlight(P.PRESETS.hopper.stack); s.landed = false; const r0 = P.BODIES.earth.R + 100000;
  s.r = [r0, 0, 0]; s.vel = [0, Math.sqrt(P.BODIES.earth.mu / r0), 0]; s.sas = false;
  const T = 2 * Math.PI * Math.sqrt(r0 ** 3 / P.BODIES.earth.mu);
  for (let t = 0; t < T; t += 0.02) P.step(s, 0.02);
  for (let t = 0; t < 2 * T; t += 1) P.step(s, 1);
  assert.ok(Math.abs(P.len(s.r) - r0) / r0 < 0.005, `drift ${P.len(s.r) - r0}`);
});

test('suborbital trajectory hits the ground without a burn', () => {
  const s = P.newFlight(P.PRESETS.hopper.stack); s.landed = false; s.r = [0, P.BODIES.earth.R + 90000, 0]; s.vel = [800, 0, 0];
  for (let i = 0; i < 200000 && !s.crashed && !s.landed; i++) P.step(s, 0.05);
  assert.ok(s.crashed);
});

test('staging removes parts without duplicating mass or fuel', () => {
  const v = P.createVessel(P.PRESETS.lunar.stack); const m0 = P.mass(v);
  P.stage(v); assert.equal(P.mass(v), m0);
  P.stage(v); assert.ok(P.mass(v) < m0 - 2 * P.BOOSTER.fuel); // boosters dropped
  const n = v.sections.length; P.stage(v); assert.equal(v.sections.length, n - 1);
});

test('orbital elements: circular orbit has e≈0 and Ap≈Pe', () => {
  const r0 = P.BODIES.earth.R + 100000, el = P.elements('earth', [r0, 0, 0], [0, Math.sqrt(P.BODIES.earth.mu / r0), 0]);
  assert.ok(el.e < 1e-9); assert.ok(Math.abs(el.ap - 100000) < 1); assert.ok(Math.abs(el.pe - 100000) < 1);
});

test('SOI switch keeps inertial velocity continuous', () => {
  const s = { body: 'earth', t: 0, r: P.moonState(0).pos.map((x, i) => x + (i === 0 ? 1000 : 0)), vel: [10, 20, 0], events: [] };
  const vin = [...s.vel]; P.checkSOI(s); assert.equal(s.body, 'moon');
  assert.ok(P.len(P.sub(P.add(s.vel, P.moonState(0).vel), vin)) < 1e-9);
});

test('playtest: Orbiter preset reaches a stable orbit with a gravity turn (attitude set directly)', () => {
  const s = P.newFlight(P.PRESETS.orbiter.stack); P.stage(s.v); s.throttle = 1; s.sas = false;
  const R = P.BODIES.earth.R; let phase = 'ascent';
  for (let i = 0; i < 400000 && !s.crashed; i++) {
    const alt = P.altitude(s), up = P.norm(s.r), east = P.norm(P.cross(up, [0, 0, 1]));
    const el = P.elements('earth', s.r, s.vel);
    let dir;
    if (phase === 'ascent') { const p = alt < 1000 ? 0 : Math.min(80, 90 * Math.pow((alt - 1000) / 45000, 0.5)) * Math.PI / 180; dir = P.add(P.mul(up, Math.cos(p)), P.mul(east, Math.sin(p))); if (alt > 5000 && el.ap > 80000) { phase = 'coast'; s.throttle = 0; } }
    else if (phase === 'coast') { dir = P.norm(s.vel); if (el.tAp !== null && el.tAp < 25 && alt > 60000) { phase = 'circ'; s.throttle = 1; } }
    else { dir = P.norm(s.vel); if (el.pe > 65000) { s.throttle = 0; break; } }
    s.q = quatFromTo([0, 1, 0], dir); s.w = [0, 0, 0];
    const bottom = s.v.sections[s.v.sections.length - 1];
    if (s.throttle > 0 && bottom.fuel <= 0 && s.v.nextEvent < s.v.events.length) P.stage(s.v);
    P.step(s, 0.02);
  }
  const el = P.elements('earth', s.r, s.vel);
  assert.ok(!s.crashed); assert.ok(el.pe > 60000, `Pe ${el.pe}`); assert.ok(el.ap < 300000, `Ap ${el.ap}`);
  console.log(`  orbit reached: Ap ${(el.ap / 1000).toFixed(1)} km, Pe ${(el.pe / 1000).toFixed(1)} km, t=${s.t.toFixed(0)} s, fuel left ${s.v.sections.at(-1).fuel.toFixed(0)} kg`);
});

test('stage stats: Lunar preset has enough Δv for a round trip (>5 km/s)', () => {
  const st = P.stageStats(P.PRESETS.lunar.stack); const dv = st.reduce((a, x) => a + x.dvV, 0);
  assert.ok(dv > 5000, `dv ${dv}`); assert.ok(st[0].twr > 1.2);
});

// ---------- difficulty & autopilot ----------
import { createAP, apStep } from '../js/autopilot.js';
function runAP(s, prog, maxT = 3e5) {
  const stage = () => { const e = P.stage(s.v); if (e && e.type === 'ignite' && !s.throttle) s.throttle = 1; };
  const ap = createAP(prog, s), t0 = s.t;
  while (!ap.done && s.t - t0 < maxT) {
    let dt = 0.02; if (ap.coast && s.throttle === 0) dt = Math.min(5, 2 * Math.PI * Math.sqrt(P.len(s.r) ** 3 / P.BODIES[s.body].mu) / 500);
    P.step(s, dt, {}); apStep(ap, s, stage);
  }
  return ap;
}

test('easy mode changes only documented gameplay parameters (gravity identical)', () => {
  const a = P.newFlight(P.PRESETS.orbiter.stack, { easy: true }), b = P.newFlight(P.PRESETS.orbiter.stack);
  assert.equal(a.easy, true); assert.equal(b.easy, false); assert.equal(a.v.ispMul, P.EASY.ispMul); assert.equal(b.v.ispMul, 1);
  assert.equal(P.mass(a.v), P.mass(b.v));
  // same thrust, less propellant used per second in easy mode
  P.stage(a.v); P.stage(b.v); const fa = a.v.sections.at(-1).fuel, fb = b.v.sections.at(-1).fuel;
  const Fa = P.propulsion(a.v, 1, 0, 1, 1), Fb = P.propulsion(b.v, 1, 0, 1, 1);
  assert.ok(Math.abs(Fa - Fb) < 1e-6); assert.ok(Math.abs((fa - a.v.sections.at(-1).fuel) * P.EASY.ispMul - (fb - b.v.sections.at(-1).fuel)) < 1e-6);
});

test('autopilot reaches a stable orbit using only throttle, SAS and staging (normal physics)', () => {
  const s = P.newFlight(P.PRESETS.orbiter.stack); const ap = runAP(s, 'orbit');
  const el = P.elements('earth', s.r, s.vel);
  assert.equal(ap.fail, null); assert.ok(!s.crashed); assert.ok(el.pe > 60000, `Pe ${el.pe}`);
});

test('easy-mode autopilot: Earth → Moon landing → back to Earth', () => {
  const s = P.newFlight(P.PRESETS.lunar.stack, { easy: true });
  for (const prog of ['orbit', 'moon', 'land']) { const ap = runAP(s, prog); assert.equal(ap.fail, null, `${prog}: ${ap.fail}`); }
  assert.ok(s.landed && s.body === 'moon');
  const ap = runAP(s, 'home', 6e5); assert.equal(ap.fail, null, ap.fail);
  assert.ok(s.landed && s.body === 'earth' && !s.crashed);
});
