// node render.cjs still 1.2 5 9.5      → ภาพนิ่งใน still/
// node render.cjs seq <from> <to> <fps> → เฟรมใน out/ (เฟรมที่ i ของ fps นั้น)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const A = __dirname, OS = path.resolve(__dirname, '..'), MT = { js: 'text/javascript', html: 'text/html', json: 'application/json', jpg: 'image/jpeg', woff2: 'font/woff2', css: 'text/css' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/frames.json') { const o = {}; for (const d of fs.readdirSync(A + '/ui')) { if (fs.existsSync(`${A}/ui/${d}/touch.json`)) o[d] = fs.readdirSync(`${A}/ui/${d}`).filter(f => f.endsWith('.jpg')).length; } r.end(JSON.stringify(o)); return; } const f = u.startsWith('/os/') ? OS + u.slice(3) : A + u; fs.readFile(f, (e, b) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MT[path.extname(f).slice(1)] || 'application/octet-stream'); r.end(b); }); });
(async () => {
  await new Promise(k => srv.listen(0, '127.0.0.1', k)); const mode = process.argv[2], arg = process.argv.slice(3).map(Number);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--font-render-hinting=none', '--force-color-profile=srgb'] }), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => { console.error('PAGE', e.stack.slice(0, 600)); }); p.on('console', m => m.type() === 'error' && console.error(m.text().slice(0, 300)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/ad.html`); await p.waitForFunction(() => window.READY, null, { timeout: 60000 });
  const one = async (t, f, o) => { await p.evaluate(t => draw(t), t); await p.screenshot({ path: f, ...o }); };
  if (mode === 'still') { console.log(JSON.stringify(await p.evaluate(() => info))); fs.mkdirSync(A + '/still', { recursive: true }); for (const t of arg) { const s = Date.now(); await one(t, `${A}/still/${t.toFixed(2).padStart(5, '0')}.jpg`, { type: 'jpeg', quality: 90 }); console.log(t, Date.now() - s, 'ms'); } }
  else { const [a, z, fps, k0 = 0, nn = 1] = arg; fs.mkdirSync(A + '/out', { recursive: true }); for (let i = a + k0; i < z; i += nn) { const f = `${A}/out/${String(i).padStart(5, '0')}.jpg`; if (fs.existsSync(f)) continue; await one(i / fps, A + `/out/.t${process.pid}.jpg`, { type: 'jpeg', quality: 96 }); fs.renameSync(A + `/out/.t${process.pid}.jpg`, f); } }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
