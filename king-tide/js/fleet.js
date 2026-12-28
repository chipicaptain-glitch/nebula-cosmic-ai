// Draws every vehicle: one instanced mesh per type, shared wheels, headlight beams and lamp glows.
import * as T from '../lib/three.module.min.js';
import { U, SKY, M, patch } from './gfx.js';
import { buildModels, SPEC } from './models.js';
import { PI } from './util.js';

const CAP = { pocket: 26, meridian: 26, taxi: 18, kestrel: 14, vanta: 10, brawler: 14, mule: 20, parcel: 16, warden: 14, bastion: 6, bus: 6, putter: 18, gnat: 20, heron: 10, marlin: 8, harbor: 6 };
const inst = (n, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(T.DynamicDrawUsage); return a; };

export function carMaterial() {
  return patch(new T.MeshLambertMaterial(), 'car', {
    vp: 'attribute vec4 aC; attribute vec3 iC,iD; attribute vec4 iS; varying vec4 vC,vS; varying vec3 vP1,vP2;',
    vb: `{ float dz=clamp(iS.w,0.,1.); vec3 q=position; transformed+=vec3(sin(q.z*6.3+q.y*5.1),-.35*abs(sin(q.x*4.+q.z*3.)),sin(q.x*7.7+q.y*3.3))*.085*dz*smoothstep(.5,1.6,abs(q.z)); }`,
    vm: 'vC=vec4(pow(aC.rgb,vec3(2.2)),aC.a*255.); vS=iS; vP1=iC; vP2=iD;',
    fp: 'varying vec4 vC,vS; varying vec3 vP1,vP2; float sl;',
    fd: `sl=floor(vC.a+.5); vec3 bc=sl<.5?vP1:sl<1.5?vP2:sl<2.5?vec3(.008,.014,.016):vC.rgb; if(sl<1.5) bc*=mix(1.,.42+.4*h21(floor(vWP.xz*9.)),clamp(vS.w*1.2-.15,0.,1.)*.75); diffuseColor.rgb=bc;`,
    fe: `if(sl>4.5){ vec3 e=vec3(0.); if(sl<5.5) e=vC.rgb*(.12+vS.x*2.6); else if(sl<6.5) e=vC.rgb*(.05+vS.x*.45+vS.y*1.5); else if(sl<7.5) e=vC.rgb*.2;
        else if(sl<9.5){ float ph=fract(uTime*2.3+vS.z); float f=vS.z>.001?step(sl<8.5?.0:.5,ph)*step(ph,sl<8.5?.5:1.)*step(.35,fract(uTime*11.)):0.; e=vC.rgb*(.08+f*6.); } else e=vC.rgb*(uNight*1.7+.08); totalEmissiveRadiance+=e; }`,
    fo: `{ vec3 Vw=normalize(vWP-cameraPosition),Nw=inverseTransformDirection(normal,viewMatrix); vec3 rd=reflect(Vw,Nw); float fr=pow(1.-max(dot(-Vw,Nw),0.),4.);
      float k=sl<1.5?mix(.055,.62,fr)*(1.-vS.w*.6):sl<2.5?mix(.22,.95,fr):sl>3.5&&sl<4.5?mix(.35,.8,fr):sl<3.5?fr*.12:fr*.3; vec3 ev=skyEnv(rd); outgoingLight+=ev*k+(diffuseColor.rgb*.2+(sl<1.5?.0075:0.)*(1.+5.*fr))*vec3(1.,.74,.48)*uNight*(.35+.65*max(Nw.y,0.)); }`,
  });
}
const _m = new T.Matrix4(), _w = new T.Matrix4(), _o = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), _e = new T.Euler();

export class Fleet {
  constructor(scene) {
    this.geo = buildModels(); this.mat = carMaterial(); this.set = {}; const mk = (g, n, mat = this.mat) => { const m = new T.InstancedMesh(g, mat, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.count = 0; const a = { m, n: 0, cap: n }; if (mat === this.mat) { g.setAttribute('iC', a.c = inst(n, 3)); g.setAttribute('iD', a.d = inst(n, 3)); g.setAttribute('iS', a.s = inst(n, 4)); } scene.add(m); return a; };
    for (const [k, n] of Object.entries(CAP)) this.set[k] = mk(this.geo[k], n);
    this.set.wheel0 = mk(this.geo.wheel0, 420); this.set.wheel1 = mk(this.geo.wheel1, 160); this.set.copter = mk(this.geo.copter, 2); this.set.rotor = mk(this.geo.rotor, 2); this.set.carriage = mk(this.geo.carriage, 8);
    // light thrown on the road ahead
    const bg = new T.PlaneGeometry(1, 1, 3, 6); bg.rotateX(-PI / 2); bg.translate(0, 0, .5); this.beam = new T.InstancedMesh(bg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { ...U, tB: { value: M.beam } }, vertexShader: 'varying vec2 v; varying float vF; void main(){ v=uv; vec4 p=viewMatrix*instanceMatrix*vec4(position,1.); vF=exp(p.z*.012); gl_Position=projectionMatrix*p; }', fragmentShader: `uniform sampler2D tB; varying vec2 v; varying float vF; ${SKY} void main(){ float a=texture2D(tB,vec2(v.x,1.-v.y)).a; gl_FragColor=vec4(vec3(1.,.9,.7)*a*uNight*.5*vF,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }), 70); this.beam.frustumCulled = false; this.beam.renderOrder = 4; scene.add(this.beam); this.nb = 0;
    // glows around lamps
    const G = this.G = 520, pg = new T.BufferGeometry(); this.gp = inst(G, 3); this.gc = inst(G, 4); pg.setAttribute('position', new T.BufferAttribute(this.gp.array, 3).setUsage(T.DynamicDrawUsage)); pg.setAttribute('aCol', new T.BufferAttribute(this.gc.array, 4).setUsage(T.DynamicDrawUsage)); this.gm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, tG: { value: M.glow }, uPx: { value: 1 } }, vertexShader: 'attribute vec4 aCol; uniform float uPx; varying vec3 vC; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; vC=aCol.rgb*exp(p.z*.004); gl_PointSize=clamp(aCol.a*uPx/max(-p.z,.1),0.,150.); }', fragmentShader: `uniform sampler2D tG; varying vec3 vC; void main(){ float a=texture2D(tG,gl_PointCoord).a; gl_FragColor=vec4(vC*a*a,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }); this.glows = new T.Points(pg, this.gm); this.glows.frustumCulled = false; this.glows.renderOrder = 7; scene.add(this.glows); this.ng = 0;
  }
  begin() { for (const k in this.set) this.set[k].n = 0; this.nb = this.ng = 0; }
  put(a, m, c, d, s0, s1, s2, s3) { if (a.n >= a.cap) return; const i = a.n++; m.toArray(a.m.instanceMatrix.array, i * 16); a.c.array.set(c, i * 3); a.d.array.set(d, i * 3); const s = a.s.array, j = i * 4; s[j] = s0; s[j + 1] = s1; s[j + 2] = s2; s[j + 3] = s3; }
  glow(x, y, z, r, g, b, s) { if (this.ng >= this.G) return; const i = this.ng++, p = this.gp.array, c = this.gc.array; p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; c[i * 4] = r; c[i * 4 + 1] = g; c[i * 4 + 2] = b; c[i * 4 + 3] = s; }
  /** v: {type,x,y,z,yaw,pitch,roll,c1,c2,lights,brake,siren,dmg,steer,spin,lift[4]} */
  add(v, night) {
    const s = SPEC[v.type], a = this.set[v.type]; if (!a) return;
    _e.set(v.pitch || 0, v.yaw, v.roll || 0, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(v.x, v.y, v.z), _q, _s.set(1, 1, 1)); this.put(a, _m, v.c1, v.c2, v.lights ? 1 : 0, v.brake ? 1 : 0, v.siren ? .01 + (v.id || 0) * .37 % .9 : 0, v.dmg || 0);
    if (!s.boat) {
      const w = s.rim ? this.set.wheel1 : this.set.wheel0, r = s.r, tw = s.bike ? 0 : s.W / 2 - (s.id === 'bus' ? .1 : .13), wd = s.bike ? .17 : s.id === 'bus' ? .44 : s.three ? .22 : .3;
      const n = s.bike ? 2 : s.three ? 3 : 4; for (let k = 0; k < n; k++) { const front = k < (s.three || s.bike ? 1 : 2), sx = s.bike || (s.three && front) ? 0 : k % 2 ? 1 : -1, sxx = s.three && !front ? (k === 1 ? 1 : -1) : sx, out = sxx || 1, l = v.lift ? v.lift[k] : 0; _e.set((v.spin || 0) * out, (front ? v.steer || 0 : 0) + (out < 0 ? PI : 0), 0, 'YXZ'); _o.compose(_p.set(sxx * tw, r + l, front ? s.zf : s.zr), _q.setFromEuler(_e), _s.set(wd, r, r)); _w.multiplyMatrices(_m, _o); this.put(w, _w, v.c1, v.c2, 0, 0, 0, 0); }
    }
    if (night > .1 || v.brake || v.siren) {
      const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), hl = s.L / 2, hw = s.bike || s.three ? 0 : s.W / 2 - .28, y = v.y + (s.boat ? .85 : s.id === 'bus' ? .75 : s.y2 ? s.y2 + .06 : .8), n = hw ? 2 : 1;
      for (let k = 0; k < n; k++) { const o = n === 1 ? 0 : (k * 2 - 1) * hw, ox = o * fz, oz = -o * fx; if (v.lights) this.glow(v.x + fx * (hl + .05) + ox, y, v.z + fz * (hl + .05) + oz, .9 * night, .78 * night, .55 * night, 1.5); if (v.lights || v.brake) { const b = (v.brake ? .9 : .32) * (.35 + .65 * night); this.glow(v.x - fx * (hl + .05) + ox, y, v.z - fz * (hl + .05) + oz, b, b * .08, b * .05, v.brake ? 1.5 : 1); } }
      if (v.siren) { const t = (U.uTime.value * 2.3 + .01 + (v.id || 0) * .37 % .9) % 1, f = (U.uTime.value * 11) % 1 > .35 ? 1 : 0, by = v.y + s.H + .15, e = t < .5 ? -.36 : .36, bz = s.id === 'bastion' ? .9 : -.2; this.glow(v.x + fz * e + fx * bz, by, v.z - fx * e + fz * bz, t < .5 ? 1.5 * f : .1 * f, .2 * f, t < .5 ? .1 * f : 1.7 * f, 5); }
      if (v.lights && night > .25 && !s.boat && this.nb < 70) { const L = 17, W = s.bike ? 5 : 9; _e.set(v.pitch || 0, v.yaw, 0, 'YXZ'); _m.compose(_p.set(v.x + fx * (hl - .1), v.y + .13 - Math.sin(v.pitch || 0) * hl, v.z + fz * (hl - .1)), _q.setFromEuler(_e), _s.set(W, 1, L)); this.beam.setMatrixAt(this.nb++, _m); }
    }
  }
  /** Extra one-off bodies: helicopter, rotor, train carriages. */
  body(k, x, y, z, yaw, pitch, roll, c1, c2, lit = 1, siren = 0) { _e.set(pitch, yaw, roll, 'YXZ'); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(1, 1, 1)); this.put(this.set[k], _m, c1, c2, lit, 0, siren, 0); }
  end() {
    for (const k in this.set) { const a = this.set[k]; a.m.count = a.n; a.m.visible = a.n > 0; if (!a.n) continue; const up = (b, i) => { b.clearUpdateRanges(); b.addUpdateRange(0, a.n * i); b.needsUpdate = true; }; up(a.m.instanceMatrix, 16); up(a.c, 3); up(a.d, 3); up(a.s, 4); }
    this.beam.count = this.nb; this.beam.visible = this.nb > 0; if (this.nb) this.beam.instanceMatrix.needsUpdate = true; const g = this.glows.geometry; g.setDrawRange(0, this.ng); g.attributes.position.needsUpdate = true; g.attributes.aCol.needsUpdate = true;
  }
}
export { PAINTS, FIXED, paint } from './paint.js';
