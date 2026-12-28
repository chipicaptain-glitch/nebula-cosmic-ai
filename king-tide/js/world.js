// Turns the city plan into meshes.
import * as T from '../lib/three.module.min.js';
import * as P from './plan.js';
import { U, M, haloMaterial, poolMaterial, waterMaterial } from './gfx.js';
import { GL, NAMED, SIGN_UV, SIGN_N } from './textures.js';
import { Geo, rgb } from './geo.js';
import { PI, TAU, clamp, lerp, rng, hash2, mixc, hex, fbm } from './util.js';

const CH = 170, OX = -640, OZ = -560;            // chunk size and origin
const { toWorld, H, L, FLOOR, GF, MOD } = P;

export class World {
  constructor(scene, q) {
    this.scene = scene; this.q = q; this.chunks = new Map(); this.halo = { p: [], c: [], s: [] }; this.pool = new Geo({ uv: 1 }); this.smoke = []; this.kites = [];
  }
  chunk(x, z) {
    const i = Math.floor((x - OX) / CH), j = Math.floor((z - OZ) / CH), k = i * 100 + j; let c = this.chunks.get(k);
    if (!c) this.chunks.set(k, c = { i, j, x: OX + (i + .5) * CH, z: OZ + (j + .5) * CH, fac: new Geo({ u3: 1, p4: 1 }), grd: new Geo({ u3: 1 }), det: new Geo(), sgn: new Geo({ uv: 1, f: 1 }) });
    return c;
  }
  glow(x, y, z, col, s) { const c = rgb(col); this.halo.p.push(x, y, z); this.halo.c.push(c[0], c[1], c[2]); this.halo.s.push(s); }
  /** Build everything. Yields progress text between steps so the page stays responsive. */
  * build() {
    yield ['Digging the canals', .05]; this.streets(); this.blocks();
    yield ['Letting the river in', .2]; this.land(); this.bridges();
    yield ['Raising buildings', .3]; for (const b of P.B) this.building(b);
    yield ['Hanging the lanterns', .5]; this.extras(); this.lanterns(); this.landmarks();
    yield ['Lighting the streets', .62]; this.lights();
    yield ['Filling the harbour', .72]; this.water(); this.finish();
  }
  finish() {
    for (const c of this.chunks.values()) {
      c.m = {};
      const add = (g, mat, cast, recv, key) => { if (!g.n) return; const m = new T.Mesh(g.geometry(), mat); m.castShadow = cast; m.receiveShadow = recv; m.matrixAutoUpdate = false; this.scene.add(m); c.m[key] = m; };
      add(c.fac, M.facade, true, true, 'fac'); add(c.grd, M.ground, false, true, 'grd'); add(c.det, M.detail, true, true, 'det'); add(c.sgn, M.sign, false, false, 'sgn');
      c.fac = c.grd = c.det = c.sgn = null;
    }
  }

  /* ---------- ground surfaces ---------- */
  gridQ(us, vs, yf, layer, uvf, tint = [1, 1, 1], flip = false) {
    const mu = us[us.length >> 1], mv = vs[vs.length >> 1], [mx, mz] = toWorld(mu, mv), g = this.chunk(mx, mz).grd, n0 = g.n, nu = us.length;
    for (const v of vs) for (const u of us) {
      const [x, z] = toWorld(u, v), y = yf(u, v), e = .8, nx = -(yf(u + e, v) - yf(u - e, v)) / (2 * e), nz = -(yf(u, v + e) - yf(u, v - e)) / (2 * e), l = Math.hypot(nx, 1, nz), w = uvf(u, v);
      g.vert(x, y, z, nx / l, 1 / l, nz / l, typeof tint === 'function' ? tint(u, v) : tint); g.U.p3(w[0], w[1], layer);
    }
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = n0 + j * nu + i, b = a + 1, c = a + nu, d = c + 1; if (flip) { g.tri(c, b, d); g.tri(c, a, b); } else { g.tri(c, d, b); g.tri(c, b, a); } }
  }
  kerb(u0, v0, u1, v1, yf, drop, layer, tint = [.86, .86, .84]) {   // vertical face; the visible side is on the right going from 0 to 1... seen from outside
    const n = Math.max(1, Math.ceil(Math.hypot(u1 - u0, v1 - v0) / 8)), [mx, mz] = toWorld((u0 + u1) / 2, (v0 + v1) / 2), g = this.chunk(mx, mz).grd; let prev = null, d = 0;
    for (let k = 0; k <= n; k++) {
      const u = lerp(u0, u1, k / n), v = lerp(v0, v1, k / n), [x, z] = toWorld(u, v), y = yf(u, v);
      if (prev) {
        const dx = x - prev.x, dz = z - prev.z, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, a = g.n;
        for (const [q, yy, w, t] of [[prev, prev.y - drop, d, drop], [{ x, z }, y - drop, d + l, drop], [{ x, z }, y, d + l, 0], [prev, prev.y, d, 0]]) { g.vert(q.x, yy, q.z, nx, 0, nz, tint); g.U.p3(w / 6, t / 6, layer); }
        g.quadI(a); d += l;
      }
      prev = { x, z, y };
    }
  }
  streets() {
    const cuts = (a, b, st) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / st)), r = []; for (let k = 0; k <= n; k++) r.push(lerp(a, b, k / n)); return r; };
    this.cuts = cuts;
    for (const e of P.EDGES) {
      const A = P.NODES[e.a], Z = P.NODES[e.b], hw = e.hw, w = hw * 2, base = w > 13 ? GL.AVE : GL.ST, xw = w > 13 ? GL.XAVE : GL.XST;
      let c0 = e.c0 + e.ta, c1 = e.c1 - e.tb; const b = e.bridge ? P.BRIDGES.find(q => Math.abs(q.v - e.k) < 1) : null;
      const yf = b ? (u, v) => P.deckY(b, clamp(u, -92, 92)) : e.ax ? (u, v) => P.roadY(u, v, A.i, -1) : (u, v) => P.roadY(u, v, -1, A.j);
      const acr = [e.k - hw, e.k, e.k + hw];
      const cross = (n, end) => {
        if (n.deg < 3 || n.cross) return; const a = end ? c1 - 5 : c0, z = end ? c1 : c0 + 5;
        const uv = e.ax ? (u, v) => [end ? (e.k + hw - u) / w : (u - e.k + hw) / w, (end ? c1 - v : v - c0) / 5] : (u, v) => [end ? (v - e.k + hw) / w : (e.k + hw - v) / w, (end ? c1 - u : u - c0) / 5];
        if (e.ax) this.gridQ(acr, [a, z], yf, xw, uv); else this.gridQ([a, z], acr, yf, xw, uv);
      };
      cross(A, 0); cross(Z, 1); const s0 = A.deg >= 3 && !A.cross ? c0 + 5 : c0, s1 = Z.deg >= 3 && !Z.cross ? c1 - 5 : c1;
      const along = cuts(s0, s1, e.bridge ? 5 : A.cross || Z.cross ? 3.2 : 8), uv = e.ax ? (u, v) => [(u - e.k + hw) / w, v / w] : (u, v) => [(v - e.k + hw) / w, u / w];
      if (e.ax) this.gridQ(acr, along, yf, base, uv); else this.gridQ(along, acr, yf, base, uv);
    }
    for (const n of P.NODES) if (n.type === 1) {
      const a = P.uhw(n.i), b = P.vhw(n.j);
      if (n.cross) { const ax = P.HUMPS.find(h => h.i === n.i && h.j === n.j).ax, w = (ax ? a : b) * 2; this.gridQ(ax ? [n.u - a, n.u, n.u + a] : cuts(n.u - a, n.u + a, 3), ax ? cuts(n.v - b, n.v + b, 3) : [n.v - b, n.v, n.v + b], (u, v) => P.roadY(u, v, ax ? n.i : -1, ax ? -1 : n.j), GL.ST, ax ? (u, v) => [(u - n.u + a) / w, v / w] : (u, v) => [(v - n.v + b) / w, u / w]); }
      else this.gridQ([n.u - a, n.u, n.u + a], [n.v - b, n.v, n.v + b], (u, v) => P.roadY(u, v, n.i, -1), GL.ASPH, (u, v) => [u / 10, v / 10]);
    }
    // stone parapets and soffits on the canal bridges
    for (const h of P.HUMPS) {
      const hw = h.ax ? P.uhw(h.i) : P.vhw(h.j), U0 = P.UL[h.i], V0 = P.VL[h.j], ry = (u, v) => P.roadY(u, v, h.ax ? h.i : -1, h.ax ? -1 : h.j), T0 = P.HUMP_T, at = (o, t) => (h.ax ? [U0 + o, V0 + t] : [U0 + t, V0 + o]), top = (u, v) => ry(u, v) + .78, face = (o, a, b, drop) => this.kerb(...at(o, a), ...at(o, b), top, drop, GL.STONE, [.95, .92, .86]);
      for (const s of [-1, 1]) for (let k = 0; k < T0.length - 1; k++) { const a = T0[k], b = T0[k + 1], fwd = (s > 0) === !!h.ax, i = s * (hw + .03), o = s * (hw + .37), wet = Math.abs(a + b) < 12; fwd ? face(i, a, b, .9) : face(i, b, a, .9); fwd ? face(o, b, a, wet ? 1.36 : 5) : face(o, a, b, wet ? 1.36 : 5); const e = [Math.min(i, o), Math.max(i, o)]; h.ax ? this.gridQ([U0 + e[0], U0 + e[1]], [V0 + a, V0 + b], top, GL.STONE, (u, v) => [u / 4, v / 4], [1, .97, .9]) : this.gridQ([U0 + a, U0 + b], [V0 + e[0], V0 + e[1]], top, GL.STONE, (u, v) => [u / 4, v / 4], [1, .97, .9]); }
      const w = hw + .37, L = [-6, -3, 0, 3, 6], soff = (u, v) => ry(u, v) - .56; h.ax ? this.gridQ([U0 - w, U0, U0 + w], L.map(t => V0 + t), soff, GL.STONE, (u, v) => [u / 4, v / 4], [.5, .5, .5], true) : this.gridQ(L.map(t => U0 + t), [V0 - w, V0, V0 + w], soff, GL.STONE, (u, v) => [u / 4, v / 4], [.5, .5, .5], true);
    }
  }
  blocks() {
    const { cuts } = this, S = P.SIDE;
    for (const b of P.BLOCKS) {
      const old = b.d === 'Q' || b.d === 'E', lay = old ? GL.COBBLE : GL.WALK, y = (u, v) => H(u, v) + P.CURB;
      const iu = u => clamp(u, b.u0 + S, b.u1 - S), iv = v => clamp(v, b.v0 + S, b.v1 - S);
      const us = cuts(b.u0, b.u1, 8), vs = cuts(b.v0, b.v1, 8);
      // pavement: four strips whose inner edge is pulled in at the corners
      for (const s of [0, 1]) {
        const v0 = s ? b.v1 : b.v0, v1 = s ? b.v1 - S : b.v0 + S, g = this.chunk(...toWorld((b.u0 + b.u1) / 2, v0)).grd; let a = g.n;
        us.forEach(u => { for (const [q, w, t] of [[u, v0, 0], [iu(u), v1, 1]]) { const [x, z] = toWorld(q, w); g.vert(x, y(q, w), z, 0, 1, 0, [1, 1, 1]); g.U.p3(t, u / 4, lay); } });
        for (let k = 0; k < us.length - 1; k++, a += 2) if (s) { g.tri(a, a + 2, a + 3); g.tri(a, a + 3, a + 1); } else { g.tri(a, a + 3, a + 2); g.tri(a, a + 1, a + 3); }
        const u0 = s ? b.u1 : b.u0, u1 = s ? b.u1 - S : b.u0 + S, h = this.chunk(...toWorld(u0, (b.v0 + b.v1) / 2)).grd; a = h.n;
        vs.forEach(v => { for (const [q, w, t] of [[u0, v, 0], [u1, iv(v), 1]]) { const [x, z] = toWorld(q, w); h.vert(x, y(q, w), z, 0, 1, 0, [1, 1, 1]); h.U.p3(t, v / 4, lay); } });
        for (let k = 0; k < vs.length - 1; k++, a += 2) if (s) { h.tri(a, a + 3, a + 2); h.tri(a, a + 1, a + 3); } else { h.tri(a, a + 2, a + 3); h.tri(a, a + 3, a + 1); }
      }
      // inside of the block
      const surf = b.surf ? { grass: GL.GRASS, plaza: GL.PLAZA, apron: GL.APRON, dirt: GL.DIRT }[b.surf] : { H: GL.GRASS, S: GL.GRASS, s: GL.PLAZA, G: GL.PLAZA, Q: GL.APRON, E: GL.APRON, K: GL.APRON, D: GL.APRON }[b.d];
      const sc = surf === GL.PLAZA ? 6 : surf === GL.APRON ? 10 : 8, bu = cuts(b.u0 + S, b.u1 - S, 9), bv = cuts(b.v0 + S, b.v1 - S, 9), big = bu.length > 12;
      const tint = b.d === 'H' ? [.92, 1, .9] : [1, 1, 1];
      if (!big) this.gridQ(bu, bv, y, surf, (u, v) => [u / sc, v / sc], tint);
      else for (let i = 0; i < bu.length - 1; i += 4) for (let j = 0; j < bv.length - 1; j += 4) this.gridQ(bu.slice(i, i + 5), bv.slice(j, j + 5), y, surf, (u, v) => [u / sc, v / sc], tint);
      // kerbs, or stone walls down to a canal
      const canalN = b.v0 === 51 && b.u1 < -98 && b.u0 > -386, canalS = b.v1 === 39 && b.u1 < -98 && b.u0 > -386, canalE = b.u1 === -231 && b.v0 > -30 && b.v1 < 200, canalW = b.u0 === -219 && b.v0 > -30 && b.v1 < 200;
      this.kerb(b.u1, b.v0, b.u0, b.v0, y, canalN ? 4.6 : .5, canalN ? GL.STONE : GL.APRON); this.kerb(b.u0, b.v1, b.u1, b.v1, y, canalS ? 4.6 : .5, canalS ? GL.STONE : GL.APRON);
      this.kerb(b.u1, b.v1, b.u1, b.v0, y, canalE ? 4.6 : .5, canalE ? GL.STONE : GL.APRON); this.kerb(b.u0, b.v0, b.u0, b.v1, y, canalW ? 4.6 : .5, canalW ? GL.STONE : GL.APRON);
    }
    // end walls where a canal meets a street, and canal beds
    const y = (u, v) => H(u, v) + .02;
    this.kerb(-379, 39, -379, 51, y, 4.6, GL.STONE); this.kerb(-219, -21.5, -231, -21.5, y, 4.6, GL.STONE); this.kerb(-231, 194, -219, 194, y, 4.6, GL.STONE);
    const bed = () => -3.8, uv = (u, v) => [u / 8, v / 8];
    this.gridQ(cuts(-379, -92, 14), [39, 45, 51], bed, GL.MUD, uv); this.gridQ([-231, -225, -219], cuts(-21.5, 194, 14), bed, GL.MUD, uv);
    // walls under the hump bridges
    for (const h of P.HUMPS) { const a = h.ax ? P.uhw(h.i) : P.vhw(h.j); for (const s of [-1, 1]) { const u = P.UL[h.i], v = P.VL[h.j]; if (h.ax) { s < 0 ? this.kerb(u - a, v - 6, u + a, v - 6, (p, q) => P.roadY(p, q, h.i, -1) - .3, 6, GL.STONE) : this.kerb(u + a, v + 6, u - a, v + 6, (p, q) => P.roadY(p, q, h.i, -1) - .3, 6, GL.STONE); } else { s < 0 ? this.kerb(u - 6, v + a, u - 6, v - a, (p, q) => P.roadY(p, q, -1, h.j) - .3, 6, GL.STONE) : this.kerb(u + 6, v - a, u + 6, v + a, (p, q) => P.roadY(p, q, -1, h.j) - .3, 6, GL.STONE); } } }
  }
  land() {
    const { cuts } = this, W = P.RECT, n1 = [1, 1, 1];
    // river banks, one piece between each pair of bridges
    const bs = P.BRIDGES, gaps = [[W.v0, bs[0].v - bs[0].hw], ...bs.slice(1).map((b, k) => [bs[k].v + bs[k].hw, b.v - b.hw]), [bs[4].v + bs[4].hw, W.v1]];
    const strips = (va, vb, yf) => {
      for (const s of [-1, 1]) {
        const top = v => P.riverC(v) + s * (P.riverW(v) + 1), cols = [[0, GL.GRASS], [.25, GL.GRASS], [.5, GL.GRASS], [.75, GL.GRASS]];
        const at = (t, v) => { const e = s * 92, q = top(v) + s * 4; return t <= 1 ? lerp(e, q, t) : t === 2 ? top(v) : top(v) - s * (t - 2); };
        const ts = [0, .2, .45, .7, 1, 2, 4, 6, 8, 10.5, 13, 24, 40];
        const vs = cuts(va, vb, 7), mv = []; if (s < 0 && va < 45 && vb > 45) { for (const q of [37.7, 38.6, 39.6, 40.4, 49.6, 50.4, 51.4, 52.3]) vs.push(q); vs.sort((a, b) => a - b); }
        for (let k = 0; k < vs.length - 1; k += 8) mv.push(vs.slice(k, k + 9));
        for (const part of mv) for (let k = 0; k < ts.length - 1; k++) {
          const layer = k < 4 ? GL.GRASS : k === 4 ? GL.PLAZA : k < 9 ? GL.STONE : GL.MUD, g = this.chunk(...toWorld(at(ts[k], part[part.length >> 1]), part[part.length >> 1])).grd, n0 = g.n, sc = layer === GL.PLAZA ? 6 : layer === GL.STONE ? 5 : 8;
          for (const v of part) for (const t of [ts[k], ts[k + 1]]) { let u = at(t, v); if (s < 0) u = Math.min(u, P.riverC(v)); else u = Math.max(u, P.riverC(v)); const [x, z] = toWorld(u, v), y = yf(u, v), e = 1, nx = -(yf(u + e, v) - yf(u - e, v)) / 2, nz = -(yf(u, v + e) - yf(u, v - e)) / 2, l = Math.hypot(nx, 1, nz); g.vert(x, y, z, nx / l, 1 / l, nz / l, n1); g.U.p3(u / sc, v / sc, layer); }
          for (let j = 0; j < part.length - 1; j++) { const a = n0 + j * 2; if (s < 0) { g.tri(a, a + 2, a + 3); g.tri(a, a + 3, a + 1); } else { g.tri(a, a + 3, a + 2); g.tri(a, a + 1, a + 3); } }
        }
        this.kerb(s * 92, s < 0 ? vb : va, s * 92, s < 0 ? va : vb, P.soil, .5, GL.APRON);
      }
    };
    for (const [a, b] of gaps) if (b - a > 1) strips(a, b, P.soil);
    for (const b of bs) strips(b.v - b.hw, b.v + b.hw, (u, v) => Math.min(P.soil(u, v), P.deckY(b, clamp(u, -92, 92)) - 1.05));
    // canal mouth through the west bank
    this.kerb(-92, 39, -45, 39, (u, v) => P.H(u, v) + P.CURB, 4.6, GL.STONE); this.kerb(-45, 51, -92, 51, (u, v) => P.H(u, v) + P.CURB, 4.6, GL.STONE);
    // outer pavement and coast: walk round the edge of town
    const os = [0, 4, 8, 13, 18, 24, 30, 37, 45, 54, 66, 84, 112, 150], ring = []; const { u0, u1, v0, v1 } = W, ix = P.SIDE;
    const side = (ax, ay, bx, by, nx, ny) => { const L0 = Math.hypot(bx - ax, by - ay), n = Math.round(L0 / 7); for (let k = 0; k <= n; k++) ring.push([lerp(ax, bx, k / n), lerp(ay, by, k / n), nx, ny]); };
    const arc = (x, y, a0) => { for (let k = 1; k < 9; k++) { const a = a0 + k / 9 * PI / 2; ring.push([x, y, Math.sin(a), -Math.cos(a)]); } };
    side(u0, v0, u1, v0, 0, -1); arc(u1, v0, 0); side(u1, v0, u1, v1, 1, 0); arc(u1, v1, PI / 2); side(u1, v1, u0, v1, 0, 1); arc(u0, v1, PI); side(u0, v1, u0, v0, -1, 0); arc(u0, v0, PI * 1.5); ring.push(ring[0]);
    const tones = { g: [1, 1, .96] };
    for (let k = 0; k < ring.length - 1; k += 8) for (let o = 0; o < os.length - 1; o++) {
      const part = ring.slice(k, k + 9); if (part.length < 2) continue;
      for (let j = 0; j < part.length - 1; j++) {
        const pts = [[part[j], os[o]], [part[j + 1], os[o]], [part[j + 1], os[o + 1]], [part[j], os[o + 1]]].map(([r, d]) => { const u = r[0] + r[2] * d, v = r[1] + r[3] * d; return { u, v, y: P.soil(u, v) }; });
        if (pts.every(p => p.u > P.DOCK.u0 - .1 && p.v > P.DOCK.v0 - 2 && p.v < P.DOCK.v1 + 2 && p.u < P.DOCK.u1 + 30)) continue;
        const my = (pts[0].y + pts[1].y + pts[2].y + pts[3].y) / 4, st = Math.abs(pts[0].y - pts[3].y) / (os[o + 1] - os[o]), mv = pts[0].v, mu = pts[0].u, beach = mv > v1 && mu < -108;
        const layer = my < -3 ? GL.MUD : beach && (my < .55 || os[o] > 10) ? GL.SAND : my < -.4 ? (st > .22 ? GL.STONE : GL.SAND) : st > .5 ? GL.STONE : GL.GRASS, sc = 8, [cx, cz] = toWorld(mu, mv), g = this.chunk(cx, cz).grd, a = g.n;
        for (const p of pts) { const [x, z] = toWorld(p.u, p.v), nx = -(P.soil(p.u + 1, p.v) - P.soil(p.u - 1, p.v)) / 2, nz = -(P.soil(p.u, p.v + 1) - P.soil(p.u, p.v - 1)) / 2, l = Math.hypot(nx, 1, nz); g.vert(x, p.y, z, nx / l, 1 / l, nz / l, tones.g); g.U.p3(p.u / sc, p.v / sc, layer); }
        // ring runs clockwise seen from above, so outward quads need this order
        g.tri(a, a + 1, a + 2); g.tri(a, a + 2, a + 3);
      }
    }
    const pav = (a, b, c, d) => { const y = (u, v) => H(u, v) + P.CURB, us = cuts(a, b, Math.abs(b - a) < 5 ? 5 : 40), vs = cuts(c, d, Math.abs(d - c) < 5 ? 5 : 40); for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) { const wide = Math.abs(b - a) > 5; this.gridQ(wide ? cuts(us[i], us[i + 1], 8) : [a, b], wide ? [c, d] : cuts(vs[j], vs[j + 1], 8), y, GL.WALK, wide ? (u, v) => [c < 0 ? (d - v) / 4 : (v - c) / 4, u / 4] : (u, v) => [a < 0 ? (b - u) / 4 : (u - a) / 4, v / 4]); } };
    for (const [a, b] of [[u0, -92], [92, u1]]) { pav(a, b, v0, v0 + ix); pav(a, b, v1 - ix, v1); this.kerb(a, v0 + ix, b, v0 + ix, (u, v) => H(u, v) + P.CURB, .5, GL.APRON); this.kerb(b, v1 - ix, a, v1 - ix, (u, v) => H(u, v) + P.CURB, .5, GL.APRON); }
    pav(u0, u0 + ix, v0 + ix, v1 - ix); pav(u1 - ix, u1, v0 + ix, v1 - ix); this.kerb(u0 + ix, v1, u0 + ix, v0, (u, v) => H(u, v) + P.CURB, .5, GL.APRON); this.kerb(u1 - ix, v0, u1 - ix, v1, (u, v) => H(u, v) + P.CURB, .5, GL.APRON);
    // container quay
    const D = P.DOCK, dy = () => .66; for (let a = D.v0; a < D.v1 - 1; a += 40) this.gridQ(cuts(D.u0, D.u1, 10), cuts(a, Math.min(a + 40, D.v1), 10), dy, GL.APRON, (u, v) => [u / 10, v / 10], [.92, .92, .9]);
    for (let a = D.v0; a < D.v1 - 1; a += 40) this.kerb(D.u1, Math.min(a + 40, D.v1), D.u1, a, dy, 9, GL.STONE); this.kerb(D.u1, D.v0, D.u0, D.v0, dy, 9, GL.STONE); this.kerb(D.u0, D.v1, D.u1, D.v1, dy, 9, GL.STONE);
  }
  bridges() {
    const { cuts } = this;
    for (const b of P.BRIDGES) {
      const dY = u => P.deckY(b, clamp(u, -92, 92)), us = cuts(-92, 92, 5);
      for (const s of [-1, 1]) {
        const a = b.v + s * b.rw, z = b.v + s * b.hw, y = u => dY(u) + P.CURB;
        this.gridQ(us, s > 0 ? [a, z] : [z, a], u => y(u), GL.WALK, (u, v) => [Math.abs(v - a) / 4, u / 4]);
        s > 0 ? this.kerb(92, a, -92, a, y, .3, GL.APRON) : this.kerb(-92, a, 92, a, y, .3, GL.APRON);
        s > 0 ? this.kerb(-92, z, 92, z, y, 1.25, GL.APRON) : this.kerb(92, z, -92, z, y, 1.25, GL.APRON);
        // railings
        for (let k = 0; k < us.length - 1; k++) {
          const p = toWorld(us[k], z - s * .15), q = toWorld(us[k + 1], z - s * .15), y0 = y(us[k]), y1 = y(us[k + 1]), g = this.chunk(p[0], p[1]).det, col = { cable: 0xe9e4d2, stone: 0xb9b09a, truss: 0x2f6f68, arch: 0xd8d4c6, barrier: 0xc8d2d0 }[b.style];
          if (b.style === 'stone') { g.quad([p[0], y0, p[1]], [q[0], y1, q[1]], [q[0], y1 + 1, q[1]], [p[0], y0 + 1, p[1]], col); g.quad([q[0], y1, q[1]], [p[0], y0, p[1]], [p[0], y0 + 1, p[1]], [q[0], y1 + 1, q[1]], col); g.bar([p[0], y0 + 1, p[1]], [q[0], y1 + 1, q[1]], .16, col); }
          else { g.bar([p[0], y0 + 1.05, p[1]], [q[0], y1 + 1.05, q[1]], .06, col); g.bar([p[0], y0 + .55, p[1]], [q[0], y1 + .55, q[1]], .035, col); g.bar([p[0], y0, p[1]], [p[0], y0 + 1.05, p[1]], .05, col); }
          if (k % 5 === 2) { const lp = toWorld(us[k], z - s * .35), g2 = this.chunk(lp[0], lp[1]).det; g2.cyl(lp[0], y0, y0 + 5.2, lp[1], .1, .06, 6, 0x33413f); g2.ball(lp[0], y0 + 5.35, lp[1], .26, 8, 0xffe2b0, 1); this.glow(lp[0], y0 + 5.35, lp[1], 0xffb86a, 3.4); this.lightPool(us[k], z - s * 4, 7, 0xff9d4a, dY(us[k]) + .12); }
        }
      }
      this.gridQ(us, [b.v - b.hw, b.v + b.hw], u => dY(u) - 1.05, GL.APRON, (u, v) => [u / 10, v / 10], [.6, .6, .6], true);
      const pil = (u, v, w, d, y0, y1, col) => { const [x, z] = toWorld(u, v); this.chunk(x, z).det.box(x, (y0 + y1) / 2, z, w, (y1 - y0) / 2, d, P.yawV(u, v), col); return [x, z]; };
      if (b.style === 'stone' || b.style === 'arch') for (const u of [-34, 0, 34]) pil(u, b.v, 1.6, b.hw - .5, -8, dY(u) - 1, 0xa79f8c);
      if (b.style === 'truss') {
        for (const u of [-34, 0, 34]) pil(u, b.v, 1.4, b.hw - .5, -8, dY(u) - 1, 0x8d8778);
        for (const s of [-1, 1]) for (let u = -80; u < 80; u += 10) { const v = b.v + s * (b.hw + .2), h = q => 1.2 + 6.2 * Math.sin((q + 80) / 160 * PI), a = toWorld(u, v), c = toWorld(u + 10, v), g = this.chunk(a[0], a[1]).det, A = [a[0], dY(u) + h(u), a[1]], C = [c[0], dY(u + 10) + h(u + 10), c[1]], A0 = [a[0], dY(u), a[1]], C0 = [c[0], dY(u + 10), c[1]], col = 0x2f6f68; g.bar(A, C, .3, col); g.bar(A0, A, .18, col); g.bar(u < 0 ? A0 : C0, u < 0 ? C : A, .14, col); g.bar(A0, C0, .3, col); }
      }
      if (b.style === 'cable') for (const u of [-46, 46]) {
        const tops = [];
        for (const s of [-1, 1]) { const v = b.v + s * (b.hw + 1.1), [x, z] = pil(u, v, 1.3, 1.1, -8, 46, 0xe9e4d2); tops.push([x, z, v]); this.glow(x, 47, z, 0xff5a3c, 5); for (let k = 1; k <= 8; k++) for (const d of [-1, 1]) { const uu = u + d * k * 5.4; if (Math.abs(uu) > 90) continue; const q = toWorld(uu, b.v + s * (b.hw - .1)); this.chunk(x, z).det.bar([x, 46 - k * 1.7, z], [q[0], dY(uu) + .2, q[1]], .07, 0xf4efe0, 0, 3); } }
        for (const yy of [22, 38]) { const a = tops[0], c = tops[1]; this.chunk(a[0], a[1]).det.bar([a[0], yy, a[1]], [c[0], yy, c[1]], .7, 0xe9e4d2); }
      }
      if (b.style === 'barrier') for (const u of [-48, -24, 0, 24, 48]) {   // the tidal barrier: steel hoods and gates
        pil(u, b.v + 3, 2.6, b.hw + 5, -8, dY(u) - 1.1, 0x9aa39f);
        for (const s of [-1, 1]) { const v = b.v + s * (b.hw + 4), [x, z] = toWorld(u, v), g = this.chunk(x, z).det, y = dY(u) - 1; g.cyl(x, y, y + 5, z, 3.1, 2.9, 14, 0xc4cfcd); g.ball(x, y + 5, z, 2.9, 14, 0xdfe8e4, 0, 1.25, true); g.box(x, y + 3.4, z, 3.05, .25, .8, P.yawV(u, v), 0xffcf6a, .8); this.glow(x, y + 9, z, 0xff5038, 3.4); }
      }
    }
    for (const u of [-36, -12, 12, 36]) { const b = P.BRIDGES[4], [x, z] = toWorld(u, b.v + b.hw + 5); (this.gates ||= []).push({ x, z, th: P.yawV(u, b.v) }); }
  }

  /* ---------- buildings ---------- */
  /** Upright wall running left to right as seen from outside. hb is the height it stands on. */
  wall(g, x0, z0, x1, z1, y0, y1, u0, u1, v0, v1, lay, seed, bias, col, hb) {
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, a = g.n, c = rgb(col);
    for (const [x, z, y, u, v] of [[x0, z0, y0, u0, v0], [x1, z1, y0, u1, v0], [x1, z1, y1, u1, v1], [x0, z0, y1, u0, v1]]) { g.vert(x, y, z, nx, 0, nz, c); g.U.p3(u, v, y - hb); g.Q.p4(lay, seed & 255, bias, 0); }
    g.quadI(a);
  }
  building(b) {
    const C = this.chunk(b.x, b.z), g = C.fac, d = C.det, c = Math.cos(b.th), s = Math.sin(b.th), R = rng(b.seed * 77 + b.id * 13 + 5), hw = b.w / 2, hd = b.d / 2;
    const W = (lx, lz) => [b.x + lx * c + lz * s, b.z - lx * s + lz * c], X = (lx, y, lz) => { const p = W(lx, lz); return [p[0], y, p[1]]; };
    const cs = [W(-hw, hd), W(hw, hd), W(hw, -hd), W(-hw, -hd)], col = rgb(b.col), top = b.y + b.h, bias = b.kind === 'ware' || b.kind === 'garage' ? 40 : b.kind === 'king' ? 120 : 70 + R() * 45, off = R.int(0, 3) / 4;
    const box = (lx, y, lz, a, e, f, co, em = 0, bot = false) => { const p = W(lx, lz); d.box(p[0], y, p[1], a, e, f, b.th, co, em, bot); };
    for (let k = 0; k < 4; k++) {
      const p = cs[k], q = cs[(k + 1) % 4], len = k % 2 ? b.d : b.w, mods = Math.max(1, Math.round(len / MOD)), party = b.kind === 'shop' && k % 2 === 1; let y0 = b.y;
      if (b.y - b.yb > .3) this.wall(g, p[0], p[1], q[0], q[1], b.yb, b.y, 0, len / 12.8, 0, -.3, L.PLAIN, 0, 0, mixc(col, [.5, .48, .44], .6), b.y);
      if (b.gl >= 0) { const r = R.int(0, 1), only = (b.kind === 'ware' || b.kind === 'garage') && k % 2 === 1, lay = party || only || (b.kind === 'shop' && k === 2) ? L.PLAIN : b.gl; this.wall(g, p[0], p[1], q[0], q[1], y0, y0 + GF, off, off + mods / 4, (r + 1) / 2 - .002, r / 2 + .002, lay, b.seed + k * 31, bias, col, b.y); y0 += GF; }
      if (top - y0 > .2) { const fl = Math.max(1, Math.round((top - y0) / FLOOR)); this.wall(g, p[0], p[1], q[0], q[1], y0, top, off, off + mods / 4, 0, -fl / 4, party ? L.PLAIN : b.lay, b.seed + k * 31, bias, col, b.y); }
    }
    const roofQuad = (A, B, D, E, co) => { const a = g.n, ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = E[0] - A[0], vy = E[1] - A[1], vz = E[2] - A[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; for (const p of [A, B, D, E]) { g.vert(p[0], p[1], p[2], nx / l, ny / l, nz / l, rgb(co)); g.U.p3(p[0] / 12.8, p[2] / 12.8, 6); g.Q.p4(L.PLAIN, 0, 0, 0); } g.quadI(a); };
    if (b.roof === 'gable') {
      const rise = b.d * .2, o = .5, rc = b.lay === L.BRICK ? 0x8c5038 : 0x7d8c8c; roofQuad(X(-hw - o, top - .1, hd + o), X(hw + o, top - .1, hd + o), X(hw + o, top + rise, 0), X(-hw - o, top + rise, 0), rc); roofQuad(X(hw + o, top - .1, -hd - o), X(-hw - o, top - .1, -hd - o), X(-hw - o, top + rise, 0), X(hw + o, top + rise, 0), rc);
      for (const e of [-1, 1]) { const A = X(e * hw, top, e * hd), B = X(e * hw, top, -e * hd), D = X(e * hw, top + rise - .05, 0), a = g.n; for (const p of [A, B, D]) { g.vert(p[0], p[1], p[2], c * e, 0, -s * e, col); g.U.p3(0, 0, 6); g.Q.p4(L.PLAIN, 0, 0, 0); } g.tri(a, a + 1, a + 2); }
      for (let k = -1; k <= 1; k++) box(k * b.w * .3, top + rise + .25, 0, 1.4, .5, .9, 0x6a7474);
    } else if (b.roof === 'hip') {
      const o = .9, rise = 2.7, rl = Math.max(.6, hw - hd * .85), rc = b.rc, y = top - .15, A = X(-hw - o, y, hd + o), B = X(hw + o, y, hd + o), D = X(hw + o, y, -hd - o), E = X(-hw - o, y, -hd - o), R0 = X(-rl, y + rise, 0), R1 = X(rl, y + rise, 0);
      roofQuad(A, B, R1, R0, rc); roofQuad(D, E, R0, R1, rc); roofQuad(B, D, R1, R1, rc); roofQuad(E, A, R0, R0, rc); box(0, top - .3, 0, hw + .7, .12, hd + .7, 0xf0ead9, 0, true);
      box(0, b.y + 3.1, hd + 1.4, hw * .55, .12, 1.4, rc, 0, true); for (const e of [-1, 1]) box(e * hw * .5, b.y + 1.5, hd + 2.5, .13, 1.6, .13, 0xf0ead9); box(R.range(-.5, .5) * hw, b.y + 2.2, hd + .1, .5, .16, .1, 0xffd9a0, 1);
    } else {
      roofQuad(X(-hw, top, hd), X(hw, top, hd), X(hw, top, -hd), X(-hw, top, -hd), 0x9a988e);
      const ph = b.kind === 'shop' ? .85 : b.crown ? 1.3 : 1, t = .16, pc = mixc(col, [1, 1, .96], .25); box(0, top + ph / 2 - .1, hd - t + .12, hw + .06, ph / 2 + .1, t, pc); box(0, top + ph / 2 - .1, -hd + t, hw, ph / 2 + .1, t, pc); if (b.kind !== 'shop' || R.chance(.5)) for (const e of [-1, 1]) box(e * (hw - t), top + ph / 2 - .1, 0, t, ph / 2 + .1, hd, pc);
      this.roofStuff(b, R, box, d, W, top);
    }
    if (b.kind === 'shop') this.shopFront(b, R, box, d, C, W, X, hd, hw, top);
    else if (b.kind === 'apt') { const fl = Math.round((b.h - GF) / FLOOR); for (let k = 0; k <= fl; k++) for (const e of [-1, 1]) box(0, b.y + GF + k * FLOOR - .1, e * (hd + .42), hw - .2, .09, .45, 0xe4dfd0, 0, true); for (const e of [-1, 1]) for (const f of [-1, 1]) box(e * (hw - .1), b.y + b.h / 2 + 2, f * (hd + .2), .22, b.h / 2 - 2, .3, mixc(col, [.4, .3, .2], .25)); if (b.sg) this.blade(C, W(hw - .6, hd + .9), b.th + PI / 2, top - 8, 1.7, 6.4, R.int(0, 15), b); if (b.gl >= 0) box(0, b.y + GF - .5, hd + .9, hw, .1, .9, 0xcf5a36, 0, true); }
    else if (b.kind === 'tower' || b.kind === 'king' || b.kind === 'podium') {
      const fc = b.kind === 'king' ? 0xd8b765 : mixc(col, [.2, .27, .29], .45); for (const e of [-1, 1]) for (const f of [-1, 1]) box(e * hw, b.y + b.h / 2, f * hd, .32, b.h / 2, .32, fc);
      if (b.kind === 'king') for (const f of [-1, 1]) for (let k = -2; k <= 2; k++) { box(k * hw * .4, b.y + b.h / 2, f * (hd + .1), .18, b.h / 2, .28, fc); box(f * (hw + .1), b.y + b.h / 2, k * hd * .4, .28, b.h / 2, .18, fc); }
      else if (R.chance(.5)) { const st = R.pick([3, 4, 6]) * FLOOR; for (let y = b.y + (b.gl >= 0 ? GF : 0) + st; y < top - 2; y += st) for (const f of [-1, 1]) { box(0, y, f * (hd + .12), hw + .2, .2, .2, fc); box(f * (hw + .12), y, 0, .2, .2, hd + .2, fc); } }
      if (b.gl >= 0) { box(0, b.y + GF, hd + 1.3, hw * .5, .16, 1.4, fc, 0, true); box(0, b.y + GF - .2, hd + 1.3, hw * .46, .05, 1.2, 0xffe0ae, .8, true); }
      if (b.crown === 1) { const cc = R.pick([0xffd9a0, 0x9fe6dc, 0xffb27a, 0xe8f3ee]); for (const f of [-1, 1]) { box(0, top + .7, f * (hd + .2), hw + .2, .16, .1, cc, 1); box(f * (hw + .2), top + .7, 0, .1, .16, hd + .2, cc, 1); } if (b.h > 40 || b.y > 60) { const h = R.range(6, 16), p = W(0, 0); d.cyl(p[0], top, top + h, p[1], .35, .06, 6, 0x9aa5a3); this.glow(p[0], top + h, p[1], 0xff4030, 4.5); } }
      if (b.crown === 2) { const p = W(0, 0); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, r = hw * .92, q = [p[0] + Math.sin(a) * r, p[1] + Math.cos(a) * r]; d.bar([q[0], top - 2, q[1]], [p[0] + Math.sin(a) * r * 1.35, top + (k % 2 ? 11 : 18), p[1] + Math.cos(a) * r * 1.35], .7, 0xe9c25c, .75, 5); d.ball(p[0] + Math.sin(a) * r * 1.35, top + (k % 2 ? 11.4 : 18.6), p[1] + Math.cos(a) * r * 1.35, 1, 8, 0xffe9a8, 1); } this.glow(p[0], top + 14, p[1], 0xffc45a, 60); this.sign(C, W(0, hd + .5), b.th, top - 7, 12, 6, NAMED.king, 0, b); }
      if (b.kind === 'podium' && b.sg) this.board(C, W, b, R, top, hd, 9);
    } else if (b.kind === 'ware' || b.kind === 'garage') { for (let k = 0; k < 3; k++) box((k - 1) * b.w * .3, b.y + GF + .1, hd + .5, b.w * .11, .08, .6, 0x5b6463, 0, true); if (b.sg || b.name) this.sign(C, W(0, hd + .12), b.th, b.y + GF + 1.6, 7, 2.6, b.name ? NAMED[b.name] : R.pick([34, 37, 39, 47, 24]), 0, b); if (b.name) this.spotSign(b, W, hd); }
    else if (b.kind === 'police' || b.kind === 'clinic') { const f = b.kind === 'police'; this.sign(C, W(0, hd + .2), b.th, b.y + GF + .9, 11, 3.4, NAMED[b.kind], 0, b); box(0, b.y + GF - .1, hd + 2, 9, .16, 2.1, f ? 0x1d5a78 : 0x2a8f86, 0, true); for (const e of [-1, 1]) box(e * 8, b.y + GF / 2, hd + 3.6, .2, GF / 2, .2, 0xe9e6da); box(0, top + .2, hd + .15, hw, .22, .12, f ? 0x4fb3e8 : 0x6fe0c8, 1); }
  }
  spotSign(b, W, hd) { const p = W(0, hd + 3); this.glow(p[0], b.y + GF + 2.6, p[1], 0xffc98a, 7); }
  roofStuff(b, R, box, d, W, top) {
    const hw = b.w / 2 - 1, hd = b.d / 2 - 1; if (hw < 1.4 || b.crown === 2) return;
    if (b.kind === 'shop') {
      if (b.tk) { const p = W(R.range(-.4, .4) * hw, R.range(-.6, 0) * hd), co = R.pick([0x3f7f8a, 0x9aa7a5, 0x2f4f5a]); for (const e of [-1, 1]) for (const f of [-1, 1]) d.box(p[0] + e * .5, top + .5, p[1] + f * .5, .06, .5, .06, 0, 0x55605e); d.cyl(p[0], top + 1, top + 2.5, p[1], .8, .8, 10, co); d.cyl(p[0], top + 2.5, top + 2.75, p[1], .8, .2, 10, co); }
      if (R.chance(.5)) box(R.range(-.3, .3) * hw, top + 1.1, -hd * .6, 1.3, 1.1, 1.4, b.col);
      if (R.chance(.5)) for (let k = 0; k < 4; k++) box(R.range(-1, 1) * hw, top + .3, R.range(.2, .9) * hd, .3, .3, .3, R.pick([0x4f7a3c, 0x6b8f45, 0xb0603c]));
      if (R.chance(.35)) { const a = W(-hw * .8, hd * .3), q = W(hw * .8, hd * .3); d.bar([a[0], top + 1.9, a[1]], [q[0], top + 1.9, q[1]], .02, 0x333333); for (let k = 0; k < 6; k++) { const t = (k + .5) / 6, x = lerp(a[0], q[0], t), z = lerp(a[1], q[1], t); d.box(x, top + 1.45, z, .32, .42, .02, b.th, R.pick([0xe8e2d2, 0xd8563f, 0x4b8fa0, 0xe2b04a, 0x7a9a62])); } }
      if (R.chance(.4)) { const p = W(R.range(-1, 1) * hw, R.range(-1, 1) * hd); d.cyl(p[0], top, top + R.range(2.5, 5), p[1], .05, .03, 4, 0x4a5553); }
    } else {
      const n = b.kind === 'apt' ? 3 : 4; for (let k = 0; k < n; k++) box(R.range(-.75, .75) * hw, top + .8, R.range(-.7, .7) * hd, R.range(.8, 2.4), R.range(.5, 1.3), R.range(.8, 1.8), R.pick([0xaab2ae, 0x8f9996, 0xc9c6ba]));
      box(R.range(-.4, .4) * hw, top + 1.7, R.range(-.3, .3) * hd, Math.min(3, hw * .5), 1.7, Math.min(2.4, hd * .5), b.col);
      if (b.kind === 'apt') for (let k = 0; k < 2; k++) { const p = W(R.range(-.8, .8) * hw, R.range(-.5, .5) * hd); d.cyl(p[0], top + .6, top + 2.6, p[1], 1, 1, 10, 0x3f7f8a); }
    }
  }
  shopFront(b, R, box, d, C, W, X, hd, hw, top) {
    const y = b.y, main = !b.name, trim = mixc(rgb(b.col), [1, 1, .95], .45);
    box(0, top - .12, hd + .14, hw - .02, .14, .2, trim); box(0, y + GF - .06, hd + .12, hw - .02, .14, .18, trim);
    for (const e of [-1, 1]) box(e * (hw - .16), (y + top) / 2, hd + .05, .15, (top - y) / 2, .1, trim);
    if (b.aw && main) {
      const co = [0, 0xd8472f, 0x1f8a80, 0xf0b63c, 0x35607a, 0x5f8a3f, 0xe07a3a, 0xc9c2ae][b.aw], n = 8, pr = 1.75, y1 = y + 3.55, y0 = y + 2.85;
      for (let k = 0; k < n; k++) { const a = -hw + .15 + (b.w - .3) * k / n, e = a + (b.w - .3) / n, cc = k % 2 ? 0xf5efdd : co; d.quad(X(a, y0, hd + pr), X(e, y0, hd + pr), X(e, y1, hd + .05), X(a, y1, hd + .05), cc); d.quad(X(a, y1, hd + .05), X(e, y1, hd + .05), X(e, y0, hd + pr), X(a, y0, hd + pr), mixc(rgb(cc), [0, 0, 0], .35), .1); d.quad(X(a, y0 - .28, hd + pr), X(e, y0 - .28, hd + pr), X(e, y0, hd + pr), X(a, y0, hd + pr), cc); }
    } else box(0, y + 3.5, hd + .75, hw - .1, .07, .75, 0xb8b2a0, 0, true);
    if (b.sg) this.sign(C, W(0, hd + (b.name ? .5 : .3)), b.th, y + GF + (b.name ? .95 : .72), Math.min(b.w - .5, b.name ? 6 : 4.2), b.name ? 2.2 : 1.5, b.name ? NAMED[b.name] : 8 + (b.id * 7 + b.seed) % (SIGN_N - 10), R.chance(.05) ? .95 : .4, b);
    if (b.name) { this.spotSign(b, W, hd); box(0, y + 3.4, hd + .9, hw - .1, .05, .8, 0xffd9a0, .9, true); }
    if (R.chance(b.dist === 'E' ? .62 : b.dist === 'G' ? .5 : .3) && b.h > 9) this.blade(C, W(hw - .5, hd + .75), b.th + PI / 2, y + GF + 1.6 + R.range(0, 1.6), 1.15, 3.45, R.int(0, 15), b);
    for (let k = 0; k < 3; k++) if (R.chance(.42)) { const lx = R.range(-.8, .8) * hw, yy = y + GF + FLOOR * R.int(0, Math.max(0, b.fl - 2)) + .5; const hid = b.sg && yy < y + GF + 2.4 && Math.abs(lx) < Math.min(b.w - .5, b.name ? 6 : 4.2) / 2 + .5; if (yy < top - 1 && !hid) { box(lx, yy, hd + .28, .42, .3, .2, 0xcfcfc6); box(lx - .08, yy, hd + .49, .2, .2, .01, 0x4d5452); } }
    if (R.chance(.35)) box(-hw + .5, (y + top) / 2, hd + .1, .05, (top - y) / 2, .05, 0x6d7672);
  }
  sign(C, p, th, y, w, h, k, fl, b) { const g = C.sgn, c = Math.cos(th), s = Math.sin(th), [u, v, du, dv] = SIGN_UV.sign(k), a = g.n; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.vert(p[0] + i * w / 2 * c, y + j * h / 2, p[1] - i * w / 2 * s, s, 0, c, [1, 1, 1]); g.V.p1(u + (i + 1) / 2 * du); g.V.p1(v + (j + 1) / 2 * dv); g.F.p1(fl); } g.quadI(a); C.det.box(p[0] - s * .09, y, p[1] - c * .09, w / 2 + .06, h / 2 + .06, .07, th, 0x3a4240); if (hash2(k, p[0]) < .5) this.glow(p[0] + s * .6, y, p[1] + c * .6, [[.9, .55, .3], [.35, .8, .72], [.95, .75, .4]][k % 3], w * 1.15); }
  blade(C, p, th, y, w, h, k, b) { const g = C.sgn, [u, v, du, dv] = SIGN_UV.blade(k); for (const f of [0, PI]) { const c = Math.cos(th + f), s = Math.sin(th + f), a = g.n; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.vert(p[0] + i * w / 2 * c + s * .1, y + j * h / 2, p[1] - i * w / 2 * s + c * .1, s, 0, c, [1, 1, 1]); g.V.p1(u + (i + 1) / 2 * du); g.V.p1(v + (j + 1) / 2 * dv); g.F.p1(k === 3 ? .97 : .3); } g.quadI(a); } C.det.box(p[0], y, p[1], w / 2 + .05, h / 2 + .05, .085, th, 0x2f3735); if (k % 2) this.glow(p[0], y, p[1], [[1, .5, .32], [.4, .9, .78]][(k >> 1) % 2], h * 1.1); }
  board(C, W, b, R, top, hd, w) { const p = W(R.range(-.2, .2) * b.w, hd - 1.2), h = w / 2, y = top + 1.6 + h / 2, k = R.int(0, 7), [u, v, du, dv] = SIGN_UV.ad(k), g = C.sgn, c = Math.cos(b.th), s = Math.sin(b.th), a = g.n; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.vert(p[0] + i * w / 2 * c + s * .16, y + j * h / 2, p[1] - i * w / 2 * s + c * .16, s, 0, c, [1, 1, 1]); g.V.p1(u + (i + 1) / 2 * du); g.V.p1(v + (j + 1) / 2 * dv); g.F.p1(.2); } g.quadI(a); C.det.box(p[0], y, p[1], w / 2 + .12, h / 2 + .12, .12, b.th, 0x37413f); for (const e of [-.35, .35]) C.det.box(p[0] + e * w * c, top + .9, p[1] - e * w * s, .1, .95, .1, b.th, 0x37413f); }

  /* ---------- lights on the ground ---------- */
  lightPool(u, v, r, col, y) { const [x, z] = toWorld(u, v); this.pool2(x, z, r, col, y); }
  pool2(x, z, r, col, y) {
    const g = this.pool, c = rgb(col), a = g.n, n = 2;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const X = x + (i / n * 2 - 1) * r, Z = z + (j / n * 2 - 1) * r; let yy = y; if (y === undefined) { const q = P.ground(X, Z); yy = q.h > -1.4 ? q.h + .14 : P.ground(x, z).h + .14; } g.vert(X, yy, Z, 0, 1, 0, c); g.V.p1(i / n); g.V.p1(j / n); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = a + j * (n + 1) + i; g.tri(k + n + 1, k + n + 2, k + 1); g.tri(k + n + 1, k + 1, k); }
  }
  lights() {
    for (const p of P.PROPS) if (p.t === 'lamp') {
      const f = 1.55 * p.s, h = 5.6 * p.s, x = p.x + Math.sin(p.th) * f, z = p.z + Math.cos(p.th) * f, warm = P.districtAt(p.x, p.z), co = warm === 'G' || warm === 'S' ? 0xffd2a0 : 0xffa552;
      p.h0 = this.halo.p.length / 3; this.glow(x, p.y + h - .1, z, co, 4.2 * p.s); this.pool2(p.x + Math.sin(p.th) * 2.6, p.z + Math.cos(p.th) * 2.6, 8.4 * p.s, co);
    }
    const mk = (o, mat) => { const g = new T.BufferGeometry(); for (const [k, v, n] of o) g.setAttribute(k, new T.BufferAttribute(new Float32Array(v), n)); const m = new T.Points(g, mat); m.frustumCulled = false; m.renderOrder = 6; this.scene.add(m); return m; };
    this.haloMat = haloMaterial(false); this.halos = mk([['position', this.halo.p, 3], ['aCol', this.halo.c, 3], ['aSz', this.halo.s, 1]], this.haloMat);
    const sp = [], sc = [], ss = [], sg = [], sd = [];
    for (const p of P.PROPS) if (p.t === 'signal') { p.h0 = sp.length / 3; const n = P.NODES[p.n], fx = Math.sin(p.th), fz = Math.cos(p.th); for (let k = 0; k < 3; k++) { sp.push(p.x + fx * .24, p.y + 3.9 - k * .42 + .02, p.z + fz * .24); sc.push(...[[1, .16, .08], [1, .62, .1], [.12, 1, .62]][k]); ss.push(1.5); sg.push(n.i * 5 + n.j * 7, p.ax, k, 0); sd.push(fx, 0, fz); } }
    this.sigMat = haloMaterial(true); this.sigs = mk([['position', sp, 3], ['aCol', sc, 3], ['aSz', ss, 1], ['aSig', sg, 4], ['aDir', sd, 3]], this.sigMat);
    const m = new T.Mesh(this.pool.geometry(), poolMaterial()); m.frustumCulled = false; m.renderOrder = 3; m.matrixAutoUpdate = false; this.scene.add(m); this.pools = m; this.pool = null;
  }
  /** Strings of paper lanterns over the narrow streets of the old town and the market. */
  lanterns() {
    const R = rng(808), cols = [0xe8472e, 0xffb13a, 0x2fae9d, 0xf5e6c0, 0xe8472e, 0xff8a3c];
    const str = (u0, v0, u1, v1, y, n, sag = 1.1) => { const a = toWorld(u0, v0), b = toWorld(u1, v1); let pr = null; for (let k = 0; k <= n + 1; k++) { const t = k / (n + 1), x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), yy = y - Math.sin(t * PI) * sag, d = this.chunk(x, z).det; if (pr) d.bar(pr, [x, yy, z], .018, 0x2a2622, 0, 3); pr = [x, yy, z]; if (k && k <= n) { const c = R.pick(cols); d.cyl(x, yy - .62, yy - .3, z, .15, .27, 7, c, 1, false); d.cyl(x, yy - .3, yy - .06, z, .27, .13, 7, c, 1); if (k % 2) this.glow(x, yy - .35, z, c, 2.1); } } };
    for (const e of P.EDGES) {
      if (e.bridge || e.hw > 7) continue; const A = P.NODES[e.a], d1 = e.ax ? P.cellDist(A.i - 1, A.j) : P.cellDist(A.i, A.j - 1), d2 = P.cellDist(A.i, A.j); if (!'QE'.includes(d1) || !'QE'.includes(d2)) continue;
      for (let c = e.c0 + e.ta + 14; c < e.c1 - e.tb - 10; c += 17) { if (R.chance(.25)) continue; const m = e.ax ? [e.k, c] : [c, e.k], y = H(...m) + 7.6, w = e.hw + P.SIDE - .1; e.ax ? str(e.k - w, c, e.k + w, c + R.range(-3, 3), y, 7) : str(c, e.k - w, c + R.range(-3, 3), e.k + w, y, 7); }
    }
    for (let u = -370; u < -100; u += 15) if (Math.abs(u + 305) > 12 && Math.abs(u + 225) > 12 && Math.abs(u + 160) > 10) str(u, 45 - 9.6, u + 2, 45 + 9.6, H(u, 40) + 5.4, 5, .9);
    for (let v = -10; v < 185; v += 16) if (Math.abs(v - 45) > 12 && Math.abs(v - 120) > 12) str(-225 - 9.6, v, -225 + 9.6, v + 2, H(-235, v) + 5.4, 5, .9);
    const mk = P.BLOCKS.find(b => b.market); for (let k = 0; k < 9; k++) { const v = mk.v0 + 6 + k * 7.4; str(mk.u0 + 4, v, (mk.u0 + mk.u1) / 2, v + 2, H(mk.u0 + 20, v) + 5.6, 8, .8); str((mk.u0 + mk.u1) / 2, v + 2, mk.u1 - 4, v, H(mk.u0 + 40, v) + 5.6, 8, .8); }
    const c = P.BLOCKS.find(b => b.market), pc = [(c.u0 + c.u1) / 2, 0]; for (let k = 0; k < 9; k += 2) { const p = toWorld(pc[0], c.v0 + 8 + k * 7.4), y = H(pc[0], c.v0 + 8 + k * 7.4); this.chunk(p[0], p[1]).det.cyl(p[0], y, y + 5.9, p[1], .11, .09, 6, 0x5a3a24); }
  }
  extras() {
    const R = rng(31), { cuts } = this;
    for (const s of P.STALLS) { const d = this.chunk(s.x, s.z).det, c = Math.cos(s.th), n = Math.sin(s.th), at = (a, b) => [s.x + a * c + b * n, s.z - a * n + b * c], co = [0xd8472f, 0x1f8a80, 0xf0b63c, 0x35607a, 0xe07a3a, 0x5f8a3f, 0xf3ead2][s.c]; for (const a of [-1.6, 1.6]) for (const b of [-.9, .9]) { const p = at(a, b); d.box(p[0], s.y + 1.25, p[1], .04, 1.25, .04, s.th, 0x6b5138); } d.box(s.x, s.y + .5, s.z, 1.6, .5, .75, s.th, 0x8c6a48); d.box(s.x, s.y + 1.03, s.z, 1.7, .04, .85, s.th, 0xd9c7a0); const X = (a, y, b) => { const p = at(a, b); return [p[0], y, p[1]]; }; for (const f of [-1, 1]) for (let k = 0; k < 6; k++) { const a = (-1.9 + k * .633) * f, b = a + .633 * f, cc = k % 2 ? 0xf5efdd : co; d.quad(X(a, s.y + 2.45, 1.25 * f), X(b, s.y + 2.45, 1.25 * f), X(b, s.y + 3, 0), X(a, s.y + 3, 0), cc, .12); d.quad(X(a, s.y + 3, 0), X(b, s.y + 3, 0), X(b, s.y + 2.45, 1.25 * f), X(a, s.y + 2.45, 1.25 * f), cc, .3); } for (let k = 0; k < 9; k++) { const p = at(-1.35 + k * .34, R.range(-.45, .45)); d.ball(p[0], s.y + 1.17, p[1], .13, 6, R.pick([0xe07a3a, 0xd8472f, 0x7a9a3c, 0xf0c24a, 0x9a4a5a])); } const p = at(0, 0); d.ball(p[0], s.y + 2.35, p[1], .12, 6, 0xfff0c8, 1); this.glow(p[0], s.y + 2.3, p[1], 0xffc070, 3.4); if (s.k < 2) this.pool2(p[0], p[1], 4.6, 0xffa552); if (s.k === 0) this.smoke.push([p[0], s.y + 1.3, p[1], .6]); }
    for (const e of P.EXTRA) {
      const C = this.chunk(e.x, e.z), d = C.det, y = e.gy;
      if (e.t === 'wall') { d.box(e.x, y + e.h / 2 - .5, e.z, .13, e.h / 2 + .5, e.len / 2, e.yaw, 0xe9e2cf); d.box(e.x, y + e.h, e.z, .2, .07, e.len / 2, e.yaw, 0xb0704a); }
      if (e.t === 'pool') { const th = P.yawU(e.u, e.v) - PI / 2; d.box(e.x, y + .02, e.z, e.w / 2 + .5, .06, e.d / 2 + .5, th, 0xe9e4d6); d.box(e.x, y + .05, e.z, e.w / 2, .06, e.d / 2, th, 0x3fc3c4, .35); }
      if (e.t === 'chimney') { d.cyl(e.x, y - 1, y + e.h, e.z, e.r * 1.25, e.r * .72, 12, 0xa3543c); d.cyl(e.x, y + e.h - 1.6, y + e.h, e.z, e.r * .92, e.r * .92, 12, 0x6f3626); for (const t of [.35, .62]) d.cyl(e.x, y + e.h * t, y + e.h * t + .5, e.z, e.r * lerp(1.3, .8, t), e.r * lerp(1.3, .8, t), 12, 0xd9c7a4); this.smoke.push([e.x, y + e.h, e.z, 2.2]); if (e.h > 30) this.glow(e.x, y + e.h + .5, e.z, 0xff4a30, 4); }
      if (e.t === 'dome') { d.cyl(e.x, y - .5, y + 2.6, e.z, e.r, e.r * .97, 20, 0xb0603f); d.ball(e.x, y + 2.6, e.z, e.r * .97, 20, 0x9c5237, 0, .72, true); d.cyl(e.x, y + 6.8, y + 8.2, e.z, .8, .6, 10, 0x7d3f2b); const a = R.range(0, 6); d.box(e.x + Math.sin(a) * e.r, y + 1.1, e.z + Math.cos(a) * e.r, .9, 1.2, .3, a, 0xff8a3c, .9); this.glow(e.x + Math.sin(a) * (e.r + .6), y + 1.2, e.z + Math.cos(a) * (e.r + .6), 0xff7a2c, 6); this.smoke.push([e.x, y + 8.2, e.z, 1.2]); }
      if (e.t === 'bricks') d.box(e.x, y + e.h / 2, e.z, 1.1, e.h / 2, .7, e.th, 0xb4634a);
      if (e.t === 'pond') { const n = 26, m = [e.x, y + .05, e.z]; d.cyl(e.x, y - .4, y + .22, e.z, e.r + .9, e.r + .7, n, 0xa8a08c, 0, false); for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; d.quad(m, [e.x + Math.sin(a) * (e.r + .7), y + .12, e.z + Math.cos(a) * (e.r + .7)], [e.x + Math.sin(b) * (e.r + .7), y + .12, e.z + Math.cos(b) * (e.r + .7)], m, 0x1d5f5c, .05, [0, 1, 0]); } for (let k = 0; k < 40; k++) { const a = R() * TAU, r = Math.sqrt(R()) * e.r * .92; d.cyl(e.x + Math.sin(a) * r, y + .1, y + .17, e.z + Math.cos(a) * r, .55, .5, 7, R.pick([0x4f8a4a, 0x5f9a50, 0x3f7a44])); if (R.chance(.3)) d.ball(e.x + Math.sin(a) * r, y + .34, e.z + Math.cos(a) * r, .22, 6, 0xf6d3c8, .15); } }
      if (e.t === 'pavilion') { for (const a of [-1, 1]) for (const b of [-1, 1]) d.cyl(e.x + a * 3.4, y, y + 3.6, e.z + b * 3.4, .22, .2, 8, 0xb5402a); d.cyl(e.x, y - .3, y + .32, e.z, 5.6, 5.4, 4, 0xb9b09a); const roof = (r0, r1, y0, y1) => { for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, b = a + PI / 2; d.quad([e.x + Math.sin(a) * r0, y0, e.z + Math.cos(a) * r0], [e.x + Math.sin(b) * r0, y0, e.z + Math.cos(b) * r0], [e.x + Math.sin(b) * r1, y1, e.z + Math.cos(b) * r1], [e.x + Math.sin(a) * r1, y1, e.z + Math.cos(a) * r1], 0x2f6b5a); d.quad([e.x + Math.sin(b) * r0, y0, e.z + Math.cos(b) * r0], [e.x + Math.sin(a) * r0, y0, e.z + Math.cos(a) * r0], [e.x + Math.sin(a) * r1, y1, e.z + Math.cos(a) * r1], [e.x + Math.sin(b) * r1, y1, e.z + Math.cos(b) * r1], 0x6b3b26, .15); } }; roof(7.2, 3, y + 3.3, y + 5); roof(4.2, .1, y + 5, y + 7.2); this.glow(e.x, y + 3, e.z, 0xffb060, 9); this.pool2(e.x, e.z, 7, 0xffa552, y + .4); }
      if (e.t === 'mast') { for (const a of [0, 2.09, 4.19]) d.bar([e.x + Math.sin(a) * 1.6, y, e.z + Math.cos(a) * 1.6], [e.x + Math.sin(a) * .25, y + e.h, e.z + Math.cos(a) * .25], .12, 0xd8583c); for (let k = 0; k < 12; k++) { const t = k / 12, r = lerp(1.6, .25, t), r2 = lerp(1.6, .25, t + 1 / 12), yy = y + t * e.h, a = k * 2.09; d.bar([e.x + Math.sin(a) * r, yy, e.z + Math.cos(a) * r], [e.x + Math.sin(a + 2.09) * r2, yy + e.h / 12, e.z + Math.cos(a + 2.09) * r2], .06, 0xf0eadb); } this.glow(e.x, y + e.h + .4, e.z, 0xff3a28, 9); this.glow(e.x, y + e.h * .55, e.z, 0xff3a28, 6); }
      if (e.t === 'kites') for (let k = 0; k < 9; k++) this.kites.push({ x: e.x + R.range(-20, 20), z: e.z + R.range(-20, 20), y: y + R.range(22, 48), c: R.int(0, 5), p: R() * 9 });
      if (e.t === 'court') { const y0 = (u, v) => H(u, v) + P.CURB + .03; this.gridQ(cuts(e.u - 13, e.u + 13, 7), cuts(e.v - 7.5, e.v + 7.5, 5), y0, GL.COURT, (u, v) => [(u - e.u + 13) / 26, (v - e.v + 7.5) / 15]); for (const s of [-1, 1]) { const p = toWorld(e.u + s * 12.6, e.v); d.cyl(p[0], y, y + 3.4, p[1], .1, .1, 6, 0x33413f); const q = toWorld(e.u + s * 12, e.v); d.box(q[0], y + 3.4, q[1], .06, .55, .9, P.yawV(e.u, e.v), 0xf4efdf); } }
      if (e.t === 'arch') { const a = toWorld(e.u - 5, e.v), b = toWorld(e.u + 5, e.v); for (const p of [a, b]) { d.cyl(p[0], y - .2, y + 6.2, p[1], .34, .28, 8, 0xc2321f); d.cyl(p[0], y - .2, y + .7, p[1], .5, .46, 8, 0x5a4634); } d.bar([a[0], y + 5.9, a[1]], [b[0], y + 5.9, b[1]], .22, 0xc2321f); const th = P.yawU(e.u, e.v) - PI / 2, m = toWorld(e.u, e.v); for (const f of [0, PI]) this.sign(C, [m[0] + Math.sin(th + f) * .32, m[1] + Math.cos(th + f) * .32], th + f, y + 5, 6.4, 1.9, NAMED.market, .3, e); }
    }
    for (const c of P.CONTAINERS) { const d = this.chunk(c.x, c.z).det, co = [0xb5452f, 0x2a6f7f, 0xd39a35, 0x3f7a4f, 0x8d9896, 0x7a3b2a, 0x35597a, 0xe3dcc8][c.c]; d.box(c.x, c.y, c.z, 1.2, 1.28, 6, c.th, co); const S = Math.sin(c.th), K = Math.cos(c.th), dk = mixc(rgb(co), [0, 0, 0], .14); for (let k = 0; k < 9; k++) { const o = -5.3 + k * 1.33; for (const f of [-1, 1]) d.box(c.x + S * o + K * 1.21 * f, c.y, c.z + K * o - S * 1.21 * f, .03, 1.16, .3, c.th, dk); } for (const f of [-1, 1]) { d.box(c.x + S * 6.02 * f, c.y, c.z + K * 6.02 * f, 1.1, 1.18, .03, c.th, dk); for (const g of [-.4, .4]) d.box(c.x + S * 6.06 * f + K * g, c.y, c.z + K * 6.06 * f - S * g, .04, 1.1, .03, c.th, 0xd9d5c6); } }
  }
  landmarks() {
    const d0 = (x, z) => this.chunk(x, z).det;
    // jetties
    for (const p of P.PLATS) if (p.t === 'jetty') { const { cuts } = this; this.gridQ(cuts(p.u0, p.u1, 6), [p.v0, p.v1], () => p.y, GL.WOOD, (u, v) => [v / 4, u / 4]); const y = () => p.y; this.kerb(p.u0, p.v1, p.u1, p.v1, y, .35, GL.WOOD); this.kerb(p.u1, p.v0, p.u0, p.v0, y, .35, GL.WOOD); this.kerb(p.u1, p.v1, p.u1, p.v0, y, .35, GL.WOOD); this.kerb(p.u0, p.v0, p.u0, p.v1, y, .35, GL.WOOD); for (let u = p.u0 + 1; u <= p.u1; u += 7) for (const v of [p.v0 + .2, p.v1 - .2]) { const [x, z] = toWorld(u, v); d0(x, z).cyl(x, -7, p.y + .75, z, .17, .15, 6, 0x5a4634); } }
    // Pim's houseboat
    { const [x, z] = toWorld(-29, 9.6); this.houseboat(d0(x, z), x, z, P.yawV(-29, 9.6) - PI / 2); }
    // Auntie Kwan's noodle boat
    { const q = P.SITES.kwanBoat; this.noodleBoat(d0(q.x, q.z), q.x, q.z, q.yaw); }
    // moored boats
    const R = rng(5150); for (const p of P.PLATS) if (p.t === 'jetty') for (const s of [-1, 1]) { const u = p.u1 < 0 ? p.u1 - 6 - R() * 5 : p.u0 + 6 + R() * 5, v = s < 0 ? p.v0 - 1.9 : p.v1 + 1.9; if (Math.abs(v - 4) < 21 || R.chance(.2) || Math.abs(v - 75) < 9) continue; const [x, z] = toWorld(u, v); this.hull(d0(x, z), x, -1.35, z, P.yawU(u, v), 1, 3.4, .75, R.pick([0xb5452f, 0x2a6f7f, 0xd39a35, 0xf0e6cc]), 0xf0e6cc); }
    // cranes on the container quay and the ship they serve
    for (const v of [165, 235, 310]) { const u = P.DOCK.u1 - 9, [x, z] = toWorld(u, v), th = P.yawU(u, v), d = d0(x, z), c = Math.cos(th), n = Math.sin(th), at = (a, y, b) => [x + a * c + b * n, y, z - a * n + b * c], co = 0xd9562f, y = .66; for (const a of [-7, 7]) for (const b of [-6, 6]) { d.bar(at(a, y, b), at(a * .8, 27, b), .6, co); } for (const b of [-6, 6]) { d.bar(at(-7, y + 9, b), at(7, y + 9, b), .4, co); d.bar(at(-5.6, 27, b), at(5.6, 27, b), .5, co); } for (const a of [-5.6, 5.6]) d.bar(at(a, 27, -6), at(a, 27, 6), .5, co); for (const a of [-1.6, 1.6]) d.bar(at(a, 28, -24), at(a, 28, 40), .5, co); d.bar(at(0, 27, 0), at(0, 42, 2), .5, co); d.bar(at(0, 42, 2), at(0, 28.5, 38), .14, 0xf0e6cc); d.bar(at(0, 42, 2), at(0, 28.5, -22), .14, 0xf0e6cc); d.box(...at(0, 26.3, 16), 1.6, 1.3, 1.6, th, 0xf0e6cc); d.bar(at(0, 25, 16), at(0, 13, 16), .06, 0x222222); d.box(...at(0, 11.7, 16), 6, 1.3, 1.2, th, 0x2a6f7f); this.glow(...at(0, 42.5, 2), 0xff3a28, 7); this.glow(...at(0, 27, 40), 0xff3a28, 5); this.glow(...at(-4, 26, 0), 0xffe2b8, 12); this.pool2(...[0, 2].map(k => at(-2, 0, 0)[k]), 16, 0xffdcb0, .8); }
    { const u = P.DOCK.u1 + 19, v = 240, [x, z] = toWorld(u, v), th = P.yawV(u, v), d = d0(x, z), c = Math.cos(th), n = Math.sin(th), at = (a, y, b) => [x + a * c + b * n, y, z - a * n + b * c]; this.hull(d, x, 1.4, z, th, 12, 74, 6, 0x7d2f22, 0xe9e2cf); const Q = rng(66); for (let b = -44; b < 52; b += 13.4) for (let a = -2; a <= 2; a++) { const h = Q.int(1, 4); for (let k = 0; k < h; k++) d.box(...at(a * 4.3, 6 + k * 2.6 + 1.3, b), 2, 1.27, 6.2, th, Q.pick([0xb5452f, 0x2a6f7f, 0xd39a35, 0x3f7a4f, 0x8d9896, 0x35597a])); } d.box(...at(0, 13, -60), 10, 8, 5, th, 0xf0ead9); d.box(...at(0, 18.6, -60), 11.5, 1.3, 5.6, th, 0x24393d, .25); d.cyl(...(q => [q[0], 20, 28, q[2]])(at(0, 0, -64)), 2, 1.7, 10, 0xd9562f); for (const k of [-60, 0, 60]) this.glow(...at(0, 24, k), 0xffd9a8, 9); }
    // elevated rail
    const Y = P.RAIL.y; for (const p of P.RAIL.piers) { const d = d0(p.x, p.z), th = P.yawV(P.RAIL.u, p.v); d.cyl(p.x, p.y - .5, p.y + Y - 1.4, p.z, .72, .72, 10, 0xb9b6aa); d.box(p.x, p.y + Y - 1, p.z, 3.2, .5, .9, th, 0xb0ada1, 0, true); }
    this.railY = v => { const a = v0 => H(P.RAIL.u, v0) + Y; return (a(clamp(v - 30, -430, 370)) + a(clamp(v, -430, 370)) + a(clamp(v + 30, -430, 370))) / 3; };
    for (let v = P.RAIL.v0; v < P.RAIL.v1; v += 12) { const e = Math.min(v + 12, P.RAIL.v1), a = toWorld(P.RAIL.u, v), b = toWorld(P.RAIL.u, e), y0 = this.railY(v), y1 = this.railY(e), d = d0(a[0], a[1]), th = Math.atan2(b[0] - a[0], b[1] - a[1]), c = Math.cos(th), n = Math.sin(th), P4 = (p, y, o, q) => [p[0] + o * c, y + q, p[1] - o * n]; const F = (o0, q0, o1, q1, co) => d.quad(P4(a, y0, o0, q0), P4(b, y1, o0, q0), P4(b, y1, o1, q1), P4(a, y0, o1, q1), co); F(2.7, -.5, 2.7, .75, 0xc2bfb2); F(-2.7, .75, -2.7, -.5, 0xc2bfb2); F(2.7, .75, 2.4, .75, 0xd6d2c4); F(2.4, .75, 2.4, 0, 0xa9a69a); F(2.4, 0, -2.4, 0, 0x7d7c74); F(-2.4, 0, -2.4, .75, 0xa9a69a); F(-2.4, .75, -2.7, .75, 0xd6d2c4); F(-2.7, -.5, 2.7, -.5, 0x8f8d83); for (const r of [-.72, .72]) d.bar(P4(a, y0, r, .16), P4(b, y1, r, .16), .07, 0x8c7a6a, 0, 4); }
    for (const v of P.RAIL.stations) { const [x, z] = toWorld(P.RAIL.u, v), th = P.yawV(P.RAIL.u, v), d = d0(x, z), y = this.railY(v), c = Math.cos(th), n = Math.sin(th), at = (a, yy, b) => [x + a * c + b * n, yy, z - a * n + b * c]; for (const s of [-1, 1]) { d.box(...at(s * 4.6, y + .3, 0), 1.8, .4, 17, th, 0xd9d3bf, 0, true); d.box(...at(s * 6.3, y + 1.2, 0), .1, .7, 17, th, 0x2a8f86); for (let k = -2; k <= 2; k++) d.box(...at(s * 5.8, y + 2.4, k * 7.5), .12, 1.9, .12, th, 0xe9e4d2); d.box(...at(s * 4.2, y + 4.4, 0), 2.6, .12, 18, th, 0x2a8f86, 0, true); d.box(...at(s * 4.4, y + 4.2, 0), .12, .05, 16, th, 0xfff0cc, 1, true); this.glow(...at(s * 4.4, y + 4, -8), 0xffe0ae, 7); this.glow(...at(s * 4.4, y + 4, 8), 0xffe0ae, 7); } }
  }
  /** Pim's home: a painted cabin on an old barge, with a roof garden, washing on the line and lights along the jetty. */
  houseboat(d, x, z, th) {
    const c = Math.cos(th), n = Math.sin(th), at = (a, y, b) => [x + a * c + b * n, y, z - a * n + b * c], box = (a, y, b, hx, hy, hz, col, e = 0) => d.box(...at(a, y, b), hx, hy, hz, th, col, e), st = P.SITES.start, near = (a => Math.hypot(a[0] - st.x, a[2] - st.z)), S = near(at(2, 0, 0)) < near(at(-2, 0, 0)) ? 1 : -1;
    const CREAM = 0xf6ecd6, TEAL = 0x1f8a80, DEEP = 0x14524e, CORAL = 0xe8563a, GOLD = 0xf2ae2e, WOOD = 0x8a6238; this.hull(d, x, -1.2, z, th, 3, 8.5, 1.5, 0x1f6b66, 0xf0e6cc);
    box(0, 1.1, 0, 2.3, 1.1, 5, CREAM); box(0, .34, 0, 2.34, .36, 5.04, TEAL); box(0, .72, 0, 2.38, .035, 5.08, DEEP); for (let y = .98; y < 2.1; y += .24) box(0, y, 0, 2.312, .011, 5.012, 0xcfbf98); for (const a of [-2.3, 2.3]) for (const b of [-5, 5]) box(a, 1.1, b, .08, 1.12, .08, DEEP);
    const pane = (a, b, w, end) => { const X = (q, y, r, hx, hy, hz, col, e) => (end ? box(r, y, q, hz, hy, hx, col, e) : box(q, y, r, hx, hy, hz, col, e)), s = Math.sign(a), o = v => a + s * v; X(o(.02), 1.32, b, .05, .5, w + .08, DEEP); X(o(.04), 1.32, b, .05, .43, w, 0xffd18a, .72); X(o(.055), 1.32, b, .05, .43, .022, DEEP); X(o(.055), 1.42, b, .05, .022, w, DEEP); for (const f of [-1, 1]) X(o(.05), 1.32, b + f * (w - .1), .05, .43, .1, CORAL, .16); X(o(.12), .79, b, .14, .035, w + .14, CREAM); X(o(.17), .9, b, .1, .09, w, 0xa3543c); for (let q = 0; q < 6; q++) { const r = b - w + .1 + q * (w * 2 - .2) / 5, p = end ? at(r, 1.03, o(.17)) : at(o(.17), 1.03, r); d.ball(p[0], p[1], p[2], .11, 5, [0x4a7a3c, 0x6f9c48][q % 2]); d.ball(p[0], p[1] + .1, p[2], .055, 4, [CORAL, GOLD, CREAM][q % 3]); } };
    for (const s of [-1, 1]) for (const b of s === S ? [-3.3, 3.3] : [-3.3, 0, 3.3]) pane(s * 2.3, b, .72); pane(5, 0, .8, true);
    // front door, awning and gangplank
    const D = S * 2.3; box(D + S * .03, 1, 0, .05, 1, .52, DEEP); box(D + S * .05, .98, 0, .05, .92, .44, CORAL); box(D + S * .07, 1.42, 0, .05, .17, .17, DEEP); box(D + S * .08, 1.42, 0, .05, .13, .13, 0xffd18a, .8); box(D + S * .1, .95, .3, .05, .05, .04, GOLD); box(D + S * .4, .02, 0, .26, .02, .4, GOLD);
    for (let k = 0; k < 8; k++) { const b0 = -1.2 + k * .3, b1 = b0 + .3, A = at(D, 2.14, b0), B = at(D, 2.14, b1), C = at(D + S * .95, 1.86, b1), E = at(D + S * .95, 1.86, b0), F = at(D + S * .95, 1.7, b1), H = at(D + S * .95, 1.7, b0), co = k % 2 ? CREAM : CORAL; for (const q of [[A, B, C, E], [E, C, B, A], [E, C, F, H], [H, F, C, E]]) d.quad(...q, co); }
    { const w = .5, A = at(S * 2.5, .02, -w), B = at(S * 2.5, .02, w), C = at(S * 4.9, -.56, w), E = at(S * 4.9, -.56, -w); d.quad(A, B, C, E, WOOD); d.quad(E, C, B, A, WOOD); for (let k = 1; k < 6; k++) { const f = k / 6; d.bar(at(S * (2.5 + 2.4 * f), .05 - .58 * f, -w), at(S * (2.5 + 2.4 * f), .05 - .58 * f, w), .025, 0xc9a26a); } for (const e of [-w, w]) d.bar(A.map((q, i) => q + (e < 0 ? 0 : B[i] - A[i])), E.map((q, i) => q + (e < 0 ? 0 : C[i] - E[i])), .05, 0x5a4634); }
    // life ring and tyres
    for (let k = 0; k < 12; k++) { const p = k / 12 * TAU, q = (k + 1) / 12 * TAU; d.bar(at(D + S * .1, 1.35 + Math.sin(p) * .3, 1.45 + Math.cos(p) * .3), at(D + S * .1, 1.35 + Math.sin(q) * .3, 1.45 + Math.cos(q) * .3), .07, k % 3 ? CREAM : CORAL, 0, 5); }
    for (const b of [-5.6, -2.4, 2.4, 4.6]) { this.tyre(d, at, th, S * 3.04, S * 3.26, -.3, b, .36); d.bar(at(S * 3.17, .04, b), at(S * 2.94, .34, b), .02, 0xc9b48a); }
    // roof: tin ridges, trim, garden, tank, stove pipe, parasol
    d.box(...at(0, 2.3, 0), 2.9, .1, 5.7, th, 0xc9482f, 0, true); for (let b = -5.4; b < 5.6; b += .6) box(0, 2.41, b, 2.88, .025, .06, 0xb23c26); for (const s of [-1, 1]) { box(s * 2.92, 2.29, 0, .05, .17, 5.76, CREAM); box(0, 2.29, s * 5.74, 2.97, .17, .05, CREAM); }
    for (const [a, b, w] of [[-1.7, -4.2, .8], [-1.7, -2.2, .8], [1.6, -4.4, .6]]) { box(a, 2.6, b, .42, .19, w, WOOD); box(a, 2.79, b, .37, .02, w - .06, 0x3b2c1e); for (let k = 0; k < 7; k++) { const p = at(a + (k % 2 ? .16 : -.16), 2.98, b - w + .14 + k * (w * 2 - .28) / 6); d.ball(...p, .2, 6, [0x5f8f45, 0x7aa050, 0x4a7a3c][k % 3]); if (k % 2) d.ball(p[0], p[1] + .2, p[2], .07, 5, k % 3 ? CORAL : GOLD); } }
    { const t = at(1.75, 0, 4.4); d.cyl(t[0], 2.4, 3.55, t[2], .58, .58, 14, 0x9fb3ae); d.cyl(t[0], 3.55, 3.72, t[2], .6, .16, 14, 0x86a09a); for (const y of [2.7, 3.2]) d.cyl(t[0], y, y + .05, t[2], .605, .605, 14, 0x6f8883); const s = at(-1.6, 0, 3.9); d.cyl(s[0], 2.3, 3.6, s[2], .1, .1, 8, 0x3a4344); d.cyl(s[0], 3.6, 3.74, s[2], .2, .06, 8, 0x2b3334); this.smoke.push([s[0], 3.8, s[2], .35]); }
    { const p = at(.2, 0, .6); d.cyl(p[0], 2.4, 4.5, p[2], .035, .035, 6, CREAM); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, b = (k + 1) / 10 * TAU, T0 = [p[0], 4.6, p[2]], A = [p[0] + Math.cos(a) * 1.35, 4.12, p[2] + Math.sin(a) * 1.35], B = [p[0] + Math.cos(b) * 1.35, 4.12, p[2] + Math.sin(b) * 1.35], co = k % 2 ? CREAM : TEAL; d.quad(T0, T0, B, A, co, 0, [0, 1, 0]); d.quad(A, B, T0, T0, co, 0, [0, -1, 0]); } box(1, 2.62, 1.3, .34, .03, .75, GOLD); box(1, 2.82, .62, .34, .24, .05, GOLD); for (const [a, b] of [[.72, .7], [1.28, .7], [.72, 2], [1.28, 2]]) box(a, 2.5, b, .025, .1, .025, WOOD); }
    // bow rail, rope, washing at the stern
    const R = [[2.42, 4.4], [1.95, 5.6], [1.42, 6.7], [.55, 7.9]]; for (const s of [-1, 1]) R.forEach(([a, b], k) => { d.bar(at(s * a, .1, b), at(s * a, 1.02, b), .035, CREAM); if (k) for (const y of [.58, 1.02]) d.bar(at(s * R[k - 1][0], y, R[k - 1][1]), at(s * a, y, b), .028, CREAM); }); d.bar(at(-.55, 1.02, 7.9), at(.55, 1.02, 7.9), .028, CREAM);
    { const r = at(.7, 0, 6); d.cyl(r[0], .04, .2, r[2], .34, .3, 10, 0xc9b48a); d.cyl(r[0], .2, .24, r[2], .16, .16, 8, 0x6b5a40); box(-.7, .24, 5.7, .32, .24, .32, 0xb0793e); box(-.7, .49, 5.7, .34, .02, .34, WOOD); }
    { const A = at(1.7, 2.1, -5.1), B = at(1.4, 1.95, -8); d.bar(at(1.4, 0, -8), at(1.4, 2.05, -8), .045, WOOD); d.bar(A, B, .012, 0xe9e4d2); [CORAL, CREAM, GOLD, 0x2f6f7f, CREAM].forEach((co, k) => { const f = .12 + k * .18, h = [.34, .26, .38, .3, .24][k]; box(1.7 - .3 * f, 2.05 - .15 * f - h, -5.1 - 2.9 * f, .015, h, .19, co); }); const t = at(-.6, 0, -6.6); d.cyl(t[0], .62, .68, t[2], .42, .42, 12, TEAL); d.cyl(t[0], .02, .62, t[2], .05, .05, 6, DEEP); for (const [a, b] of [[-1.35, -6.4], [.1, -7]]) { const q = at(a, 0, b); d.cyl(q[0], .02, .4, q[2], .18, .22, 8, CORAL); } d.ball(t[0], .8, t[2], .1, 7, 0xffd18a, 1); this.glow(t[0], .8, t[2], 0xffb060, 2.4); }
    // a string of small lights under the eaves
    for (let j = 0; j < 5; j++) { const b0 = -5.6 + j * 2.24; let p = at(S * 3.02, 2.1, b0); for (let k = 1; k <= 4; k++) { const f = k / 4, q = at(S * 3.02, 2.1 - Math.sin(f * PI) * .16, b0 + f * 2.24); d.bar(p, q, .009, 0x2a2622, 0, 3); d.ball(q[0], q[1] - .05, q[2], .038, 8, 0xffd9a0, 1); this.glow(q[0], q[1] - .05, q[2], 0xffb868, .6); p = q; } }
    this.glow(...at(S * 2.9, 1.65, 0), 0xffb060, 4.5); this.pool2(...[0, 2].map(k => at(S * 5.8, 0, 0)[k]), 2.6, 0xffb060, -.59);
  }
  /** An old tyre hung on a hull as a fender: a short tube with a face. */
  tyre(d, at, th, a0, a1, y, b, r) {
    const s = Math.sign(a1), N = [s * Math.cos(th), 0, -s * Math.sin(th)], p = (k, q, a) => at(a, y + Math.sin(k / 12 * TAU) * q, b + Math.cos(k / 12 * TAU) * q); d.bar(at(a0, y, b), at(a1, y, b), r, 0x1d2223, 0, 12);
    for (let k = 0; k < 12; k++) { d.quad(p(k, r, a1), p(k + 1, r, a1), p(k + 1, r * .5, a1), p(k, r * .5, a1), 0x262c2d, 0, N); d.quad(p(k, r * .5, a1), p(k + 1, r * .5, a1), p(k + 1, r, a1), p(k, r, a1), 0x262c2d, 0, N); const q = at(a1 - s * .05, y, b); d.quad(q, q, p(k + 1, r * .52, a1 - s * .05), p(k, r * .52, a1 - s * .05), 0x0e1213, 0, N); d.quad(p(k, r * .52, a1 - s * .05), p(k + 1, r * .52, a1 - s * .05), q, q, 0x0e1213, 0, N); }
  }
  /** Auntie Kwan's kitchen: stock pots behind a counter, a striped canopy, lanterns and a sign you can read from the bank. */
  noodleBoat(d, x, z, th) {
    const c = Math.cos(th), n = Math.sin(th), at = (a, y, b) => [x + a * c + b * n, y, z - a * n + b * c], box = (a, y, b, hx, hy, hz, col, e = 0) => d.box(...at(a, y, b), hx, hy, hz, th, col, e), pot = (a, y0, y1, b, r, col, m = 12) => { const p = at(a, 0, b); d.cyl(p[0], y0, y1, p[2], r, r, m, col); return p; };
    const CREAM = 0xf6ecd6, TEAL = 0x1f8a80, RED = 0xd8432e, GOLD = 0xf2ae2e, WOOD = 0x7a5232, STEEL = 0xaeb8b6; this.hull(d, x, -1.25, z, th, 1.9, 6.6, 1.2, 0x8c3a26, 0xffd36b); const F = -.27;
    // canopy on posts, striped, with a scalloped edge
    for (const a of [-1.45, 1.45]) for (const b of [-3.7, 0, 3.7]) box(a, .85, b, .05, 1.14, .05, WOOD); for (const a of [-1.45, 1.45]) d.bar(at(a, 1.96, -3.9), at(a, 1.96, 3.9), .045, WOOD); d.bar(at(0, 2.42, -4), at(0, 2.42, 4), .05, WOOD);
    for (let k = 0; k < 16; k++) { const b0 = -4 + k * .5, b1 = b0 + .5, co = k % 2 ? CREAM : TEAL; for (const s of [-1, 1]) { const A = at(0, 2.46, b0), B = at(0, 2.46, b1), C = at(s * 2.05, 1.98, b1), E = at(s * 2.05, 1.98, b0), G1 = at(s * 2.06, 1.76, b1), G0 = at(s * 2.06, 1.76, b0), M0 = at(s * 2.06, 1.66, (b0 + b1) / 2); for (const q of [[A, B, C, E], [E, C, B, A], [E, C, G1, G0], [G0, G1, C, E]]) d.quad(...q, co); d.quad(G0, G1, M0, M0, co, 0, [s * c, 0, -s * n]); d.quad(M0, M0, G1, G0, co, 0, [s * c, 0, -s * n]); } }
    // counter on the jetty side
    box(-1.12, F + .5, 0, .3, .5, 2.7, 0xb5432c); for (let k = -5; k <= 5; k++) box(-1.425, F + .5, k * .5, .01, .5, .012, 0x7c2b1c); box(-1.16, F + 1.03, 0, .42, .035, 2.8, 0xd9b27a); box(-1.44, F + .1, 0, .02, .07, 2.7, GOLD);
    for (const b of [-2.3, -1.5, 1.3, 2.2]) { const p = at(-1.3, 0, b); d.cyl(p[0], F + 1.065, F + 1.15, p[2], .07, .13, 10, b > 0 ? CREAM : 0x2f6f7f); d.cyl(p[0], F + 1.15, F + 1.155, p[2], .11, .11, 10, 0xc98a3a); }
    for (const [b, co] of [[-.55, 0xb03a2a], [-.42, 0x5b7a38], [-.3, 0x3a2418], [2.55, 0xb03a2a]]) { const p = at(-1.2, 0, b); d.cyl(p[0], F + 1.065, F + 1.24, p[2], .035, .035, 7, co); d.cyl(p[0], F + 1.24, F + 1.32, p[2], .035, .014, 7, co); d.cyl(p[0], F + 1.32, F + 1.34, p[2], .02, .02, 6, CREAM); } { const p = at(-1.18, 0, .35); d.cyl(p[0], F + 1.065, F + 1.2, p[2], .07, .07, 8, STEEL); for (let k = 0; k < 6; k++) d.bar([p[0], F + 1.15, p[2]], [p[0] + Math.cos(k) * .06, F + 1.4, p[2] + Math.sin(k) * .06], .007, 0xc9a26a, 0, 3); }
    // kitchen: range, stock pots, steamers, shelf
    box(.75, F + .42, -.3, .42, .42, 2, 0x8f9a98); box(.75, F + .86, -.3, .45, .02, 2.05, STEEL); for (const b of [-1.6, -.6]) { pot(.75, F + .88, F + 1.36, b, .31, STEEL); pot(.75, F + 1.36, F + 1.385, b, .33, 0x8f9a98); const p = at(.75, F + 1.37, b); this.smoke.push([p[0], p[1] + .12, p[2], .55]); } for (let k = 0; k < 3; k++) pot(.75, F + .88 + k * .16, F + 1.02 + k * .16, .5, .3, 0xcaa06a, 14); pot(.75, F + 1.36, F + 1.4, .5, .27, 0xb98a52, 14); pot(.75, F + .88, F + .96, 1.3, .3, 0x2b3334); for (const b of [-1.6, -.6]) box(.33, F + .5, b, .01, .1, .2, 0xffa24a, .9);
    box(1.32, 1.28, -.3, .16, .02, 2, WOOD); for (let k = 0; k < 9; k++) { const p = at(1.3, 0, -2.05 + k * .43); if (k % 3 === 2) d.cyl(p[0], 1.3, 1.55, p[2], .06, .05, 7, [RED, GOLD, 0x5b7a38][(k / 3) | 0]); else for (let q = 0; q < 3; q++) d.cyl(p[0], 1.3 + q * .06, 1.36 + q * .06, p[2], .06, .11, 9, q % 2 ? CREAM : 0x9fd0cb); }
    { const g = at(1.1, 0, 2.4); d.cyl(g[0], F, F + .62, g[2], .19, .19, 10, 0x2f6f7f); d.cyl(g[0], F + .62, F + .74, g[2], .19, .07, 10, 0x2f6f7f); }
    // bow and stern: baskets of greens, crates, stools, a coil of rope
    for (const [a, b, r] of [[.5, 4.5, .32], [-.35, 4.8, .28], [.15, 5.4, .24]]) { const p = at(a, 0, b); d.cyl(p[0], F, F + .34, p[2], r * .8, r, 10, 0xc99a5a); for (let k = 0; k < 5; k++) d.ball(p[0] + Math.cos(k * 1.3) * r * .5, F + .42, p[2] + Math.sin(k * 1.3) * r * .5, r * .42, 5, [0x5f8f45, 0x86b058, RED][k % 3]); } box(-.5, F + .2, -4.5, .3, .2, .4, 0xb0793e); box(-.5, F + .58, -4.45, .28, .18, .36, 0x9a6a36); for (const [a, b] of [[.6, -4.3], [.45, -5]]) { const p = at(a, 0, b); d.cyl(p[0], F, F + .42, p[2], .2, .16, 8, RED); } { const p = at(0, 0, -5.7); d.cyl(p[0], F, F + .14, p[2], .26, .22, 9, 0xc9b48a); }
    // lanterns along both eaves, price boards, fenders and mooring lines
    for (let k = 0; k < 7; k++) { const b = -3.6 + k * 1.2; for (const s of [-1, 1]) { const p = at(s * 1.92, 0, b); d.bar([p[0], 1.98, p[2]], [p[0], 1.62, p[2]], .008, 0x2a2622, 0, 3); d.cyl(p[0], 1.34, 1.46, p[2], .1, .17, 9, k % 2 ? GOLD : RED, .9, false); d.cyl(p[0], 1.46, 1.58, p[2], .17, .1, 9, k % 2 ? GOLD : RED, .9); d.cyl(p[0], 1.58, 1.62, p[2], .06, .06, 6, 0x3a2418); if (s < 0) this.glow(p[0], 1.46, p[2], k % 2 ? 0xffb868 : 0xff7a4a, 1.5); } }
    for (const b of [-1.9, 1.9]) { box(-1.5, 1.42, b, .015, .2, .3, 0x23373a); for (let k = 0; k < 3; k++) box(-1.52, 1.52 - k * .1, b - .04, .004, .018, .2 - k * .03, CREAM); } for (const b of [-2.6, 2.6]) this.tyre(d, at, th, -1.93, -2.12, -.6, b, .3); for (const b of [-4.6, 4.6]) d.bar(at(-1.5, F + .1, b), at(-2.7, .05, Math.sign(b) * 1.5), .022, 0xc9b48a);
    this.sign(this.chunk(x, z), [x, z], th - PI / 2, 3.42, 4, 1.5, NAMED.noodle, .3, {}); for (const b of [-1.5, 1.5]) d.bar(at(.2, 2.42, b), at(.2, 4, b), .05, WOOD);
    this.glow(...at(-.2, 1.5, 0), 0xffa040, 7); this.pool2(...[0, 2].map(k => at(-3.6, 0, 0)[k]), 2.6, 0xffa04a, -.59);
  }
  /** Pointed boat hull with a flat deck. */
  hull(d, x, y, z, th, hw, hl, h, col, trim) {
    const c = Math.cos(th), n = Math.sin(th), at = (a, yy, b) => [x + a * c + b * n, y + yy, z - a * n + b * c], st = [[-1, .7, .1], [-.7, .92, 0], [0, 1, 0], [.5, .82, .04], [.8, .46, .2], [1, .04, .42]];
    for (let k = 0; k < st.length - 1; k++) { const [a, w, r] = st[k], [b, v, q] = st[k + 1]; for (const s of [-1, 1]) { const A = at(s * w * hw, h * (1 + r), a * hl), B = at(s * v * hw, h * (1 + q), b * hl), C = at(s * v * hw * .72, -h * .6, b * hl * .97), D = at(s * w * hw * .72, -h * .6, a * hl * .97), A2 = at(s * w * hw * 1.03, h * (.78 + r), a * hl), B2 = at(s * v * hw * 1.03, h * (.78 + q), b * hl); if (s < 0) { d.quad(D, C, B2, A2, col); d.quad(A2, B2, B, A, trim); } else { d.quad(C, D, A2, B2, col); d.quad(B2, A2, A, B, trim); } } const L1 = at(-w * hw, h * (.8 + r), a * hl), L2 = at(w * hw, h * (.8 + r), a * hl), L3 = at(v * hw, h * (.8 + q), b * hl), L4 = at(-v * hw, h * (.8 + q), b * hl); d.quad(L2, L1, L4, L3, 0xb08a5c, 0, [0, 1, 0]); d.quad(L1, L2, L3, L4, 0xb08a5c, 0, [0, 1, 0]); }
    const [a, w, r] = st[0]; d.quad(at(w * hw, h * (1 + r), a * hl), at(-w * hw, h * (1 + r), a * hl), at(-w * hw * .72, -h * .6, a * hl * .97), at(w * hw * .72, -h * .6, a * hl * .97), col); d.quad(at(-w * hw, h * (1 + r), a * hl), at(w * hw, h * (1 + r), a * hl), at(w * hw * .72, -h * .6, a * hl * .97), at(-w * hw * .72, -h * .6, a * hl * .97), col);
  }
  water() {
    const N = 640, w = 1420, h = 1240, x0 = -700, z0 = -610, d = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = x0 + (i + .5) / N * w, z = z0 + (j + .5) / N * h; d[j * N + i] = clamp((P.ground(x, z, -99).h + 8) / 10, 0, 1) * 255; }
    const t = new T.DataTexture(d, N, N, T.RedFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; U.tHgt.value = t; U.uHgt.value.set(x0, z0, w, h);
    const g = new T.PlaneGeometry(5200, 5200, 1, 1); g.rotateX(-PI / 2); const m = new T.Mesh(g, waterMaterial()); m.frustumCulled = false; m.renderOrder = 2; this.scene.add(m); this.sea = m;
  }
}
