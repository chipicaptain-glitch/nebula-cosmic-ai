// Small maths helpers shared by every module.
export const PI = Math.PI, TAU = PI * 2;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const sat = x => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wrapA = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
export const angDamp = (a, b, k, dt) => a + wrapA(b - a) * (1 - Math.exp(-k * dt));
export const approach = (a, b, d) => (a < b ? Math.min(a + d, b) : Math.max(a - d, b));
export const sign = x => (x < 0 ? -1 : 1);
export const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

// Repeatable random numbers (mulberry32).
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.int = (lo, hi) => Math.floor(f.range(lo, hi + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  return f;
}
export const hash2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);
}
export const fbm = (x, y) => noise2(x, y) * .5 + noise2(x * 2.1 + 7, y * 2.1 + 3) * .28 + noise2(x * 4.3 + 1, y * 4.3 + 9) * .15 + noise2(x * 8.7, y * 8.7) * .07;

// Colours are plain [r,g,b] in 0..1 sRGB unless a name says otherwise.
export const hex = h => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
export const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const s2l = c => (c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4));
export const linc = c => [s2l(c[0]), s2l(c[1]), s2l(c[2])];
export const money = n => '$' + Math.round(n).toLocaleString('en-US');
