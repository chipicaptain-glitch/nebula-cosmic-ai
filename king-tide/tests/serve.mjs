// Tiny static file server for playing or testing locally: node tests/serve.mjs [port]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain' };
export function serve(port = 0) {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      const p = path.normalize(decodeURIComponent(q.url.split('?')[0])), f = path.join(root, p === '/' ? 'index.html' : p);
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('not found'); return; }
      r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
    }).listen(port, '127.0.0.1', () => ok({ port: s.address().port, close: () => s.close() }));
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) serve(+process.argv[2] || 8080).then(s => console.log(`King Tide is at http://localhost:${s.port}`));
