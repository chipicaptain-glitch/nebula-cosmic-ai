// เก็บไฟล์ของระบบไว้ใช้ออฟไลน์: ลองเน็ตก่อน ถ้าไม่มีเน็ตใช้ที่เก็บไว้
const V = 'nebula-1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/os.css', 'css/apps.css', 'fonts/anuphan.woff2', 'fonts/clock.woff2', 'data/stars.js', 'lib/astronomy.browser.min.js', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['glyphs', 'lib', 'icons', 'wallpaper', 'audio', 'astro', 'shell', 'home', 'main', 'apps/core', 'apps/talk', 'apps/media', 'apps/sky', 'apps/time', 'apps/tools', 'apps/settings'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('nebula-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
