// Sky, sun and haze for any hour of a late-November day at 13.8 degrees north.
import * as THREE from 'three';
import { U } from './kit.js';

const mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** three.js adds haze after tone mapping, so the haze colour gets the same curve here (Khronos PBR Neutral). */
const toned = (c, ex) => { const v = [c.r * ex, c.g * ex, c.b * ex], x = Math.min(...v), o = x < .08 ? x - 6.25 * x * x : .04, w = v.map(a => a - o), p = Math.max(...w); if (p < .76) return c.setRGB(...w); const n = 1 - .0576 / (p + .24 - .76), g = 1 - 1 / (.15 * (p - n) + 1); return c.setRGB(...w.map(a => mix(a * n / p, n, g))); };
export function sunAt(hour) { const la = 13.82 * Math.PI / 180, de = -20.5 * Math.PI / 180, h = (hour - 11.97) * Math.PI / 12, y = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(h), n = Math.cos(la) * Math.sin(de) - Math.sin(la) * Math.cos(de) * Math.cos(h), e = -Math.cos(de) * Math.sin(h); return new THREE.Vector3(e, y, -n); }

export function makeSky(renderer, scene) {
  const u = { sun: { value: new THREE.Vector3() }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, cloud: { value: new THREE.Color() }, shade: { value: new THREE.Color() }, stars: U.night, uTime: U.time };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 sun, zen, hor, glow, cloud, shade; uniform float stars, uTime;
      float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.07 + 13.1; a *= .5; } return s; }
      void main() { vec3 v = normalize(d); float y = max(v.y, 0.), s = max(dot(v, normalize(sun)), 0.); vec3 c = mix(hor, zen, 1. - exp(-y * 6.5)); c += glow * (pow(s, 5.) * .45 + pow(s, 40.) * .6) * exp(-y * 1.6); c += glow * 2.5 * smoothstep(.9994, .9998, s) * step(0., sun.y + .02);
        if (v.y > .015) { vec2 q = v.xz / (v.y + .16) * 1.15 + uTime * .002; float f = fb(q * vec2(1., 1.7)), k = smoothstep(.54, .84, f) * smoothstep(.015, .16, v.y); float e = fb(q * vec2(1., 1.7) + normalize(sun.xz + 1e-4) * .16); vec3 cc = mix(cloud, shade, smoothstep(.35, .75, e)); cc += glow * pow(s, 6.) * .7; c = mix(c, cc, k * .82); }
        if (stars > .05 && v.y > .03) { vec2 g = v.xz / (v.y + .35) * 90.; vec2 i = floor(g); float r = h(i); vec2 o = fract(g) - .5 - (vec2(h(i + 3.), h(i + 7.)) - .5) * .6; c += step(.975, r) * smoothstep(.09, .0, length(o)) * stars * vec3(.8, .88, 1.) * (.3 + r * .5); }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.bias = -.0005; sun.shadow.normalBias = .6; sun.shadow.autoUpdate = false; hemi.layers.enable(1); sun.layers.enable(1); scene.add(hemi, sun, sun.target); scene.fog = new THREE.FogExp2('#fff', .00016);
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), ed = dome.clone(); ed.scale.setScalar(50); es.add(ed); const gnd = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial()); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -1.5; es.add(gnd); let env = null;
  const C = (...a) => new THREE.Color().setRGB(...a);
  /* by sine of the sun's height: zenith, horizon, glow round the sun, cloud, cloud shade, sunlight, its strength, sky light, reflections, haze */
  const K = [
    [-.24, C(.004, .008, .026), C(.030, .034, .070), C(0, 0, 0), C(.030, .032, .052), C(.010, .012, .026), C(.55, .68, 1), .22, 2.3, .55, .00019],
    [-.09, C(.030, .050, .150), C(.40, .20, .20), C(.55, .20, .08), C(.32, .15, .17), C(.06, .05, .10), C(.55, .60, 1), .10, 2.0, .60, .00019],
    [.005, C(.13, .20, .42), C(1.0, .52, .24), C(1.5, .62, .16), C(1.25, .60, .36), C(.40, .30, .40), C(1, .48, .20), 1.3, 1.6, .62, .00020],
    [.13, C(.11, .29, .64), C(.98, .82, .62), C(1.3, .82, .40), C(1.2, 1.02, .84), C(.74, .70, .74), C(1, .74, .46), 3.1, 1.35, .60, .00018],
    [.42, C(.09, .27, .64), C(.60, .76, .92), C(1, .92, .74), C(1.08, 1.08, 1.08), C(.80, .85, .92), C(1, .93, .81), 3.7, 1.3, .55, .00015]];
  const set = hour => {
    const s = sunAt(hour), y = Math.min(Math.max(s.y, K[0][0]), .42); let i = 0; while (i < K.length - 2 && y > K[i + 1][0]) i++; const A = K[i], B = K[i + 1], f = step(A[0], B[0], y), num = j => mix(A[j], B[j], f), day = step(-.10, .05, s.y);
    ['zen', 'hor', 'glow', 'cloud', 'shade'].forEach((n, j) => u[n].value.copy(A[j + 1]).lerp(B[j + 1], f)); u.sun.value.copy(s); U.night.value = 1 - step(-.12, .05, s.y);
    const ld = s.y > -.03 ? s.clone() : new THREE.Vector3(.35, .75, -.55).normalize(); ld.y = Math.max(ld.y, .10); ld.normalize(); sun.userData.dir = ld; sun.color.copy(A[6]).lerp(B[6], f); sun.intensity = num(7);
    hemi.color.copy(u.zen.value).lerp(u.hor.value, .68); hemi.groundColor.setRGB(.36, .30, .22).multiplyScalar(mix(.05, 1, day)); hemi.intensity = num(8);
    toned(scene.fog.color.copy(u.hor.value), renderer.toneMappingExposure); scene.fog.density = num(10); gnd.material.color.setRGB(.30, .29, .20).multiplyScalar(mix(.02, .9, day)); const e = pm.fromScene(es, 0, .1, 200); if (env) env.dispose(); env = e; scene.environment = e.texture; scene.environmentIntensity = num(9); sun.shadow.needsUpdate = true; return s;
  };
  /** Keep the shadow box around what the viewer is looking at. */
  const own = [0, 1].map(k => ({ map: null, matrix: k ? new THREE.Matrix4() : sun.shadow.matrix, last: new THREE.Vector4() })); let cur = 0, last = own[0].last; /* a second pair of eyes keeps its own shadow picture */ const eye = k => { if (k === cur) return; own[cur].map = sun.shadow.map; cur = k; sun.shadow.map = own[k].map; sun.shadow.matrix = own[k].matrix; last = own[k].last; if (!sun.shadow.map) last.set(1e9, 0, 0, 1); }; const aim = (t, dist, q) => { const r = Math.min(Math.max(dist * .75, 60), 900), gr = r / 6, x = Math.round(t.x / gr) * gr, z = Math.round(t.z / gr) * gr; if (Math.abs(last.w / r - 1) < .15 && last.x === x && last.z === z && !q) return; last.set(x, 0, z, r); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 10; c.far = r * 4 + 900; c.updateProjectionMatrix(); sun.target.position.set(x, 0, z); sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir, r * 2 + 450); sun.target.updateMatrixWorld(); sun.shadow.normalBias = Math.max(.12, r / 700); sun.shadow.needsUpdate = true; };
  return { set, aim, eye, sun, dome };
}
