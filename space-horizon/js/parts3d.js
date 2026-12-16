// Space Horizon — 3D models of parts (original designs, procedural textures).
import * as THREE from 'three';
import { PARTS, BOOSTER, RADIUS, layout } from './physics.js';

const TAU = Math.PI * 2, V = (r, y) => new THREE.Vector2(r, y);
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function ctex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
function grime(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }
function paintTex(bands = []) {
  return ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#e9ebee'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,95,105,.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); }
    for (let j = 1; j < 5; j++) { g.beginPath(); g.moveTo(0, j * h / 5); g.lineTo(w, j * h / 5); g.stroke(); }
    g.fillStyle = '#16181c'; bands.forEach(([a, b]) => g.fillRect(0, a * h, w, (b - a) * h)); grime(g, w, h, 2500, .05);
  });
}
const foamTex = ctex(512, 512, (g, w, h) => { g.fillStyle = '#c8651f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `hsla(${22 + rnd() * 10},${60 + rnd() * 20}%,${30 + rnd() * 25}%,.35)`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 3, 0, TAU); g.fill(); } g.fillStyle = 'rgba(80,30,5,.25)'; for (let j = 1; j < 8; j++) g.fillRect(0, j * h / 8, w, 3); });
const foilTex = ctex(256, 256, (g, w, h) => { g.fillStyle = '#e8b54a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `hsla(${38 + rnd() * 12},${70 + rnd() * 25}%,${40 + rnd() * 35}%,.4)`; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x + (rnd() - .5) * 50, y + (rnd() - .5) * 50); g.fill(); } });
const nozzleTex = ctex(512, 256, (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(1, '#b0743e'); grd.addColorStop(.7, '#8a5a3a'); grd.addColorStop(.45, '#5a5878'); grd.addColorStop(.2, '#4a4f5c'); grd.addColorStop(0, '#3a3c42'); g.fillStyle = grd; g.fillRect(0, 0, w, h); for (let i = 0; i < 128; i++) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(i * 4, 0, 1, h); } });
const hazardTex = ctex(512, 32, (g, w, h) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let x = -32; x < w + 32; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, h); g.fill(); } });
const solarTex = ctex(512, 512, (g, w, h) => { g.fillStyle = '#c9ccd2'; g.fillRect(0, 0, w, h); const n = 8, gp = 5, s = (w - gp * (n + 1)) / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = gp + i * (s + gp), y = gp + j * (s + gp); const grd = g.createLinearGradient(x, y, x + s, y + s); grd.addColorStop(0, '#22408a'); grd.addColorStop(1, '#0b1a45'); g.fillStyle = grd; g.fillRect(x, y, s, s); } });
const canopyTex = ctex(512, 64, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f4f2ec' : '#ee6a1c'; g.fillRect(i * w / 16, 0, w / 16 + 1, h); } });

export const MAT = {
  metal: new THREE.MeshStandardMaterial({ color: 0xc4c9d0, metalness: 1, roughness: .28 }),
  brushed: new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 1, roughness: .45 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: .85, roughness: .45 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xc77b45, metalness: 1, roughness: .32 }),
  foil: new THREE.MeshStandardMaterial({ map: foilTex, metalness: 1, roughness: .25 }),
  foam: new THREE.MeshStandardMaterial({ map: foamTex, roughness: .9 }),
  nozzle: new THREE.MeshStandardMaterial({ map: nozzleTex, metalness: .85, roughness: .35, side: THREE.DoubleSide }),
  niobium: new THREE.MeshStandardMaterial({ color: 0x34363e, metalness: .9, roughness: .3, side: THREE.DoubleSide }),
  heat: new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: .95 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x0d1822, roughness: .04, clearcoat: 1 }),
  hazard: new THREE.MeshStandardMaterial({ map: hazardTex, roughness: .5 }),
  solar: new THREE.MeshStandardMaterial({ map: solarTex, metalness: .5, roughness: .25 }),
  canopy: new THREE.MeshStandardMaterial({ map: canopyTex, roughness: .8, side: THREE.DoubleSide }),
  white: new THREE.MeshStandardMaterial({ color: 0xeceef1, roughness: .4 }),
  red: new THREE.MeshStandardMaterial({ color: 0xb8241c, roughness: .4 }),
  green: new THREE.MeshBasicMaterial({ color: 0x3dff8a }),
  rope: new THREE.MeshBasicMaterial({ color: 0xdedad0 }),
};
const paints = {}; const paint = key => paints[key] ||= new THREE.MeshStandardMaterial({ map: paintTex(key === 'b1' ? [[.45, .55]] : key === 'b2' ? [[.2, .28], [.7, .78]] : []), roughness: .42 });

function mesh(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }
const lathe = (pts, mat, seg = 48) => mesh(new THREE.LatheGeometry(pts, seg), mat);
function cyl(rt, rb, h, mat, y, seg = 48) { const m = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.y = y; return m; }
function rod(a, b, r, mat) { const d = new THREE.Vector3().subVectors(b, a); const m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; }
const bellPts = (rt, re, len, y0 = 0, n = 20) => Array.from({ length: n + 1 }, (_, i) => V(rt + (re - rt) * Math.pow(i / n, .55), y0 - i / n * len));
const ogive = (r, h, y0 = 0, n = 24, tip = .02) => [...Array.from({ length: n + 1 }, (_, i) => V(Math.max(tip, r * Math.pow(1 - Math.pow(i / n, 1.6), .62)), y0 + i / n * h)), V(0, y0 + h)];

function engineModel(h, exit, len, mat, scale = 1) {
  // Fits in [0,-h]: mount at top (y=0), nozzle exit at y=-h
  const g = new THREE.Group(), R = RADIUS;
  g.add(cyl(R * .9, R * .9, .08, MAT.dark, -.04));
  const top = -.08, ch = h - len - .08; // chamber region
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.add(rod(new THREE.Vector3(Math.cos(a) * R * .8, top, Math.sin(a) * R * .8), new THREE.Vector3(Math.cos(a + .5) * .3, top - ch * .7, Math.sin(a + .5) * .3), .03, MAT.metal)); }
  g.add(lathe([V(0, top - ch * .35), V(.35 * scale, top - ch * .35), V(.38 * scale, top - ch * .5), V(.36 * scale, top - ch * .85), V(.2 * scale, top - ch), V(0, top - ch)], MAT.metal));
  g.add(lathe(bellPts(.2 * scale, exit, len, -h + len), mat));
  const p = cyl(.12 * scale, .12 * scale, .4 * scale, MAT.brushed, top - ch * .6); p.rotation.z = Math.PI / 2; p.position.x = .55 * scale; g.add(p);
  return g;
}

// Builds one part; origin at the part's top, extends down to -h.
export function partModel(t) {
  const P = PARTS[t], h = P.h, R = RADIUS, g = new THREE.Group();
  switch (t) {
    case 'capsule': {
      g.add(lathe([V(0, -h), V(R * 1.02, -h), V(R * 1.04, -h + .1), V(R * .95, -h + .35), V(R * .42, -.15), V(R * .36, 0), V(0, 0)], paint('plain')));
      g.add(lathe([V(0, -h - .12), V(R * .7, -h - .08), V(R * 1.03, -h + .02), V(0, -h + .02)], MAT.heat));
      [[.5, -.9], [-.4, -.9]].forEach(([a, y]) => { const r = R * .95 - (y + h - .35) / (h - .5) * R * .53 + .02; const w = new THREE.Group(); w.rotation.y = a; w.position.y = y; const gl = mesh(new THREE.BoxGeometry(.3, .24, .05), MAT.glass); gl.position.z = r; gl.rotation.x = -.5; w.add(gl); g.add(w); });
      break;
    }
    case 'probe': g.add(cyl(R * .8, R * .8, h * .8, MAT.foil, -h * .45, 8)); g.add(cyl(R * .9, R * .9, .08, MAT.dark, -.04, 8)); g.add(cyl(R, R, .1, MAT.metal, -h + .05)); g.add(rod(new THREE.Vector3(.4, 0, .3), new THREE.Vector3(.5, .6, .3), .02, MAT.metal)); break;
    case 'nose': g.add(lathe(ogive(R, h, -h), paint('b1'))); break;
    case 'fairing': g.add(lathe([V(R, -h), V(R, -h * .45), ...ogive(R, h * .45, -h * .45).slice(1)], paint('plain'))); g.add(cyl(R * 1.01, R * 1.01, .1, MAT.metal, -h + .05)); break;
    case 'dock': g.add(cyl(R * .7, R * .7, h * .6, MAT.foil, -h * .7, 24)); g.add(cyl(R * .45, R * .5, h * .4, MAT.metal, -h * .2, 24)); break;
    case 'sep': g.add(cyl(R, R, h * .45, MAT.brushed, -h * .23)); g.add(cyl(R * 1.005, R * 1.005, h * .14, MAT.hazard, -h * .5)); g.add(cyl(R, R, h * .4, MAT.brushed, -h * .8)); break;
    case 'tankS': case 'tankM': case 'tankL': g.add(cyl(R, R, h, paint(t === 'tankS' ? 'b1' : 'b2'), -h / 2)); g.add(cyl(R * 1.01, R * 1.01, .06, MAT.metal, -.03)); g.add(cyl(R * 1.01, R * 1.01, .06, MAT.metal, -h + .03)); break;
    case 'tankX': g.add(cyl(R, R, h, MAT.foam, -h / 2)); g.add(cyl(R * 1.02, R * 1.02, .08, MAT.metal, -.04)); g.add(cyl(R * 1.02, R * 1.02, .08, MAT.metal, -h + .04)); { const l = cyl(.1, .1, h * .96, MAT.foam, -h / 2, 8); l.position.set(R * .98, -h / 2, .3); g.add(l); } break;
    case 'engS': g.add(engineModel(h, .55, .8, MAT.nozzle, .8)); break;
    case 'engM': g.add(engineModel(h, 1.0, 1.15, MAT.nozzle, 1.2)); break;
    case 'engV': g.add(engineModel(h, 1.2, 1.8, MAT.niobium, .8)); break;
    case 'ion': g.add(cyl(R * .75, R * .75, h * .7, MAT.foil, -h * .35, 6)); g.add(cyl(R * .6, R * .6, .05, new THREE.MeshBasicMaterial({ color: 0x4fc8ff }), -h + .05, 32)); break;
    case 'chute': g.add(cyl(R * .35, R * .45, h, paint('plain'), -h / 2, 24)); g.add(cyl(R * .3, R * .3, .05, MAT.red, -.02, 24)); break;
    case 'legs': g.add(cyl(R, R, h, MAT.dark, -h / 2)); break; // legs added separately (deployable)
    case 'solar': g.add(cyl(R, R, h, MAT.foil, -h / 2, 16)); break;
    case 'battery': g.add(cyl(R, R, h, MAT.dark, -h / 2)); g.add(cyl(R * 1.005, R * 1.005, .08, MAT.green, -h / 2)); break;
    case 'rcs': g.add(cyl(R, R, h, paint('plain'), -h / 2)); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; const q = mesh(new THREE.BoxGeometry(.22, .22, .2), MAT.foil); q.position.set(Math.sin(a) * (R + .1), -h / 2, Math.cos(a) * (R + .1)); q.rotation.y = a; g.add(q); } break;
  }
  return g;
}
export function boosterModel() {
  const g = new THREE.Group(), r = .6, h = BOOSTER.h;
  g.add(cyl(r, r, h - 1.4, paint('b2'), -(h - 1.4) / 2 - 1));
  g.add(lathe(ogive(r, 1, -1), MAT.white));
  g.add(lathe(bellPts(.22, .45, .5, -h + .5), MAT.nozzle));
  g.add(lathe([V(r, -h + .4), V(r * 1.15, -h + .55), V(r, -h + 1)], MAT.white));
  return g;
}
// Deployable extras: legs & solar wings & chute canopy
function legsRig(h, reach) {
  const g = new THREE.Group(); g.userData.legs = []; const L = reach / Math.cos(.35) + 0.8;
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; const pivot = new THREE.Group(); pivot.rotation.y = a; pivot.position.y = -h * .3; const leg = new THREE.Group(); leg.position.z = RADIUS; pivot.add(leg);
    leg.add(rod(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -L, 0), .07, MAT.dark)); const pad = cyl(.3, .35, .06, MAT.brushed, -L, 16); leg.add(pad); g.add(pivot); g.userData.legs.push(leg); }
  return g;
}
function solarRig(h) {
  const g = new THREE.Group(); g.userData.wings = [];
  [-1, 1].forEach(s => { const w = new THREE.Group(); w.position.set(s * RADIUS, -h / 2, 0); for (let k = 0; k < 3; k++) { const p = mesh(new THREE.BoxGeometry(1.4, .03, 1.1), [MAT.dark, MAT.dark, MAT.solar, MAT.solar, MAT.dark, MAT.dark]); p.position.x = s * (.8 + k * 1.45); w.add(p); } w.userData.s = s; g.add(w); g.userData.wings.push(w); });
  return g;
}
export function canopyModel() {
  const g = new THREE.Group(); const can = mesh(new THREE.SphereGeometry(1, 32, 12, 0, TAU, .1, Math.PI * .42), MAT.canopy); can.scale.set(1, .6, 1); can.position.y = 1; g.add(can);
  const rim = Math.sin(Math.PI * .52), rimY = 1 + Math.cos(Math.PI * .52) * .6;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.add(rod(new THREE.Vector3(Math.cos(a) * rim, rimY, Math.sin(a) * rim), new THREE.Vector3(0, -1.6, 0), .006, MAT.rope)); }
  return g;
}

// Build full vessel. Returns {group, parts: Map(index -> object), boosters: Map(index->group), rigs}
export function vesselModel(stack) {
  const lay = layout(stack); const group = new THREE.Group(); const parts = new Map(), boosters = new Map(); const rigs = { legs: [], wings: [], chute: null, chuteIdx: -1 };
  lay.items.forEach(it => {
    const m = partModel(it.t); m.position.y = it.top; group.add(m); parts.set(it.i, m);
    if (it.t === 'legs') { let j = it.i; while (j + 1 < lay.items.length && !PARTS[lay.items[j + 1].t].sep) j++; const r = legsRig(it.h, it.top - it.h * .3 - lay.items[j].bottom); m.add(r); rigs.legs.push(...r.userData.legs); }
    if (it.t === 'solar') { const r = solarRig(it.h); m.add(r); rigs.wings.push(...r.userData.wings); }
    if (it.t === 'chute' && !rigs.chute) { const c = canopyModel(); c.visible = false; m.add(c); rigs.chute = c; rigs.chuteIdx = it.i; }
    if (it.boosters) { const b = new THREE.Group(); [-1, 1].forEach(s => { const bm = boosterModel(); bm.position.set(s * (RADIUS + .62), it.bottom + BOOSTER.h, 0); b.add(bm); [.25, .75].forEach(f => b.add(rod(new THREE.Vector3(s * RADIUS * .9, it.bottom + it.h * f, 0), new THREE.Vector3(s * (RADIUS + .3), it.bottom + it.h * f, 0), .06, MAT.brushed))); }); group.add(b); boosters.set(it.i, b); }
  });
  setLegs(rigs, false); setWings(rigs, 0);
  return { group, parts, boosters, rigs, lay };
}
export function setLegs(rigs, out) { rigs.legs.forEach(l => { l.rotation.x = out ? -.35 : -.04; l.scale.y = out ? 1 : .55; }); }
export function setWings(rigs, k) { rigs.wings.forEach(w => { w.scale.set(.05 + .95 * k, 1, 1); }); }
