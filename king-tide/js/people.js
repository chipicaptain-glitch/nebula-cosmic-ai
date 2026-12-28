// People: one skinned mesh with 13 bones, posed in code and drawn in a single instanced call.
import * as T from '../lib/three.module.min.js';
import { U, patch } from './gfx.js';
import { Sculpt } from './models.js';
import { PI, TAU, clamp, lerp, sat, smooth, hex } from './util.js';

// Bones: 0 hips 1 chest 2 head, 3/4 left arm, 5/6 right arm, 7/8/9 left leg, 10/11/12 right leg. Left is +x.
const PIV = [[0, .95, 0], [0, 1.03, 0], [0, 1.46, -.005], [.185, 1.385, 0], [.205, 1.11, 0], [-.185, 1.385, 0], [-.205, 1.11, 0], [.088, .92, 0], [.09, .5, 0], [.09, .085, -.01], [-.088, .92, 0], [-.09, .5, 0], [-.09, .085, -.01]];
const PAR = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11], NB = 13, W = NB * 3 + 9;
// Colour slots
export const C = { SKIN: 0, HAIR: 1, TOP: 2, BOT: 3, SHOE: 4, ARM: 5, SHIN: 6, ACC: 7, FIX: 8 };
// Optional parts, switched on per person by a bit mask
export const PART = { short: 1, bob: 2, bun: 3, tail: 4, cap: 5, helmet: 6, coat: 7, bag: 8, shades: 9, straw: 10, police: 11, brolly: 12, pistol: 13, smg: 14, phone: 15, apron: 16, curly: 17, hood: 18, beard: 19, box: 20 };
export const mask = (...n) => n.reduce((m, k) => m | (1 << PART[k]), 0);

class Body extends Sculpt {
  constructor() { super(); this.part = 0; this.w = null; }
  /** Every point carries [x, y, z, boneA, boneB, weight of B]. */
  tri(a, b, c, s, col) { super.tri(a, b, c, s, col); const t = this.t[this.t.length - 1]; t.part = this.part; }
  /** Stack of elliptical rings: [y, rx, rz, cx, cz, boneA, boneB, w]. sl(i) gives the slot between ring i and i+1. */
  loft(R, n, sl, o = {}) {
    const g = R.map(([y, rx, rz, cx = 0, cz = 0, a = 0, b = a, w = 0]) => Array.from({ length: n + 1 }, (_, k) => { const q = k / n * TAU, c = Math.cos(q), s = Math.sin(q), e = o.pow || 1, X = Math.sign(s) * Math.abs(s) ** e, Z = Math.sign(c) * Math.abs(c) ** e; return [cx + X * rx, y, cz + Z * rz, a, b, w]; }));
    for (let i = 0; i < g.length - 1; i++) { const q = sl(i), s = Array.isArray(q) ? q : [q, [1, 1, 1]]; for (let k = 0; k < n; k++) { const up = R[i][0] > R[i + 1][0]; up ? this.quad(g[i][k], g[i + 1][k], g[i + 1][k + 1], g[i][k + 1], ...s) : this.quad(g[i][k + 1], g[i + 1][k + 1], g[i + 1][k], g[i][k], ...s); } }
    for (const [i, end] of [[0, 0], [g.length - 1, 1]]) if (!o['open' + end]) { const r = R[i], m = [r[3] || 0, r[0], r[4] || 0, r[5] || 0, r[6] ?? r[5] ?? 0, r[7] || 0], up = (R[0][0] > R[g.length - 1][0]) === !end, q = sl(Math.min(i, g.length - 2)), s = Array.isArray(q) ? q : [q, [1, 1, 1]]; for (let k = 0; k < n; k++) up ? this.tri(m, g[i][k], g[i][k + 1], ...s) : this.tri(m, g[i][k + 1], g[i][k], ...s); }
  }
  /** Box or ball tied to one bone. */
  on(bone, fn) { const n = this.t.length; fn(); for (let k = n; k < this.t.length; k++) this.t[k].p = this.t[k].p.map(p => [p[0], p[1], p[2], bone, bone, 0]); }
}
function sculpt() {
  const m = new Body(), F = c => [C.FIX, hex(c)];
  // trunk
  m.loft([[1.505, .054, .058, 0, .0, 2], [1.455, .06, .062, 0, -.004, 1, 2, .4], [1.425, .098, .078, 0, -.004, 1], [1.385, .172, .1, 0, -.002, 1], [1.3, .186, .122, 0, .004, 1], [1.19, .168, .116, 0, .004, 1], [1.08, .15, .104, 0, 0, 1, 0, .35], [1.0, .152, .106, 0, 0, 0, 1, .25], [.965, .16, .112, 0, 0, 0], [.89, .162, .115, 0, -.004, 0], [.84, .13, .1, 0, 0, 0]], 14, i => (i < 1 ? C.SKIN : i < 2 ? C.TOP : i < 8 ? C.TOP : C.BOT), { pow: .86 });
  m.loft([[1.0, .156, .11, 0, 0, 0], [.965, .164, .116, 0, 0, 0]], 14, () => F(0x2a2320), { pow: .86, open0: 1, open1: 1 });
  for (const e of [1, -1]) {
    const u = e > 0 ? 3 : 5, f = u + 1, t = e > 0 ? 7 : 10, s = t + 1, ft = t + 2;
    // arm
    m.loft([[1.418, .02, .035, e * .14, -.002, 1, u, .3], [1.404, .052, .055, e * .16, -.002, 1, u, .55], [1.372, .062, .064, e * .181, 0, u, 1, .3], [1.32, .06, .062, e * .195, 0, u, 1, .08], [1.24, .053, .055, e * .203, 0, u], [1.145, .044, .046, e * .205, 0, u, f, .2], [1.11, .042, .045, e * .205, .002, u, f, .5], [1.07, .043, .044, e * .205, .002, f, u, .2], [.98, .038, .039, e * .205, .003, f], [.885, .03, .031, e * .205, .004, f]], 10, i => (i < 6 ? C.TOP : C.ARM));
    m.on(f, () => { m.loft([[.892, .026, .029, e * .205, .004], [.85, .024, .042, e * .204, .006], [.79, .021, .04, e * .202, .01], [.745, .014, .028, e * .198, .016]], 8, () => C.SKIN); m.box(e * .19, .835, .045, .011, .03, .011, C.SKIN, [1, 1, 1], { rx: -.35 }); });
    // leg
    m.loft([[.93, .07, .085, e * .082, 0, 0, t, .35], [.86, .088, .1, e * .086, 0, t, 0, .2], [.72, .078, .088, e * .089, .002, t], [.57, .063, .07, e * .09, .003, t], [.525, .058, .064, e * .09, .006, t, s, .25], [.49, .056, .062, e * .09, .008, t, s, .55], [.445, .055, .059, e * .09, .002, s, t, .2], [.33, .055, .062, e * .09, -.01, s], [.2, .045, .05, e * .09, -.006, s], [.1, .04, .046, e * .09, -.002, s]], 10, i => (i < 5 ? C.BOT : C.SHIN));
    m.on(ft, () => { const x = e * .092, P = [[-.082, .036, .0, .1], [-.05, .046, 0, .125], [.02, .049, 0, .118], [.09, .053, 0, .083], [.15, .047, .004, .064], [.185, .028, .012, .044]].map(([z, w, a, b]) => [[x - w, a, z], [x - w * .98, lerp(a, b, .6), z], [x - w * .5, b, z], [x + w * .5, b, z], [x + w * .98, lerp(a, b, .6), z], [x + w, a, z]]); m.skin(P, () => [C.SHOE, [1, 1, 1]]); for (const [q, r] of [[P[0], 0], [P[5], 1]]) for (let k = 1; k < 5; k++) r ? m.tri(q[0], q[k], q[k + 1], C.SHOE) : m.tri(q[0], q[k + 1], q[k], C.SHOE); m.box(x, .012, .045, .054, .013, .142, C.FIX, hex(0xf2efe6)); });
  }
  // head
  m.on(2, () => {
    m.loft([[1.735, .02, .03, 0, -.012], [1.722, .062, .076, 0, -.01], [1.69, .086, .103, 0, -.004], [1.64, .096, .115, 0, 0], [1.59, .094, .112, 0, .003], [1.545, .083, .1, 0, .008], [1.512, .066, .082, 0, .018], [1.492, .038, .05, 0, .03]], 14, () => C.SKIN);
    m.box(0, 1.592, .121, .013, .022, .013, C.SKIN, [1, 1, 1], { rx: -.25, taper: .55 }); for (const e of [-1, 1]) { m.box(e * .097, 1.598, .004, .008, .025, .015, C.SKIN, [1, 1, 1]); m.ball(e * .037, 1.617, .102, .0115, .0145, .009, C.FIX, hex(0x17110f), 8); m.ball(e * .037 + .004, 1.622, .1085, .003, .0035, .003, C.FIX, hex(0xffffff), 5); m.box(e * .038, 1.647, .1085, .0185, .0035, .005, C.HAIR, [1, 1, 1], { ry: e * .25 }); }
    m.box(0, 1.542, .108, .021, .004, .006, C.FIX, hex(0x8a4a42));
  });
  const shell = (rows, n, sl, a0 = 0, a1 = TAU) => { const g = rows.map(([y, rx, rz, cz = 0]) => Array.from({ length: n + 1 }, (_, k) => { const a = lerp(a0, a1, k / n); return [Math.sin(a) * rx, y, cz + Math.cos(a) * rz]; })); m.skin(g, () => (Array.isArray(sl) ? sl : [sl, [1, 1, 1]])); };
  const part = (k, bone, f) => { m.part = PART[k]; m.on(bone, f); m.part = 0; };
  part('short', 2, () => { shell([[1.752, .006, .01, -.012], [1.742, .07, .085, -.012], [1.705, .1, .12, -.008], [1.672, .106, .124, -.008]], 14, C.HAIR); shell([[1.672, .106, .124, -.008], [1.61, .105, .122, -.008], [1.55, .092, .105, -.012]], 9, C.HAIR, PI * .42, PI * 1.58); });
  part('bob', 2, () => { shell([[1.758, .006, .01, -.012], [1.748, .074, .09, -.012], [1.71, .107, .126, -.008], [1.668, .115, .131, -.004]], 14, C.HAIR); shell([[1.668, .115, .131, -.004], [1.6, .121, .132, -.006], [1.53, .124, .128, -.01], [1.492, .112, .11, -.014]], 11, C.HAIR, PI * .3, PI * 1.7); shell([[1.668, .106, .12, -.004], [1.5, .1, .1, -.01]], 9, [C.FIX, hex(0x0c0a0a)], PI * 1.62, PI * .38); });
  part('bun', 2, () => m.ball(0, 1.735, -.095, .052, .05, .052, C.HAIR, [1, 1, 1], 8)); part('tail', 2, () => { m.ball(0, 1.68, -.135, .035, .035, .035, C.HAIR, [1, 1, 1], 7); m.tube([0, 1.68, -.15], [0, 1.44, -.2], .036, .014, C.HAIR, [1, 1, 1], 7); });
  part('curly', 2, () => { m.ball(0, 1.69, -.022, .142, .115, .145, C.HAIR, [1, 1, 1], 12, -.35); for (let k = 0; k < 9; k++) { const a = .9 + k * .55; m.ball(Math.sin(a) * .115, 1.62, -.02 + Math.cos(a) * .118, .042, .05, .042, C.HAIR, [1, 1, 1], 6); } });
  part('beard', 2, () => shell([[1.572, .097, .114, .004], [1.535, .09, .11, .01], [1.488, .05, .07, .026]], 9, C.HAIR, -PI * .42, PI * .42));
  part('cap', 2, () => { shell([[1.772, .01, .012, -.008], [1.762, .07, .085, -.008], [1.72, .108, .126, -.006], [1.672, .113, .131, -.004], [1.66, .113, .131, -.004]], 14, C.ACC); m.box(0, 1.668, .165, .075, .006, .062, C.ACC, [1, 1, 1], { rx: .16 }); m.ball(0, 1.773, -.008, .012, .008, .012, C.ACC, [1, 1, 1], 6); });
  part('helmet', 2, () => { shell([[1.795, .01, .012, -.01], [1.78, .085, .1, -.01], [1.72, .13, .15, -.008], [1.64, .14, .158, -.008], [1.6, .139, .156, -.008]], 14, C.ACC); shell([[1.6, .139, .156, -.008], [1.53, .125, .14, -.012]], 9, C.ACC, PI * .4, PI * 1.6); shell([[1.69, .139, .16, -.006], [1.57, .132, .158, 0]], 8, [C.FIX, hex(0x0e1416)], -PI * .38, PI * .38); });
  part('shades', 2, () => { for (const e of [-1, 1]) m.box(e * .038, 1.622, .116, .026, .017, .005, C.FIX, hex(0x0b0d0e)); m.box(0, 1.63, .118, .014, .004, .004, C.FIX, hex(0x0b0d0e)); m.boxes(.09, 1.628, .05, .005, .005, .06, C.FIX, hex(0x0b0d0e)); });
  part('straw', 2, () => { shell([[1.84, .004, .004, -.005], [1.77, .1, .1, -.005], [1.7, .22, .22, -.005], [1.675, .265, .265, -.005]], 16, [C.FIX, hex(0xd9b872)]); shell([[1.675, .265, .265, -.005], [1.7, .2, .2, -.005], [1.72, .05, .05, -.005]], 16, [C.FIX, hex(0x9c7f48)]); });
  part('police', 2, () => { shell([[1.79, .01, .012, -.004], [1.785, .125, .135, -.004], [1.752, .135, .145, -.002], [1.725, .11, .127, -.004], [1.675, .109, .126, -.004]], 14, [C.FIX, hex(0x15445a)]); m.box(0, 1.678, .15, .07, .006, .048, C.FIX, hex(0x0e1416), { rx: .3 }); m.box(0, 1.735, .134, .017, .017, .006, C.FIX, hex(0xf2c14e)); });
  m.part = PART.police; m.loft([[1.36, .182, .128, 0, .003, 1], [1.2, .176, .127, 0, .004, 1], [1.06, .16, .117, 0, 0, 1, 0, .35]], 14, i => F(i ? 0xf2c14e : 0xf2c14e), { pow: .86, open0: 1, open1: 1 }); m.loft([[1.235, .182, .13, 0, .004, 1], [1.195, .18, .13, 0, .004, 1]], 14, () => F(0xf2f4ee), { pow: .86, open0: 1, open1: 1 });
  m.part = PART.coat; m.loft([[1.0, .168, .122, 0, 0, 0], [.86, .186, .142, 0, 0, 0], [.66, .2, .165, 0, -.004, 0], [.5, .212, .18, 0, -.008, 0]], 14, () => C.TOP, { open0: 1, open1: 1 }); m.loft([[.5, .208, .176, 0, -.008, 0], [.86, .18, .136, 0, 0, 0]], 14, () => F(0x1c1a19), { open0: 1, open1: 1 });
  m.part = PART.apron; { const a = [[1.34, .095, .14], [1.2, .12, .138], [1.02, .15, .132], [.9, .165, .146], [.62, .17, .172]].map(([y, w, z]) => [-1, -.4, .4, 1].map(f => [f * w, y, z - .026 * f * f, y > 1.02 ? 1 : 0, y > 1.02 ? 1 : 0, 0])); m.skin(a, () => [C.ACC, [1, 1, 1]]); m.skin(a, () => [C.ACC, [.7, .7, .7]], true); }
  m.part = PART.hood; m.on(1, () => { m.loft([[1.44, .1, .07, 0, -.06], [1.4, .125, .09, 0, -.07], [1.33, .09, .06, 0, -.1]], 10, () => C.TOP); });
  m.part = PART.bag; m.on(1, () => { m.box(.16, .98, -.1, .05, .11, .15, C.ACC, [1, 1, 1]); m.box(.212, 1.02, -.1, .006, .07, .13, C.FIX, hex(0x1c2426)); const st = [[-.1, 1.428, -.01], [-.085, 1.375, .1], [-.02, 1.28, .137], [.06, 1.17, .134], [.13, 1.07, .1], [.165, 1.04, .02]], bk = [[-.1, 1.428, -.02], [-.08, 1.36, -.108], [.0, 1.24, -.13], [.09, 1.12, -.12], [.16, 1.05, -.1]]; for (const q of [st, bk]) for (let k = 0; k < q.length - 1; k++) m.tube(q[k], q[k + 1], .014, .014, C.FIX, hex(0x23292b), 5); });
  // things held in the right hand: the barrel runs along the forearm
  const hx = -.203, hy = .79; part('pistol', 6, () => { m.box(hx, hy - .1, .035, .012, .1, .017, C.FIX, hex(0x23292b)); m.box(hx, hy - .02, -.005, .011, .018, .045, C.FIX, hex(0x15191b)); });
  part('smg', 6, () => { m.box(hx, hy - .11, .035, .017, .17, .026, C.FIX, hex(0x23292b)); m.tube([hx, hy - .27, .04], [hx, hy - .38, .04], .01, .01, C.FIX, hex(0x15191b), 6); m.box(hx, hy - .02, -.012, .013, .018, .05, C.FIX, hex(0x15191b)); m.box(hx, hy - .15, -.045, .011, .02, .075, C.FIX, hex(0x3a4244)); });
  part('phone', 6, () => m.box(hx, hy - .02, .035, .008, .055, .028, C.FIX, hex(0x10181a))); part('box', 6, () => { m.box(.0, hy - .1, .07, .19, .15, .13, C.FIX, hex(0xc08d55)); m.box(.0, hy - .1, .071, .022, .1515, .1315, C.FIX, hex(0xa8773f)); });
  part('brolly', 6, () => { m.tube([hx, hy - .01, -.12], [hx, hy - .01, .78], .01, .01, C.FIX, hex(0x2a2320), 5); const n = 8, top = [hx, hy, .86]; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, p = (q, r, z) => [hx + Math.sin(q) * r, hy + Math.cos(q) * r, z], s = k % 2 ? [C.ACC, [1, 1, 1]] : [C.ACC, [.82, .82, .82]]; m.tri(top, p(b, .34, .79), p(a, .34, .79), ...s); m.quad(p(b, .34, .79), p(b, .56, .64), p(a, .56, .64), p(a, .34, .79), ...s); m.tri(top, p(a, .34, .77), p(b, .34, .77), C.FIX, hex(0x2c3335)); m.quad(p(a, .34, .77), p(a, .56, .62), p(b, .56, .62), p(b, .34, .77), C.FIX, hex(0x2c3335)); } });
  return m;
}
export const _sculpt = sculpt;
function bake() {
  const m = sculpt(), info = new Map(); // remember bone weights by position and part
  const cos = Math.cos(58 * PI / 180), at = new Map(), key = (p, t) => `${Math.round(p[0] * 2000)},${Math.round(p[1] * 2000)},${Math.round(p[2] * 2000)},${t.part}`, tr = [];
  for (const t of m.t) { const [a, b, c] = t.p, u = [0, 1, 2].map(i => b[i] - a[i]), w = [0, 1, 2].map(i => c[i] - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l < 1e-9) continue; t.n = n.map(v => v / l); t.a = l; t.k = t.p.map(p => key(p, t)); tr.push(t); for (const k of t.k) { let q = at.get(k); if (!q) at.set(k, q = []); if (!q.includes(t)) q.push(t); } }
  const P = [], N = [], Q = [], Bn = [], I = [], seen = new Map();
  for (const t of tr) for (let v = 0; v < 3; v++) { const n = [0, 0, 0]; for (const o of at.get(t.k[v])) if (o.n[0] * t.n[0] + o.n[1] * t.n[1] + o.n[2] * t.n[2] > cos) for (let i = 0; i < 3; i++) n[i] += o.n[i] * o.a; const l = Math.hypot(...n) || 1, q = n.map(x => Math.round(x / l * 127)), p = t.p[v], id = t.k[v] + '|' + q + '|' + t.s + '|' + t.c + '|' + p[3] + p[4]; let i = seen.get(id); if (i === undefined) { i = P.length / 3; seen.set(id, i); P.push(p[0], p[1], p[2]); N.push(...q, 0); Q.push(t.c[0] * 255, t.c[1] * 255, t.c[2] * 255, t.s); Bn.push(p[3], p[4], Math.round(p[5] * 255), t.part); } I.push(i); }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('aC', new T.BufferAttribute(new Uint8Array(Q), 4, true)); g.setAttribute('aB', new T.BufferAttribute(new Uint8Array(Bn), 4)); g.setIndex(I); return g;
}
const VP = `attribute vec4 aC,aB; uniform highp sampler2D tBone; vec4 bt(int x){ return texelFetch(tBone,ivec2(x,gl_InstanceID),0); } vec4 sr0,sr1,sr2; bool shown;
void skinIt(){ int a=int(aB.x)*3,b=int(aB.y)*3; float w=aB.z/255.; sr0=mix(bt(a),bt(b),w); sr1=mix(bt(a+1),bt(b+1),w); sr2=mix(bt(a+2),bt(b+2),w); int p=int(aB.w); shown=p==0||((int(bt(${NB * 3 + 8}).x)>>p)&1)==1; }`;
const POS = 'skinIt(); { vec4 q=vec4(position,1.); transformed=shown?vec3(dot(sr0,q),dot(sr1,q),dot(sr2,q)):vec3(0.,-500.,0.); }';

export class People {
  constructor(scene, cap = 96) {
    this.cap = cap; this.data = new Float32Array(W * cap * 4); this.tex = new T.DataTexture(this.data, W, cap, T.RGBAFormat, T.FloatType); this.tex.needsUpdate = true; const uT = { tBone: { value: this.tex } };
    this.mat = patch(new T.MeshLambertMaterial(), 'people', { uniforms: uT, vp: VP + 'varying vec3 vK; varying float vSl;', vn: 'skinIt(); objectNormal=vec3(dot(sr0.xyz,objectNormal),dot(sr1.xyz,objectNormal),dot(sr2.xyz,objectNormal));', vb: POS.replace('skinIt();', ''), vm: `{ int s=int(aC.a*255.+.5); vSl=float(s); vK=s<8?bt(${NB * 3}+s).rgb:pow(aC.rgb,vec3(2.2)); if(s<8) vK*=aC.r; }`, fp: 'varying vec3 vK; varying float vSl;', fd: 'diffuseColor.rgb=vK;', fo: `{ vec3 Vw=normalize(vWP-cameraPosition),Nw=inverseTransformDirection(normal,viewMatrix); float fr=pow(1.-max(dot(-Vw,Nw),0.),3.); outgoingLight+=diffuseColor.rgb*vec3(1.,.76,.5)*uNight*.2*(.4+.6*max(Nw.y,0.))+(uAmb*.5+uHor*.25)*fr*.16*(.4+diffuseColor.rgb)+vec3(.075,.1,.115)*uNight*fr*(.35+diffuseColor.rgb); }` });
    this.geo = bake(); this.geo.instanceCount = 0; const m = this.mesh = new T.Mesh(this.geo, this.mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
    const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); d.onBeforeCompile = s => { Object.assign(s.uniforms, uT); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <begin_vertex>', 'vec3 transformed;' + POS); }; d.customProgramCacheKey = () => 'peopleDepth'; m.customDepthMaterial = d; scene.add(m); this.n = 0;
  }
  begin() { this.n = 0; }
  /** Write one person: root position, heading, pose angles and colours. */
  add(p) {
    if (this.n >= this.cap) return; const D = this.data, o = this.n++ * W * 4, a = p.a, M = _M, sc = p.look.scale || 1;
    // root: translate, yaw, then body pitch and roll about the feet or hips
    const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), pv = p.pv ?? .95; rot(_R, a[39] || 0, 0, a[40] || 0); let X = p.x, Y = p.y, Z = p.z, q1 = 0, q4 = 1, q7 = 0; const v = p.mount;
    // on a bike or a boat the whole figure leans with it, about the point where it touches the ground
    if (v) { const A = _R, B = _Q, dx = X - v.x, dz = Z - v.z, l = dx * cy - dz * sy, u = Y - v.y, f = dx * sy + dz * cy; rot(B, v.pitch + v.dive, 0, v.roll + v.lean); for (let j = 0; j < 3; j++) { const m = A[j], n = A[3 + j], o = A[6 + j]; A[j] = B[0] * m + B[1] * n + B[2] * o; A[3 + j] = B[3] * m + B[4] * n + B[5] * o; A[6 + j] = B[6] * m + B[7] * n + B[8] * o; } const lx = B[0] * l + B[1] * u + B[2] * f, lz = B[6] * l + B[7] * u + B[8] * f; X = v.x + lx * cy + lz * sy; Y = v.vy0 + B[3] * l + B[4] * u + B[5] * f; Z = v.z - lx * sy + lz * cy; q1 = cy * B[1] + sy * B[7]; q4 = B[4]; q7 = -sy * B[1] + cy * B[7]; }
    const r = _r; for (let j = 0; j < 3; j++) { r[j] = (cy * _R[j] + sy * _R[6 + j]) * sc; r[3 + j] = _R[3 + j] * sc; r[6 + j] = (-sy * _R[j] + cy * _R[6 + j]) * sc; }
    const h = (pv + (a[41] || 0)) * sc, tx = X + q1 * h - r[1] * pv, ty = Y + q4 * h - r[4] * pv, tz = Z + q7 * h - r[7] * pv;
    for (let b = 0; b < NB; b++) {
      const k = b * 3; rot(_R, a[k], a[k + 1], a[k + 2]); const q = PIV[b], pr = PAR[b] * 12; let m0, m1, m2, m3, m4, m5, m6, m7, m8, x, y, z;
      if (b) { m0 = M[pr]; m1 = M[pr + 1]; m2 = M[pr + 2]; x = M[pr + 3]; m3 = M[pr + 4]; m4 = M[pr + 5]; m5 = M[pr + 6]; y = M[pr + 7]; m6 = M[pr + 8]; m7 = M[pr + 9]; m8 = M[pr + 10]; z = M[pr + 11]; } else { [m0, m1, m2, m3, m4, m5, m6, m7, m8] = r; x = tx; y = ty; z = tz; }
      const dx = q[0] - _R[0] * q[0] - _R[1] * q[1] - _R[2] * q[2], dy = q[1] - _R[3] * q[0] - _R[4] * q[1] - _R[5] * q[2], dz = q[2] - _R[6] * q[0] - _R[7] * q[1] - _R[8] * q[2], w = b * 12;
      for (let j = 0; j < 3; j++) { M[w + j] = m0 * _R[j] + m1 * _R[3 + j] + m2 * _R[6 + j]; M[w + 4 + j] = m3 * _R[j] + m4 * _R[3 + j] + m5 * _R[6 + j]; M[w + 8 + j] = m6 * _R[j] + m7 * _R[3 + j] + m8 * _R[6 + j]; }
      M[w + 3] = m0 * dx + m1 * dy + m2 * dz + x; M[w + 7] = m3 * dx + m4 * dy + m5 * dz + y; M[w + 11] = m6 * dx + m7 * dy + m8 * dz + z;
    }
    D.set(M, o); const c = p.look.c; let i = o + NB * 12; for (let k = 0; k < 8; k++, i += 4) { D[i] = c[k][0]; D[i + 1] = c[k][1]; D[i + 2] = c[k][2]; } D[i] = (p.look.mask | (p.held || 0)) & ~(p.hide || 0);
    // where the right hand ended up (muzzles, thrown things)
    if (p.hand) { const h = 72; p.hand[0] = M[h] * -.203 + M[h + 1] * .62 + M[h + 2] * .035 + M[h + 3]; p.hand[1] = M[h + 4] * -.203 + M[h + 5] * .62 + M[h + 6] * .035 + M[h + 7]; p.hand[2] = M[h + 8] * -.203 + M[h + 9] * .62 + M[h + 10] * .035 + M[h + 11]; }
  }
  end() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) this.tex.needsUpdate = true; }
}
const _M = new Float32Array(NB * 12), _R = new Float32Array(9), _Q = new Float32Array(9), _r = new Float32Array(9);
/** Rotation Ry * Rx * Rz as rows. */
function rot(R, x, y, z) { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); R[0] = c * e + d * b * f; R[1] = -c * f + d * b * e; R[2] = d * a; R[3] = a * f; R[4] = a * e; R[5] = -b; R[6] = -d * e + c * b * f; R[7] = d * f + c * b * e; R[8] = c * a; }

/* ---------------- poses ---------------- */
// Angles: x bends forward when negative for limbs, z lifts sideways. Index = bone * 3 + axis. 39 pitch, 40 roll, 41 height.
const t = new Float32Array(42), HIP = 0, CH = 3, HD = 6, LA = 9, LF = 12, RA = 15, RF = 18, LL = 21, LS = 24, LT = 27, RL = 30, RS = 33, RT = 36;
const arms = (lx, lz, lf, rx, rz, rf) => { t[LA] = lx; t[LA + 2] = lz; t[LF] = lf; t[RA] = rx; t[RA + 2] = -rz; t[RF] = rf; };
const legs = (lx, ls, rx, rs, lz = .02, rz = .02) => { t[LL] = lx; t[LS] = ls; t[RL] = rx; t[RS] = rs; t[LL + 2] = lz; t[RL + 2] = -rz; t[LT] = -(lx + ls) * .55; t[RT] = -(rx + rs) * .55; };
const POSE = {
  idle(p, T0) { const b = Math.sin(T0 * 1.7 + p.sd * 9), s = Math.sin(T0 * .37 + p.sd * 20); arms(.05 + b * .012, .09, -.16, .04 - b * .012, .09, -.2); legs(-.03 - s * .04, .06 + s * .05, .04, .05, .035, .035); t[CH] = .02 + b * .012; t[HIP + 2] = s * .035; t[CH + 2] = -s * .045; t[HD + 1] = Math.sin(T0 * .31 + p.sd * 30) * .35; t[41] = -.008 + b * .003; },
  walk(p) { const v = p.sp, r = smooth(1.9, 4.6, v), q = p.ph, s = Math.sin(q), c = Math.cos(q), A = lerp(.44, .84, r) * smooth(.1, 1.1, v), K = lerp(.75, 1.6, r) * smooth(.1, 1.1, v); t[LL] = -s * A - r * .18; t[RL] = s * A - r * .18; t[LS] = .08 + K * Math.max(0, Math.sin(q - 1.05 + PI)) ** 1.3 + r * .2; t[RS] = .08 + K * Math.max(0, Math.sin(q - 1.05)) ** 1.3 + r * .2; t[LS] = .08 + K * Math.max(0, c) * .9 + r * .22; t[RS] = .08 + K * Math.max(0, -c) * .9 + r * .22; t[LT] = -.12 * s - (t[LL] + t[LS]) * .35; t[RT] = .12 * s - (t[RL] + t[RS]) * .35; const B = lerp(.4, .95, r) * smooth(.1, 1.1, v); arms(s * B + r * .1, .1 + r * .08, -.24 - r * 1.25, -s * B + r * .1, .1 + r * .08, -.24 - r * 1.25); t[CH] = .03 + r * .16; t[CH + 1] = s * lerp(.1, .22, r); t[HIP + 1] = -s * lerp(.07, .12, r); t[HD] = -r * .1; t[HD + 1] = -s * lerp(.03, .09, r); t[39] = r * .1 * smooth(3, 7, v); t[41] = -lerp(.012, .035, r) + Math.abs(c) * -lerp(.012, .0, r) + Math.abs(s) * lerp(0, .055, r) * -.5; t[HIP + 2] = c * .035; },
  air(p) { const u = clamp(p.vy / 5, -1, 1); legs(-.75 + u * .2, 1.15, -.15, .65 - u * .2); arms(-.5, .75, -.5, .35, .8, -.6); t[CH] = .12; },
  swim(p, T0) { const v = sat(p.sp / 2), q = T0 * lerp(2.4, 5, v), s = Math.sin(q), c = Math.cos(q); t[39] = v * 1.28; t[41] = lerp(-.12, .33, v); if (v > .3) { arms(-1.6 + c * 1.5, .3 + Math.max(0, s) * .3, -.4 - Math.max(0, -s) * .5, -1.6 - c * 1.5, .3 + Math.max(0, -s) * .3, -.4 - Math.max(0, s) * .5); legs(s * .3, .15, -s * .3, .15); t[HD] = -.85; t[CH + 1] = s * .3; } else { arms(-.5 + s * .25, .95 + c * .2, -.5, -.5 + s * .25, .95 + c * .2, -.5); legs(-.5 + s * .4, .8, -.5 - s * .4, .8, .15, .15); } },
  car(p) { t[41] = -.52; legs(-1.42, 1.05, -1.42, 1.0, .08, .08); const s = (p.steer || 0) * .35; arms(-1.02 + s * .3, .1, -.62, -1.02 - s * .3, .1, -.62); t[39] = -.16; t[HD] = .12; t[CH + 1] = -s * .3; },
  scooter(p) { t[41] = -.12; legs(-1.25, 1.3, -1.25, 1.3, .16, .16); arms(-.95, .2, -.55, -.95, .2, -.55); t[39] = .06; t[HD] = -.05; },
  boat(p) { t[41] = -.02; legs(-.1, .15, .12, .15, .13, .13); arms(-.9, .15, -.5, -.95, .12, -.45); t[CH] = .08; },
  tiller(p) { legs(-.1, .15, .12, .15, .13, .13); arms(.15, .25, -.5, .62, .25, -.35); t[CH] = .06; t[CH + 1] = .3; },
  sit(p, T0) { const b = Math.sin(T0 * 1.3 + p.sd * 9); t[41] = -.46; legs(-1.5, 1.5, -1.5, 1.45, .07, .07); arms(-.42, .1, -.85, -.42, .1, -.85); t[CH] = .1 + b * .012; t[HD + 1] = Math.sin(T0 * .4 + p.sd * 20) * .5; },
  talk(p, T0) { POSE.idle(p, T0); const q = T0 * 2.3 + p.sd * 9, k = Math.max(0, Math.sin(q * .43)); t[RA] = -.35 - k * .35 + Math.sin(q * 1.7) * .1; t[RF] = -1.05 - k * .4 + Math.sin(q * 2.1) * .18; t[RA + 2] = -.2; t[LA] = -.2 * (1 - k); t[LF] = -.6; t[HD] = Math.sin(q * 1.3) * .06; },
  phone(p, T0) { POSE.idle(p, T0); t[RA] = -.65; t[RA + 2] = -.35; t[RF] = -2.15; t[HD + 2] = -.14; },
  film(p, T0) { POSE.idle(p, T0); t[RA] = -1.05; t[RA + 2] = -.05; t[RF] = -.75; t[LA] = -.95; t[LA + 2] = -.05; t[LF] = -.8; },
  cook(p, T0) { POSE.idle(p, T0); const s = Math.sin(T0 * 6 + p.sd * 9); t[RA] = -.75 + s * .1; t[RF] = -.7; t[LA] = -.65; t[LF] = -.85 + s * .12; t[CH] = .16; t[HD] = .2; },
  carry(p, T0) { if (p.sp > .3) POSE.walk(p); else POSE.idle(p, T0); t[RA] = -.62; t[RA + 2] = .06; t[RF] = -.95; t[LA] = -.62; t[LA + 2] = -.06; t[LF] = -.95; t[CH] = -.06; },
  brolly(p, T0) { if (p.sp > .3) POSE.walk(p); else POSE.idle(p, T0); t[RA] = -.22; t[RA + 2] = -.1; t[RF] = -1.38; },
  cower(p, T0) { const s = Math.sin(T0 * 19) * .03; t[41] = -.42; legs(-1.35, 1.9, -1.0, 1.85, .1, .1); arms(-2.2 + s, .3, -1.5, -2.2 - s, .3, -1.5); t[CH] = .55; t[HD] = .35; },
  handsup(p, T0) { POSE.idle(p, T0); const s = Math.sin(T0 * 7) * .03; arms(-2.75 + s, .35, -.35, -2.75 - s, .35, -.35); },
  wave(p, T0) { POSE.idle(p, T0); t[RA] = -2.6; t[RA + 2] = -.35; t[RF] = -.4; t[RF + 2] = Math.sin(T0 * 9) * .5; },
  cheer(p, T0) { const s = Math.abs(Math.sin(T0 * 6 + p.sd * 7)); legs(-.1, .2, .1, .2); arms(-2.6 - s * .3, .3, -.5, -2.6 - s * .3, .3, -.5); t[41] = s * .07; },
  dance(p, T0) { const q = T0 * 5.2, s = Math.sin(q), c = Math.cos(q * .5); legs(-.2 + s * .16, .4 - s * .2, -.2 - s * .16, .4 + s * .2, .1, .1); arms(-.7 + s * .5, .35, -1.3, -.7 - s * .5, .35, -1.3); t[HIP + 2] = s * .12; t[CH + 2] = -s * .14; t[HD + 1] = c * .3; t[41] = -.05 - Math.abs(s) * .03; },
  drink(p, T0) { POSE.sit(p, T0); const s = smooth(.3, .8, Math.sin(T0 * .7 + p.sd * 10)); t[RA] = -.55 - s * .4; t[RF] = -1.2 - s * .9; },
};
const PUNCH = [[RA, RF, 1], [LA, LF, -1]];
/** Advance a person's pose towards what they are doing. */
export function animate(p, dt, T0) {
  t.fill(0); const f = POSE[p.anim] || POSE.idle; if (p.anim === 'walk' && p.sp < .15) POSE.idle(p, T0); else f(p, T0);
  if (p.aim) { // weapon raised: arms override the walk
    const up = clamp(p.aimP || 0, -.9, .9); if (p.aim === 2) { t[RA] = -1.36 - up; t[RA + 2] = .12; t[RF] = -.22; t[LA] = -1.28 - up; t[LA + 2] = -.42; t[LF] = -.42; } else { t[RA] = -1.52 - up; t[RA + 2] = .1; t[RF] = -.04; t[LA] = -1.34 - up; t[LA + 2] = -.5; t[LF] = -.3; } t[CH + 1] = .04; t[HD] = -up * .5; const k = p.kick || 0; t[RA] -= k * .22; t[LA] -= k * .16; t[CH] -= k * .05;
  }
  if (p.punch > 0) { const q = PUNCH[p.hitN & 1], w = 1 - p.punch / .34, e = w < .35 ? w / .35 * -.5 : w < .6 ? lerp(-.5, 1, (w - .35) / .25) : 1 - (w - .6) / .4; t[q[0]] = -.9 - Math.max(0, e) * .7 + Math.max(0, -e) * .9; t[q[1]] = -1.9 + Math.max(0, e) * 1.85; const o = PUNCH[1 - (p.hitN & 1)]; t[o[0]] = -.75; t[o[1]] = -1.95; t[CH + 1] = q[2] * e * .5; t[CH] = .12; t[HD + 1] = -q[2] * e * .35; } else if (p.guard > 0) { t[RA] = -.7; t[RF] = -1.95; t[LA] = -.85; t[LF] = -1.75; t[CH] = .12; }
  if (p.throwT > 0) { const w = 1 - p.throwT / .5; t[RA] = w < .5 ? lerp(-.5, -3, w * 2) : lerp(-3, -.8, w * 2 - 1); t[RF] = w < .5 ? -1.3 : -.2; t[CH + 1] = w < .5 ? -.5 : .35; }
  if (p.flinch > 0) { t[CH] -= p.flinch * .5; t[HD] += p.flinch * .4; t[CH + 1] += p.flinch * .5; }
  let k = 1 - Math.exp(-(p.snap || 15) * dt);
  if (p.down > 0) { // knocked down: tip over and go limp
    const w = sat(p.downT / .45), e = w * w * (3 - 2 * w), s = p.downDir || 1; t.fill(0); t[39] = -1.5 * e * s; t[41] = -.84 * e; const sd = p.sd * 40; arms(-.4 * s - Math.sin(sd) * .5, .9, -.5, -.3 * s, 1.1, -.35 - Math.sin(sd * 2) * .3); legs(-.25 - Math.sin(sd) * .2, .5, .05, .25, .12, .16); t[HD + 1] = Math.sin(sd) * .6; k = 1 - Math.exp(-13 * dt); }
  const a = p.a; for (let i = 0; i < 42; i++) a[i] += (t[i] - a[i]) * k;
}
const lin = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
/** Build an outfit. o: skin, hair, top, bot, shoe, acc, sleeves (long), shorts, parts, scale. */
export function outfit(o) { const s = lin(o.skin), top = lin(o.top), bot = lin(o.bot); return { c: [s, lin(o.hair), top, bot, lin(o.shoe ?? 0xf0eee6), o.short ? s : top, o.shorts ? s : bot, lin(o.acc ?? o.top)], mask: mask(...(o.parts || ['short'])), scale: o.scale || 1 }; }
const SKIN = [0xf0c8a0, 0xd9a273, 0xc58a5c, 0xa66c44, 0x7d4d30, 0xe8b88c, 0xb97d50], HAIR = [0x14100f, 0x1d1613, 0x2c1d15, 0x4a2f1d, 0x14100f, 0x8d8a86, 0x6a3b22], TOPS = [0xe9e2cc, 0x1f7f78, 0xe0a02c, 0xb8432c, 0x35607a, 0xf2f1ec, 0x5d7a45, 0xe27a48, 0x7fb0ae, 0x2c3a40, 0xd8c07a, 0x9c4a3a, 0xc9d6cc], BOTS = [0x2a3b48, 0x23282b, 0x6d6250, 0x4a5a50, 0x8a8370, 0x39424a, 0x5a3f30, 0xd8cdb0], ACC = [0xd8472f, 0x1f8a80, 0xf0b63c, 0xf5efdd, 0x35607a, 0x2a2320];
/** A random passer-by. R is a repeatable random source. d is the district letter. */
export function passer(R, d) {
  const parts = [], fem = R.chance(.5); if (fem) parts.push(...R.pick([['bob'], ['bob'], ['short', 'tail'], ['short', 'bun'], ['curly']])); else parts.push(R.chance(.12) ? 'curly' : 'short'); if (R.chance(.14)) parts.push('cap'); else if ((d === 'E' || d === 'Q' || d === 'D') && R.chance(.13)) parts.push('straw'); if (R.chance(.13)) parts.push('shades'); if (R.chance(.2)) parts.push('bag'); if (fem && R.chance(.3)) parts.push('coat'); if (!fem && R.chance(.12)) parts.push('beard'); if (R.chance(.16)) parts.push('hood');
  const suit = d === 'G' && R.chance(.45), top = suit ? R.pick([0x2f3a42, 0x3f4a50, 0x26343a, 0x5a5248]) : R.pick(TOPS); return outfit({ skin: R.pick(SKIN), hair: R.pick(HAIR), top, bot: suit ? top : R.pick(BOTS), shoe: R.pick([0xf0eee6, 0x23282b, 0x6b4a32, 0xd8472f]), acc: R.pick(ACC), short: !suit && !parts.includes('hood') && R.chance(.7), shorts: !suit && R.chance(.3), parts, scale: R.range(.93, 1.06) * (fem ? .96 : 1) });
}
export const LOOK = {
  pim: { skin: 0xe0ac7c, hair: 0x110d0d, top: 0xf0a722, bot: 0x22313a, shoe: 0xf4f1e8, acc: 0x1f8a80, parts: ['bob', 'bag', 'hood'], scale: .98 },
  kwan: { skin: 0xd9a273, hair: 0xb9b6b0, top: 0xc9503a, bot: 0x3a3230, acc: 0x1f8a80, shoe: 0x4a3b30, short: 1, parts: ['short', 'bun', 'apron'], scale: .92 },
  dez: { skin: 0x7d4d30, hair: 0x14100f, top: 0xcf5a30, bot: 0xcf5a30, acc: 0x1f6f78, shoe: 0x2a2320, short: 1, parts: ['short', 'cap', 'beard'], scale: 1.05 },
  king: { skin: 0xf0cfae, hair: 0xd8d8d4, top: 0x20262a, bot: 0x20262a, acc: 0xd8b765, shoe: 0x14100f, parts: ['short', 'coat'], scale: 1.04 },
  bailiff: { skin: 0xd9a273, hair: 0x1d1613, top: 0x55604c, bot: 0x2a2f2a, acc: 0x7a2f22, shoe: 0x1a1a18, parts: ['short', 'cap', 'coat'], scale: 1.04 },
  boss: { skin: 0xb97d50, hair: 0x14100f, top: 0x7a2f22, bot: 0x2a2320, acc: 0x2a2320, shoe: 0x14100f, parts: ['short', 'beard', 'coat'], scale: 1.12 },
  cop: { skin: 0xc58a5c, hair: 0x1d1613, top: 0x1d5a70, bot: 0x1b2f3a, acc: 0x1d5a70, shoe: 0x14181a, parts: ['short', 'police'], scale: 1.03 },
  clerk: { skin: 0xe8b88c, hair: 0x3a2418, top: 0x6d7f86, bot: 0x3a4248, acc: 0xc9503a, shoe: 0x2a2320, parts: ['short', 'shades'], scale: .99 },
};
export const look = (k, over) => outfit({ ...LOOK[k], ...over });
export const OUTFITS = [
  { name: 'Courier windbreaker', cost: 0, ...LOOK.pim }, { name: 'Harbour stripes', cost: 250, ...LOOK.pim, top: 0xf2efe4, acc: 0x2c5f78, bot: 0x2c5f78, short: 1, parts: ['bob', 'bag'] }, { name: 'Night market', cost: 400, ...LOOK.pim, top: 0xc23a28, bot: 0x1c2224, acc: 0xf0b63c, parts: ['bob', 'cap'] },
  { name: 'Rain coat', cost: 600, ...LOOK.pim, top: 0x1f8a80, bot: 0x2a3034, acc: 0xf0b63c, parts: ['bob', 'coat', 'hood'] }, { name: 'Dock hand', cost: 750, ...LOOK.pim, top: 0x5a6a52, bot: 0x6d5a40, acc: 0xd9b872, short: 1, parts: ['bob', 'straw', 'bag'] }, { name: 'Tower suit', cost: 1500, ...LOOK.pim, top: 0x22292d, bot: 0x22292d, acc: 0x111415, shoe: 0x14100f, parts: ['bob', 'shades'] },
];
let seed = 1; export const newBody = lookObj => ({ look: lookObj, a: new Float32Array(42), sd: (seed = (seed * 16807) % 2147483647) / 2147483647, x: 0, y: 0, z: 0, yaw: 0, sp: 0, ph: 0, anim: 'idle', vy: 0 });
