// Original music for the radio, the title screen and the chases, written as patterns.
// A song is asked for its notes one sixteenth at a time:
//   s.d(drum, time, volume, options)      s.n(instrument, midi note, time, volume, seconds, options)
//   s.bed(loop, volume) keeps a loop running underneath.
const hit = (p, i) => { const c = p[i % p.length]; return c === 'x' ? 1 : c === 'o' ? .62 : c === '-' ? .3 : 0; };
const pick = (a, k) => a[k % a.length];
/** Play a phrase written as [step, note, length] when its step comes round. */
const line = (s, L, w, t, d, f) => { for (const n of L) if (n[0] === w) f(n[1], n[2] * d, n[3] ?? 1); };

/* ---------- Night Ferry FM: slow, dusty, echoing ---------- */
const FA = [[38, [53, 57, 60, 64]], [43, [53, 59, 64, 69]], [36, [52, 55, 59, 62]], [33, [52, 55, 60, 64]], [38, [53, 57, 60, 64]], [43, [53, 59, 62, 69]], [36, [52, 55, 59, 64]], [33, [49, 55, 59, 64]]];
const FB = [[41, [52, 57, 60, 67]], [40, [50, 55, 59, 64]], [38, [53, 57, 60, 64]], [43, [53, 57, 60, 62]], [41, [52, 57, 60, 67]], [40, [50, 55, 59, 64]], [33, [49, 55, 59, 65]], [38, [53, 57, 60, 64]]];
const FM = [
  [[2, 76, 2], [4, 77, 2], [6, 76, 2], [8, 72, 4], [14, 69, 2], [16, 71, 3], [20, 74, 3], [24, 76, 6]], [[2, 79, 3], [6, 76, 2], [8, 74, 2], [10, 71, 6], [18, 72, 2], [20, 71, 2], [22, 69, 2], [24, 67, 6]],
  [[0, 81, 3], [4, 79, 2], [6, 77, 2], [8, 76, 4], [14, 74, 2], [18, 76, 2], [20, 74, 2], [22, 71, 8]], [[2, 72, 2], [4, 74, 2], [6, 76, 6], [14, 79, 2], [16, 76, 3], [20, 73, 3], [24, 71, 2], [26, 69, 5]],
];
const FF = [[[0, 72, 12], [14, 74, 2], [16, 71, 14]], [[0, 69, 10], [12, 72, 4], [16, 74, 14]], [[0, 76, 12], [14, 77, 2], [16, 79, 14]], [[0, 77, 6], [8, 76, 6], [16, 74, 14]]];
const ferry = {
  name: 'Night Ferry FM', tag: '94.1, slow tunes for wet streets', bpm: 74, bars: 40, swing: .17, gain: .86, need: ['ep', 'sub', 'flute', 'k-soft', 's-soft', 'rim', 'h-shut', 'h-open', 'dust'],
  step(s, i, t, d) {
    const bar = i >> 4, q = i & 15, sec = bar >> 3, k = bar & 7, F = sec === 2 ? FB : FA, [root, ch] = F[k], nx = F[(k + 1) & 7][0], dub = sec === 4, on = bar >= 4 && !(dub && k < 4 && k > 0); s.bed('dust', .3);
    if (q === 0) ch.forEach((m, j) => s.n('ep', m, t + j * .014, .3, d * 13, { pan: -.22, rev: .22 })); if (q === (k & 1 ? 10 : 6) || dub && q === 13) ch.slice(1).forEach(m => s.n('ep', m, t, .17, d * 1.3, { echo: dub ? .8 : .45, pan: .28, lp: 1900 }));
    const b = hit(pick(['x.....o...x...o.', 'x......o..x...o.'], k), q); if (b && bar >= 2) s.n('sub', q >= 14 && nx !== root ? nx + (nx > root ? -2 : 2) : q === 10 ? root + 12 : root, t, .5 * b, d * (q === 0 ? 5 : 3), { lp: 700 });
    if (on) { const kv = hit(pick(['x......o..x.....', 'x..o......x..-..'], bar), q); if (kv) s.d('k-soft', t, .72 * kv); if (q === 4 || q === 12) s.d('s-soft', t + .012, .42, { rev: .12, echo: dub && q === 12 ? .5 : 0 }); if (hit(pick(['.......-.......-', '..-....-.-......'], bar), q)) s.d('rim', t, .1); const h = hit('o-x-o-x-o-x-o-x-', q); s.d(q === 14 && k === 3 ? 'h-open' : 'h-shut', t, .13 * h, { pan: .2 }); if (k === 7 && q > 11) s.d('s-soft', t, .1 + (q - 12) * .06); }
    if (sec === 1 || sec === 3) line(s, FM[(k >> 1) ^ (sec === 3 ? 2 : 0)], i & 31, t, d, (m, l) => s.n('ep', m, t, .26, l, { echo: .32, rev: .2, pan: .1 })); if (sec === 2) line(s, FF[k >> 1], i & 31, t, d, (m, l) => s.n('flute', m, t, .17, l, { a: .05, r: .3, rev: .4, echo: .2, lp: 3200 }));
  },
};

/* ---------- Rooftop 98: house for the towers ---------- */
const RC = [[41, [56, 60, 63, 67]], [36, [55, 58, 60, 63]], [37, [56, 60, 65, 68]], [39, [55, 58, 63, 65]]], ARP = [0, 2, 1, 3, 2, 3, 1, 2];
const roof = {
  name: 'Rooftop 98', tag: 'House music with a view', bpm: 122, bars: 64, swing: .06, gain: .74, need: ['stab', 'zap', 'bass', 'pad', 'k-house', 'clap', 'h-shut', 'h-open', 'shaker', 'cymbal', 'rise', 's-rock'],
  step(s, i, t, d) {
    const bar = i >> 4, q = i & 15, sec = bar >> 3, k = bar & 7, [root, ch] = RC[(bar >> 1) & 3], brk = sec === 4, bld = sec === 5, full = sec === 3 || sec === 6, beat = !brk && !bld;
    if (beat && q % 4 === 0) { s.d('k-house', t, .8); s.duck(t, d * 3.4); } if (bld && k < 6 && q % 4 === 0) s.d('k-house', t, .45 + k * .05); if (sec > 0 && beat && (q === 4 || q === 12)) s.d('clap', t, .4, { rev: .15 }); if ((beat && (sec > 0 || k > 3)) || bld) { if (q % 4 === 2) s.d('h-open', t, .2, { pan: .12 }); s.d('shaker', t, .1 * hit('o-x-', q), { pan: -.3 }); }
    if (q === 0 && k === 0 && sec !== 5) s.d('cymbal', t, .28, { rev: .3 }); if (sec > 0 && !brk && !(bld && k > 5)) { const p = sec === 6 || sec === 3 ? '..x..x.x..x..x.x' : '..x...x...x...xo'; if (hit(p, q)) s.n('bass', q === 15 ? root + 12 : root, t, .5, d * 1.6); }
    const sv = hit('x..o..x...o..o..', q); if (sec >= 2 && sec < 7 && sv) ch.forEach((m, j) => s.n('stab', m, t, .125 * sv, d * (brk ? 3 : 2.2), { pan: (j - 1.5) * .22, lp: brk ? 900 + k * 260 : bld ? 2600 : 3800, echo: brk ? .4 : .14 }));
    if ((brk || bld || full) && q === 0 && !(bar & 1)) ch.forEach((m, j) => s.n('pad', m, t, .1, d * 31, { a: .4, r: .5, pan: (j - 1.5) * .3, side: beat, lp: 1700 })); if (full || bld || brk && k > 3) { const v = hit('x-o-x-ox-o-x-o-o', q); s.n('zap', ch[ARP[i & 7]] + 12, t, .13 * v, d * 1.2, { pan: q & 1 ? .35 : -.35, echo: .26, lp: bld ? 900 + k * 500 + q * 20 : 3600 }); }
    if (bld && k > 3 && (k > 5 || q % 2 === 0)) s.d('s-rock', t, .06 + (k - 4) * .05 + q * .004); if (bld && k === 6 && q === 0) s.d('rise', t, .34);
  },
};

/* ---------- Rust Radio: loud ---------- */
// [step, root, length]; length 0 is a muted chug
const RIFF = [[0, 40, 3], [3, 40, 0], [4, 40, 0], [6, 43, 2], [8, 45, 3], [11, 40, 0], [12, 46, 2], [14, 45, 2], [16, 43, 3], [19, 40, 0], [20, 40, 0], [22, 38, 2], [24, 40, 6], [30, 40, 0]], VERSE = [[0, 0, 0], [2, 0, 0], [4, 0, 0], [6, 0, 2], [8, 0, 0], [10, 0, 0], [12, 0, 2], [14, 0, 0]];
const RV = [40, 40, 43, 45], RH = [48, 43, 50, 45, 48, 43, 47, 47], RB = [40, 43, 45, 48, 40, 43, 50, 47];
const S1 = [[0, 76, 4], [4, 79, 2], [6, 76, 2], [8, 74, 2], [10, 71, 6], [18, 71, 2], [20, 74, 2], [22, 76, 6], [30, 79, 2], [32, 81, 6], [38, 79, 2], [40, 78, 2], [42, 76, 2], [44, 74, 4], [50, 76, 3], [54, 74, 2], [56, 72, 2], [58, 69, 6]], S2 = [[0, 79, 2], [2, 81, 2], [4, 83, 8], [14, 81, 2], [16, 79, 3], [20, 76, 2], [22, 74, 6], [30, 74, 2], [32, 75, 6], [38, 78, 4], [42, 83, 8], [52, 81, 1], [53, 83, 1], [54, 86, 2], [56, 83, 8]];
const rust = {
  name: 'Rust Radio', tag: 'Guitars from the dry docks', bpm: 150, bars: 56, swing: 0, gain: .56, need: ['gtr', 'chug', 'lead', 'pick', 'k-rock', 's-rock', 'h-shut', 'h-open', 'cymbal', 'ride', 't-low', 't-mid', 't-high'],
  step(s, i, t, d) {
    const bar = i >> 4, q = i & 15, sec = bar >> 3, k = bar & 7, kind = ['riff', 'verse', 'chorus', 'riff', 'verse', 'chorus', 'slow'][sec], g = (m, l, v = 1) => { for (const p of [-.62, .62]) if (l) s.n('gtr', m, t + (p > 0 ? .008 : 0), .19 * v, l * d * .96, { pan: p, r: .04 }); else s.n('chug', m, t + (p > 0 ? .006 : 0), .2 * v, 0, { pan: p }); }; let root = 40;
    if (kind === 'riff') { for (const n of RIFF) if (n[0] === (i & 31)) { g(n[1], n[2]); this.b = n[1]; } root = this.b || 40; } else if (kind === 'verse') { root = RV[(k >> 1) & 3]; for (const n of VERSE) if (n[0] === q) g(root, n[2], n[0] % 8 ? .85 : 1); } else if (kind === 'chorus') { root = RH[k]; if (q === 0) g(root, 6); if (q === 6) g(root, 4, .9); if (q === 10) g(root, 6, .95); } else { root = RB[k]; if (q === 0) g(root, 15); }
    if ((kind === 'slow' ? q % 8 === 0 : q % 2 === 0) && !(sec === 0 && k < 4)) s.n('pick', root > 45 ? root - 12 : root, t, .42, d * (kind === 'slow' ? 7 : 1.8));
    const fill = k === 7 && q > 7, D = (n, v, o) => s.d(n, t, v, o); if (sec === 0 && k < 4) { if (q % 4 === 0) D('h-shut', .22); if (k === 3 && q > 11) D('s-rock', .3 + (q - 12) * .06); return; } if (q === 0 && (k === 0 || kind === 'chorus' && k === 4)) D('cymbal', .34, { pan: -.3 });
    if (fill) { const f = 'xx.xx.xx'[q - 8]; if (f === 'x') D(q < 10 ? 's-rock' : q < 12 ? 't-high' : q < 14 ? 't-mid' : 't-low', .55, { pan: (q - 11) * .08 }); if (q === 8) D('k-rock', .7); } else if (kind === 'slow') { if (q === 0 || q === 10) D('k-rock', .72); if (q === 8) D('s-rock', .6, { rev: .3 }); if (q % 4 === 0) D('ride', .2, { pan: .3 }); if (k > 3 && q % 4 === 2) D('t-low', .3); }
    else { const kv = hit(kind === 'chorus' ? pick(['x..x..x.x.......', 'x..x..x.x.x.....'], k) : pick(['x.....x.x.......', 'x.....x.x..x....'], k), q); if (kv) D('k-rock', .75); if (q === 4 || q === 12) D('s-rock', .58); if (kind === 'chorus') { if (q % 4 === 0) D('h-open', .24, { pan: .3 }); } else if (q % 2 === 0) D('h-shut', q % 4 ? .15 : .24, { pan: .3 }); }
    if (sec === 5) line(s, k < 4 ? S1 : S2, i & 63, t, d, (m, l) => s.n('lead', m, t, .2, l * 1.02, { r: .06, echo: .16, vib: l > d * 5 ? 1 : 0 })); if (sec === 3 && k > 3) line(s, [[0, 71, 6], [6, 74, 2], [8, 76, 8], [16, 74, 6], [22, 71, 2], [24, 69, 4], [28, 71, 4]], i & 31, t, d, (m, l) => s.n('lead', m, t, .15, l, { r: .06, echo: .16 }));
  },
};

/* ---------- Old Quay Sounds: lute, reed pipes and hand drums ---------- */
const PEN = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84], QR = [45, 45, 43, 45, 45, 48, 50, 45], QC = { 45: [57, 64, 69], 43: [55, 62, 67], 48: [60, 64, 67], 50: [57, 62, 69] };
const QL = ['5.55.4564.2.34.55.6.8.6542.4.5..', '8.86.8986.54.2.45.4.24.2.1.2.0..', '0.24.5.42.4.5.6.8..9.86.5.6.4.5.', 'a.a98.9a..86.8.98.6.5.65.4.2.4.5'], QF = [[[0, 81, 6], [6, 84, 2], [8, 81, 4], [12, 79, 4], [16, 76, 10], [28, 79, 4]], [[0, 81, 3], [4, 79, 3], [8, 76, 3], [12, 74, 3], [16, 72, 4], [20, 74, 4], [24, 69, 8]], [[0, 76, 6], [6, 79, 2], [8, 81, 8], [16, 79, 4], [20, 76, 4], [24, 74, 8]], [[0, 72, 4], [4, 74, 4], [8, 76, 4], [12, 79, 4], [16, 74, 6], [22, 72, 2], [24, 69, 8]]];
const quay = {
  name: 'Old Quay Sounds', tag: 'Lute, reeds and hand drums', bpm: 104, bars: 40, swing: .1, gain: 1.05, need: ['lute', 'fing', 'reed', 'flute', 'c-high', 'c-low', 'ching', 'chap', 'shaker', 'k-soft'],
  step(s, i, t, d) {
    const bar = i >> 4, q = i & 15, sec = bar >> 3, k = bar & 7, r = QR[k], full = sec > 0;
    if ((full || k > 1) && hit('x..x..x.x.x...x.', q)) s.n('fing', { 0: r, 3: r, 6: r + 12, 8: r + 7, 10: r + 12, 14: r + 7 }[q] - (r > 47 ? 12 : 0), t, q === 0 ? .55 : .42, d * 1.9);
    const rv = hit(sec === 1 ? 'x.......o.......' : 'x.o.x.oox.o.x.o.', q); if (rv && sec !== 4 || rv && k > 3) QC[r].forEach((m, j) => s.n('reed', m, t, .065 * (.5 + rv * .5), d * (sec === 1 ? 7 : 1.7), { a: .012, r: .05, pan: (j - 1) * .3 }));
    if (full || k > 3) { const lo = hit(pick(['x.....x.x..o....', 'x.....x.x..o..o.'], bar), q), hi = hit('..o.x..-..o.x.-o', q); if (lo) s.d('c-low', t, .4 * lo, { pan: -.2 }); if (hi) s.d('c-high', t, .3 * hi, { pan: .22 }); if (q === 0 || q === 8) s.d('k-soft', t, q ? .32 : .5); } if (q === 4 || q === 12) s.d('ching', t, .12, { pan: .35, rev: .15 }); if (q === 0 || q === 8) s.d('chap', t, .1, { pan: .35 }); if (full) s.d('shaker', t, .1 * hit('x-o-', q), { pan: -.35 });
    const lute = sec === 1 ? QL[(k >> 1) & 1] : sec === 3 ? QL[2 + ((k >> 1) & 1)] : sec === 4 && !(k & 2) ? QL[(k >> 2) * 2] : null; if (lute) { const c = lute[i & 31]; if (c !== '.') { const m = PEN[parseInt(c, 16)]; if (q % 8 === 0 && k & 1) s.n('lute', m - 2 > 56 ? PEN[Math.max(0, parseInt(c, 16) - 1)] : m, t - .045, .12, .06); s.n('lute', m, t, q % 4 ? .27 : .36, d * 2.6, { pan: -.12, echo: .12, rev: .12 }); } }
    if (sec === 2 || sec === 4 && k & 2) line(s, sec === 2 ? QF[k >> 1] : QF[(k >> 2) + 1], i & 31, t, d, (m, l) => s.n('flute', m, t, .2, l * .96, { a: .03, r: .12, rev: .3, echo: .15, pan: .1 }));
  },
};

/* ---------- Title theme ---------- */
const TC = [[34, [58, 62, 65, 69]], [36, [55, 60, 64, 67]], [38, [57, 60, 64, 65]], [33, [57, 60, 65, 67]], [34, [58, 62, 65, 69]], [36, [55, 60, 64, 67]], [38, [57, 60, 64, 65]], [38, [57, 62, 64, 69]], [31, [58, 62, 65, 69]], [33, [57, 60, 65, 67]], [34, [58, 62, 65, 70]], [36, [55, 60, 64, 67]], [31, [58, 62, 65, 69]], [33, [57, 60, 65, 69]], [33, [57, 62, 64, 67]], [33, [57, 61, 64, 67]]];
const TM = [[[0, 74, 4], [4, 77, 4], [8, 81, 8], [16, 79, 6], [22, 76, 2], [24, 72, 6], [30, 74, 2], [32, 77, 6], [38, 76, 2], [40, 74, 8], [48, 69, 8], [56, 72, 6]], [[0, 74, 4], [4, 77, 4], [8, 81, 8], [16, 84, 6], [22, 81, 2], [24, 79, 8], [32, 81, 12], [44, 79, 2], [46, 77, 2], [48, 74, 14]], [[0, 70, 8], [8, 74, 8], [16, 72, 8], [24, 77, 8], [32, 74, 6], [38, 77, 2], [40, 82, 8], [48, 79, 14]], [[0, 74, 6], [6, 70, 2], [8, 77, 8], [16, 76, 4], [20, 77, 4], [24, 81, 8], [32, 79, 8], [40, 76, 6], [46, 74, 2], [48, 73, 14]]];
export const THEME = {
  id: 'theme', bpm: 84, bars: 32, swing: 0, gain: .95, need: ['ep', 'pad', 'sub', 'flute', 'bell', 'k-soft', 'h-shut', 'rim'],
  step(s, i, t, d) {
    const bar = i >> 4, q = i & 15, k = bar & 15, two = bar > 15, [root, ch] = TC[k]; if (q === 0) { ch.forEach((m, j) => s.n('pad', m, t, .1, d * 16.5, { a: .7, r: .9, pan: (j - 1.5) * .35, lp: two ? 2200 : 1300 })); s.n('sub', root, t, .42, d * 11, { lp: 600 }); } if (q === 11) s.n('sub', root + 12, t, .2, d * 3, { lp: 600 });
    if (q % 2 === 0) { const a = [0, 1, 2, 3, 2, 1, 3, 2][q >> 1]; s.n('ep', ch[a] + 12, t, q % 8 ? .12 : .17, d * 3.4, { pan: a % 2 ? .3 : -.3, echo: .3, rev: .25 }); } if (bar > 7) { if (q === 0 || q === 7) s.d('k-soft', t, q ? .3 : .5); if (q === 8 && bar > 11) s.d('rim', t, .14, { rev: .5, echo: .3 }); if (two && q % 2 === 0) s.d('h-shut', t, q % 4 ? .1 : .05, { pan: .25 }); }
    if (bar > 3) line(s, TM[k >> 2], i & 63, t, d, (m, l) => { s.n('flute', m, t, .19, l, { a: .06, r: .35, rev: .45, echo: .22 }); if (two) s.n('bell', m, t, .08, l, { rev: .4, pan: -.25 }); });
  },
};

/* ---------- Chase music, thicker as the heat rises ---------- */
const HR = [38, 38, 38, 38, 34, 34, 36, 36];
export const CHASE = {
  id: 'chase', bpm: 138, bars: 16, swing: 0, gain: .7, need: ['bass', 'k-house', 'clap', 'h-shut', 't-low', 't-mid', 'stab', 'zap', 'pad'],
  step(s, i, t, d) {
    const bar = i >> 4, q = i & 15, r = HR[bar & 7], h = s.heat || 2; if (hit('x.xx.x.xx.xx.x.x', q)) s.n('bass', r + (q === 13 ? 12 : 0), t, q % 4 ? .32 : .44, d * 1.3, { lp: 700 + h * 260 }); if (hit('x..x..x...x.x...', q)) s.d('k-house', t, .55); if (q === 4 || q === 12) s.d('clap', t, .26, { rev: .25 }); if (h > 2) s.d('h-shut', t, .11 * hit('x-o-', q), { pan: .25 }); if (hit('......x...x..x.x', q) && bar & 1) s.d(q > 12 ? 't-low' : 't-mid', t, .36, { rev: .2 });
    if (q === 0 && !(bar & 1)) [r + 24, r + 27, r + 31].forEach((m, j) => s.n('pad', m, t, .07, d * 30, { a: .2, r: .4, pan: (j - 1) * .4, lp: 1500 })); if (h > 2 && hit(bar % 4 === 3 ? 'x..x..x..x..x.x.' : 'x.....x.........', q)) [62, 65, 68 + (bar & 1)].forEach(m => s.n('stab', m, t, .1, d * 1.5, { lp: 2600, echo: .2 })); if (h > 3 && q % 4 === 2) s.n('zap', q > 8 ? 75 : 74, t, .1, d, { echo: .3, pan: q > 8 ? .4 : -.4 });
  },
};
export const STATIONS = [ferry, roof, rust, quay];
/** Short tunes for good and bad news: [seconds, instrument, note, level, length]. */
export const JINGLE = {
  win: [[0, 'ep', 58, .3, 1.4], [0, 'ep', 65, .3, 1.4], [0, 'bell', 74, .24, .4], [.16, 'bell', 77, .24, .4], [.32, 'bell', 81, .26, .8], [.62, 'ep', 60, .3, 1], [.62, 'ep', 64, .3, 1], [.62, 'bell', 79, .24, .5], [.94, 'ep', 53, .34, 2.2], [.94, 'ep', 57, .3, 2.2], [.94, 'ep', 60, .3, 2.2], [.94, 'bell', 84, .28, 1.6], [.94, 'bell', 77, .2, 1.6]],
  win2: [[0, 'bell', 77, .24, .3], [.11, 'bell', 81, .24, .3], [.22, 'bell', 84, .28, 1.1], [.22, 'ep', 65, .26, 1.2], [.22, 'ep', 69, .22, 1.2]],
  fail: [[0, 'ep', 57, .34, .7], [0, 'ep', 65, .28, .7], [.34, 'ep', 53, .34, .7], [.34, 'ep', 62, .28, .7], [.7, 'ep', 49, .36, 2.2], [.7, 'ep', 55, .3, 2.2], [.7, 'ep', 58, .28, 2.2], [.7, 'sub', 33, .5, 1.6]],
};
