// Space Horizon — flight physics (pure JS, no rendering). SI units: m, s, kg, N.
// Frame: inertial, right-handed, Earth at origin. Moon orbits in the XY plane.
// Gravity model: patched conics (only the body whose SOI contains the craft attracts it).

export const G0 = 9.80665;
export const BODIES = {
  earth: { id: 'earth', name: 'โลก', R: 630000, mu: 9.81 * 630000 ** 2, atm: { rho0: 1.225, H: 5600, top: 60000 } },
  moon: { id: 'moon', name: 'ดวงจันทร์', R: 90000, mu: 1.62 * 90000 ** 2, atm: null, a: 11e6, theta0: 1.9 },
};
BODIES.moon.n = Math.sqrt(BODIES.earth.mu / BODIES.moon.a ** 3);
BODIES.moon.soi = BODIES.moon.a * Math.pow(BODIES.moon.mu / BODIES.earth.mu, 0.4);
BODIES.moon.period = 2 * Math.PI / BODIES.moon.n;

// ---------- vector helpers (arrays) ----------
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// quaternion [x,y,z,w]
export function qmul(a, b) {
  return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
}
export function qrot(q, v) { const p = qmul(qmul(q, [v[0], v[1], v[2], 0]), [-q[0], -q[1], -q[2], q[3]]); return [p[0], p[1], p[2]]; }
export const qinv = q => [-q[0], -q[1], -q[2], q[3]];
export function qnorm(q) { const l = Math.hypot(...q) || 1; return q.map(x => x / l); }

export function moonState(t) {
  const m = BODIES.moon, th = m.theta0 + m.n * t;
  return { pos: [m.a * Math.cos(th), m.a * Math.sin(th), 0], vel: [-m.a * m.n * Math.sin(th), m.a * m.n * Math.cos(th), 0] };
}
export function density(body, alt) {
  const a = BODIES[body].atm; if (!a || alt > a.top) return 0;
  return a.rho0 * Math.exp(-Math.max(0, alt) / a.H);
}
export const gravAcc = (mu, r) => { const d = len(r); return mul(r, -mu / (d * d * d)); };

// ---------- parts ----------
// h: height (m), dry: kg, fuel: kg liquid/solid, thrust: N (vacuum), isp: s
export const PARTS = {
  capsule: { name: 'แคปซูลบังคับการ', en: 'Command Capsule', cat: 'ห้องนักบิน', h: 2.0, dry: 1200, control: true, torque: 18000, mono: 40, ec: 150, shield: true },
  probe: { name: 'โพรบไร้คนขับ', en: 'Probe Core', cat: 'ห้องนักบิน', h: 1.0, dry: 150, control: true, torque: 6000, ec: 200 },
  nose: { name: 'หัวจรวด', en: 'Nose Cone', cat: 'โครงสร้าง', h: 2.5, dry: 100, aero: -0.08 },
  fairing: { name: 'แฟริ่ง', en: 'Fairing', cat: 'โครงสร้าง', h: 3.5, dry: 300, aero: -0.08 },
  dock: { name: 'พอร์ตเชื่อมต่อยาน', en: 'Docking Port', cat: 'โครงสร้าง', h: 0.5, dry: 100 },
  sep: { name: 'ตัวแยกท่อน', en: 'Stage Separator', cat: 'โครงสร้าง', h: 0.4, dry: 100, sep: true },
  tankS: { name: 'ถังเชื้อเพลิง S', en: 'Fuel Tank S', cat: 'เชื้อเพลิง', h: 1.25, dry: 250, fuel: 2000 },
  tankM: { name: 'ถังเชื้อเพลิง M', en: 'Fuel Tank M', cat: 'เชื้อเพลิง', h: 2.5, dry: 500, fuel: 4000 },
  tankL: { name: 'ถังเชื้อเพลิง L', en: 'Fuel Tank L', cat: 'เชื้อเพลิง', h: 5, dry: 1000, fuel: 8000 },
  tankX: { name: 'ถังเย็นจัด XL', en: 'Cryogenic Tank', cat: 'เชื้อเพลิง', h: 8, dry: 1600, fuel: 14000 },
  engS: { name: 'เครื่องยนต์ขนาดเล็ก', en: 'Small Engine', cat: 'เครื่องยนต์', h: 1.3, dry: 300, thrust: 60000, ispSL: 280, ispV: 320, engine: true },
  engM: { name: 'เครื่องยนต์หลัก', en: 'Main Engine', cat: 'เครื่องยนต์', h: 1.9, dry: 1200, thrust: 320000, ispSL: 270, ispV: 310, engine: true },
  engV: { name: 'เครื่องยนต์สุญญากาศ', en: 'Vacuum Engine', cat: 'เครื่องยนต์', h: 2.4, dry: 500, thrust: 70000, ispSL: 90, ispV: 345, engine: true },
  ion: { name: 'เครื่องยนต์ไอออน', en: 'Ion Thruster', cat: 'เครื่องยนต์', h: 0.9, dry: 250, thrust: 2000, ispSL: 100, ispV: 4200, engine: true, ecUse: 8 },
  chute: { name: 'ร่มชูชีพ', en: 'Parachute', cat: 'อุปกรณ์', h: 0.5, dry: 100, chute: true },
  legs: { name: 'ขาลงจอด', en: 'Landing Legs', cat: 'อุปกรณ์', h: 0.6, dry: 200, legs: true },
  solar: { name: 'แผงโซลาร์เซลล์', en: 'Solar Panels', cat: 'พลังงาน', h: 0.5, dry: 80, solar: 3 },
  battery: { name: 'แบตเตอรี่', en: 'Battery', cat: 'พลังงาน', h: 0.4, dry: 50, ec: 400 },
  rcs: { name: 'ชุด RCS', en: 'RCS Quads', cat: 'ควบคุม', h: 0.45, dry: 60, mono: 80, rcs: true },
};
export const BOOSTER = { name: 'บูสเตอร์เชื้อเพลิงแข็ง', en: 'Solid Booster', h: 9, dry: 1500, fuel: 7500, thrust: 300000, ispSL: 220, ispV: 240 };
export const RADIUS = 1.25; // stack radius (m)

export const PRESETS = {
  hopper: { name: 'Hopper · จรวดทดสอบ', stack: ['chute', 'capsule', 'tankS', 'engS'].map(t => ({ t })) },
  orbiter: { name: 'Orbiter · ขึ้นวงโคจร', stack: ['chute', 'capsule', 'battery', 'solar', 'tankM', 'engS', 'sep', 'tankL', 'engM'].map(t => ({ t })) },
  lunar: { name: 'Lunar · ไปดวงจันทร์และกลับ', stack: [{ t: 'chute' }, { t: 'capsule' }, { t: 'rcs' }, { t: 'solar' }, { t: 'battery' }, { t: 'legs' }, { t: 'tankM' }, { t: 'engV' }, { t: 'sep' }, { t: 'tankL' }, { t: 'engM' }, { t: 'sep' }, { t: 'tankX', boosters: true }, { t: 'engM' }] },
};

// Layout: y of each part's top (stack top at 0, going down negative), boosters beside tanks.
export function layout(stack) {
  let y = 0; const items = [];
  stack.forEach((p, i) => { const P = PARTS[p.t]; items.push({ i, t: p.t, top: y, bottom: y - P.h, h: P.h, boosters: !!p.boosters }); y -= P.h; });
  return { items, height: -y };
}

// Split into sections (top→bottom). A separator belongs to the section below it.
export function buildSections(stack) {
  const secs = [[]];
  stack.forEach((p, i) => { if (PARTS[p.t].sep && secs[secs.length - 1].length) secs.push([]); secs[secs.length - 1].push(i); });
  return secs;
}

export function validate(stack) {
  const errs = [];
  if (!stack.length) return ['ยังไม่มีชิ้นส่วน'];
  if (!stack.some(p => PARTS[p.t].control)) errs.push('ต้องมีแคปซูลหรือโพรบอย่างน้อย 1 ชิ้นเพื่อควบคุมยาน');
  const secs = buildSections(stack);
  const bottom = secs[secs.length - 1];
  if (!bottom.some(i => PARTS[stack[i].t].engine) && !bottom.some(i => stack[i].boosters)) errs.push('ท่อนล่างสุดต้องมีเครื่องยนต์');
  secs.forEach((s, k) => {
    const eng = s.some(i => PARTS[stack[i].t].engine && !PARTS[stack[i].t].ecUse), fuel = s.some(i => PARTS[stack[i].t].fuel);
    if (eng && !fuel) errs.push(`ท่อนที่ ${secs.length - k} มีเครื่องยนต์แต่ไม่มีถังเชื้อเพลิง`);
  });
  if (PARTS[stack[stack.length - 1].t].sep) errs.push('ตัวแยกท่อนอยู่ล่างสุดไม่ได้');
  return errs;
}

// Create runtime vessel from a design.
export function createVessel(stack) {
  const lay = layout(stack);
  const sections = buildSections(stack).map(ids => {
    const s = { ids, fuel: 0, fuelMax: 0, mono: 0, monoMax: 0, boosters: null };
    ids.forEach(i => {
      const P = PARTS[stack[i].t]; s.fuel += P.fuel || 0; s.mono += P.mono || 0;
      if (stack[i].boosters) s.boosters = { count: 2, fuel: 2 * BOOSTER.fuel, fuelMax: 2 * BOOSTER.fuel, lit: false, attachedTo: i };
    });
    s.fuelMax = s.fuel; s.monoMax = s.mono; return s;
  });
  const v = { stack: stack.map(p => ({ ...p })), lay, sections, ignited: false, ec: 0, ecMax: 0 };
  // staging events
  const ev = []; let b = sections.length - 1;
  ev.push({ type: 'ignite', sec: b });
  for (; b >= 0; b--) {
    if (sections[b].boosters) ev.push({ type: 'drop', sec: b });
    if (b > 0) ev.push({ type: 'decouple', sec: b });
  }
  v.events = ev; v.nextEvent = 0;
  recalc(v); v.ec = v.ecMax;
  return v;
}

export function aliveIds(v) { return v.sections.flatMap(s => s.ids); }
export function recalc(v) {
  const ids = aliveIds(v); let dry = 0, torque = 0, ecMax = 0, solar = 0, rcs = 0, legs = false, chute = false, control = false, aero = 0;
  ids.forEach(i => { const P = PARTS[v.stack[i].t]; dry += P.dry; torque += P.torque || 0; ecMax += P.ec || 0; solar += P.solar || 0; rcs += P.rcs ? 1 : 0; legs ||= !!P.legs; chute ||= !!P.chute; control ||= !!P.control; aero += P.aero || 0; });
  v.sections.forEach(s => { if (s.boosters) dry += s.boosters.count * BOOSTER.dry; });
  Object.assign(v, { dry, torqueMax: torque, ecMax, solar, rcsCount: rcs, hasLegs: legs, hasChute: chute, hasControl: control, cd: Math.max(0.15, 0.35 + aero) });
  v.ec = Math.min(v.ec, ecMax);
  // geometry: CoM and bottom distance along axis
  let m = 0, my = 0, lowest = 0, top = Infinity, topY = -Infinity;
  ids.forEach(i => { const it = v.lay.items[i], P = PARTS[it.t]; const mm = P.dry; m += mm; my += mm * (it.top + it.bottom) / 2; lowest = Math.min(lowest, it.bottom); topY = Math.max(topY, it.top); });
  v.sections.forEach(s => {
    const fuelIds = s.ids.filter(i => PARTS[v.stack[i].t].fuel);
    const per = fuelIds.length ? s.fuel / fuelIds.length : 0;
    fuelIds.forEach(i => { const it = v.lay.items[i]; m += per; my += per * (it.top + it.bottom) / 2; });
    if (s.boosters) { const it = v.lay.items[s.boosters.attachedTo]; const bm = s.boosters.count * BOOSTER.dry + s.boosters.fuel; const by = it.bottom + BOOSTER.h / 2; m += bm; my += bm * by; lowest = Math.min(lowest, it.bottom - 0.6); }
  });
  v.comY = my / m; v.bottomDist = v.comY - lowest; v.topY = topY; v.lowest = lowest; v.lengthAlive = topY - lowest;
}
export function mass(v) { let m = v.dry; v.sections.forEach(s => { m += s.fuel + s.mono; if (s.boosters) m += s.boosters.fuel; }); return m; }

// Active (bottom) section engines.
function activeEngines(v) {
  if (!v.ignited) return [];
  const s = v.sections[v.sections.length - 1];
  return s.ids.filter(i => PARTS[v.stack[i].t].engine).map(i => PARTS[v.stack[i].t]);
}
export function stage(v) {
  const e = v.events[v.nextEvent]; if (!e) return null;
  v.nextEvent++;
  if (e.type === 'ignite') { v.ignited = true; const s = v.sections[e.sec]; if (s.boosters) s.boosters.lit = true; }
  if (e.type === 'drop') { v.sections[e.sec].boosters = null; }
  if (e.type === 'decouple') { v.sections.splice(e.sec); const s = v.sections[v.sections.length - 1]; if (s && s.boosters) s.boosters.lit = true; }
  recalc(v); return e;
}

// Thrust & fuel use for one step. Returns thrust magnitude (N).
export function propulsion(v, throttle, rho, rho0, dt) {
  const p = rho0 ? Math.min(1, rho / rho0) : 0; let F = 0, mdot = 0, ecNeed = 0;
  const s = v.sections[v.sections.length - 1]; if (!s) return 0;
  if (throttle > 0) {
    for (const E of activeEngines(v)) {
      const isp = E.ispV + (E.ispSL - E.ispV) * p; const f = E.thrust * throttle * isp / E.ispV;
      if (E.ecUse) { if (v.ec <= 0) continue; ecNeed += E.ecUse * throttle * dt; }
      else if (s.fuel <= 0) continue;
      F += f; if (!E.ecUse) mdot += f / (isp * (v.ispMul || 1) * G0);
    }
    const need = mdot * dt; if (need > s.fuel && need > 0) { F *= s.fuel / need; s.fuel = 0; } else s.fuel -= need;
    v.ec = Math.max(0, v.ec - ecNeed);
  }
  const b = s.boosters;
  if (b && b.lit && b.fuel > 0) {
    const isp = BOOSTER.ispV + (BOOSTER.ispSL - BOOSTER.ispV) * p; const f = b.count * BOOSTER.thrust * isp / BOOSTER.ispV;
    const need = f / (isp * (v.ispMul || 1) * G0) * dt; if (need > b.fuel) { F += f * b.fuel / need; b.fuel = 0; } else { F += f; b.fuel -= need; }
  }
  return F;
}
export function maxThrust(v, rho = 0, rho0 = 1) {
  const p = rho0 ? Math.min(1, rho / rho0) : 0; let F = 0;
  const s = v.sections[v.sections.length - 1]; if (!s) return 0;
  s.ids.forEach(i => { const E = PARTS[v.stack[i].t]; if (E.engine) F += E.thrust * (E.ispV + (E.ispSL - E.ispV) * p) / E.ispV; });
  if (s.boosters && s.boosters.fuel > 0) F += s.boosters.count * BOOSTER.thrust * (BOOSTER.ispV + (BOOSTER.ispSL - BOOSTER.ispV) * p) / BOOSTER.ispV;
  return F;
}

// Δv per stage for the hangar (vacuum & sea level), simulating the staging order.
export function stageStats(stack) {
  if (validate(stack).length) return [];
  const v = createVessel(stack), out = [];
  stage(v); // ignite
  let guard = 0;
  while (v.sections.length && guard++ < 20) {
    const s = v.sections[v.sections.length - 1];
    const eng = s.ids.map(i => PARTS[v.stack[i].t]).filter(E => E.engine && !E.ecUse);
    const m0 = mass(v);
    let dvV = 0, dvS = 0, burn = 0;
    if (s.boosters && s.boosters.lit) {
      // boosters + liquid engines burn together until boosters empty
      const bF = s.boosters.count * BOOSTER.thrust, bMd = bF / (BOOSTER.ispV * G0);
      const lF = eng.reduce((a, E) => a + E.thrust, 0), lMd = eng.reduce((a, E) => a + E.thrust / (E.ispV * G0), 0);
      const tb = s.boosters.fuel / bMd; const lUse = Math.min(s.fuel, lMd * tb);
      const ispAvgV = (bF + lF) / ((bMd + lMd) * G0), ispAvgS = ispAvgV * 0.9;
      const m1 = m0 - s.boosters.fuel - lUse;
      dvV += ispAvgV * G0 * Math.log(m0 / m1); dvS += ispAvgS * G0 * Math.log(m0 / m1); burn += tb;
      s.fuel -= lUse; s.boosters.fuel = 0;
      out.push({ label: `ท่อน ${v.sections.length} + บูสเตอร์`, dvV, dvS, twr: (bF * 0.92 + lF * 0.88) / (m0 * 9.81), mass: m0, burn: tb });
      s.boosters = null; recalc(v); dvV = dvS = 0;
    }
    const m0b = mass(v);
    if (eng.length && s.fuel > 0) {
      const F = eng.reduce((a, E) => a + E.thrust, 0), md = eng.reduce((a, E) => a + E.thrust / (E.ispV * G0), 0);
      const ispV = F / (md * G0), ispS = eng.reduce((a, E) => a + E.thrust * E.ispSL / E.ispV, 0) / eng.reduce((a, E) => a + E.thrust * E.ispSL / E.ispV / E.ispSL, 0);
      const m1 = m0b - s.fuel;
      out.push({ label: `ท่อน ${v.sections.length}`, dvV: ispV * G0 * Math.log(m0b / m1), dvS: ispS * G0 * Math.log(m0b / m1), twr: F / (m0b * 9.81), mass: m0b, burn: s.fuel / md });
    }
    v.sections.pop(); if (v.sections.length) recalc(v);
  }
  return out;
}

// ---------- state & stepping ----------
// opts.easy: assisted difficulty (documented gameplay parameters): engines 1.5× more fuel-efficient,
// gentler landing limits, parachute cannot tear, stronger attitude control. Gravity/orbits unchanged.
export const EASY = { ispMul: 1.5, landSafe: 12, landSafeLegs: 20, tilt: 30, tiltLegs: 45, torqueMul: 2.5 };
export function newFlight(stack, opts = {}) {
  const v = createVessel(stack); v.ispMul = opts.easy ? EASY.ispMul : 1;
  const R = BODIES.earth.R;
  return {
    v, body: 'earth', t: 0, r: [0, R + v.bottomDist + 0.01, 0], vel: [0, 0, 0], q: [0, 0, 0, 1], w: [0, 0, 0],
    throttle: 0, sas: true, sasMode: 'stab', rcs: false, chute: 'stowed', chuteOpen: 0, legs: false, landed: true, crashed: false,
    maxAlt: 0, events: [], heat: 0, q_dyn: 0, thrust: 0, easy: !!opts.easy, sasDir: null,
  };
}
export const nose = s => qrot(s.q, [0, 1, 0]);
export function bodyPos(body, t) { return body === 'earth' ? [0, 0, 0] : moonState(t).pos; }
export function bodyVel(body, t) { return body === 'earth' ? [0, 0, 0] : moonState(t).vel; }
export function altitude(s) { return len(s.r) - BODIES[s.body].R; }

function log(s, msg) { s.events.push({ t: s.t, msg }); }

// SOI transitions (patched conics). Mutates r, vel, body.
export function checkSOI(s) {
  const M = BODIES.moon;
  if (s.body === 'earth') {
    const ms = moonState(s.t), rel = sub(s.r, ms.pos);
    if (len(rel) < M.soi) { s.r = rel; s.vel = sub(s.vel, ms.vel); s.body = 'moon'; log(s, 'เข้าสู่เขตแรงโน้มถ่วงดวงจันทร์'); return true; }
  } else if (len(s.r) > M.soi) {
    const ms = moonState(s.t); s.r = add(s.r, ms.pos); s.vel = add(s.vel, ms.vel); s.body = 'earth'; log(s, 'ออกจากเขตแรงโน้มถ่วงดวงจันทร์'); return true;
  }
  return false;
}

// One fixed physics step. input: {pitch,yaw,roll,tx,ty,tz in [-1,1]}
export function step(s, dt, input = {}) {
  if (s.crashed) return;
  const v = s.v, B = BODIES[s.body], up = norm(s.r);
  const alt = len(s.r) - B.R, rho = density(s.body, alt), rho0 = B.atm ? B.atm.rho0 : 1;
  // solar & electricity
  v.ec = Math.min(v.ecMax, v.ec + v.solar * dt);
  // thrust
  const F = propulsion(v, s.throttle, rho, rho0, dt); s.thrust = F;
  const m = mass(v); recalc(v);
  const fwd = nose(s);
  let aOther = mul(fwd, F / m);
  // RCS translation
  const monoTotal = () => v.sections.reduce((a, x) => a + x.mono, 0);
  if (s.rcs && v.rcsCount && (input.tx || input.ty || input.tz) && monoTotal() > 0) {
    const f = 2500 * v.rcsCount; const loc = [input.tx || 0, input.ty || 0, input.tz || 0];
    aOther = add(aOther, mul(qrot(s.q, loc), f / m)); useMono(v, f * len(loc) / (240 * G0) * dt);
  }
  // landed: hold until thrust beats gravity
  const g = B.mu / (len(s.r) ** 2);
  if (s.landed) {
    s.vel = [0, 0, 0]; s.w = mul(s.w, 0.8);
    if (F / m > g * 1.02 || (s.rcs && input.ty > 0 && monoTotal() > 0 && 2500 * v.rcsCount / m > g)) { s.landed = false; log(s, 'ยกตัวขึ้นจากพื้น'); }
    else { attitude(s, dt, input, rho, m, F); s.t += dt; return; }
  }
  // velocity Verlet for gravity + constant other accel
  const a0 = add(gravAcc(B.mu, s.r), aOther);
  s.r = add(add(s.r, mul(s.vel, dt)), mul(a0, 0.5 * dt * dt));
  const a1 = add(gravAcc(B.mu, s.r), aOther);
  s.vel = add(s.vel, mul(add(a0, a1), 0.5 * dt));
  // drag (implicit, never reverses velocity)
  const speed = len(s.vel); s.q_dyn = 0.5 * rho * speed * speed;
  if (rho > 0 && speed > 0) {
    let CdA = v.cd * Math.PI * RADIUS * RADIUS;
    if (s.chute === 'open') {
      if (!s.easy && s.q_dyn > 30000 && s.chuteOpen > 0.1) { s.chute = 'torn'; log(s, 'ร่มชูชีพขาด! ความเร็วสูงเกินไป'); }
      else { s.chuteOpen = Math.min(1, s.chuteOpen + dt / 2.5); const full = alt < 2500 ? 1400 : 30; CdA += 1.4 * full * s.chuteOpen; }
    }
    const k = 0.5 * rho * CdA / m; s.vel = mul(s.vel, 1 / (1 + k * speed * dt));
  }
  s.heat = rho * speed ** 3 / 2e7;
  attitude(s, dt, input, rho, m, F);
  // open parachute in air: canopy drag hangs the craft nose-up against the airflow (simplified as a turning assist)
  if (s.chute === 'open' && rho > 0 && speed > 2) {
    const retro = mul(norm(s.vel), -1), n = nose(s), ax = cross(n, retro), sn = len(ax);
    if (sn > 1e-4) { const ang = Math.min(Math.asin(Math.min(1, sn)), 0.9 * dt * s.chuteOpen); const k = qrot(qinv(s.q), norm(ax)); s.q = qnorm(qmul(s.q, [k[0] * Math.sin(ang / 2), k[1] * Math.sin(ang / 2), k[2] * Math.sin(ang / 2), Math.cos(ang / 2)])); s.w = mul(s.w, 0.9); }
  }
  s.t += dt;
  checkSOI(s);
  // ground contact
  const B2 = BODIES[s.body], fwd2 = nose(s), legExtra = s.legs ? 0.8 : 0;
  const bottom = add(s.r, mul(fwd2, -(v.bottomDist + legExtra)));
  if (len(bottom) <= B2.R || len(s.r) <= B2.R) {
    const up2 = norm(s.r), vs = len(s.vel), tilt = Math.acos(Math.min(1, dot(fwd2, up2))) * 180 / Math.PI;
    const safe = s.easy ? (s.legs ? EASY.landSafeLegs : EASY.landSafe) : (s.legs ? 12 : 6);
    if (vs <= safe && tilt < (s.easy ? (s.legs ? EASY.tiltLegs : EASY.tilt) : (s.legs ? 35 : 20))) {
      s.landed = true; s.vel = [0, 0, 0]; s.w = [0, 0, 0];
      s.r = mul(up2, B2.R + v.bottomDist + legExtra + 0.01);
      log(s, `ลงจอดบน${B2.name}สำเร็จ (${vs.toFixed(1)} ม./วินาที)`); s.landedOn = s.body;
    } else { s.crashed = true; s.vel = [0, 0, 0]; log(s, `ชนพื้น${B2.name}ที่ ${vs.toFixed(0)} ม./วินาที เอียง ${tilt.toFixed(0)}°`); }
  }
  s.maxAlt = Math.max(s.maxAlt, altitude(s));
}
function useMono(v, kg) { for (const x of v.sections) { const u = Math.min(x.mono, kg); x.mono -= u; kg -= u; if (kg <= 0) break; } }

// Attitude: torque from reaction wheels (need EC), engine gimbal, RCS; SAS is an assist (PD controller).
export function sasTarget(s) {
  const up = norm(s.r), vel = s.vel, h = norm(cross(s.r, vel));
  switch (s.sasMode) {
    case 'pro': return len(vel) > 0.5 ? norm(vel) : null;
    case 'retro': return len(vel) > 0.5 ? mul(norm(vel), -1) : null;
    case 'radout': return up; case 'radin': return mul(up, -1);
    case 'dir': return s.sasDir ? norm(s.sasDir) : null;
    case 'normal': return len(vel) > 0.5 ? h : null; case 'anti': return len(vel) > 0.5 ? mul(h, -1) : null;
    default: return null;
  }
}
export function attitude(s, dt, input, rho, m, F) {
  const v = s.v; const L = Math.max(4, v.lengthAlive);
  const Ip = m * (3 * RADIUS * RADIUS + L * L) / 12, Ir = m * RADIUS * RADIUS / 2; const I = [Ip, Ir, Ip];
  const hasEC = v.ec > 0 && v.hasControl;
  const monoOk = s.rcs && v.rcsCount && v.sections.some(x => x.mono > 0);
  let Tmax = (hasEC ? v.torqueMax : 0) + F * Math.sin(4 * Math.PI / 180) * L * 0.45 + (monoOk ? 2500 * v.rcsCount * RADIUS * 2 : 0);
  if (s.easy) Tmax *= EASY.torqueMul;
  const cmd = [input.pitch || 0, input.roll || 0, input.yaw || 0];
  let torque = cmd.map(c => c * Tmax);
  const manual = cmd.some(c => c);
  if (s.sas && !manual && hasEC) {
    const tgt = sasTarget(s); let wDes = [0, 0, 0];
    if (tgt) { const errW = cross(nose(s), tgt); const errL = qrot(qinv(s.q), errW); wDes = mul(errL, 1.2); }
    torque = [0, 1, 2].map(k => Math.max(-Tmax, Math.min(Tmax, (wDes[k] - s.w[k]) * I[k] * 3)));
  }
  const used = torque.reduce((a, x) => a + Math.abs(x), 0) / (Tmax || 1);
  if (hasEC) v.ec = Math.max(0, v.ec - used * 0.6 * dt);
  if (monoOk && used > 0.02) useMono(v, used * 0.004 * dt * v.rcsCount);
  for (let k = 0; k < 3; k++) s.w[k] += torque[k] / I[k] * dt;
  if (rho > 0) { const d = Math.min(0.9, rho * len(s.vel) * 0.02 * dt); s.w = mul(s.w, 1 - d); } // aero damping (approximation)
  const wq = [s.w[0], s.w[1], s.w[2], 0]; const dq = qmul(s.q, wq);
  s.q = qnorm(s.q.map((x, i) => x + 0.5 * dq[i] * dt));
}

// ---------- orbits ----------
export function elements(body, r, vel) {
  const mu = BODIES[body].mu, R = BODIES[body].R, rl = len(r), vl = len(vel);
  const eps = vl * vl / 2 - mu / rl, h = cross(r, vel), hl = len(h);
  const evec = sub(mul(cross(vel, h), 1 / mu), mul(r, 1 / rl)); const e = len(evec);
  const a = -mu / (2 * eps); const p = hl * hl / mu;
  const pe = p / (1 + e) - R; const ap = e < 1 ? a * (1 + e) - R : Infinity;
  const period = e < 1 ? 2 * Math.PI * Math.sqrt(a ** 3 / mu) : Infinity;
  // time to apoapsis/periapsis
  let tAp = null, tPe = null;
  if (e < 1 && e > 1e-6) {
    let nu = Math.acos(Math.max(-1, Math.min(1, dot(evec, r) / (e * rl)))); if (dot(r, vel) < 0) nu = 2 * Math.PI - nu;
    const E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu / 2), Math.sqrt(1 + e) * Math.cos(nu / 2));
    let M = E - e * Math.sin(E); if (M < 0) M += 2 * Math.PI; const n = 2 * Math.PI / period;
    tPe = ((2 * Math.PI - M) % (2 * Math.PI)) / n; tAp = ((Math.PI - M + 2 * Math.PI) % (2 * Math.PI)) / n;
  }
  return { a, e, ap, pe, period, tAp, tPe, eps, evec, h };
}
export const circularSpeed = (body, alt) => Math.sqrt(BODIES[body].mu / (BODIES[body].R + alt));

// Trajectory prediction with the same gravity model (coasting, patched conics).
export function predict(s, maxSteps = 2500) {
  const st = { body: s.body, r: [...s.r], vel: [...s.vel], t: s.t, events: [] };
  const segs = [{ body: st.body, pts: [[...st.r]] }]; let swept = 0, prevDir = norm(st.r), encounter = null, impact = null;
  if (s.landed) return { segs, encounter, impact };
  for (let i = 0; i < maxSteps; i++) {
    const B = BODIES[st.body], rl = len(st.r);
    const dt = Math.max(0.5, Math.min(600, 0.004 * 2 * Math.PI * Math.sqrt(rl ** 3 / B.mu)));
    const a0 = gravAcc(B.mu, st.r); st.r = add(add(st.r, mul(st.vel, dt)), mul(a0, 0.5 * dt * dt));
    const a1 = gravAcc(B.mu, st.r); st.vel = add(st.vel, mul(add(a0, a1), 0.5 * dt)); st.t += dt;
    if (len(st.r) < B.R) { impact = { body: st.body, t: st.t }; segs[segs.length - 1].pts.push([...st.r]); break; }
    const was = st.body; if (checkSOI(st)) {
      if (st.body === 'moon') encounter = { t: st.t };
      segs.push({ body: st.body, pts: [] }); swept = 0; prevDir = norm(st.r);
    }
    segs[segs.length - 1].pts.push([...st.r]);
    const d = norm(st.r); swept += Math.acos(Math.max(-1, Math.min(1, dot(d, prevDir)))); prevDir = d;
    if (swept > 2 * Math.PI + 0.05 && segs.length === 1) break;
    if (st.body === 'earth' && len(st.r) > BODIES.moon.a * 1.6) break;
  }
  return { segs, encounter, impact };
}
