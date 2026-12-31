// Films the game one frame at a time, so the clip is smooth however slow the machine is:
//   node film.js <project> [shot ...] [--stills]        --stills keeps one frame in ten, to look at the framing first
// Reads <project>/shots.js, writes <project>/frames/<shot>/0000.jpg ... and <shot>.json with the sounds the game asked for.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const args = process.argv.slice(2), stills = args.includes('--stills'), [dir, ...only] = args.filter(a => !a.startsWith('--')), P = path.resolve(dir), clip = JSON.parse(fs.readFileSync(P + '/clip.json')), G = require(P + '/shots.js');
const FPS = clip.fps || 30, DPR = G.dpr || 2, VIEW = clip.size.map(v => Math.round(v / DPR)), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm' };

// In the page: the same luck every time, one animation frame per film frame, a list of sounds, and a finger to see.
const INIT = seed => `{ let s = ${seed}; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window), Q = new Map(); let id = 1e6, on = false; window.requestAnimationFrame = f => on ? (Q.set(++id, f), id) : raf(f); window.cancelAnimationFrame = i => { if (!Q.delete(i)) caf(i); };
  window.__film = () => { on = true; }; window.__frame = () => { const L = [...Q.values()]; Q.clear(); for (const f of L) f(performance.now()); };
  window.__draw = true; for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) for (const k of C ? Object.getOwnPropertyNames(C.prototype).filter(k => k.startsWith('draw')) : []) { const f = Object.getOwnPropertyDescriptor(C.prototype, k).value; if (typeof f === 'function') C.prototype[k] = function (...a) { if (window.__draw) return f.apply(this, a); }; }      /* a 3D frame nobody will see is played but not drawn */
  window.__heard = []; window.clipSound = (name, gain = 1) => { window.__heard.push([name, gain]); };
  window.__finger = (i, x, y, a) => { let e = document.getElementById('finger' + i); if (!e) { e = document.createElement('div'); e.id = 'finger' + i; e.style.cssText = 'position:fixed;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:#ffffff70;border:3px solid #ffffffe0;box-sizing:border-box;box-shadow:0 2px 12px #0007;z-index:2147483647;pointer-events:none'; document.documentElement.append(e); } e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.opacity = a; }; }`;

async function shoot(b, base, name) {
  const S = G.shots[name]; if (!S) throw Error(`no shot called ${name} in shots.js`);
  const c = await b.newContext({ viewport: { width: VIEW[0], height: VIEW[1] }, deviceScaleFactor: DPR, hasTouch: G.touch !== false, isMobile: G.touch !== false }), page = await c.newPage(), out = `${P}/frames/${name}`, heard = [], points = new Map();
  page.on('pageerror', e => console.log(name, '[page error]', e.message)); const now = Date.parse(S.now || G.now || '2026-01-01T10:00:00'); await page.clock.install({ time: now - 6e4 }); await page.addInitScript(INIT([...name].reduce((a, x) => a * 31 + x.charCodeAt(0) >>> 0, S.seed || 7)));
  if (G.before) await G.before(page, S); await page.goto(base + (S.page || G.page || 'index.html')); if (G.ready) await page.waitForFunction(G.ready, null, { timeout: 90000 });
  await page.addStyleTag({ content: '*{transition:none!important;animation:none!important;caret-color:transparent!important}' });
  await page.clock.pauseAt(Math.max(now, await page.evaluate('Date.now()') + 400));           // loading had a minute; the shot starts at exactly the hour asked for
  await page.evaluate('__film()');
  let ms = 0, f = 0; const step = async (n = 1, see = false) => { for (let i = 0; i < n; i++) { const to = Math.round(++f * 1000 / FPS); await page.clock.runFor(to - ms); ms = to; await page.evaluate(`__draw = ${see || i > n - 3 && n > 2}; __frame(); ${G.frame || ''}`); } };
  if (G.hook) await page.evaluate(G.hook); if (S.setup) await S.setup(page, step); await step(S.settle ?? 3); await page.evaluate('__heard.length = 0');
  const cdp = await c.newCDPSession(page), spot = async t => { if (Array.isArray(t)) return t; const e = page.locator(t).first(), r = await e.evaluate(e => e.scrollIntoView({ block: 'nearest' }), null, { timeout: 4000 }).then(() => e.boundingBox()).catch(() => null); if (!r) throw Error(`${name}: cannot see ${t}`); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const touch = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...points].map(([id, [x, y]]) => ({ x, y, id })) }), finger = (i, p, a) => page.evaluate(([i, x, y, a]) => __finger(i, x, y, a), [i, ...p, a]);
  const acts = (S.acts || []).map(([kind, t0, ...r], i) => ({ kind, i, a: Math.round(t0 * FPS), b: Math.round((kind === 'key' || kind === 'touch' ? r.shift() : t0) * FPS), r })), N = Math.round(S.seconds * FPS); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  for (let k = 0; k < N; k++) {
    for (const A of acts) {
      if (A.kind === 'tap') { if (k >= A.a - 7 && k <= A.a) { A.p = await spot(A.r[0]); await finger(A.i, A.p, 1 - (A.a - k) / 9); } if (k === A.a) { heard.push([k / FPS, 'tap', 1]); await page.touchscreen.tap(...A.p); } if (k > A.a && k <= A.a + 5) await finger(A.i, A.p, 1 - (k - A.a) / 5); }
      if (A.kind === 'key') { if (k === A.a) await page.keyboard.down(A.r[0]); if (k === A.b) await page.keyboard.up(A.r[0]); }
      if (A.kind === 'touch') { if (k === A.a) { A.p = await spot(A.r[0]); A.q = A.r[1] ? await spot(A.r[1]) : A.p; points.set(A.i, A.p); await touch('touchStart'); } if (k > A.a && k <= A.b) { const u = Math.min(1, (k - A.a) / Math.max(1, Math.min(8, A.b - A.a))), p = A.p.map((v, j) => v + (A.q[j] - v) * u); points.set(A.i, p); await touch('touchMove'); } if (k >= A.a && k <= A.b) await finger(A.i, points.get(A.i), 1); if (k === A.b) { points.delete(A.i); await touch('touchEnd'); await finger(A.i, A.q, 0); } }
      if (A.kind === 'do' && k === A.a) await A.r[0](page, step);
    }
    const skip = stills && k % 10; await step(1, !skip); for (const [n, g] of await page.evaluate('__heard.splice(0)')) heard.push([k / FPS, n, g]);
    if (skip) continue; const s = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, clip: { x: 0, y: 0, width: VIEW[0], height: VIEW[1], scale: DPR } }); fs.writeFileSync(`${out}/${String(k).padStart(4, '0')}.jpg`, Buffer.from(s.data, 'base64'));
  }
  fs.writeFileSync(`${P}/frames/${name}.json`, JSON.stringify(heard)); console.log(`${name}: ${N} frames, sounds: ${[...new Set(heard.map(h => h[1]))].join(' ') || 'none'}`); await c.close();
}
(async () => {
  const root = path.join(P, G.dir || 'game'), sv = G.url ? null : http.createServer((q, r) => { const f = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0]))); if (!f.startsWith(root)) return r.writeHead(403).end(); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  if (sv && !sv.listening) await new Promise(r => sv.once('listening', r)); const base = G.url || `http://127.0.0.1:${sv.address().port}/`, b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const todo = only.length ? only : [...new Set(clip.cuts.filter(c => c.shot).map(c => c.shot))]; let bad = 0; await Promise.all([0, 1].map(async () => { for (let n; (n = todo.shift());) await shoot(b, base, n).catch(e => { bad++; console.log(n, 'STOPPED:', e.message.split('\n')[0]); }); })); await b.close(); sv?.close(); process.exit(bad ? 1 : 0);
})();
