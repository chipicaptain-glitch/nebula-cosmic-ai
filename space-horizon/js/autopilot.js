// Space Horizon — autopilot programs (easy mode) and step-by-step guidance (both modes).
// The autopilot never moves the craft directly: it only sets throttle, SAS target direction and
// staging, exactly as a player could, so the same physics decides the outcome.
import * as P from './physics.js';

export const PROGRAMS = [
  ['orbit', 'ขึ้นสู่วงโคจร'],
  ['circ', 'ปรับวงโคจรให้กลม'],
  ['moon', 'ไปดวงจันทร์'],
  ['land', 'ลงจอดอัตโนมัติ'],
  ['home', 'กลับโลก'],
];

const Z = [0, 0, 1];
function eastOf(up) { let e = P.cross(up, Z); if (P.len(e) < 0.2) e = P.cross(up, [1, 0, 0]); return P.norm(e); }
function prograde(s) { return P.len(s.vel) > 0.5 ? P.norm(s.vel) : P.norm(s.r); }
function retro(s) { return P.mul(prograde(s), -1); }
export function aligned(s, dir, deg = 10) { return P.dot(P.nose(s), P.norm(dir)) > Math.cos(deg * Math.PI / 180); }
function accMax(s) { const B = P.BODIES[s.body], alt = P.altitude(s); return P.maxThrust(s.v, P.density(s.body, alt), B.atm ? B.atm.rho0 : 1) / P.mass(s.v); }
function gHere(s) { return P.BODIES[s.body].mu / P.len(s.r) ** 2; }
function height(s) { return P.altitude(s) - s.v.bottomDist - (s.legs ? 0.8 : 0); }
function hasFuelLeft(v) { return v.sections.some(x => x.fuel > 0 || (x.boosters && x.boosters.fuel > 0)); }
const ORBIT = { earth: { ap: 80000, pe: 65000, t0: 1000, t1: 45000, k: 0.5, max: 80 }, moon: { ap: 18000, pe: 12000, t0: 150, t1: 5000, k: 0.5, max: 88 } };

export function ascentPitch(body, alt) {
  const o = ORBIT[body]; if (alt < o.t0) return 0;
  return Math.min(o.max, 90 * Math.pow((alt - o.t0) / (o.t1 - o.t0), o.k)) * Math.PI / 180;
}
function ascentDir(s) { const up = P.norm(s.r), pp = ascentPitch(s.body, P.altitude(s)); return P.add(P.mul(up, Math.cos(pp)), P.mul(eastOf(up), Math.sin(pp))); }
// Velocity change that would make the orbit circular right here (horizontal, along the direction of travel).
function circVec(s) {
  const B = P.BODIES[s.body], up = P.norm(s.r); let hz = P.sub(s.vel, P.mul(up, P.dot(s.vel, up)));
  hz = P.len(hz) > 5 ? P.norm(hz) : eastOf(up);
  return P.sub(P.mul(hz, Math.sqrt(B.mu / P.len(s.r))), s.vel);
}
function circDv(s, E) { const B = P.BODIES[s.body], r = E.ap + B.R; return Math.sqrt(B.mu / r) - Math.sqrt(B.mu * (2 / r - 1 / E.a)); }

// Impulsive test: would a prograde burn of dv now meet the Moon?
function hohmannDv(s) { const B = P.BODIES.earth, r1 = P.len(s.r), r2 = P.BODIES.moon.a; return Math.sqrt(B.mu / r1) * (Math.sqrt(2 * r2 / (r1 + r2)) - 1); }
export function moonWindow(s) {
  const st = { body: s.body, r: [...s.r], vel: P.add(s.vel, P.mul(prograde(s), hohmannDv(s) * 1.01)), t: s.t, landed: false };
  return !!P.predict(st, 4000).encounter;
}
// Impulsive test from Moon orbit: would a prograde burn now drop us back to Earth?
function returnDv(s) {
  const E = P.BODIES.earth, M = P.BODIES.moon, rp = E.R + 30000, ra = M.a, a = (rp + ra) / 2;
  const vinf = Math.sqrt(E.mu / ra) - Math.sqrt(E.mu * (2 / ra - 1 / a));
  return Math.sqrt(vinf * vinf + 2 * M.mu / P.len(s.r)) - P.len(s.vel);
}
export function returnWindow(s) {
  const st = { body: s.body, r: [...s.r], vel: P.add(s.vel, P.mul(prograde(s), returnDv(s))), t: s.t, landed: false };
  const pe = predictedEarthPe(st); return pe != null && pe < 40000;
}
// Earth periapsis of the predicted path (null if the path never returns to Earth's frame)
export function predictedEarthPe(s) {
  const pr = P.predict(s, 4000); const k = pr.segs.findIndex(g => g.body === 'earth'); if (k < 0) return null;
  if (pr.impact && pr.impact.body === 'earth' && k === pr.segs.length - 1) return -1; // hits Earth on the first pass
  const seg = pr.segs[k]; if (seg.pts.length < 3) return null;
  let m = Infinity; for (const p of seg.pts) m = Math.min(m, P.len(p)); return m - P.BODIES.earth.R;
}

// ---------------------------------------------------------------------------
export function createAP(prog, s) {
  const ap = { prog, phase: '', msg: '', coast: false, done: false, fail: null, lastStage: -9, nextCheck: 0, t0: s.t };
  const B = P.BODIES[s.body];
  if (s.crashed) return fail(ap, 'ยานถูกทำลายแล้ว');
  if (prog === 'orbit') { if (!s.landed && P.altitude(s) > 3000 && P.elements(s.body, s.r, s.vel).pe > (B.atm ? B.atm.top : 5000)) return fail(ap, 'อยู่ในวงโคจรแล้ว'); ap.phase = 'ascent'; }
  if (prog === 'circ') { const E = P.elements(s.body, s.r, s.vel); if (s.landed || E.e >= 1) return fail(ap, 'ใช้ได้เมื่ออยู่ในวงโคจรหรือกำลังบินขึ้นสู่ Ap'); ap.phase = 'coast'; }
  if (prog === 'moon') { const E = P.elements(s.body, s.r, s.vel); if (s.body !== 'earth' || s.landed || E.e >= 1 || E.pe < P.BODIES.earth.atm.top) return fail(ap, 'ต้องอยู่ในวงโคจรรอบโลกก่อน (ใช้ "ขึ้นสู่วงโคจร")'); ap.phase = 'wait'; }
  if (prog === 'land') { if (s.landed) return fail(ap, 'ยานอยู่บนพื้นแล้ว'); ap.phase = 'deorbit'; }
  if (prog === 'home') { if (s.body !== 'moon') return fail(ap, 'ใช้ได้เมื่ออยู่ที่ดวงจันทร์'); ap.phase = s.landed || P.elements(s.body, s.r, s.vel).pe < 5000 ? 'ascent' : 'escape'; }
  return ap;
}
function fail(ap, msg) { ap.fail = msg; ap.done = true; ap.msg = msg; return ap; }
function finish(ap, s, msg) { ap.done = true; ap.msg = msg; s.throttle = 0; s.sasMode = 'stab'; }

function autoStage(ap, s, stage) {
  const v = s.v, next = v.events[v.nextEvent]; if (!next || s.t - ap.lastStage < 1) return;
  const sec = v.sections[v.sections.length - 1];
  const boostersDry = sec && sec.boosters && sec.boosters.lit && sec.boosters.fuel <= 0 && next.type === 'drop';
  const dry = s.throttle > 0 && s.thrust <= 0 && !s.landed && next.type !== 'ignite';
  if (boostersDry || dry) { ap.lastStage = s.t; stage(); }
}
// Burn only once the nose points where it should.
function burn(s, dir, thr) { s.sas = true; s.sasMode = 'dir'; s.sasDir = dir; s.throttle = aligned(s, dir, 8) ? thr : 0; }
function point(s, dir) { s.sas = true; s.sasMode = 'dir'; s.sasDir = dir; s.throttle = 0; }

// One call per physics step (dt in seconds of simulated time).
export function apStep(ap, s, stage) {
  if (ap.done || s.crashed) { if (s.crashed && !ap.done) fail(ap, 'ยานถูกทำลาย'); return; }
  const B = P.BODIES[s.body], E = P.elements(s.body, s.r, s.vel), alt = P.altitude(s), up = P.norm(s.r);
  ap.coast = false;
  switch (ap.phase) {
    // ----- launch to orbit (Earth or Moon) -----
    case 'ascent': {
      const o = ORBIT[s.body];
      if (!s.v.ignited) { s.sas = true; s.sasMode = 'dir'; s.sasDir = up; stage(); ap.lastStage = s.t; }
      s.sas = true; s.sasMode = 'dir'; s.sasDir = ascentDir(s); s.throttle = 1;
      ap.msg = `บินขึ้น · เอียง ${(ascentPitch(s.body, alt) * 180 / Math.PI).toFixed(0)}° ไปทางตะวันออก · Ap ${(Math.max(0, E.ap) / 1000).toFixed(1)} กม.`;
      if (alt > o.t0 * 3 && E.ap >= o.ap) { s.throttle = 0; ap.phase = 'coast'; }
      if (!hasFuelLeft(s.v) && s.thrust <= 0) fail(ap, 'เชื้อเพลิงหมดก่อนเข้าวงโคจร');
      break;
    }
    case 'coast': {
      const o = ORBIT[s.body]; const top = B.atm ? B.atm.top : 0;
      if (E.e >= 1) return fail(ap, 'วิถีโคจรไม่ปิด (หลุดวงโคจร)');
      point(s, prograde(s));
      if (B.atm && alt < top && E.ap < o.ap - 2000 && ap.prog === 'orbit') s.throttle = aligned(s, prograde(s)) ? 0.3 : 0; // make up drag losses
      const dv = circDv(s, E), a = accMax(s) || 1, bt = dv / a;
      ap.coast = alt > top + 1000 && E.tAp > bt / 2 + 30;
      ap.msg = `ไถลขึ้นไปที่ Ap · อีก ${Math.round(E.tAp)} วินาที · ต้องใช้ Δv ${dv.toFixed(0)} ม./ว`;
      if (E.tAp != null && E.tAp <= bt / 2 + 2 && alt > top) ap.phase = 'circ';
      break;
    }
    case 'circ': {
      const o = ORBIT[s.body], cv = circVec(s), dv = P.len(cv), a = accMax(s) || 1;
      burn(s, P.norm(cv), Math.max(0.05, Math.min(1, dv / a)));
      ap.msg = `จุดเครื่องที่ Ap · Pe ${(E.pe / 1000).toFixed(1)} กม.`;
      const goal = ap.prog === 'circ' ? (E.e < 0.008 || dv < 1.5) : (E.pe >= o.pe || dv < 1.5);
      if (goal) {
        if (ap.prog === 'home') { s.throttle = 0; ap.phase = 'escape'; break; }
        finish(ap, s, `เข้าสู่วงโคจรแล้ว! Ap ${(E.ap / 1000).toFixed(0)} กม. · Pe ${(E.pe / 1000).toFixed(0)} กม.`); s.sasMode = 'pro';
      }
      if (!hasFuelLeft(s.v) && s.thrust <= 0) fail(ap, 'เชื้อเพลิงหมด');
      break;
    }
    // ----- trans-lunar injection -----
    case 'wait': {
      point(s, prograde(s)); ap.coast = true; ap.msg = 'รอจังหวะจุดเครื่องไปดวงจันทร์ (เร่งเวลาอัตโนมัติ)';
      if (s.t >= ap.nextCheck) { ap.nextCheck = s.t + 4; if (moonWindow(s)) { ap.phase = 'tli'; ap.coast = false; } }
      if (s.t - ap.t0 > 3 * E.period) fail(ap, 'หาจังหวะไม่เจอ ลองปรับวงโคจรให้กลมก่อน');
      break;
    }
    case 'tli': {
      burn(s, prograde(s), 1); ap.msg = `จุดเครื่องไปดวงจันทร์ · Ap ${(E.ap / 1000).toFixed(0)} กม.`;
      if (E.ap > P.BODIES.moon.a * 0.8 && s.t >= ap.nextCheck) { ap.nextCheck = s.t + 0.5;
        if (P.predict(s, 4000).encounter) { s.throttle = 0; ap.phase = 'cruise'; } }
      if (E.e >= 1 || E.ap > P.BODIES.moon.a * 1.6) fail(ap, 'พลาดจังหวะ วิถีเลยดวงจันทร์ไป');
      break;
    }
    case 'cruise': {
      point(s, prograde(s)); ap.coast = true; ap.msg = 'กำลังเดินทางไปดวงจันทร์ (เร่งเวลาอัตโนมัติ)';
      if (s.body === 'moon') finish(ap, s, 'ถึงเขตดวงจันทร์แล้ว! กด "ลงจอดอัตโนมัติ" ได้เลย');
      break;
    }
    // ----- landing -----
    case 'deorbit': {
      const target = B.atm ? 25000 : -B.R * 0.4; const hasChute = s.v.hasChute;
      if (E.pe < target || (B.atm && alt < B.atm.top)) { s.throttle = 0; ap.phase = B.atm && hasChute ? 'reentry' : 'fall'; break; }
      if (!hasFuelLeft(s.v)) { ap.phase = B.atm && hasChute ? 'reentry' : 'fall'; break; }
      burn(s, retro(s), 1); ap.msg = `เบรกเพื่อลดระดับ · Pe ${(E.pe / 1000).toFixed(0)} กม.`; break;
    }
    case 'reentry': {
      point(s, retro(s)); const h = height(s), sp = P.len(s.vel);
      ap.coast = alt > B.atm.top + 5000; ap.msg = `กลับเข้าบรรยากาศ · ความสูง ${(h / 1000).toFixed(1)} กม. · ${sp.toFixed(0)} ม./ว`;
      if (alt < B.atm.top + 5000 && s.v.sections.length > 1 && s.t - ap.lastStage > 1) { // drop spent stages, keep the capsule
        const nx = s.v.events[s.v.nextEvent]; if (nx && nx.type !== 'ignite') { ap.lastStage = s.t; stage(); }
      }
      if (s.chute === 'stowed' && h < 7000 && sp < (s.easy ? 400 : 250)) { s.chute = 'open'; s.chuteOpen = 0; ap.chuteAt = [h, sp]; }
      if (h < 1500 && s.v.hasLegs && !s.legs) s.legs = true;
      if (s.landed) finish(ap, s, 'ลงจอดสำเร็จ!');
      break;
    }
    case 'fall': case 'brake': {
      const h = height(s), sp = P.len(s.vel), vs = P.dot(s.vel, up), g = gHere(s), a = accMax(s);
      if (h < 3000 && s.v.hasLegs && !s.legs) s.legs = true;
      if (B.atm && s.v.hasChute && s.chute === 'stowed' && h < 7000 && sp < (s.easy ? 400 : 250)) { s.chute = 'open'; s.chuteOpen = 0; }
      if (s.landed) { finish(ap, s, `ลงจอดบน${B.name}สำเร็จ!`); break; }
      if (a <= g * 1.05) { point(s, retro(s)); ap.msg = 'แรงขับไม่พอจะเบรก!'; if (!hasFuelLeft(s.v)) fail(ap, 'เชื้อเพลิงหมด เตรียมกางร่ม/ขา'); break; }
      const stop = sp * sp / (2 * (a * 0.85 - g * Math.max(0, -vs / Math.max(sp, 1))));
      if (ap.phase === 'fall') {
        point(s, retro(s)); ap.coast = h > stop * 2 + 15000; ap.msg = `ร่วงลงสู่พื้น · เริ่มเบรกที่ความสูง ~${(stop / 1000).toFixed(1)} กม.`;
        if (h < stop * 1.15 + 300) ap.phase = 'brake';
        break;
      }
      let dir = sp > 4 && P.dot(s.vel, up) < 1 ? retro(s) : up, thr;
      if (h > 80) { const need = sp * sp / (2 * Math.max(5, h - 30)) + g * Math.max(0, -vs / Math.max(sp, 1)); thr = need / a; }
      else { const target = -Math.max(1.5, Math.min(12, h * 0.12)); thr = ((target - vs) * 0.8 + g) / a; dir = sp > 3 && Math.abs(vs) < sp * 0.9 ? retro(s) : up; }
      s.sas = true; s.sasMode = 'dir'; s.sasDir = dir; s.throttle = Math.max(0, Math.min(1, thr)) * (aligned(s, dir, 25) ? 1 : 0.2);
      ap.msg = `เบรกลงจอด · ${h.toFixed(0)} ม. · ${vs.toFixed(1)} ม./ว`;
      if (!hasFuelLeft(s.v) && s.thrust <= 0) fail(ap, 'เชื้อเพลิงหมดระหว่างลงจอด');
      break;
    }
    // ----- return from the Moon -----
    case 'escape': {
      const pg = prograde(s);
      if (!ap.burning) {
        point(s, pg); ap.coast = true; ap.msg = 'รอจังหวะจุดเครื่องกลับโลก (เร่งเวลาอัตโนมัติ)';
        if (s.t >= ap.nextCheck) { ap.nextCheck = s.t + 4; if (returnWindow(s)) { ap.burning = true; ap.coast = false; } }
        if (s.t - ap.t0 > 4 * (E.period || 1e9) + 3000) fail(ap, 'หาจังหวะกลับโลกไม่เจอ');
        break;
      }
      burn(s, pg, 1); ap.msg = 'จุดเครื่องกลับโลก';
      if (s.t >= ap.nextCheck) { ap.nextCheck = s.t + 0.25; const pe = predictedEarthPe(s); if (pe != null && pe < 40000) { s.throttle = 0; ap.phase = 'return'; } }
      if (!hasFuelLeft(s.v) && s.thrust <= 0) fail(ap, 'เชื้อเพลิงหมดก่อนได้วิถีกลับโลก');
      break;
    }
    case 'return': {
      point(s, retro(s)); ap.coast = true; ap.msg = 'กำลังเดินทางกลับโลก (เร่งเวลาอัตโนมัติ)';
      if (s.body === 'earth' && alt < B.atm.top + 20000) { ap.phase = s.v.hasChute ? 'reentry' : 'fall'; }
      break;
    }
  }
  autoStage(ap, s, stage);
}

// ---------------------------------------------------------------------------
// Guidance: what should the player do now? Returns { text, dir } (dir: world-frame unit vector or null).
const cache = { t: -1, win: false, enc: false };
export function guide(s) {
  if (s.crashed) return { text: 'ยานถูกทำลาย ลองใหม่ได้จากเมนูหยุดชั่วคราว', dir: null };
  const B = P.BODIES[s.body], E = P.elements(s.body, s.r, s.vel), alt = P.altitude(s), h = height(s), up = P.norm(s.r);
  const vs = P.dot(s.vel, up), sp = P.len(s.vel), deg = r => (r * 180 / Math.PI).toFixed(0);
  const tilt = Math.acos(Math.max(-1, Math.min(1, P.dot(P.nose(s), up))));
  if (s.landed) {
    if (s.body === 'moon') return { text: 'ลงจอดบนดวงจันทร์แล้ว! จะกลับโลก: จุดเครื่องบินขึ้น เอียงไปทางตะวันออกเข้าวงโคจร แล้วจุดเครื่องตอนที่ยานวิ่งสวนทางกับดวงจันทร์', dir: up };
    if (s.maxAltEarth > 5000) return { text: 'ลงจอดบนโลกสำเร็จ!', dir: null };
    if (!s.v.ignited) return { text: 'กด Space (หรือปุ่มสีส้ม) เพื่อจุดเครื่องยนต์', dir: up };
    return { text: 'กด Z (หรือปุ่ม MAX) เร่งเครื่องเต็มที่เพื่อบินขึ้น', dir: up };
  }
  if (s.body === 'earth') {
    const top = B.atm.top, inOrbit = E.e < 1 && E.pe > top;
    const hs = Math.sqrt(Math.max(0, sp * sp - vs * vs)), apNow = E.e < 1 ? E.ap : (hs < 300 ? 0 : Infinity);
    if (!inOrbit && vs > -50 && apNow < 80000 && (s.throttle > 0 || alt < 3000)) {
      if (alt >= top) return { text: `จุดเครื่องต่อไป จน Ap ถึง 80 กม. (ตอนนี้ ${(Math.max(0, apNow) / 1000).toFixed(0)} กม.)`, dir: prograde(s) };
      const want = ascentPitch('earth', alt), dir = ascentDir(s);
      const diff = (tilt - want) * 180 / Math.PI;
      const how = Math.abs(diff) < 5 ? 'ดีมาก รักษามุมนี้ไว้' : diff < 0 ? 'เอียงเพิ่มอีกนิด' : 'เอียงมากไป ตั้งหัวขึ้นอีกหน่อย';
      return { text: alt < 1000 ? 'บินตรงขึ้นไปก่อนจนถึง 1 กม.' : `เอียงไปทางตะวันออก ${deg(want)}° (ตอนนี้ ${deg(tilt)}°) · ${how} · หรือเลือก SAS "ตามเป้า" ◆`, dir };
    }
    if (!inOrbit && vs > 0 && apNow < 60000) return { text: `Ap ยังต่ำเกินไป (${(Math.max(0, apNow) / 1000).toFixed(0)} กม.) · กด Z จุดเครื่องต่อ ต้องได้ 80 กม.`, dir: ascentDir(s), alert: s.throttle === 0 };
    if (!inOrbit && E.e < 1 && E.ap >= 60000 && E.pe < top && (vs > 0 || alt > top)) {
      const dv = circDv(s, E), bt = dv / (accMax(s) || 1);
      if (s.throttle > 0 && E.ap >= 80000 && vs > 0 && (alt < top || E.tAp > bt / 2 + 40)) return { text: 'Ap ถึง 80 กม. แล้ว · กด X ดับเครื่อง แล้วไถลขึ้นไปที่ Ap', dir: prograde(s), alert: alt > top - 15000 };
      if (s.throttle > 0 && alt >= top) return { text: `ดีมาก จุดเครื่องต่อไป จน Pe สูงกว่า 60 กม. (ตอนนี้ ${(E.pe / 1000).toFixed(0)} กม.)`, dir: prograde(s) };
      if (vs > 0 && E.tAp > bt / 2 + 3) return { text: `หันไปทางโปรเกรด · อีก ${Math.round(E.tAp - bt / 2)} วินาทีค่อยจุดเครื่อง (ต้องใช้ ${dv.toFixed(0)} ม./ว) · เร่งเวลาได้ด้วยปุ่ม ›`, dir: prograde(s) };
      return { text: 'จุดเครื่องเต็มที่ตอนนี้! หันโปรเกรด จน Pe สูงกว่า 60 กม.', dir: prograde(s), alert: s.throttle === 0 };
    }
    if (inOrbit && E.ap < P.BODIES.moon.a * 0.5) {
      if (s.throttle > 0 && E.ap > P.BODIES.moon.a * 0.3) return { text: 'จุดเครื่องต่อไป จน Ap ไปถึงวงโคจรดวงจันทร์', dir: prograde(s) };
      if (s.t - cache.t > 3 || s.t < cache.t) { cache.t = s.t; cache.win = moonWindow(s); }
      if (cache.win) return { text: `ถึงจังหวะไปดวงจันทร์แล้ว! หันโปรเกรดแล้วจุดเครื่องเต็มที่ (~${hohmannDv(s).toFixed(0)} ม./ว)`, dir: prograde(s), alert: true };
      return { text: 'อยู่ในวงโคจรแล้ว! ต่อไปไปดวงจันทร์: หันโปรเกรด เร่งเวลารอ เกมจะบอกเมื่อถึงจังหวะ', dir: prograde(s) };
    }
    if (E.ap >= P.BODIES.moon.a * 0.5 || E.e >= 1) {
      if (s.t - cache.t > 2 || s.t < cache.t) { cache.t = s.t; cache.enc = !!P.predict(s, 4000).encounter; }
      if (cache.enc) return { text: s.throttle > 0 ? 'เจอดวงจันทร์แล้ว! กด X ดับเครื่อง แล้วเร่งเวลาเดินทาง' : 'อยู่บนเส้นทางไปดวงจันทร์ · เร่งเวลาได้เลย', dir: prograde(s) };
      if (s.throttle > 0) return { text: 'จุดเครื่องต่อ จนแผนที่ (M) แสดงจุดพบดวงจันทร์', dir: prograde(s) };
      if (s.wasOnMoon || vs < 0) return { text: 'กำลังกลับโลก · หันรีโทรเกรด เร่งเวลารอจนเข้าใกล้บรรยากาศ', dir: retro(s) };
      return { text: 'ยังไม่เจอดวงจันทร์ · ลองจุดเครื่องโปรเกรด/รีโทรเกรดเล็กน้อย แล้วดูแผนที่ (M)', dir: prograde(s) };
    }
    // descending in/into the atmosphere
    if (s.v.hasChute && s.chute === 'stowed') {
      const vc = s.easy ? 400 : 250;
      if (h < 7000 && sp < vc) return { text: 'กด P กางร่มชูชีพตอนนี้!', dir: retro(s), alert: true };
      return { text: `หันรีโทรเกรด · ทิ้งท่อนที่ไม่ใช้ (Space) · กางร่ม (P) เมื่อต่ำกว่า 7 กม. และช้ากว่า ${vc} ม./ว (ตอนนี้ ${sp.toFixed(0)})`, dir: retro(s) };
    }
    if (s.chute === 'open') return { text: s.v.hasLegs && !s.legs ? 'ร่มกางแล้ว · กด G กางขาลงจอด' : 'ร่มกางแล้ว · รอแตะพื้น', dir: up };
  }
  // Moon (or Earth without a parachute): powered landing
  if (s.body === 'moon' && E.e < 1 && E.pe > 5000) {
    return { text: 'โคจรรอบดวงจันทร์แล้ว · จะลงจอด: หันรีโทรเกรด จุดเครื่องจน Pe ต่ำกว่าพื้น (ติดลบ)', dir: retro(s) };
  }
  if (s.body === 'moon' && E.pe > 0 && h > 20000) return { text: 'เข้าเขตดวงจันทร์แล้ว · หันรีโทรเกรด จุดเครื่องลดความเร็วจน Pe ติดลบ (พุ่งลงสู่พื้น)', dir: retro(s) };
  const g = gHere(s), a = accMax(s);
  if (a > g) {
    const stop = sp * sp / (2 * (a * 0.85 - g * Math.max(0, -vs / Math.max(sp, 1))));
    if (h > stop * 1.4 + 500) return { text: `หันรีโทรเกรด รอ · เริ่มเบรกเต็มที่ที่ความสูง ~${(stop / 1000).toFixed(1)} กม. (ตอนนี้ ${(h / 1000).toFixed(1)} กม.)`, dir: retro(s) };
    if (h > 150) return { text: `เบรกเต็มที่ตอนนี้! หันรีโทรเกรด${s.v.hasLegs && !s.legs ? ' · กด G กางขา' : ''}`, dir: retro(s), alert: true };
    const lim = s.easy ? (s.legs ? 20 : 12) : (s.legs ? 12 : 6);
    return { text: `ค่อย ๆ ลง: ให้ความเร็วแนวดิ่งไม่เกิน ${lim} ม./ว ตอนแตะพื้น (ตอนนี้ ${(-vs).toFixed(1)})${s.v.hasLegs && !s.legs ? ' · กด G กางขา' : ''}`, dir: sp > 3 ? retro(s) : up };
  }
  return { text: 'เชื้อเพลิงไม่พอเบรก · กางร่มหรือขาลงจอดถ้ามี', dir: retro(s) };
}
