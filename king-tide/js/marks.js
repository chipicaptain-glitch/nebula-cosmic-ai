// Things that mark places: floating paper lanterns, ripple rings, light columns, paper boats, crates and pick-ups.
import * as T from '../lib/three.module.min.js';
import * as P from './plan.js';
import { U, M, SKY } from './gfx.js';
import { Geo } from './geo.js';
import { G } from './state.js';
import { PI, TAU, hex, linc, smooth, clamp } from './util.js';

export const HUE = { story: 0xf2ae2e, goal: 0xe8563a, job: 0x2fb7a8, shop: 0xf3e3b8, race: 0xf2ae2e, danger: 0xe8563a };
const lin = Object.fromEntries(Object.entries(HUE).map(([k, v]) => [k, linc(hex(v))]));
const MAX = 40;
export const MODELS = {
  lantern(g) { const c = 0xffffff; for (let k = 0; k < 6; k++) { const a = k / 5 * PI, b = (k + 1) / 5 * PI; if (k < 5) g.cyl(0, -.42 * Math.cos(a), -.42 * Math.cos(b), 0, .1 + .3 * Math.sin(a), .1 + .3 * Math.sin(b), 12, c, .55, false); } g.cyl(0, .4, .5, 0, .13, .13, 10, 0x5a4636); g.cyl(0, -.5, -.4, 0, .13, .13, 10, 0x5a4636); g.cyl(0, -.86, -.5, 0, .012, .035, 5, c, .3); },
  boat(g) { const c = 0xfff4dc, d = 0xe9d8b2, e = .35; const A = [0, .3, .62], B = [0, .3, -.62], L = [.24, .24, 0], R = [-.24, .24, 0], K = [0, 0, .3], Q = [0, 0, -.3]; const both = (a, b, q) => { g.quad(a, b, q, q, c, e); g.quad(b, a, q, q, d, e); }; both(A, L, K); both(L, Q, K); both(L, B, Q); both(R, A, K); both(R, K, Q); both(B, R, Q); both([0, .1, .3], [0, .1, -.3], [0, .66, 0]); g.box(0, .56, 0, .012, .16, .1, 0, 0xe8563a, .5); },
  crate(g) { g.box(0, .3, 0, .46, .3, .36, 0, 0xb58a56, 0, true); for (const s of [-1, 1]) { g.box(s * .3, .3, 0, .05, .315, .375, 0, 0x7d5a34, 0, true); g.box(0, .3, s * .37, .1, .1, .01, 0, 0xf0b63c, .8); } },
  cash(g) { for (let k = 0; k < 3; k++) g.box((k - 1) * .02, .05 + k * .09, 0, .2, .04, .11, k * .2, 0x4f9a72, .25, true); g.box(0, .16, 0, .06, .15, .115, 0, 0xf3ead2, .3); },
  med(g) { g.box(0, .16, 0, .24, .16, .16, 0, 0xf6f1e4, .2, true); g.box(0, .34, 0, .1, .03, .03, 0, 0x33413f); g.box(0, .17, .165, .05, .11, .008, 0, 0xd8472f, .6); g.box(0, .17, .165, .11, .05, .008, 0, 0xd8472f, .6); g.box(0, .17, -.165, .05, .11, .008, 0, 0xd8472f, .6); g.box(0, .17, -.165, .11, .05, .008, 0, 0xd8472f, .6); },
  vest(g) { g.box(0, .3, 0, .22, .26, .1, 0, 0x2f6f86, .2, true); for (const s of [-1, 1]) g.box(s * .14, .6, 0, .05, .08, .09, 0, 0x2f6f86, .2); g.box(0, .3, .105, .15, .1, .012, 0, 0xf0b63c, .4); },
  ammo(g) { g.box(0, .13, 0, .24, .13, .15, 0, 0x5a6a48, .15, true); g.box(0, .28, 0, .25, .03, .16, 0, 0x7c8a5c, .15); g.box(0, .13, .155, .1, .05, .008, 0, 0xf0b63c, .5); },
  papers(g) { g.box(0, .04, 0, .2, .035, .27, 0, 0xc9954c, .25, true); g.box(0, .085, 0, .17, .01, .23, .08, 0xfff8e6, .35); g.box(0, .1, 0, .04, .01, .24, 0, 0xd8472f, .4); },
};
export class Marks {
  constructor(scene) {
    this.scene = scene; this.list = []; this.set = {}; for (const [k, f] of Object.entries(MODELS)) { const g = new Geo(); f(g); const m = new T.InstancedMesh(g.geometry(), M.detail, MAX); m.count = 0; m.frustumCulled = false; m.castShadow = k !== 'lantern'; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MAX * 3).fill(1), 3); scene.add(m); this.set[k] = m; }
    // ring on the ground and a soft column of light above it
    const ig = (pos, idx) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.setAttribute('iP', new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4)); g.setAttribute('iC', new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4)); g.instanceCount = 0; return g; }, tail = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`, o = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { ...U } };
    this.rg = ig([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], [0, 1, 2, 0, 2, 3]); this.ring = new T.Mesh(this.rg, new T.ShaderMaterial({ ...o, vertexShader: 'attribute vec4 iP,iC; varying vec2 v; varying vec4 vC; void main(){ v=position.xz; vC=iC; vec4 p=viewMatrix*vec4(iP.xyz+position*iP.w,1.); p.xyz*=.996; gl_Position=projectionMatrix*p; }', fragmentShader: `uniform float uTime,uNight; varying vec2 v; varying vec4 vC; void main(){ float r=length(v); if(r>1.) discard; float a=smoothstep(.05,0.,abs(r-.93))*.9; for(int k=0;k<2;k++){ float t=fract(uTime*.45+float(k)*.5); a+=smoothstep(.07,0.,abs(r-t*.9))*(1.-t)*.55; } a+=(1.-r)*.1; gl_FragColor=vec4(vC.rgb*a*vC.a*(1.15-.5*uNight),1.);${tail}` })); this.ring.frustumCulled = false; this.ring.renderOrder = 5; scene.add(this.ring);
    this.cg = ig([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3]); this.col = new T.Mesh(this.cg, new T.ShaderMaterial({ ...o, vertexShader: 'attribute vec4 iP,iC; varying vec2 v; varying vec4 vC; void main(){ v=position.xy; vC=iC; vec3 d=normalize(vec3(cameraPosition.x-iP.x,0.,cameraPosition.z-iP.z)); vec3 s=vec3(d.z,0.,-d.x); float w=iP.w*(1.+distance(cameraPosition,iP.xyz)*.006); gl_Position=projectionMatrix*viewMatrix*vec4(iP.xyz+s*position.x*w+vec3(0.,position.y*iC.a,0.),1.); }', fragmentShader: `uniform float uNight; varying vec2 v; varying vec4 vC; void main(){ float a=(1.-v.x*v.x); a*=a*pow(1.-v.y,1.7)*.34; gl_FragColor=vec4(vC.rgb*a*(1.2-.62*uNight),1.);${tail}` })); this.col.frustumCulled = false; this.col.renderOrder = 5; scene.add(this.col);
  }
  /** kind: colour name; model: which object floats there; r: ring size; tall: light column height. */
  add(o) { const m = { model: 'lantern', kind: 'story', r: 1.4, tall: 30, y: 0, bob: 1, spin: .8, ...o }; if (o.y === undefined) m.y = P.ground(m.x, m.z).h; this.list.push(m); return m; }
  remove(m) { const i = this.list.indexOf(m); if (i >= 0) this.list.splice(i, 1); }
  draw(cx, cz, far) {
    const n = {}; for (const k in this.set) n[k] = 0; let q = 0; const t = U.uTime.value, A = this.rg.attributes, B = this.cg.attributes, L = G.env.level;
    for (const m of this.list) {
      const d = Math.hypot(m.x - cx, m.z - cz); if (m.off || d > (m.tall ? 900 : 130)) continue; const y = Math.max(m.y, m.float === false ? -99 : L), c = m.col || lin[m.kind], s = this.set[m.model];
      if (s && n[m.model] < MAX && d < 220) { const h = m.model === 'lantern' ? 2.5 + (m.lift || 0) + Math.sin(t * 1.7 + m.x) * .12 : (m.bob ? .42 + Math.sin(t * 2.1 + m.x) * .08 : 0), k = m.model === 'lantern' ? 1.25 : m.size || 1; _m.makeRotationY(m.spin ? t * m.spin + m.x : m.yaw || 0); _m.scale(_v.set(k, k, k)); _m.setPosition(m.x, y + h, m.z); s.setMatrixAt(n[m.model], _m); s.setColorAt(n[m.model]++, m.model === 'lantern' ? _c.setRGB(c[0] * 1.3, c[1] * 1.3, c[2] * 1.3) : _c.setRGB(1, 1, 1)); }
      if (q < MAX && m.r) { A.iP.setXYZW(q, m.x, y + .07, m.z, m.r); A.iC.setXYZW(q, c[0], c[1], c[2], d < 200 ? 1 : 0); B.iP.setXYZW(q, m.x, y, m.z, Math.min(m.r * .6, 1.6)); B.iC.setXYZW(q, c[0] * (m.tall ? 1 : 0), c[1] * (m.tall ? 1 : 0), c[2] * (m.tall ? 1 : 0), m.tall || .01); q++; }
    }
    for (const k in this.set) { const s = this.set[k]; s.count = n[k]; s.visible = n[k] > 0; if (n[k]) { s.instanceMatrix.needsUpdate = true; s.instanceColor.needsUpdate = true; } } this.rg.instanceCount = this.cg.instanceCount = q; this.ring.visible = this.col.visible = q > 0; if (q) A.iP.needsUpdate = A.iC.needsUpdate = B.iP.needsUpdate = B.iC.needsUpdate = true;
  }
}
const _m = new T.Matrix4(), _v = new T.Vector3(), _c = new T.Color();
