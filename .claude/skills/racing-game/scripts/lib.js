// Shared by check.js and glb.js: a small web server for the game folder and a headless browser that can open it.
const fs = require('fs'), path = require('path'), http = require('http'), { createRequire } = require('module');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
/** Returns null when Playwright is missing. page(options, url) opens a page and waits until window.ready; page.errs collects its errors. */
exports.browser = async dir => {
  const req = createRequire(path.join(dir, 'x.js')), find = n => { for (const r of [req, require]) try { return r.resolve(n); } catch { /* next */ } return null; }, lib = find('playwright') || find('playwright-core'); if (!lib) return null;
  const roots = [dir, process.cwd(), process.env.THREE_DIR && path.dirname(process.env.THREE_DIR), ...(process.env.NODE_PATH || '').split(path.delimiter)].filter(Boolean), three = roots.flatMap(r => [path.join(r, 'node_modules/three'), path.join(r, 'three')]).find(p => fs.existsSync(path.join(p, 'build/three.module.js')));          // a local copy answers for the CDN when there is one
  const web = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e || !f.startsWith(dir) ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
  const b = await require(lib).chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  return { close: async () => { await b.close(); web.close(); }, async page(options, url) {
    const c = await b.newContext(options), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && p.errs.push(m.text().slice(0, 300)));
    if (three) await p.route(/\/npm\/three@[\d.]+\//, r => r.fulfill({ path: path.join(three, r.request().url().split(/three@[\d.]+\//)[1]), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
    await p.goto(`http://localhost:${web.address().port}/${url}`); const t0 = Date.now(); while (!await p.evaluate('window.ready')) { if (p.errs.length) throw Error(p.errs[0]); if (Date.now() - t0 > 60000) throw Error('the page did not get ready in a minute' + (three ? '' : ' (is cdn.jsdelivr.net reachable? if not: npm i three@0.180.0 next to the game)')); await p.waitForTimeout(150); } return p; } };
};
