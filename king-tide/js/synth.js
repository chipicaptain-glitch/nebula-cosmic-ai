// Every sound in the game is computed here once, into short mono samples. There are no recordings.
export const SR = 32000;
const { sin, cos, exp, tanh, random: rnd, min, max, abs, floor, round, PI } = Math, TAU = PI * 2;
export const hz = m => 440 * 2 ** ((m - 69) / 12);
const nz = () => rnd() * 2 - 1, R = (a, b) => a + rnd() * (b - a), K = f => 1 - exp(-TAU * f / SR);
const mk = (s, f) => { const n = max(8, s * SR | 0), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i / SR, i); return a; };
const LP = f => { const k = K(f); let y = 0; return x => (y += (x - y) * k); }, HP = f => { const k = K(f); let y = 0; return x => x - (y += (x - y) * k); };
/** State-variable filter: .l low, .b band, .h high. */
class Svf { constructor() { this.l = this.b = this.h = 0; } run(x, f, q = .7) { const g = 2 * sin(PI * min(f, SR * .15) / SR); this.l += g * this.b; this.h = x - this.l - q * this.b; this.b += g * this.h; return this; } }
/** Two-pole resonator. */
const RES = (f, bw) => { const r = exp(-PI * bw / SR), a = 2 * r * cos(TAU * f / SR), b = r * r, g = (1 - b) * .6; let y1 = 0, y2 = 0; return x => { const y = g * x + a * y1 - b * y2; y2 = y1; y1 = y; return y; }; };
const env = (t, a, d) => min(1, t / a) * exp(-t * d), sweep = (a, b, k) => t => TAU * (b * t + (a - b) * (1 - exp(-t * k)) / k), step = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Struck object: [frequency, decay, level] for each mode, plus a burst of noise. */
const modes = (s, L, n = 0, nd = 60, cut = 6000) => { const f = LP(cut); return mk(s, t => { let y = n ? f(nz()) * n * exp(-t * nd) : 0; for (const [q, d, g] of L) y += g * sin(TAU * q * t) * exp(-t * d); return y; }); };
const whoosh = (s, a, b, q = .7, p = 1.4) => { const f = new Svf(); return mk(s, t => { const k = t / s; f.run(nz(), a * (b / a) ** k, q); return f.b * sin(PI * k) ** p; }); };
/** Lay sounds over each other: [start, samples, level]. */
const mix = (s, ...L) => { const a = new Float32Array(s * SR | 0); for (const [at, b, g = 1] of L) { const o = at * SR | 0, n = min(b.length, a.length - o); for (let i = 0; i < n; i++) a[o + i] += b[i] * g; } return a; };
/** Fold the tail over the start so the sample can repeat without a seam. */
const loopy = (a, x = .25) => { const m = x * SR | 0, n = a.length - m, b = a.slice(0, n); for (let i = 0; i < m; i++) { const k = i / m; b[i] = a[i] * Math.sqrt(k) + a[n + i] * Math.sqrt(1 - k); } return b; };
/** One cycle built from harmonics, read back at any speed. */
const table = H => { const a = new Float32Array(2049); for (let i = 0; i < 2049; i++) { let y = 0; H.forEach((g, h) => (y += g * sin(TAU * (h + 1) * i / 2048))); a[i] = y; } return a; };
const read = (T, p) => { const x = (p - floor(p)) * 2048, i = x | 0; return T[i] + (T[i + 1] - T[i]) * (x - i); };
const SAW = table(Array.from({ length: 26 }, (_, h) => 1 / (h + 1))), SOFT = table(Array.from({ length: 14 }, (_, h) => 1 / (h + 1) / (1 + ((h + 1) / 4.5) ** 2))), REED = table([1, .62, .74, .4, .46, .24, .28, .13, .14, .07]), HORN = table([1, .8, .9, .6, .5, .42, .3, .22, .16, .1, .06]);

/* ---------- strings ---------- */
/** Plucked string. Returns samples with .f, the pitch they came out at. */
function pluck(f, s, { bright = .5, decay = .996, damp = .5, pick = .13 } = {}) {
  const N = max(4, round(SR / f)), b = new Float32Array(N), a = new Float32Array(s * SR | 0); let y = 0, k = 0; for (let i = 0; i < N; i++) { y += (nz() - y) * bright; b[i] = y; } const c = b.slice(), o = max(1, N * pick | 0); for (let i = 0; i < N; i++) b[i] = c[i] - c[(i + N - o) % N] * .85;
  for (let i = 0; i < a.length; i++) { const j = k + 1 === N ? 0 : k + 1, v = b[k]; a[i] = v; b[k] = decay * (v * (1 - damp) + b[j] * damp); k = j; } a.f = SR / (N - damp); return a;
}
const resample = (a, r) => { const n = floor(a.length / r) - 1, b = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * r, k = x | 0; b[i] = a[k] + (a[k + 1] - a[k]) * (x - k); } return b; };
const tuned = (f, s, o) => { const a = pluck(f, s * 1.05, o); return resample(a, f / a.f); };
/** Amp and speaker: fuzz, then the lows and fizz taken off. */
const amp = (a, drive, hi = 3400, lo = 95) => { const h = HP(lo), l = LP(hi), l2 = LP(hi * 1.15), p = LP(5200), m = RES(720, 900); return a.map(x => { const y = tanh(p(x) * drive); return h(l2(l(y)) + m(y) * .35); }); };
const chord = (m, s, mute) => { const f = hz(m), o = { bright: mute ? .3 : .62, decay: mute ? .962 : .9972, damp: .5, pick: .17 }, L = [f, f * 1.4983, f * 2.003, f * 1.004].map(q => tuned(q, s, o)), n = min(...L.map(a => a.length)), a = new Float32Array(n); for (const b of L) for (let i = 0; i < n; i++) a[i] += b[i]; return amp(a, mute ? 5 : 7.5, mute ? 2100 : 3300); };

/* ---------- voices ---------- */
const FORM = { a: [760, 1180, 2500], e: [520, 1780, 2500], i: [310, 2150, 2900], o: [540, 880, 2400], u: [340, 820, 2250] };
function vox(v, f0, s, { bend = 0, a = .02, r = .05, air = .05, to = null } = {}) { const [F1, F2, F3] = FORM[v], G2 = to ? FORM[to] : null, r1 = RES(F1, 90), r2 = RES(F2, 110), r3 = RES(F3, 170), q = G2 && RES(G2[1], 120), h = LP(2600); let p = 0; return mk(s, t => { const k = t / s; p += f0 * 2 ** (bend * k / 12) * (1 + .012 * sin(TAU * 5.3 * t)) / SR; const x = read(SAW, p) + nz() * air, w = min(1, t / a) * min(1, (s - t) / r); return h(r1(x) + r2(x) * .7 + r3(x) * .3 + (q ? q(x) * k * .6 : 0)) * w; }); }

/* ---------- engines ---------- */
/** n firings at f per second, each one a small burst that rings through the exhaust. */
function motor(f, n, L, noise, nd, A) { const len = round(n * SR / f), a = new Float32Array(len), tail = .085 * SR | 0, lp = LP(1800); for (let k = 0; k < n; k++) { const at = round((k + R(-.018, .018)) * SR / f), g = A[k % A.length]; for (let i = 0; i < tail; i++) { const t = i / SR; let y = lp(nz()) * noise * exp(-t * nd); for (const [q, d, v] of L) y += v * sin(TAU * q * t) * exp(-t * d); a[(at + i + len) % len] += y * g * min(1, i / 9); } } return a; }

export const BOOK = {};
const add = (name, make, o = {}) => (BOOK[name] = { make, ...o });
/** Same instrument sampled at several pitches. */
export const INST = {};
const inst = (name, L, make, o = {}) => { INST[name] = L; for (const m of L) add(`${name}:${m}`, () => make(m), { m, ...o }); };

/* ---------- interface ---------- */
add('click', () => mk(.07, t => sin(sweep(1250, 820, 60)(t)) * env(t, .002, 70) + nz() * .25 * exp(-t * 260)));
add('no', () => { const l = LP(900); return mk(.3, t => { const k = t < .13 ? t : t - .15; return k < 0 ? 0 : l(read(SOFT, t * (t < .13 ? 196 : 155))) * env(k, .004, 17); }); });
add('cash', () => mix(.7, [0, modes(.2, [[1870, 60, .5], [3120, 70, .4]], .5, 90)], [.09, modes(.6, [[2093, 9, .6], [2637, 10, .6], [3136, 11, .5], [4186, 16, .25], [6272, 24, .15]], .3, 120)]));
const bells = (L, gap, d, s) => mix(s, ...L.map((m, i) => [i * gap, mk(s - i * gap, t => (sin(TAU * hz(m) * t + 1.3 * exp(-t * 9) * sin(TAU * hz(m) * 3 * t)) + .2 * sin(TAU * hz(m) * 2 * t)) * env(t, .003, d))]));
add('boat', () => bells([74, 77, 81, 86, 89], .075, 5, 1.2)); add('heal', () => bells([65, 69, 72, 77], .085, 4, 1.1)); add('gate2', () => bells([81, 88], .05, 8, .7)); add('clear', () => bells([76, 81], .16, 4.2, 1.3)); add('phone', () => { const L = [76, 81, 79, 84]; return bells([...L, ...L], .095, 13, 1.1); });
add('beep', () => mk(.2, t => read(SOFT, t * 587) * env(t, .003, 9) * min(1, (.2 - t) * 40))); add('go', () => mk(.55, t => (read(SOFT, t * 880) + read(SOFT, t * 1174.7) * .6) * env(t, .003, 5) * min(1, (.55 - t) * 20)));
add('spotted', () => mix(.45, [0, mk(.12, t => read(SAW, t * 698) * env(t, .004, 14))], [.12, mk(.32, t => read(SAW, t * 740) * env(t, .004, 9))]));
add('heat', () => { const l = new Svf(); return mk(1.1, t => { const x = read(SAW, t * 73.4) + read(SAW, t * 77.8) + read(SAW, t * 146.8) * .7 + read(SAW, t * 220) * .4; return tanh(l.run(x, 260 + 2200 * exp(-t * 5), .8).l * .9) * env(t, .006, 2.8) + nz() * .3 * exp(-t * 30); }); });
add('tune', () => { const f = new Svf(); let p = 0; return mk(.42, t => { const k = t / .42, w = 700 + 1900 * sin(PI * k * 1.7) ** 2; p += w / SR; f.run(nz(), 900 + w, .5); return (f.b * .7 + sin(TAU * p) * .22) * sin(PI * k) ** .6; }); });
add('tide', () => { const l = LP(620), l2 = LP(900), f = new Svf(); return mk(3.6, t => { const e = step(0, .5, t) * (1 - step(2.1, 3, t)), x = read(HORN, t * 98) + read(HORN, t * 98.7) + read(HORN, t * 146.6) * .7 + read(HORN, t * 49) * .6, w = sin(PI * min(1, t / 3.6)) ** 1.6; f.run(nz(), 300 + 900 * w, .9); return l2(l(x)) * e * .55 + f.b * w * .8; }); });

/* ---------- on foot ---------- */
for (let k = 0; k < 3; k++) { add('step' + k, () => { const l = LP(620 + k * 120); return mk(.13, t => l(nz()) * env(t, .003, 48) * 2.4 + sin(TAU * (92 + k * 9) * t) * env(t, .002, 52) * .6); }); add('wet' + k, () => { const f = new Svf(); return mk(.24, t => { f.run(nz(), 900 + 2600 * exp(-t * 14) + k * 200, .7); return f.b * env(t, .008, 17); }); }); }
add('jump', () => whoosh(.2, 380, 900, .8)); add('land', () => modes(.22, [[78, 24, 1], [132, 34, .5]], .9, 42, 900)); add('swing', () => whoosh(.2, 500, 1700, .55, 2)); add('throw', () => whoosh(.26, 420, 2100, .6, 1.6));
add('punch', () => modes(.24, [[96, 26, 1], [170, 40, .5]], 1.5, 60, 2300)); add('thump', () => modes(.26, [[70, 20, 1], [118, 30, .6]], .8, 48, 1000)); add('hurt', () => mix(.34, [0, modes(.3, [[82, 20, 1], [140, 32, .5]], 1, 40, 1200)], [.02, vox('u', 210, .2, { bend: -5, to: 'a' }), 1.2]));
add('swap', () => mix(.3, [0, modes(.12, [[1500, 75, .5], [2700, 100, .4], [620, 60, .5]], .5, 160)], [.11, modes(.18, [[1900, 60, .6], [3300, 90, .4], [740, 50, .6]], .5, 150)]));
add('reload', () => mix(.72, [0, modes(.15, [[1250, 60, .6], [2300, 90, .4], [420, 45, .5]], .6, 120)], [.26, modes(.18, [[980, 50, .6], [2050, 80, .5], [360, 40, .7]], .7, 100)], [.47, modes(.24, [[1700, 48, .7], [2900, 70, .5], [560, 40, .6]], .7, 130)]));
add('huh', () => vox('a', 185, .26, { bend: 6, to: 'e' })); add('scream', () => vox('a', 430, .62, { bend: -4, air: .16, a: .03, r: .2, to: 'e' })); add('grunt', () => vox('u', 150, .22, { bend: -5, air: .12, to: 'a' })); for (const v in FORM) add('v-' + v, () => vox(v, 200, .19, { a: .025, r: .07, air: .09 }), { f: 200 });
add('splash', () => { const f = new Svf(), l = LP(420); return mk(1.2, t => { f.run(nz(), 500 + 2600 * exp(-t * 4.5), .8); return f.b * env(t, .012, 4.6) + l(nz()) * env(t, .01, 7) * 2; }); });

/* ---------- vehicles ---------- */
add('door', () => mix(.34, [0, modes(.12, [[1300, 80, .3], [2100, 110, .2]], .4, 140)], [.05, modes(.29, [[88, 26, 1], [150, 38, .7], [390, 70, .3]], 1, 60, 1700)]));
add('start', () => { const l = LP(1500); return mk(1.05, t => { const c = t < .46 ? read(SAW, t * 74) * (.45 + .55 * abs(sin(TAU * 5.6 * t))) * .6 + sin(TAU * 640 * t) * .08 : 0, u = t - .4, g = u > 0 ? tanh(3 * read(SAW, 34 * u + 46 * u * u)) * env(u, .05, 3.4) : 0; return l(c + g + nz() * .16 * (t < .5 ? .6 : exp(-u * 6))) * min(1, (1.05 - t) * 8); }); });
const horn = (L, s) => { const l = LP(3200), n = L.length; return mk(s, t => l(L.reduce((y, f) => y + read(HORN, t * f), 0) / n) * min(1, t * 90) * min(1, (s - t) * 45)); };
add('horn-car', () => horn([392, 494], .42)); add('horn-small', () => horn([587, 593], .3)); add('horn-big', () => horn([185, 233, 277], .75)); add('horn-boat', () => horn([147, 185], .9));
add('e-four', () => motor(60, 16, [[92, 36, 1], [186, 58, .75], [408, 90, .4], [815, 150, .2], [1650, 260, .08]], .5, 95, [1, .84, .95, .78]), { loop: 1, f: 60 });
add('e-two', () => motor(84, 14, [[168, 72, 1], [490, 110, .62], [1120, 190, .36], [2250, 280, .16]], .5, 130, [1, .92]), { loop: 1, f: 84 });
add('e-big', () => motor(40, 12, [[60, 20, 1], [121, 38, .75], [298, 80, .42], [880, 190, .24]], .9, 70, [1, .8, .93, .85, .97, .78]), { loop: 1, f: 40 });
add('e-boat', () => motor(48, 12, [[78, 24, 1], [165, 46, .66], [344, 80, .34], [720, 130, .15]], .8, 45, [1, .82, .92, .8]), { loop: 1, f: 48 });
add('e-long', () => motor(56, 12, [[112, 42, 1], [342, 74, .85], [905, 140, .5], [1750, 220, .26]], .8, 90, [1, .75, .9, .7]), { loop: 1, f: 56 });
add('skid', () => { const a = RES(930, 60), b = RES(1310, 90), c = RES(690, 80); let m = 0; return loopy(mk(1.1, t => { m += (nz() - m) * .004; const x = nz() + read(SAW, t * 926 + m * 8) * .35; return (a(x) + b(x) * .6 + c(x) * .5) * (.75 + .25 * sin(TAU * 17 * t)); }), .25); }, { loop: 1 });
add('roll', () => { const l = LP(520), h = HP(70); return loopy(mk(1.6, () => h(l(nz()))), .3); }, { loop: 1 }); add('hiss', () => { const l = LP(6500), h = HP(1500); return loopy(mk(1.4, () => h(l(nz()))), .3); }, { loop: 1 });
add('wash', () => { const l = LP(1500), h = HP(170); return loopy(mk(1.7, t => h(l(nz())) * (.65 + .2 * sin(TAU * 3 * t / 1.4) + .15 * sin(TAU * 7 * t / 1.4))), .3); }, { loop: 1 });
add('wind', () => { const f = new Svf(); return loopy(mk(3.3, t => f.run(nz(), 420 + 150 * sin(TAU * t / 1.5) + 90 * sin(TAU * t / .75), .8).b), .3); }, { loop: 1 });
const HITS = [[183, 9, .8], [271, 11, .7], [412, 14, .6], [633, 18, .5], [947, 22, .4], [1312, 28, .3], [2110, 36, .2]], glass = (s, n, o = 0) => mix(s, ...Array.from({ length: n }, () => { const f = R(2600, 7200); return [o + rnd() ** 2 * (s - .2 - o), mk(.16, t => sin(TAU * f * t) * exp(-t * R(30, 34))), R(.1, .32)]; }));
add('crash', () => mix(1.1, [0, modes(1, HITS, 2.2, 8, 3800)], [0, modes(.4, [[58, 12, 2]], 0)], [.02, glass(1, 26), 1.2])); add('thud', () => modes(.45, [[72, 15, 1], [128, 22, .7], [270, 40, .3], [540, 60, .15]], 1.3, 30, 1300)); add('bash', () => modes(.55, HITS.map(([f, d, g]) => [f * 1.08, d * 1.5, g]), 1.6, 20, 3000)); add('smash', () => glass(.8, 30));
add('clank', () => modes(.7, [[430, 9, .8], [1010, 12, .7], [1730, 16, .5], [2650, 22, .35], [140, 24, .8]], .8, 60)); add('crack', () => modes(.35, [[210, 26, 1], [480, 34, .7], [860, 44, .4]], 1.6, 38, 2600));
add('spray', () => { const h = HP(2300); return mk(1.3, t => h(nz()) * min(1, t * 14) * min(1, (1.3 - t) * 5) * (.7 + .3 * sin(TAU * 1.6 * t)) + (t < .3 ? sin(TAU * 1900 * t) * (abs(sin(TAU * 9 * t)) > .93 ? .6 : 0) : 0)); });
add('gate', () => { const r = RES(210, 50), r2 = RES(540, 90), l = LP(260); let m = 0; return mk(2.6, t => { m += (nz() - m) * .0012; const x = read(SAW, 46 * t + m * 30) * (.5 + .5 * sin(TAU * 2.3 * t) ** 2); return ((r(x) + r2(x) * .5) * 1.6 + l(nz()) * 1.3) * min(1, t * 5) * (1 - step(2, 2.6, t)) + (t > 2.05 ? sin(TAU * 58 * (t - 2.05)) * exp(-(t - 2.05) * 9) * 1.4 : 0); }); });
add('wail', () => { const s = 3.2, n = round(s * SR), w = i => 640 + 520 * (.5 - .5 * cos(TAU * i / n)), l = LP(3000); let sum = 0; for (let i = 0; i < n; i++) sum += w(i) / SR; const c = round(sum) / sum; let p = 0; return mk(s, (t, i) => { p += w(i) * c / SR; return l(tanh(2.4 * sin(TAU * p))); }); }, { loop: 1 });
add('chop', () => { const n = 8, len = .72, l = LP(700); return loopy(mk(len + .09, t => { const u = (t * n / len) % 1 * len / n; return sin(TAU * 66 * u) * exp(-u * 26) + l(nz()) * exp(-u * 34) * 1.4 + sin(TAU * 1720 * t) * .025; }), .09); }, { loop: 1 });
add('rail', () => { const l = LP(240), k = LP(1200); return loopy(mk(2.2, t => { const u = t % .64, c = u < .1 ? u : u > .13 && u < .24 ? u - .13 : -1; return l(nz()) * 2 + (c >= 0 ? k(nz()) * exp(-c * 46) * 1.6 : k(0)) + sin(TAU * 420 * t) * .02; }), .28); }, { loop: 1 });

/* ---------- fights ---------- */
const gun = (s, d, f, tail) => { const h = LP(5200), l = LP(800), p = sweep(f * 3.2, f, 34); return mk(s, t => tanh(h(nz()) * exp(-t * d) * 2.6 + sin(p(t)) * exp(-t * 20) * 1.3) + l(nz()) * exp(-t * tail) * .8); };
add('shot-pistol', () => gun(.6, 42, 62, 8)); add('shot-smg', () => gun(.36, 60, 84, 12)); add('pop', () => gun(.34, 58, 120, 14)); add('boom', () => { const f = new Svf(), p = sweep(120, 34, 6); return mk(2.6, t => { f.run(nz(), 90 + 1900 * exp(-t * 5), .9); return tanh((f.l * 2.2 * env(t, .004, 2) + sin(p(t)) * exp(-t * 2.8) * 1.2) * 1.5); }); });
add('tick', () => modes(.09, [[2900, 110, .5], [1800, 90, .5]], .6, 200));

/* ---------- weather and places ---------- */
add('rain', () => { const h = HP(700), l = LP(7200); const a = mk(2.9, () => h(l(nz())) * .5); for (let k = 0; k < 260; k++) { const o = rnd() * (a.length - 700) | 0, f = R(1400, 5200), g = R(.1, .5); for (let i = 0; i < 420; i++) a[o + i] += g * sin(TAU * f * i / SR) * exp(-i / 70); } return loopy(a, .4); }, { loop: 1 });
add('water', () => { const f = new Svf(), a = mk(4.4, t => f.run(nz(), 360 + 200 * sin(TAU * t / 2), .9).b * (.42 + .3 * sin(TAU * t / 4) + .22 * sin(TAU * t / 1.333 + 1))); for (let k = 0; k < 16; k++) { const o = rnd() * (a.length - 4200) | 0, q = R(260, 620), g = R(.05, .16); for (let i = 0; i < 3600; i++) { const t = i / SR; a[o + i] += g * sin(TAU * (q * t + 900 * t * t)) * env(t, .008, 32); } } return loopy(a, .4); }, { loop: 1 });
add('city', () => { const l = LP(150), l2 = LP(420); return loopy(mk(4.4, t => l(nz()) * 2.6 + l2(nz()) * .22 * (1 + sin(TAU * t / 4)) + sin(TAU * 98 * t) * .02), .4); }, { loop: 1 });
add('crick', () => mk(1.68, t => { const c = (f, per, o, n) => { const u = (t + o) % per, k = floor(u / .03), q = u - k * .03; return k < n && q < .019 ? sin(TAU * f * t) * sin(PI * q / .019) : 0; }; return c(4300, .42, 0, 3) + c(3820, .56, .2, 4) * .6; }), { loop: 1 });
add('bird', () => mix(.9, ...[0, .13, .24, .5, .6].map(o => { const a = R(2900, 4200), b = a * R(.75, 1.35); return [o, mk(.09, t => sin(sweep(a, b, 25)(t)) * sin(PI * t / .09)), R(.5, 1)]; })));
add('gull', () => mix(1.5, ...[0, .32, .6, .84, 1.06].map((o, k) => [o, mk(.3, t => { const p = sweep(1450 - k * 70, 880 - k * 40, 7)(t); return (sin(p) + .5 * sin(p * 2) + .3 * sin(p * 3)) * sin(PI * min(1, t / .3)) ** .7; }), 1 - k * .12])));
add('thunder', () => { const l = LP(130), l2 = LP(700), B = [0, .22, .5, .95, 1.5, 2.2].map(o => [o, R(.4, 1)]); return mk(4.4, t => { let e = 0; for (const [o, g] of B) if (t > o) e += g * env(t - o, .03, 1.7); return l(nz()) * e * 5 + l2(nz()) * exp(-t * 5) * 1.2; }); });

/* ---------- drums ---------- */
add('k-soft', () => { const p = sweep(120, 47, 30), l = LP(1100); return mk(.42, t => tanh(sin(p(t)) * env(t, .002, 8.5) * 1.5 + l(nz()) * exp(-t * 90) * .5)); }); add('k-house', () => { const p = sweep(190, 46, 34); return mk(.42, t => tanh(sin(p(t)) * env(t, .001, 7) * 2.1 + nz() * exp(-t * 320) * .5)); }); add('k-rock', () => { const p = sweep(165, 56, 48), h = HP(1800); return mk(.34, t => tanh(sin(p(t)) * env(t, .001, 11) * 1.8 + h(nz()) * exp(-t * 140) * .9)); });
add('s-soft', () => { const f = new Svf(); return mk(.3, t => { f.run(nz(), 1700, 1.1); return sin(TAU * 188 * t) * env(t, .001, 30) * .7 + f.b * env(t, .001, 19) * 1.3; }); }); add('s-rock', () => { const h = HP(420), l = LP(6800); return mk(.42, t => tanh((sin(sweep(260, 186, 40)(t)) * env(t, .001, 17) * 1 + h(l(nz())) * (exp(-t * 15) + .22 * exp(-t * 7))) * 1.5)); });
add('rim', () => modes(.09, [[1720, 75, .8], [820, 60, .7], [2600, 110, .3]], .3, 300)); add('clap', () => { const f = new Svf(); return mk(.32, t => { f.run(nz(), 1350, .8); const b = t < .034 ? exp(-(t % .0115) * 260) : exp(-(t - .034) * 17); return f.b * b; }); });
const metal = t => { let y = 0; for (const f of [2.03, 3.01, 4.17, 5.43, 6.79, 8.21]) y += (t * f * 408) % 1 < .5 ? 1 : -1; return y / 6; }, hat = (s, d) => { const h = HP(6200), h2 = HP(5200); return mk(s, t => h2(h(metal(t) * .7 + nz() * .6)) * env(t, .001, d)); };
add('h-shut', () => hat(.09, 62)); add('h-open', () => hat(.42, 9)); add('shaker', () => { const h = HP(4200); return mk(.13, t => h(nz()) * sin(PI * min(1, t / .11)) ** 2); }); add('cymbal', () => { const h = HP(3600); return mk(2, t => h(metal(t) * .5 + nz()) * env(t, .002, 2.3)); }); add('ride', () => { const h = HP(3800); return mk(.8, t => h(metal(t * 1.13) * .8 + nz() * .2) * env(t, .001, 5) + sin(TAU * 4200 * t) * exp(-t * 14) * .12); });
for (const [n, f] of [['t-low', 76], ['t-mid', 112], ['t-high', 152]]) add(n, () => { const p = sweep(f * 1.7, f, 20), l = LP(1600); return mk(.5, t => sin(p(t)) * env(t, .002, 8) + l(nz()) * exp(-t * 60) * .5); });
add('c-high', () => { const p = sweep(370, 322, 40), h = LP(3600); return mk(.24, t => sin(p(t)) * env(t, .001, 18) + h(nz()) * exp(-t * 130) * .7); }); add('c-low', () => { const p = sweep(236, 190, 30), h = LP(1800); return mk(.34, t => sin(p(t)) * env(t, .001, 12) + h(nz()) * exp(-t * 110) * .5); });
const ching = d => modes(d < 10 ? 1.5 : .14, [[3150, d, .7], [3176, d * 1.1, .5], [5240, d * 1.5, .4], [7420, d * 2.2, .22]], .3, 260); add('ching', () => ching(2.6)); add('chap', () => ching(34)); add('dust', () => { const h = HP(1500), a = mk(3.4, () => h(nz()) * .035); for (let k = 0; k < 46; k++) { const o = rnd() * (a.length - 90) | 0, g = R(.1, .9) ** 2; for (let i = 0; i < 40; i++) a[o + i] += g * nz() * exp(-i / 7); } return loopy(a, .3); }, { loop: 1 });
add('rise', () => { const f = new Svf(); return mk(3.9, t => { const k = t / 3.9; f.run(nz(), 300 * 14 ** k, .6); return f.b * k * k; }); });

/* ---------- instruments ---------- */
inst('ep', [48, 60, 72], m => { const f = hz(m), d = 1.05 + (m - 48) * .022; return mk(2.7, t => { const e = exp(-t * d), I = .95 * exp(-t * 2.8) + .16, w = sin(TAU * f * t); return (sin(TAU * f * t + I * w) + .26 * sin(TAU * f * 2 * t + .5 * w) * e + sin(TAU * f * 14.02 * t) * exp(-t * 30) * .07) * e * min(1, t * 300) * min(1, (2.7 - t) * 6); }); });
inst('sub', [36], m => { const f = hz(m); return mk(1.7, t => tanh((sin(TAU * f * t) + .42 * sin(TAU * f * 2 * t) + .16 * sin(TAU * f * 3 * t)) * env(t, .006, 1.2) * 1.3) * min(1, (1.7 - t) * 12)); });
inst('bass', [36, 48], m => { const f = hz(m), s = new Svf(); return mk(.8, t => tanh(s.run(read(SAW, f * t) + read(SOFT, f * t * .5) * .5, 150 + 1500 * exp(-t * 13), .55).l * 1.5) * env(t, .003, 2.6) * min(1, (.8 - t) * 14)); });
inst('pick', [40], m => { const a = tuned(hz(m), 1.5, { bright: .42, decay: .9975, damp: .5, pick: .2 }), l = LP(1700); return a.map(x => tanh(l(x) * 3.2)); }); inst('fing', [45], m => { const a = tuned(hz(m), 1.3, { bright: .2, decay: .996, damp: .5, pick: .3 }), l = LP(1100); return a.map((x, i) => l(x) + sin(TAU * hz(m) * i / SR) * exp(-i / SR * 3.2) * .3); });
inst('pad', [57, 69], m => { const V = [-.75, -.25, 0, .5, .75].map(d => [round((hz(m) + d * hz(m) / 220) * 4) / 4, rnd()]), l = LP(1500), f = t => V.reduce((y, [q, p]) => y + read(SOFT, q * t + p), 0); for (let i = 0; i < 2000; i++) l(f(4 - (2000 - i) / SR)); return mk(4, t => l(f(t))); }, { loop: 1 });
inst('stab', [60], m => { const s = new Svf(), f = hz(m); return mk(.75, t => s.run(read(SAW, f * t) + read(SAW, f * 1.006 * t + .3) + read(SAW, f * .995 * t + .6), 420 + 3600 * exp(-t * 9), .5).l * env(t, .003, 4.2) * min(1, (.75 - t) * 12)); }); inst('zap', [72], m => { const s = new Svf(), f = hz(m); return mk(.42, t => s.run(read(SAW, f * t) + read(SAW, f * 1.004 * t), 500 + 3400 * exp(-t * 17), .4).l * env(t, .002, 8)); });
inst('bell', [72], m => { const f = hz(m); return mk(2.2, t => (sin(TAU * f * t + 1.7 * exp(-t * 4) * sin(TAU * f * 3.51 * t)) + .3 * sin(TAU * f * 2.003 * t)) * env(t, .002, 2.3)); }); inst('wood', [69], m => { const f = hz(m); return mk(.6, t => sin(TAU * f * t) * env(t, .001, 9) + .35 * sin(TAU * f * 3.94 * t) * exp(-t * 26) + .12 * sin(TAU * f * 9.2 * t) * exp(-t * 55)); });
inst('lute', [57, 69], m => { const a = tuned(hz(m), 1.3, { bright: .85, decay: .9945, damp: .42, pick: .09 }), r = RES(1500, 500), h = HP(140); return a.map(x => h(tanh(x * 1.6) + r(x) * .5)); });
inst('flute', [72], m => { const f = hz(m), n = new Svf(); let p = 0; return mk(1.9, t => { p += f * (1 + .0065 * sin(TAU * 5.1 * t) * step(.22, .6, t) - .02 * exp(-t * 40)) / SR; n.run(nz(), f * 2, .5); return (sin(TAU * p) + .2 * sin(TAU * 2 * p) + .09 * sin(TAU * 3 * p) + n.b * (.09 + .4 * exp(-t * 26))) * min(1, t / .045) * (1 - .18 * step(.1, .5, t)); }); });
inst('reed', [57, 69], m => { const f = round(hz(m) * 2) / 2, l = LP(3000); return mk(2, t => l(read(REED, f * t) + read(REED, (f + .5) * t + .4) * .7)); }, { loop: 1 });
inst('gtr', [40, 45], m => chord(m, 2.4)); inst('chug', [40, 45], m => chord(m, .34, 1)); inst('lead', [64, 74], m => { const f = hz(m), a = tuned(f, 2.1, { bright: .7, decay: .9988, damp: .5, pick: .22 }), b = tuned(f * 1.003, 2.1, { bright: .6, decay: .9988, damp: .5, pick: .3 }), n = min(a.length, b.length), c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = (a[i] + b[i]) * (1 + i / SR); return amp(c, 15, 3000, 180); });

/** Compute one entry: samples scaled to a common peak with clean edges. */
export function render(name) { const b = BOOK[name], a = b.make(); let m = 1e-6, dc = 0; for (let i = 0; i < a.length; i++) dc += a[i]; dc /= a.length; for (let i = 0; i < a.length; i++) { a[i] -= dc; if (abs(a[i]) > m) m = abs(a[i]); } const g = .92 / m, n = a.length; for (let i = 0; i < n; i++) a[i] *= g; if (!b.loop) { for (let i = 0; i < 24; i++) a[i] *= i / 24; for (let i = 0; i < 160 && i < n; i++) a[n - 1 - i] *= i / 160; } return a; }
