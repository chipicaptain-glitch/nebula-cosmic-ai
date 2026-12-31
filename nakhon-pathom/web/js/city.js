// The ground, 30,540 mapped buildings and 20,784 mapped trees.
import * as THREE from 'three';
import { HAND, GONE, hill } from './landmarks.js';
import { here, town } from './areas.js';
import { Parts, mat, sway, thaiRoof, U } from './kit.js';

export const PATCH = here.patch ? { far: here.far, ground: here.patch } : { far: [-8600, -5450, 7500, 5500], city: [-2650, -2400, 4250, 2300], temple: [-400, -400, 400, 400], palace: [-1960, -330, -1160, 300] };   // x0, y0, x1, y1 with y = north
export const rnd = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const FAR = '#787558';
export const refl = { tex: { value: null }, mat: { value: new THREE.Matrix4() }, on: { value: 0 } };       // the upside-down picture for the water

/* ---------- ground ---------- */
export function ground(name, map, mask, holes, aniso) {
  const [x0, y0, x1, y1] = PATCH[name], g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 32, 32); /* one giant pair of triangles loses its exact height close by */ g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, -(y0 + y1) / 2);
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(33 * 33 * 3).fill(255), 3, true));
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso; if (mask) mask.anisotropy = 4;
  const cut = holes.map(h => PATCH[h]).map(([a, b, c, d]) => `if (vW.x > ${a.toFixed(1)} && vW.x < ${c.toFixed(1)} && -vW.z > ${b.toFixed(1)} && -vW.z < ${d.toFixed(1)}) discard;`).join('');
  const edge = name === 'far' ? `{ vec2 e = min(vW.xz - vec2(${x0.toFixed(1)}, ${(-y1).toFixed(1)}), vec2(${x1.toFixed(1)}, ${(-y0).toFixed(1)}) - vW.xz); diffuseColor.rgb = mix(vec3(${new THREE.Color(FAR).toArray().map(v => v.toFixed(4)).join(', ')}), diffuseColor.rgb, smoothstep(0., 1700., min(e.x, e.y) + 500. * (vn(vW.xz * .002) - .5))); }` : '';
  const m = mat({ map, roughness: .95 }, {
    pars: 'uniform sampler2D uMask, uRefl; uniform mat4 uRM; uniform float uROn; vec3 gm; vec2 wr;',
    color: `${cut} gm = ${mask ? 'texture2D(uMask, vT).rgb' : 'vec3(0.)'}; float wt = smoothstep(.35, .65, gm.r); { float g = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb = max(mix(vec3(g), diffuseColor.rgb, 1.1), 0.) * 1.3; }
      { float k = 1. - smoothstep(.2, 1.2, fwidth(vW.x) + fwidth(vW.z)); diffuseColor.rgb *= 1. + k * .16 * (vn(vW.xz * 2.1) + vn(vW.xz * 7.3) - 1.); }
      { float nd = 1. - smoothstep(12., 75., distance(cameraPosition, vW)); if (nd > .01) { vec2 p = vW.xz; float w = fwidth(p.x) + fwidth(p.y), k1 = 1. - smoothstep(.03, .10, w), k2 = 1. - smoothstep(.010, .035, w), k3 = 1. - smoothstep(.12, .5, w); mat2 rt = mat2(.8, .6, -.6, .8); vec3 c = diffuseColor.rgb; float gr = smoothstep(-.004, .03, c.g - c.r), a = vn(p * .42) * .65 + vn(rt * p * 1.9) * .35, m = vn(rt * p * 3.7 + 9.), b = mix(.5, vn(rt * p * 11.), k1), d = mix(.5, vn(rt * rt * p * 34.), k2), tuft = smoothstep(.47, .66, a + .16 * (m - .5) * k3 + .14 * (b - .5)) * (.35 + .65 * gr);
        vec3 soil = c * (.70 + .16 * m + .22 * b + .22 * d), turf = c * vec3(.66, .84, .46) * (.42 + .30 * m + .42 * b + .46 * d); diffuseColor.rgb = mix(c, mix(soil, turf, tuft), nd); } }
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${town ? '.030, .062, .046' : '.066, .078, .045'}), wt); ${edge}`,
    rough: 'roughnessFactor = mix(roughnessFactor, .07, wt);',
    emit: 'totalEmissiveRadiance += (texture2D(map, vT).rgb * .9 + .06) * vec3(1., .66, .32) * gm.g * uNight * 1.9 * (1. - wt * .7);',
  });
  const c = m.onBeforeCompile; m.onBeforeCompile = s => { c(s); Object.assign(s.uniforms, { uMask: { value: mask }, uRefl: refl.tex, uRM: refl.mat, uROn: refl.on });
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      wr = vec2(0.); if (wt > .01) { vec2 q = vW.xz; float t = uTime, k = 1. - smoothstep(.5, 4., fwidth(q.x) + fwidth(q.y)); wr = (vec2(vn(q * .9 + t * .5) + .5 * vn(q * 2.3 - t * .8), vn(q.yx * .9 - t * .45) + .5 * vn(q.yx * 2.3 + t * .7)) - .75) * k; normal = normalize(normal + (viewMatrix * vec4(wr.x, 0., wr.y, 0.)).xyz * .10 * wt); }`)
      .replace('#include <opaque_fragment>', `if (wt > .01 && uROn > .5) { vec4 p = uRM * vec4(vW.x, 0., vW.z, 1.); vec2 u = p.xy / p.w * .5 + .5 + wr * vec2(.012, .035); vec4 r = texture2D(uRefl, u); float f = .14 + .86 * pow(1. - max(dot(normalize(vViewPosition), normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)), 0.), 3.); outgoingLight = mix(outgoingLight, r.rgb * vec3(.84, .90, .84), r.a * f * wt * .92); }
      #ifdef USE_FOG
      if (wt > .01 && uROn < .5) { vec3 n = normalize(normal), e = normalize(vViewPosition); float f = .05 + .95 * pow(1. - max(dot(e, n), 0.), 4.); outgoingLight = mix(outgoingLight, fogColor * vec3(.44, .58, .60) * (.86 + .5 * (wr.x + wr.y)), f * wt * .74); }          // no upside-down picture here: the pale of the sky, by the angle one looks at it
      #endif
      #include <opaque_fragment>`); };
  const o = new THREE.Mesh(g, m); o.receiveShadow = name !== 'far'; o.name = 'ground-' + name; o.renderOrder = -4; if (name === 'far') o.position.y = -.6; return o;
}
/** Everything beyond the satellite picture: one flat disc in its average colour, lost in the haze. */
export function beyond() { const o = new THREE.Mesh(new THREE.CircleGeometry(42000, 48), new THREE.MeshLambertMaterial({ color: FAR })); o.rotation.x = -Math.PI / 2; o.position.y = -3; o.renderOrder = -5; return o; }

/* ---------- buildings ---------- */
const WALL = ['#eceae4', '#f1efe9', '#e4ddcb', '#dcd9d2', '#ece3c8', '#cfd3d1', '#e8d5c4', '#d3dccd', '#c9d5de', '#c4bfb4', '#f3f1ec', '#e6d6b2'].map(c => new THREE.Color(c));
const SHED = ['#ffffff', '#d9dde0', '#c9b9a8', '#b9c6cf', '#e8dcc4'].map(c => new THREE.Color(c)), DISH = ['#c23a2e', '#e07a1c', '#8d9296', '#8d9296', '#2f3336'].map(c => new THREE.Color(c));
const FACADE = `
  vec3 pal(float h) { return h < .11 ? vec3(.72, .03, .03) : h < .2 ? vec3(.02, .12, .48) : h < .3 ? vec3(.93, .55, .02) : h < .39 ? vec3(.01, .30, .12) : h < .5 ? vec3(.88, .88, .86) : h < .58 ? vec3(.80, .16, .02) : h < .67 ? vec3(.02, .28, .45) : h < .75 ? vec3(.55, .03, .25) : h < .84 ? vec3(.93, .75, .05) : h < .92 ? vec3(.08, .08, .09) : vec3(.05, .42, .40); }
  float bx(float v, float a, float b, float w) { return smoothstep(a - w, a + w, v) * (1. - smoothstep(b - w, b + w, v)); }
  vec3 fEmit; float fGlass;
  /* u = metres along the wall, y = metres above the street */
  vec3 facade(vec3 wall, float u, float y, float seed, float use, float H, float w) {
    vec3 c = wall; float g = 0.; fEmit = vec3(0.); vec3 glass = mix(vec3(.045, .075, .095), vec3(.10, .17, .18), fract(seed * 5.3)), frame = fract(seed * 3.7) < .7 ? vec3(.78) : vec3(.16, .13, .11), warm = vec3(1., .74, .42), cool = vec3(.80, .93, 1.);
    float top = step(H - .72, y);
    if (use > 7.5) {                                                                 /* campus blocks in the colours of the photographs */
      int k = int(use - 7.5); vec3 band = k == 0 ? vec3(.40, .125, .135) : k == 1 ? vec3(.80, .73, .55) : k == 2 ? vec3(.86, .52, .02) : k == 3 ? vec3(.74, .12, .03) : k == 4 ? vec3(.74, .76, .76) : k == 5 ? vec3(.46, .61, .80) : k == 6 ? vec3(.03, .42, .50) : k == 7 ? vec3(.80, .80, .77) : wall * .82, tint = k == 3 ? vec3(.46, .50, .54) : k == 0 ? vec3(.40, .125, .135) : k == 2 ? vec3(.80, .60, .30) : band;
      bool open = k == 0 || k == 1 || k == 2 || k == 8; float bw = open ? 4.2 : 3.6, b = floor(u / bw), x = u - b * bw, fl = floor(y / 3.5), fy = y - fl * 3.5, r = h21(vec2(b + fl * 13., seed * 91.)), win;
      if (open) { float rec = bx(x, .2, bw - .2, w) * bx(fy, 0., 3.05, w) * (1. - top); c = mix(c, wall * .40, rec); float door = bx(x, .55, 1.45, w) * bx(fy, 0., 2.2, w); c = mix(c, vec3(.17, .10, .06), door * rec); win = bx(x, 1.8, 3.75, w) * bx(fy, 1., 2.2, w) * rec; c = mix(c, mix(glass, vec3(.7), 1. - bx(mod(x - 1.8, .65), .04, .61, w)), win); g = win * .6; float rail = bx(fy, 0., 1.05, w) * step(.5, fl) * (1. - top); c = mix(c, band, rail); c = mix(c, vec3(.86, .84, .78), bx(fy, 1.02, 1.12, w) * step(.5, fl)); c = mix(c, tint, 1. - bx(x, .2, bw - .2, w)); }
      else { win = bx(x, .3, bw - .3, w) * bx(fy, 1., 2.5, w) * (1. - top); float mu = 1. - bx(mod(x - .3, 1.), .04, .96, w); c = mix(c, mix(glass, vec3(.80), mu), win); g = win * (1. - mu); c = mix(c, band, bx(fy, 2.62, 3.5, w) * (k == 4 ? .35 : 1.)); if (k == 3) c = mix(c, tint, 1. - bx(x, .22, bw - .22, w)); if (k == 6) { float ho = step(.32, length(fract(vec2(u, y) * 1.6) - .5)); c = mix(c, vec3(.88) * (.62 + .38 * ho), step(.62, h21(vec2(floor(u / 14.4), seed))) * step(3.5, y) * (1. - top)); } if (k == 7) c = mix(c, vec3(.05, .16, .34), win * (1. - mu) * .7); if (k == 3 && fl < .5) c = mix(c, vec3(.03, .36, .30), bx(fy, 2.6, 3.3, w)); }
      c = mix(c, wall * .84, bx(fy, -.1, .12, w)); fEmit = (r > .5 ? cool : warm) * win * step(.55, r) * .8;
    } else if (use > 6.5) { c *= .97; float r = h21(vec2(floor(u / 4.), seed * 7.)), fy = mod(y - .5, 3.3), win = bx(mod(u, 4.), 1.5, 2.3, w) * bx(fy, 1.4, 2.3, w) * step(.72, r) * step(3.8, y); c = mix(c, glass, win); g = win; fEmit = warm * win * .5; c *= 1. - .05 * step(.5, h21(vec2(floor(u / 1.6), floor(y / 3.3)) + seed)); }
    else if (use > 1.5 && use < 2.5) {                                              /* shophouse: 4 m units */
      float b = floor(u / 4.), x = u - b * 4., h1 = h21(vec2(b, seed * 71.)), h2 = h21(vec2(b + 9., seed * 37.)), h3 = h21(vec2(b + 3., seed * 53.));
      vec3 unit = h1 < .5 ? wall : h1 < .62 ? vec3(.80, .78, .70) : h1 < .72 ? vec3(.66, .74, .66) : h1 < .80 ? vec3(.62, .70, .78) : h1 < .88 ? vec3(.82, .66, .56) : vec3(.86, .86, .84); c = unit;
      float side = 1. - bx(x, .16, 3.84, w);
      if (y < 3.8) {
        float band = bx(y, 2.82, 3.72, w), op = bx(y, .12, 2.72, w) * (1. - side); vec3 sc = pal(h2), in2;
        if (h3 < .30) in2 = mix(vec3(.50, .53, .56), pal(h1) * .5 + .25, .25) * (.86 + .14 * sin(y * 42.));                       /* roller shutter */
        else if (h3 < .72) { vec2 q = floor(vec2(u * 2.6, y * 2.4)); float r = h21(q + seed * 11.); in2 = mix(vec3(.10, .085, .07), pal(fract(r * 7.)) * .55 + .05, step(.48, r) * step(y, 2.)); fEmit += (in2 * .8 + .10) * mix(warm, cool, step(.5, h1)) * 1.5 * op; }
        else { in2 = mix(glass, frame, 1. - bx(mod(x, 1.22), .05, 1.17, w)); g = op; fEmit += mix(warm, cool, .7) * .55 * op * bx(mod(x, 1.22), .05, 1.17, w); }
        c = mix(c, in2, op); float txt = bx(y, 3.08, 3.46, w) * bx(x, .6, 3.4, w) * step(.38, h21(vec2(floor(u * 4.3), seed * 19.))) * step(.12, fract(u * 4.3));
        c = mix(c, mix(sc, dot(sc, vec3(.33)) > .5 ? vec3(.06, .08, .3) : vec3(.95), txt * .9), band * step(.18, h1)); fEmit += c * band * step(.45, h1) * 1.1;
        c = mix(c, vec3(.32, .31, .30), bx(y, 2.70, 2.82, w));
      } else if (top < .5) {
        float fy = mod(y - 3.8, 3.3), fl = floor((y - 3.8) / 3.3), r = h21(vec2(b * 3. + fl, seed * 91.)), st = h21(vec2(b, seed * 17.)); float win = 0., on = step(.62, r);
        if (st < .42) { win = bx(x, .38, 3.62, w) * bx(fy, 1.0, 2.55, w); float pn = 1. - bx(mod(x - .38, .81), .035, .775, w); c = mix(c, mix(glass, frame, pn), win); g = win * (1. - pn); }
        else if (st < .74) { float rec = bx(x, .3, 3.7, w) * bx(fy, .12, 2.75, w); c = mix(c, unit * .42, rec); win = bx(x, .7, 3.3, w) * bx(fy, .15, 2.45, w); float pn = 1. - bx(mod(x - .7, .87), .05, .82, w); c = mix(c, mix(glass, frame, pn), win); g = win * (1. - pn) * .7; float rail = bx(fy, .05, 1.0, w) * bx(x, .3, 3.7, w); c = mix(c, h1 < .5 ? unit * .93 : mix(c, vec3(.75), .55 * step(.5, fract(x * 5.)) + .1), rail); }
        else { float a = abs(x - 2.) - .85; win = (1. - smoothstep(.55 - w, .55 + w, abs(a))) * bx(fy, 1.0, 2.4, w); c = mix(c, glass, win); g = win; float fr = (1. - smoothstep(.66 - w, .66 + w, abs(a))) * bx(fy, .9, 2.52, w) - win; c = mix(c, frame, clamp(fr, 0., 1.)); }
        fEmit += (r > .85 ? cool : warm) * win * on * (.35 + .6 * h2);
        if (h3 > .42) { float bxs = bx(x, 2.55, 3.4, w) * bx(fy, .22, .82, w), fan = 1. - smoothstep(.2, .24 + w, length(vec2(x - 2.88, fy - .52))); c = mix(c, mix(vec3(.80, .80, .77), vec3(.20), fan), bxs * step(.35, r)); }
        c = mix(c, unit * .86, bx(fy, -.1, .13, w)); c *= 1. - .16 * smoothstep(2.5, 3.3, fy) * vn(vec2(u * 1.7, fl));
      }
      c = mix(c, unit * .82, side * .7);
    } else if (use < .5) {                                                       /* house */
      float b = floor(u / 3.4), x = u - b * 3.4, fl = floor(y / 3.), fy = y - fl * 3., r = h21(vec2(b + fl * 7., seed * 91.)), car = step(.80, h21(vec2(b, seed * 23.))) * step(fl, .5);
      float win = bx(x, .85, 2.55, w) * bx(fy, .95, 2.2, w) * step(.28, r) * step(y + .5, H) * (1. - car), fr = bx(x, .74, 2.66, w) * bx(fy, .84, 2.31, w) * step(.28, r) * step(y + .5, H) * (1. - car);
      c = mix(c, frame, fr); float mu = 1. - bx(mod(x - .85, .85), .03, .82, w); c = mix(c, mix(glass, frame, mu), win); g = win * (1. - mu); c = mix(c, vec3(.075, .07, .065), car * bx(x, .25, 3.15, w) * bx(fy, 0., 2.4, w)); fEmit += (r > .9 ? cool : warm) * win * step(.66, r) * .75; if (fl > .5) c = mix(c, wall * .84, bx(fy, -.1, .14, w));
    } else if (use > 2.5 && use < 3.5) {                                         /* apartment, office, school, hospital */
      float bw = 3.6, b = floor(u / bw), x = u - b * bw, fl = floor(y / 3.3), fy = y - fl * 3.3, r = h21(vec2(b + fl * 13., seed * 91.)), st = fract(seed * 9.1); float win;
      if (st < .36) { win = bx(fy, 1.0, 2.75, w) * (1. - top); float mu = 1. - bx(mod(u, 1.2), .04, 1.16, w); c = mix(wall, vec3(.88), .35); c = mix(c, mix(glass, frame, mu), win); g = win * (1. - mu); }
      else if (st < .74) { float rec = bx(x, .2, bw - .2, w) * bx(fy, .15, 2.95, w) * (1. - top); c = mix(c, wall * .36, rec); win = bx(x, .5, 2.5, w) * bx(fy, .2, 2.5, w) * (1. - top); c = mix(c, glass, win); g = win * .6; float rail = bx(fy, .1, 1.05, w) * bx(x, .2, bw - .2, w) * (1. - top); c = mix(c, vec3(.86, .85, .82), rail * .92); c = mix(c, vec3(.70), bx(x, 2.62, 3.3, w) * bx(fy, 1.2, 1.75, w) * (1. - top)); }
      else { win = bx(x, .7, 2.9, w) * bx(fy, .9, 2.6, w) * (1. - top); c = mix(c, vec3(.88), bx(x, .4, 3.2, w) * bx(fy, .75, 2.75, w) * (1. - top)); c = mix(c, glass, win); g = win; c = mix(c, frame, win * (1. - bx(mod(x - .7, 1.1), .04, 1.06, w))); }
      c = mix(c, wall * .80, bx(fy, -.1, .16, w)); fEmit += (r > .6 ? cool : warm) * win * step(.52, r) * (.4 + .5 * h21(vec2(r, b))); if (fl < .5) { c = mix(c, glass, bx(x, .3, 3.3, w) * bx(fy, .1, 2.8, w) * .85); fEmit += cool * .35 * bx(x, .3, 3.3, w) * bx(fy, .1, 2.8, w); }
    } else if (use > 3.5 && use < 4.5) {                                         /* warehouse, market, workshop */
      float b = floor(u / 9.), x = u - b * 9., r = h21(vec2(b, seed * 91.)); c = mix(wall, fract(seed * 6.1) < .3 ? vec3(.30, .42, .56) : vec3(.72, .74, .75), .75); c *= 1. - .16 * smoothstep(.55, .9, fract(u * 3.6)) * (1. - smoothstep(.05, .2, w)); c = mix(c, vec3(.60, .58, .54), step(y, 1.1));
      float d = bx(x, 1.6, 7., w) * bx(y, 0., 4., w) * step(.35, r); c = mix(c, r > .7 ? vec3(.085, .08, .075) : vec3(.55, .57, .60) * (.88 + .12 * sin(y * 30.)), d); fEmit += cool * .5 * d * step(.7, r); float sb = bx(y, 4.3, 5.5, w) * bx(x, 1., 8., w) * step(.6, r) * step(6., H); c = mix(c, pal(fract(r * 9.)), sb); fEmit += c * sb * .8;
    } else if (use > 4.5) {                                                      /* shopping centre */
      float r = h21(floor(vec2(u / 6., y / 3.)) + seed); c = mix(vec3(.80, .79, .77), H > 18. ? vec3(.72, .44, .24) : vec3(.62, .66, .68), step(.62, h21(vec2(floor(u / 18.), seed)))); c *= .93 + .1 * r; c *= 1. - .22 * (1. - bx(mod(u, 3.), .03, 2.97, w)) - .18 * (1. - bx(mod(y, 1.5), .03, 1.47, w));
      float gl = bx(y, .2, 5.2, w) + bx(y, H * .55, H * .72, w) * step(.45, h21(vec2(floor(u / 18.) + 4., seed))); float mu = 1. - bx(mod(u, 1.5), .04, 1.46, w); c = mix(c, mix(glass, frame, mu), gl); g = gl * (1. - mu); float pn2 = h21(vec2(floor(u / 3.), floor(y / 2.7) + seed)); fEmit += mix(warm, cool, .45) * gl * mu * (.42 + .75 * pn2) + c * (1. - gl) * (.05 + .17 * exp(-max(y - 5., 0.) * .14));
    }
    fGlass = clamp(g, 0., 1.); return c; }`;
/** Doorways cut into the walls where a room stands open behind them (rooms.js): a = place and outward direction, b = half width and height. */
export const HOLES = { uHa: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uHb: { value: Array.from({ length: 6 }, () => new THREE.Vector2()) }, uHn: { value: 0 } };
const buildMat = () => { const m = mat({ roughness: .84, side: THREE.DoubleSide }, {
  vpars: 'attribute vec2 aU; varying vec2 vU;', vert: 'vU = aU;', pars: 'varying vec2 vU; float sd; uniform vec4 uHa[6]; uniform vec2 uHb[6]; uniform int uHn; ' + FACADE,
  color: `if (vW.y < 4. && uHn > 0 && abs(vNW.y) < .3) for (int i = 0; i < 6; i++) { vec2 q = vW.xz - uHa[i].xy; if (vW.y < uHb[i].y && abs(q.y * uHa[i].z - q.x * uHa[i].w) < uHb[i].x && abs(dot(q, uHa[i].zw)) < .22) discard; }
    sd = floor(vColor.a * 255. + .5) / 255.; diffuseColor.a = 1.; fGlass = 0.; fEmit = vec3(0.);
    if (vNW.y < .3) { float w = max(max(fwidth(vT.x), fwidth(vT.y)) * .7, .012); vec3 a = facade(vColor.rgb, vT.x, vT.y, sd, vU.x, vU.y, w); diffuseColor.rgb = a; diffuseColor.rgb *= .80 + .20 * smoothstep(0., 2.2, vT.y); float st = vn(vec2(vT.x * .8, vT.y * .12) + sd * 40.); diffuseColor.rgb *= 1. - .13 * smoothstep(.45, .9, st) * (1. - fGlass); }
    else { float k = 1. - smoothstep(.2, .9, fwidth(vT.x) * 1.3), metal = step(.02, 1. - vNW.y) ; diffuseColor.rgb *= 1. - .15 * k * metal * smoothstep(.62, .95, fract(vT.x * 1.3)); float n = vn(vW.xz * .5 + sd * 40.) * .6 + vn(vW.xz * 1.7) * .4; diffuseColor.rgb *= .80 + .36 * n; if (metal < .5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .34, .32) * (.7 + .5 * n), vU.x > 1.5 && vU.x < 3.5 ? .55 : .1); }`,
  rough: 'roughnessFactor = mix(roughnessFactor, .12, fGlass);',
  emit: `if (vNW.y < .3) totalEmissiveRadiance += (fEmit * 1.25 + diffuseColor.rgb * vec3(1., .70, .40) * (.26 * exp(-vT.y * .24) + .025)) * uNight; else totalEmissiveRadiance += diffuseColor.rgb * vec3(.15, .15, .19) * uNight * .3;`,
}); const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); Object.assign(s.uniforms, HOLES); }; return sway(m); };

/* wall colours by campus: Rachini Burana, Wat Phra Pathom, Phrapathom Witthayalai, the vocational college, Silpakorn, the hospital, the Christian hospital, the court, other schools */
const LOOK = [['#ecdfb6'], ['#efe4c2'], ['#eadc7c'], ['#eceeee'], ['#e4e7e6'], ['#eef1f4'], ['#f1f3f2'], ['#f4f3ee'], ['#efe6cf'], ['#e8d9c8'], ['#dfe6e2']].map(([c]) => [new THREE.Color(c)]);
/** Give every mapped building inside a named ground the look of that ground. zones: [look, x, y, dx, dy, ...] in decimetres. */
export function dress(rec, zones) {
  for (const z of zones) { const p = []; let x = 0, y = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 1; i < z.length; i += 2) { p.push([x += z[i], y += z[i + 1]]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (const b of rec) { if (b[0] === 1 || b[0] > 4 || b.k != null) continue; let x = b[4], y = b[5], n = 1, sx = x, sy = y; for (let i = 6; i < b.length; i += 2) { sx += x += b[i]; sy += y += b[i + 1]; n++; } sx /= n; sy /= n; if (sx < x0 || sx > x1 || sy < y0 || sy > y1) continue; let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > sy !== p[j][1] > sy && sx < (p[j][0] - p[i][0]) * (sy - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; if (c && b[1] > 64) { b.k = z[0]; if (b[1] > 78) b[0] = 3; } } }
}

/** A number list that is written over and over instead of thrown away: loading the town used to leave hundreds of megabytes behind. */
class Sheet { constructor(T, n) { this.T = T; this.a = new T(n); this.n = 0; } room(k) { if (this.n + k > this.a.length) { const b = new this.T(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } } take() { return this.a.slice(0, this.n); } }
export function buildings(rec, lite) {
  const SP = new Sheet(Float32Array, 12e4), SN = new Sheet(Int8Array, 16e4), SK = new Sheet(Uint8Array, 16e4), ST = new Sheet(Float32Array, 8e4), SQ = new Sheet(Float32Array, 8e4), SI = new Sheet(Uint32Array, 8e4), I = { push(...L) { SI.room(L.length); for (const i of L) SI.a[SI.n++] = i; } };
  const out = new THREE.Group(), material = buildMat(), wats = new Parts(), roofs = new Parts(), R = rnd(5), CH = 760, col = new THREE.Color(), extra = { tank: [], cond: [], shed: [], post: [], dish: [] };
  for (let s = 0; s < rec.length; s += CH) {
    for (const S of [SP, SN, SK, ST, SQ, SI]) S.n = 0; let use = 0, h = 0, nv = 0;
    const v = (x, y, z, nx, ny, nz, c, a, u, w) => { SP.room(3); SN.room(4); SK.room(4); ST.room(2); SQ.room(2); let i = SP.n; SP.a[i] = x; SP.a[i + 1] = y; SP.a[i + 2] = z; SP.n += 3; i = SN.n; SN.a[i] = nx * 127; SN.a[i + 1] = ny * 127; SN.a[i + 2] = nz * 127; SN.a[i + 3] = 0; SN.n += 4; i = SK.n; SK.a[i] = c.r * 255; SK.a[i + 1] = c.g * 255; SK.a[i + 2] = c.b * 255; SK.a[i + 3] = a; SK.n += 4; i = ST.n; ST.a[i] = u; ST.a[i + 1] = w; ST.n += 2; i = SQ.n; SQ.a[i] = use; SQ.a[i + 1] = h; SQ.n += 2; return nv++; };
    for (const b of rec.slice(s, s + CH)) {
      const roof = b[2], p = []; use = b[0]; h = b[1] / 10; let x = b[4], y = b[5]; p.push([x / 10, y / 10]); for (let i = 6; i < b.length; i += 2) p.push([(x += b[i]) / 10, (y += b[i + 1]) / 10]);
      if (HAND.has(b[4] + ',' + b[5]) || GONE.has(b[4] + ',' + b[5]) || town && use === 0 && Math.abs(p[0][0] + 1520) < 9 && Math.abs(p[0][1] + 83) < 20) continue; if (use === 1) { wat(wats, roofs, p, h); continue; }     // modelled by hand in landmarks.js, and two doubtful boxes inside the palace hall
      const look = LOOK[b.k];
      const n = p.length, a = Math.floor(R() * 255), any = WALL[Math.floor(R() * WALL.length)], wall = look ? look[0] : any, rc = col.set('#' + b[3]), rl = { r: rc.r, g: rc.g, b: rc.b }, near = Math.hypot(p[0][0], p[0][1]) < (lite ? 900 : 1900); let u = 0; const el = i => Math.hypot(p[(i + 1) % n][0] - p[i][0], p[(i + 1) % n][1] - p[i][1]), blank = use === 2 && n === 4 && Math.max(el(0), el(1)) > 9 ? (el(0) < el(1) ? 0 : 1) : -1;
      if (use === 6) { for (const [px, py] of p) extra.post.push([px * .985 + p[0][0] * .015, 0, -py, 0, h]); }
      else for (let i = 0; i < n; i++) {
        const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % n], l = Math.hypot(x1 - x0, y1 - y0); if (l < .05) continue; u = Math.ceil(u / 4) * 4 + (use === 2 && l > 4 ? -((l % 4) / 2) + 4 : 0);
        const nx = (y1 - y0) / l, nz = (x1 - x0) / l; use = look ? 8 + b.k : blank >= 0 && i % 2 === blank ? 7 : b[0]; const q = v(x0, 0, -y0, nx, 0, nz, wall, a, u, 0); v(x1, 0, -y1, nx, 0, nz, wall, a, u + l, 0); v(x1, h, -y1, nx, 0, nz, wall, a, u + l, h); v(x0, h, -y0, nx, 0, nz, wall, a, u, h); I.push(q, q + 1, q + 2, q, q + 2, q + 3); u += l;
      }
      use = b[0]; if (roof === 0 || n !== 4) {
        const f = THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q[0], q[1])), []), q = nv, hy = use === 2 || use === 3 || use === 5 ? h - .65 : h; for (const [px, py] of p) v(px, hy, -py, 0, 1, 0, rl, a, px * .3, py * .3); for (const t of f) I.push(q + t[0], q + t[1], q + t[2]);
        if (near && (use === 2 || use === 3)) {                              // rooftop life: tin rooms, steel water tanks, condensers, dishes
          const e = i => Math.hypot(p[(i + 1) % n][0] - p[i][0], p[(i + 1) % n][1] - p[i][1]); let k = 0; for (let i = 1; i < n; i++) if (e(i) > e(k)) k = i; const L = e(k), dx = (p[(k + 1) % n][0] - p[k][0]) / L, dy = (p[(k + 1) % n][1] - p[k][1]) / L, ry = Math.atan2(dy, dx);
          for (let t = 2; t < L - 1; t += 4) { const g = (d, o) => [p[k][0] + dx * (t + o) - dy * d, p[k][1] + dy * (t + o) + dx * d], c = R(), put = (A, d, o, z = hy, k = 1, cc) => { const [x, y] = g(d, o); A.push([x, z, -y, ry, k, cc]); }; if (n === 4 && e((k + 1) % 4) < 7) { if (c < .3) put(extra.tank, 2, 0); continue; } if (c < .2) put(extra.shed, 5, 0, hy, .8 + R() * .5, SHED[Math.floor(R() * 5)]); else if (c < .66) put(extra.tank, 2.2, .4); if (R() < .4) put(extra.cond, 3.6, -1); if (R() < .14) put(extra.dish, 1.2, 1, hy, 1, DISH[Math.floor(R() * 5)]); }
        }
      } else {                                                              // pitched roofs on four-cornered houses
        const e = (i, j) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]), o = e(0, 1) >= e(1, 2) ? 0 : 1, c = [0, 1, 2, 3].map(i => p[(i + o) % 4]), W = e((1 + o) % 4, (2 + o) % 4), L = e(o, (1 + o) % 4), rise = roof === 3 ? Math.min(W * .10, 3) : Math.min(W * .24, 3.4), ov = roof === 3 ? .3 : .55;
        const mx = (c[0][0] + c[2][0]) / 2, my = (c[0][1] + c[2][1]) / 2, ex = [(c[1][0] - c[0][0]) / L, (c[1][1] - c[0][1]) / L], ey = [(c[2][0] - c[1][0]) / W, (c[2][1] - c[1][1]) / W], w2 = W / 2 + ov, l2 = L / 2 + ov, r2 = roof === 2 ? Math.max(l2 - w2, .1) : l2, yb = h - ov * rise / (W / 2) * .6;
        const G = (s, t, z) => [mx + ex[0] * s + ey[0] * t, z, -(my + ex[1] * s + ey[1] * t)], A = [G(-l2, -w2, yb), G(l2, -w2, yb), G(l2, w2, yb), G(-l2, w2, yb), G(-r2, 0, h + rise), G(r2, 0, h + rise)];
        const face = (q, c2, uv) => { const [a0, a1, a2] = q, ux = a1[0] - a0[0], uy = a1[1] - a0[1], uz = a1[2] - a0[2], vx = a2[0] - a0[0], vy = a2[1] - a0[1], vz = a2[2] - a0[2]; let X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; const m = Math.hypot(X, Y, Z) || 1; X /= m; Y /= m; Z /= m; const k = nv; q.forEach((t, i) => v(...t, X, Y, Z, c2, a, uv[i][0], uv[i][1])); for (let i = 1; i < q.length - 1; i++) I.push(k, k + i, k + i + 1); };
        face([A[0], A[1], A[5], A[4]], rl, [[-l2, 0], [l2, 0], [r2, 1], [-r2, 1]]); face([A[2], A[3], A[4], A[5]], rl, [[l2, 0], [-l2, 0], [-r2, 1], [r2, 1]]);
        if (use !== 6) { const ec = roof === 2 ? rl : wall, z = roof === 2 ? 0 : h; face([A[1], A[2], A[5]], ec, [[-w2, z], [w2, z], [0, z + .6]]); face([A[3], A[0], A[4]], ec, [[w2, z], [-w2, z], [0, z + .6]]); }
      }
    }
    if (!nv) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(SP.take(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(SN.take(), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(SK.take(), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(ST.take(), 2)); g.setAttribute('aU', new THREE.BufferAttribute(SQ.take(), 2)); g.setIndex(new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(SI.a.subarray(0, SI.n)) : SI.take(), 1));
    const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.userData.block = 1; out.add(m);
  }
  const wm = mat({ roughness: .8, side: THREE.DoubleSide }, { emit: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .74, .42) * uNight * .16;' });
  out.add(wats.mesh(wm), roofs.mesh(wm));
  const steel = mat({ roughness: .35, metalness: .75 }), plain = mat({ roughness: .75 }), G = f => { const P = new Parts(); f(P); return P.geometry(); };
  const add = (A, g, m, d) => { const T = new Map(); for (const q of A) { const k = Math.floor(q[0] / 600) + ',' + Math.floor(q[2] / 600); if (!T.has(k)) T.set(k, []); T.get(k).push(q); } for (const L of T.values()) { const o = inst(g, m, L, d > 900); o.userData.far = lite ? d * .5 : d; out.add(o); } };
  add(extra.tank, G(P => P.box(1.1, .5, 1.1, '#8a8a88', 0, 0, 0).cyl(.55, .55, 1.5, '#dfe3e6', 0, .5, 0, 9).cyl(.55, .15, .2, '#dfe3e6', 0, 2, 0, 9)), steel, 1300);
  add(extra.cond, G(P => P.box(.9, .8, .4, '#e2e1dc').box(.5, .5, .03, '#33363a', 0, .15, .21)), plain, 500); add(extra.dish, G(P => { P.cyl(.04, .04, 1, '#777', 0, 0, 0, 4).add(new THREE.SphereGeometry(.42, 8, 3, 0, 6.3, 0, .9), '#ffffff', 0, 1.2, .1, 2.1, 0, 0); }), plain, 500);
  add(extra.shed, G(P => { P.box(3.8, 2.3, 4.6, '#d5d7d6', 0, 0, 0).box(1.4, 1.1, .06, '#2c3a40', .6, .9, 2.31).add(new THREE.BoxGeometry(4.3, .1, 5.6), '#b4b8ba', 0, 2.5, .2, .09); }), plain, 2600);
  add(extra.post, G(P => P.box(.3, 1, .3, '#c9ccce')), plain, 1800); return out;
}
const M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), VV = new THREE.Vector3(), SS = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** Instances from [x, y, z, turn, height scale, colour?]; culled as one block. */
export function inst(g, m, L, shadow = true) { const o = new THREE.InstancedMesh(g, m, L.length); L.forEach(([x, y, z, r = 0, k = 1, c], i) => { o.setMatrixAt(i, M4.compose(VV.set(x, y, z), QQ.setFromAxisAngle(UP, r), SS.set(1, k, 1))); if (c) o.setColorAt(i, c); }); o.castShadow = shadow; o.receiveShadow = true; o.computeBoundingSphere(); return o; }

/** Temple halls: white walls under a tiered Thai roof, fitted to the footprint's tightest rectangle. */
function wat(P, F, p, h) {
  let best = null; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length], a = Math.atan2(q[1] - p[i][1], q[0] - p[i][0]), c = Math.cos(a), s = Math.sin(a), X = p.map(t => t[0] * c + t[1] * s), Y = p.map(t => -t[0] * s + t[1] * c), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); if (!best || (x1 - x0) * (y1 - y0) < best.A) best = { A: (x1 - x0) * (y1 - y0), a, w: x1 - x0, d: y1 - y0, cx: (x0 + x1) / 2 * c - (y0 + y1) / 2 * s, cy: (x0 + x1) / 2 * s + (y0 + y1) / 2 * c }; }
  let { a, w, d, cx, cy } = best, L = w, W = d, r = a + Math.PI / 2; if (d > w) { L = d; W = w; r = a; }
  const e = Math.min(Math.max(h * .55, 3.8), 6.5), rise = Math.min(W * .52, 7.5), big = W > 7 && L > 9;
  P.push(cx, 0, -cy, r); P.box(W, .8, L, '#ddd6c6').box(W * .82, e - .6, L * .86, '#f1ece1', 0, .8);
  const n = Math.max(2, Math.round(L / 4)); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) P.box(.5, e, .5, '#f6f2ea', s * W * .45, .8, -L * .46 + i * L * .92 / n);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) P.box(.12, e * .5, 1.1, '#6d3526', s * W * .413, 1.7, -L * .42 + (i + .5) * L * .84 / n);
  P.pop(); F.push(cx, 0, -cy, r); thaiRoof(F, { w: W * 1.12, len: L * 1.04, y: e + .8, rise, tiers: big ? 2 : 1, step: Math.min(2.2, L * .12), drop: .8, field: '#cf7030', border: '#2f6040', skirts: W > 6 ? 2 : 1 }); F.pop();
}

/* ---------- trees ---------- */
/** Tree shapes and leaf material, shared by the town and the game. */
export function treeKit() {
  const leaf = mat({ roughness: .9 }, { color: `if (diffuseColor.r > diffuseColor.g * 1.2 && diffuseColor.r < .2) diffuseColor.rgb = vec3(.15, .12, .1); else { bool petal = diffuseColor.r > diffuseColor.g * 1.2; vec3 bloom = diffuseColor.rgb * .8; vec3 vd = normalize(cameraPosition - vW); float far = distance(cameraPosition, vW), rim = abs(dot(vd, normalize(vNW))); if (far < 3.4) discard; if (far < 420. && (diffuseColor.g > diffuseColor.r * 1.12 || diffuseColor.r > .4 && diffuseColor.r > diffuseColor.g * 1.2)) { vec2 lq = vec2(dot(vW, vec3(1.3, 2.1, .4)), dot(vW, vec3(-.5, 1.6, 1.5))) * 1.5; if (vn(lq) * .5 + vn(lq * 2.6) * .5 > .40 + rim * .85 + far * .0008) discard; }
    float n = vn(vW.xz * 1.9 + vW.y * 1.3) * .6 + vn(vW.zx * 5.1 + vW.y * 4.) * .4, k = 1. - smoothstep(.1, 1.5, fwidth(vW.x) + fwidth(vW.z)); float k2 = 1. - smoothstep(.05, .5, fwidth(vW.x) + fwidth(vW.z)), n2 = vn(vec2(vW.x * 3.1 + vW.y * 2.3, vW.z * 3.1 - vW.y * 1.9)); diffuseColor.rgb *= mix(1., .30 + 1.4 * n, .35 + .65 * k); diffuseColor.rgb *= mix(1., .45 + 1.1 * n2, k2); diffuseColor.rgb *= .50 + .66 * smoothstep(-.6, .9, vNW.y); if (petal) diffuseColor.rgb = mix(bloom, diffuseColor.rgb, .5); }`, emit: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.10, .12, .16) * uNight * .5; if (diffuseColor.r > .16 && diffuseColor.r > diffuseColor.g * 1.3) totalEmissiveRadiance += diffuseColor.rgb * vec3(.34, .3, .36) * (1. - uNight * .8);' });          // petals let the light through
  const blob = (P, r, x, y, z, d, c) => { const g = new THREE.IcosahedronGeometry(1, d), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = 1 + .2 * Math.sin(q.getX(i) * 7 + y * 9) * Math.cos(q.getZ(i) * 6 + x * 5); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); } const n = q.clone(); for (let i = 0; i < n.count; i++) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)); n.setXYZ(i, n.getX(i) / l, n.getY(i) / l, n.getZ(i) / l); } g.setAttribute('normal', n); P.add(g, c, x, y, z, 0, x * 3, 0, r, r * .8, r); };
  const full = [0, 1].map(k => { const P = new Parts(); P.cyl(.045, .028, .45, '#6a5a48', 0, 0, 0, 5); const L = k ? [[.27, .02, .74, .02], [.22, .24, .58, .08], [.2, -.2, .6, .12], [.21, .04, .55, -.23], [.17, -.12, .47, -.12], [.16, .1, .46, .22]] : [[.25, -.06, .76, 0], [.23, .16, .66, .12], [.2, -.24, .57, -.04], [.2, -.02, .52, .24], [.19, .14, .5, -.19], [.15, -.14, .8, .14]]; L.forEach(([r, x, y, z], i) => blob(P, r, x, y, z, 1, ['#ffffff', '#eef4e2', '#e2ecd2', '#d8e4c6', '#cfdcbc', '#f4f8ea'][i])); return P.geometry(); });
  const lite = (() => { const P = new Parts(); [[.27, .04, .70, .02], [.23, .20, .56, .10], [.22, -.19, .55, -.06], [.20, .02, .50, -.22]].forEach(([r, x, y, z], i) => blob(P, r, x, y, z, 0, ['#ffffff', '#e2ecd2', '#d6e2c4', '#eef4e2'][i])); P.cyl(.05, .04, .4, '#6a5a48', 0, 0, 0, 3); return P.geometry(); })();
  return { leaf, full, lite, C: ['#48662f', '#557637', '#3d5a2b', '#66803d', '#38532c', '#758a45', '#4e6d35', '#5f7040'].map(c => new THREE.Color(c)) };
}
export function trees(rows, near) {
  const out = new THREE.Group(), R = rnd(11), { leaf, full, lite, C } = treeKit();
  const A = [[], []], B = [];
  for (const r of rows) (near(r[0], r[1]) ? A[Math.floor(R() * 2)] : B).push(r);
  const put = (g, L, n) => { for (let i = 0; i < L.length; i += 1700) { const l = L.slice(i, i + 1700), m = new THREE.InstancedMesh(g, leaf, l.length); l.forEach(([x, y, h], j) => { const H = Math.max(h, 4) * 1.12, w = H * (.95 + R() * .5) * (H > 10 ? .85 : 1.1); m.setMatrixAt(j, M4.compose(VV.set(x, hill(x, y) - .1, -y), QQ.setFromAxisAngle(UP, R() * 6.3), SS.set(w, H, w))); m.setColorAt(j, C[Math.floor(R() * C.length)]); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.userData.near = n; out.add(m); } };
  put(full[0], A[0], 1); put(full[1], A[1], 1); put(lite, B, 0); return out;
}
