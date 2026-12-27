// An upright clip that shows how to get into the game: real screenshots, a ring round what to press, and a zoom.
//   node how_film.js <screens folder: 1.png ... 6.png> <game frames: start-0000.jpg ...> <fonts folder> <backdrop.jpg> <out folder> [from] [to] [every nth]
// The game frames come from  SIZE=844x390 node play_film.js start <folder>.  Times are in how_cut.json, shared with how_sound.py.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [, , SCR, GAME, FONTS, BACK, OUT, from_ = '0', to_ = '1e9', nth_ = '1'] = process.argv, CUT = JSON.parse(fs.readFileSync(path.join(__dirname, 'how_cut.json')));
const PAGE = `<!doctype html><meta charset=utf8><style>@font-face{font-family:K;src:url(/font/kanit600.ttf)}@font-face{font-family:K5;src:url(/font/kanit500.ttf)}@font-face{font-family:S;src:url(/font/srisakdi700.ttf)}body{margin:0;background:#000}canvas{display:block}</style><canvas id=c width=1080 height=1920></canvas><script>
const X = 1080, Y = 1920, W = 1170, H = 2532, g = c.getContext('2d'), CUT = ${JSON.stringify(CUT)}, INK = '#143a29', HOT = '#c9540f', CREAM = '#fffdf8', im = {}, E = CUT.shots, TAU = Math.PI * 2; g.imageSmoothingQuality = 'high';
const load = (k, u) => new Promise((r, x) => { const i = new Image(); i.onload = () => { im[k] = i; r(); }; i.onerror = () => x(Error(u)); i.src = u; });
const lim = u => Math.min(1, Math.max(0, u)), io = u => (u = lim(u), u * u * u * (u * (6 * u - 15) + 10)), out = u => 1 - (1 - lim(u)) ** 3, mix = (a, b, u) => a + (b - a) * u, back = u => { u = lim(u); return 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; };
const box = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
/* the camera: which point of the phone sits where, how big, and how it is held */
const cam = t => { const L = CUT.camera; let a = L[0], b = L[0], u = 1; for (const k of L) if (t >= k[0]) { a = b; b = k; u = io((t - k[0]) / k[1]); } const v = b.slice(2).map((q, i) => i === 2 ? Math.exp(mix(Math.log(a[i + 2]), Math.log(q), u)) : mix(a[i + 2], q, u)); v[2] *= 1 + .012 * Math.sin(t * .9); return { x: v[0], y: v[1], s: v[2], px: v[3], py: v[4], r: v[5] * Math.PI / 180 }; };
const at = (C, x, y) => { const dx = (x - C.x) * C.s, dy = (y - C.y) * C.s, k = Math.cos(C.r), n = Math.sin(C.r); return [C.px + dx * k - dy * n, C.py + dx * n + dy * k]; };
const gameAt = t => { const G = CUT.game; for (let i = 1; i < G.length; i++) if (t < G[i][0]) return Math.round(mix(G[i - 1][1], G[i][1], (t - G[i - 1][0]) / (G[i][0] - G[i - 1][0]))); return G.at(-1)[1]; };
const screen = (n, t) => { if (n < 7) { g.drawImage(im[n], 0, 0, W, H); if (n === 4) { const a = 1 - lim((t - CUT.toast) / .16); if (a > 0) { g.globalAlpha = a; g.fillStyle = '#f5f5f5'; g.fillRect(150, 272, 870, 420); g.globalAlpha = 1; } } return; }
  g.save(); g.translate(W, 0); g.rotate(Math.PI / 2); g.fillStyle = '#000'; g.fillRect(0, 0, H, W); g.drawImage(im['g' + Math.max(0, gameAt(t))], 0, 0, H, W); g.restore(); };
function phone(C, t) {
  g.save(); g.translate(C.px, C.py); g.rotate(C.r); g.scale(C.s, C.s); g.translate(-C.x, -C.y);
  g.shadowColor = '#00100a90'; g.shadowBlur = 60; g.shadowOffsetY = 18; g.fillStyle = '#0a0d0c'; box(-34, -34, W + 68, H + 68, 190); g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 5; g.strokeStyle = '#66756d'; g.stroke(); box(0, 0, W, H, 156); g.clip();
  let i = 0; while (i + 1 < E.length && t >= E[i + 1][0]) i++; const [t0, n, how, d] = E[i], u = i ? io((t - t0) / d) : 1;
  if (u < 1) { g.save(); if (how === 'push') g.translate(-W * .3 * u, 0); screen(E[i - 1][1], t); if (how !== 'fade') { g.fillStyle = 'rgba(0,0,0,' + .3 * u + ')'; g.fillRect(0, 0, W, H); } g.restore(); }
  g.save(); if (how === 'push') g.translate(W * (1 - u), 0); if (how === 'rise') g.translate(0, H * (1 - u)); if (how === 'fade') g.globalAlpha = u; screen(n, t); g.restore(); g.restore();
}
/* a ring drawn by hand, a little more than once round */
function ring(C, [t0, t1, x, y, rx, ry], t, k) {
  if (t < t0 || t > t1) return; const [cx, cy] = at(C, x, y), a = rx * C.s, b = ry * C.s, u = io((t - t0) / .55), q = Math.min(lim((t - t0) / .3), lim((t1 - t) / .14)), beat = 1 + .025 * Math.sin((t - t0 - .55) * Math.PI * 2) * (t > t0 + .55);
  g.save(); g.globalAlpha = q; g.fillStyle = '#04140dA0'; g.beginPath(); g.rect(0, 0, X, Y); g.ellipse(cx, cy, a * 1.03, b * 1.05, 0, 0, TAU, true); g.fill('evenodd'); g.globalAlpha = lim((t1 - t) / .14);
  g.beginPath(); const N = 90, m = Math.ceil(N * u); for (let i = 0; i <= m; i++) { const v = i / N, w = -2.3 + v * TAU * 1.13, o = 1 + .05 * Math.sin(w * 1.5 + k * 2) + .075 * (v - .5); g.lineTo(cx + Math.cos(w) * a * o * beat + 5 * Math.sin(w * 3 + k), cy + Math.sin(w) * b * (o + .05 * v) * beat); }
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 26; g.stroke(); g.strokeStyle = '#f23312'; g.lineWidth = 15; g.stroke(); g.restore();
}
function finger(C, [tp, x, y], t) {
  const u = t - tp; if (u < -.45 || u > .4) return; const [cx, cy] = at(C, x, y), come = out((u + .45) / .35), q = u > .12 ? 1 - lim((u - .12) / .25) : come, d = (1 - come) * 150, p = 1 - .18 * Math.exp(-((u / .07) ** 2));
  g.save(); if (u > 0) { g.globalAlpha = .8 * (1 - lim(u / .4)); g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, 52 + 190 * u, 0, TAU); g.stroke(); } g.globalAlpha = q; g.shadowColor = '#0009'; g.shadowBlur = 22; g.fillStyle = '#ffffffc8'; g.strokeStyle = '#143a29'; g.lineWidth = 6; g.beginPath(); g.arc(cx + d * .7, cy + d, 47 * p, 0, TAU); g.fill(); g.shadowColor = 'transparent'; g.stroke(); g.restore();
}
function caption([t0, t1, n, big, small], t) {
  if (t < t0 || t > t1) return; const u = back((t - t0) / .4), q = Math.min(lim((t - t0) / .14), lim((t1 - t) / .12)); g.save(); g.globalAlpha = q; g.font = '68px K'; const w = g.measureText(big).width, bw = w + 190, x = (X - bw) / 2, y = 196; g.translate(X / 2, y + 70); g.scale(mix(.86, 1, u), mix(.86, 1, u)); g.translate(-X / 2, -y - 70);
  g.shadowColor = '#00100a80'; g.shadowBlur = 34; g.shadowOffsetY = 8; g.fillStyle = HOT; box(x, y, bw, 140, 70); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = CREAM; g.beginPath(); g.arc(x + 70, y + 70, 50, 0, TAU); g.fill(); g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.fillStyle = HOT; g.font = '66px K'; g.fillText(n, x + 70, y + 93); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '68px K'; g.fillText(big, x + 144, y + 94);
  if (small) { const v = lim((t - t0 - small[0]) / .25); if (v > 0) { g.globalAlpha = q * v; g.font = '46px K5'; const s = g.measureText(small[1]).width + 76; g.fillStyle = CREAM; g.shadowColor = '#00100a70'; g.shadowBlur = 24; box((X - s) / 2, y + 160, s, 88, 44); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = INK; g.textAlign = 'center'; g.fillText(small[1], X / 2, y + 220); } } g.restore();
}
const say = (s, f, col, y, a, up = 26) => { if (a <= 0) return; g.save(); g.globalAlpha = lim(a); g.font = f; g.fillStyle = col; g.textAlign = 'center'; g.shadowColor = '#00100acc'; g.shadowBlur = 26; g.shadowOffsetY = 4; g.fillText(s, X / 2, y + (1 - out(a)) * up); g.restore(); };
window.frame = t => {
  const C = cam(t), A = CUT.intro, Z = CUT.end; g.globalAlpha = 1; g.drawImage(im.back, 0, 0, X, Y); phone(C, t); CUT.rings.forEach((r, i) => ring(C, r, t, i)); CUT.taps.forEach(p => finger(C, p, t)); CUT.captions.forEach(k => caption(k, t));
  const i = Math.min(1, lim((A - t) / .3)); say('วิธีเข้าเกม', '104px K', '#fff', 292, i, 0); say('นครปฐม ซิตี้', '150px S', '#ffdf9a', 500, i, 0);
  say('นครปฐม ซิตี้', '176px S', '#ffdf9a', 1190, (t - Z) / .5); if (t > Z + .4) { const a = lim((t - Z - .4) / .35); g.save(); g.globalAlpha = a; g.translate(0, (1 - out(a)) * 26); g.font = '76px K'; const d = '27 ธันวาคม', h = '4 โมงเย็น', w = g.measureText(d).width, v = g.measureText(h).width, x = (X - w - v - 96) / 2; g.fillStyle = '#fff'; g.fillText(d, x, 1370); g.fillStyle = HOT; box(x + w + 32, 1280, v + 64, 124, 26); g.fill(); g.fillStyle = '#fff'; g.fillText(h, x + w + 64, 1370); g.restore(); } say('ลิงก์อยู่หน้าโปรไฟล์', '56px K5', CREAM, 1500, (t - Z - .9) / .4);
  const f = lim((CUT.seconds - .06 - t) / .5); if (f < 1) { g.fillStyle = 'rgba(0,0,0,' + (1 - f) + ')'; g.fillRect(0, 0, X, Y); }
};
window.ready = (async () => { await Promise.all([...[1, 2, 3, 4, 5, 6].map(n => load(n, '/scr/' + n + '.png')), load('back', '/back'), ...Array.from({ length: 150 }, (_, i) => load('g' + i, '/game/start-' + String(i).padStart(4, '0') + '.jpg')), ...['68px K', '46px K5', '150px S'].map(f => document.fonts.load(f, 'นครปฐม'))]); return 1; })();
</script>`;
(async () => {
  const send = (r, f) => fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200); r.end(b); }), sv = http.createServer((q, r) => { const u = q.url, n = path.basename(u); u === '/' ? (r.writeHead(200, { 'content-type': 'text/html' }), r.end(PAGE)) : send(r, u === '/back' ? BACK : path.join(u.startsWith('/scr') ? SCR : u.startsWith('/game') ? GAME : FONTS, n)); }).listen(0);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('[err]', e.message)); await p.goto('http://localhost:' + sv.address().port); await p.evaluate('ready'); fs.mkdirSync(OUT, { recursive: true });
  const end = Math.min(Math.round(CUT.seconds * CUT.fps), +to_); for (let k = +from_; k < end; k += +nth_) { await p.evaluate(t => frame(t), k / CUT.fps); await p.screenshot({ path: `${OUT}/${String(k).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 95 }); } await b.close(); sv.close();
})();
