// Renderer, quality levels, mirror pass for wet streets and water, glow and final grading.
import * as T from '../lib/three.module.min.js';
import { U } from './gfx.js';
import { stage } from './stage.js';
import { clamp, damp } from './util.js';

export const QUALITY = {
  low: { name: 'Low', dpr: .85, shadow: 0, shadowR: 50, post: false, msaa: 0, refl: 0, det: 150, far: .5, aniso: 2, rain: 260, crowd: .55 },
  medium: { name: 'Medium', dpr: 1.15, shadow: 1024, shadowR: 48, post: true, msaa: 2, refl: 0, det: 220, far: .75, aniso: 4, rain: 420, crowd: .8 },
  high: { name: 'High', dpr: 1.5, shadow: 2048, shadowR: 62, post: true, msaa: 4, refl: .4, det: 300, far: 1, aniso: 8, rain: 650, crowd: 1 },
};
const quad = new T.PlaneGeometry(2, 2), VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });

export class View {
  constructor(cv, q) {
    const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: !q.post, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.outputColorSpace = T.SRGBColorSpace; r.info.autoReset = false; r.setClearColor(0x0a2028, 1);
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(58, 1, .25, 1700); this.scene.add(this.cam); this.mir = new T.PerspectiveCamera(); this.q = q; this.scale = 1; this.plane = 0; this.hideInMirror = []; this.kick = 0; this.hurt = 0; this.fade = 0; this.sat = 1;
    this.ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.fsq = new T.Mesh(quad); this.fsq.frustumCulled = false; this.fs = new T.Scene(); this.fs.add(this.fsq);
    this.mBright = pass('uniform sampler2D t; uniform vec2 px; varying vec2 v; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.); c+=min(texture2D(t,v+o*px).rgb,vec3(14.)); } c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.85,2.4,l),1.); }', { t: { value: null }, px: { value: new T.Vector2() } });
    this.mBlur = pass('uniform sampler2D t; uniform vec2 d; varying vec2 v; void main(){ vec3 c=texture2D(t,v).rgb*.227; c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316; c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }', { t: { value: null }, d: { value: new T.Vector2() } });
    this.mFinal = pass(`uniform sampler2D t,b1,b2; uniform float ex,time,hurt,fade,satn; varying vec2 v;
      vec3 fit(vec3 x){ vec3 a=x*(x+.0245786)-.000090537; vec3 b=x*(.983729*x+.4329510)+.238081; return a/b; }
      vec3 aces(vec3 c){ const mat3 I=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777)); const mat3 O=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602)); return clamp(O*fit(I*c*ex/.6),0.,1.); }
      void main(){ vec3 c=texture2D(t,v).rgb+texture2D(b1,v).rgb*.42+texture2D(b2,v).rgb*.5; vec2 q=v-.5; c*=1.-dot(q,q)*.52; c=aces(c); float l=dot(c,vec3(.3,.59,.11));
        c=mix(vec3(l),c,1.12*satn); c=mix(c,c*c*(3.-2.*c),.22); c+=vec3(-.006,.006,.012)*(1.-l); c=mix(c,vec3(.42,.035,.02),hurt*smoothstep(.16,.86,dot(q,q)*1.7)); c*=1.-fade;
        c=pow(max(c,0.),vec3(1./2.2)); c+=(fract(sin(dot(v*911.+time,vec2(12.9,78.2)))*43758.5)-.5)/170.; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, b1: { value: null }, b2: { value: null }, ex: { value: 1 }, time: { value: 0 }, hurt: { value: 0 }, fade: { value: 0 }, satn: { value: 1 } });
    this.resize();
  }
  setQuality(q) { this.q = q; this.scale = 1; this.resize(true); }
  resize() {
    const w = Math.max(2, stage.w), h = Math.max(2, stage.h), d = Math.min(stage.dpr, 3), dpr = Math.min(d, this.q.dpr, this.q.px ? Math.sqrt(this.q.px / (w * h)) : 9) * this.scale; this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); const W = Math.max(2, Math.floor(w * dpr)), H = Math.max(2, Math.floor(h * dpr)); this.W = W; this.H = H;
    for (const k of ['rt', 'a1', 'a2', 'b1', 'b2', 'mr']) { this[k]?.dispose(); this[k] = null; }
    if (this.q.post) { const o = { type: T.HalfFloatType, depthBuffer: false }; this.rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: this.q.msaa, depthBuffer: true }); this.a1 = new T.WebGLRenderTarget(W >> 2 || 1, H >> 2 || 1, o); this.a2 = this.a1.clone(); this.b1 = new T.WebGLRenderTarget(W >> 4 || 1, H >> 4 || 1, o); this.b2 = this.b1.clone(); }
    if (this.q.refl) { const k = this.q.refl; this.mr = new T.WebGLRenderTarget(Math.max(2, W * k | 0), Math.max(2, H * k | 0), { type: T.HalfFloatType, depthBuffer: true }); U.tRefl.value = this.mr.texture; } U.uReflOn.value = 0;
  }
  full(m, rt) { this.fsq.material = m; this.r.setRenderTarget(rt); this.r.render(this.fs, this.ortho); }
  mirror() {
    const c = this.cam, m = this.mir, y = this.plane; c.updateMatrixWorld(); const p = c.position; if (p.y < y + .05) { U.uReflOn.value = 0; return; }
    const f = _a.set(0, 0, -1).applyQuaternion(c.quaternion), u = _b.set(0, 1, 0).applyQuaternion(c.quaternion);
    m.position.set(p.x, 2 * y - p.y, p.z); m.up.set(u.x, -u.y, u.z); m.lookAt(_c.set(p.x + f.x, 2 * y - p.y - f.y, p.z + f.z)); m.near = c.near; m.far = c.far; m.updateMatrixWorld(); m.projectionMatrix.copy(c.projectionMatrix);
    const M4 = U.uReflM.value; M4.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    // tilt the near plane onto the mirror so nothing below the street shows
    _p.setFromNormalAndCoplanarPoint(_n.set(0, 1, 0), _c.set(0, y - .03, 0)).applyMatrix4(m.matrixWorldInverse); const cp = _v.set(_p.normal.x, _p.normal.y, _p.normal.z, _p.constant), e = m.projectionMatrix.elements, q = _q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    const vis = this.hideInMirror.map(o => o.visible); this.hideInMirror.forEach(o => (o.visible = false)); U.uReflOn.value = 0; U.tRefl.value = null; const au = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false; this.r.setRenderTarget(this.mr); this.r.clear(); this.r.render(this.scene, m); this.r.shadowMap.autoUpdate = au; this.hideInMirror.forEach((o, k) => (o.visible = vis[k])); U.tRefl.value = this.mr.texture; U.uReflOn.value = 1;
  }
  render(ex) {
    const r = this.r; r.info.reset(); if (this.lost) return;
    if (this.q.refl) this.mirror();
    if (!this.q.post) { r.toneMappingExposure = ex; r.setRenderTarget(null); r.render(this.scene, this.cam); return; }
    r.setRenderTarget(this.rt); r.render(this.scene, this.cam);
    this.mBright.uniforms.t.value = this.rt.texture; this.mBright.uniforms.px.value.set(1.2 / this.W, 1.2 / this.H); this.full(this.mBright, this.a1);
    const bl = (s, d, x, y) => { this.mBlur.uniforms.t.value = s.texture; this.mBlur.uniforms.d.value.set(x / s.width, y / s.height); this.full(this.mBlur, d); };
    bl(this.a1, this.a2, 1, 0); bl(this.a2, this.a1, 0, 1); bl(this.a1, this.b1, .5, 0); bl(this.b1, this.b2, 0, 1); bl(this.b2, this.b1, 1, 0); bl(this.b1, this.b2, 0, 1.6); bl(this.b2, this.b1, 1.6, 0);
    const f = this.mFinal.uniforms; f.t.value = this.rt.texture; f.b1.value = this.a1.texture; f.b2.value = this.b1.texture; f.ex.value = ex; f.time.value = U.uTime.value % 10; f.hurt.value = this.hurt; f.fade.value = this.fade; f.satn.value = this.sat; this.full(this.mFinal, null);
  }
}
const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), _n = new T.Vector3(), _p = new T.Plane(), _v = new T.Vector4(), _q = new T.Vector4();
