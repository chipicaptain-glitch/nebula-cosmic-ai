'use strict';
/* Nebula OS — เครื่องมือกลาง: DOM, สปริง, ที่เก็บข้อมูล, อีเวนต์, ท่าลาก */
const N = window.N = { apps: {}, order: [], k: 1, W: 390, H: 844 };

/* ---------- DOM ---------- */
// h('div.card#id', {onclick, style, ...}, ลูก...) — ข้อความเป็น textNode เสมอ
N.h = (sel, props, ...kids) => {
  const m = sel.match(/^([a-z0-9-]*)(.*)$/i);
  const el = document.createElement(m[1] || 'div');
  (m[2].match(/[.#][^.#]+/g) || []).forEach(t => t[0] === '.' ? el.classList.add(t.slice(1)) : el.id = t.slice(1));
  if (props != null && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const k in props || {}) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') for (const s in v) s.startsWith('--') ? el.style.setProperty(s, v[s]) : el.style[s] = v[s];
    else if (k === 'html') el.innerHTML = v;              // ใช้กับ SVG ที่เขียนไว้ในโค้ดเท่านั้น
    else if (k === 'value' || k === 'checked' || k === 'disabled') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  N.add(el, kids);
  return el;
};
N.add = (el, kids) => { for (const c of [kids].flat(9)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c)); return el; };
N.g = (name, size = 22) => N.h('span.g', { html: `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${window.GLYPHS[name] || ''}</svg>` });
N.btn = (glyph, label, fn, cls = '') => N.h('button.ib' + cls, { type: 'button', 'aria-label': label, title: label, onclick: fn }, N.g(glyph));
N.$ = s => document.querySelector(s);
N.clear = el => { while (el.firstChild) el.firstChild.remove(); return el; };

/* ---------- คณิตเล็กน้อย ---------- */
N.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
N.lerp = (a, b, t) => a + (b - a) * t;
N.smooth = (a, b, v) => { const t = N.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
N.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
N.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- อีเวนต์ + ที่เก็บข้อมูล ---------- */
const subs = {}, mem = {};
N.on = (e, f) => { (subs[e] ||= new Set()).add(f); return () => subs[e].delete(f); };
N.emit = (e, ...a) => { for (const f of [...(subs[e] || [])]) { try { f(...a); } catch (x) { console.error(e, x); } } };
N.store = {
  get(k, d) { try { const v = localStorage.getItem('nebula.' + k); if (v != null) return JSON.parse(v); } catch {} return k in mem ? mem[k] : d; },
  set(k, v) { mem[k] = v; try { localStorage.setItem('nebula.' + k, JSON.stringify(v)); return true; } catch { return false; } },
  wipe() { for (const k in mem) delete mem[k]; try { Object.keys(localStorage).filter(k => k.startsWith('nebula.')).forEach(k => localStorage.removeItem(k)); } catch {} }
};
N.S = Object.assign({
  theme: 'auto', wallpaper: 'carina', brightness: 100, volume: 60, wifi: true, bt: true, air: false, dnd: false,
  night: false, haptic: true, uiSound: true, text: 1, icons: 'color', pin: null, place: 'bkk', rotate: false,
  clock: { wght: 620, wdth: 88, fig: 738 }
}, N.store.get('settings', {}));
N.set = (k, v) => { N.S[k] = v; N.store.set('settings', N.S); N.emit('set:' + k, v); N.emit('set', k, v); };

// คลังรูป (IndexedDB) — ถ้าเบราว์เซอร์ไม่ให้ใช้จะเก็บในหน่วยความจำแทน
const ram = new Map();
let dbp;
const idb = () => dbp ||= new Promise(r => { try { const q = indexedDB.open('nebula', 1); q.onupgradeneeded = () => q.result.createObjectStore('photos', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });
const tx = async (mode, fn) => { const d = await idb(); if (!d) return null; return new Promise(r => { try { const q = fn(d.transaction('photos', mode).objectStore('photos')); q.onsuccess = () => r(q.result ?? true); q.onerror = () => r(null); } catch { r(null); } }); };
N.photos = {
  async all() { const a = await tx('readonly', s => s.getAll()); return [...(Array.isArray(a) ? a : []), ...ram.values()].sort((x, y) => y.at - x.at); },
  async put(p) { if (!await tx('readwrite', s => s.put(p))) ram.set(p.id, p); N.emit('photos'); return p; },
  async del(id) { ram.delete(id); await tx('readwrite', s => s.delete(id)); N.emit('photos'); },
  async wipe() { ram.clear(); await tx('readwrite', s => s.clear()); N.emit('photos'); }
};

/* ---------- เวลาแบบไทย ---------- */
const F = (o, tz) => new Intl.DateTimeFormat('th-TH', { ...o, ...(tz ? { timeZone: tz } : {}) });
N.pad = n => String(n).padStart(2, '0');
N.hm = (d = new Date()) => N.pad(d.getHours()) + ':' + N.pad(d.getMinutes());
N.dateLong = d => F({ weekday: 'long', day: 'numeric', month: 'long' }).format(d);
N.dateShort = d => F({ day: 'numeric', month: 'short' }).format(d);
N.monthYear = d => F({ month: 'long', year: 'numeric' }).format(d);
N.wd = (d, s = 'short') => F({ weekday: s }).format(d);
N.ymd = (d = new Date()) => d.getFullYear() + '-' + N.pad(d.getMonth() + 1) + '-' + N.pad(d.getDate());
N.fromYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
N.addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());
N.mmss = s => { s = Math.max(0, Math.round(s)); const hh = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (hh ? hh + ':' + N.pad(m) : m) + ':' + N.pad(s % 60); };
N.ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'เมื่อครู่' : m < 60 ? m + ' นาที' : m < 1440 ? Math.round(m / 60) + ' ชม.' : N.dateShort(new Date(t)); };
N.places = {
  bkk: ['กรุงเทพฯ', 13.7563, 100.5018, 'Asia/Bangkok'], cnx: ['เชียงใหม่', 18.7883, 98.9853, 'Asia/Bangkok'], kkc: ['ขอนแก่น', 16.4419, 102.836, 'Asia/Bangkok'],
  hkt: ['ภูเก็ต', 7.8804, 98.3923, 'Asia/Bangkok'], ubp: ['อุบลราชธานี', 15.2287, 104.8564, 'Asia/Bangkok'], hdy: ['หาดใหญ่', 7.0086, 100.4747, 'Asia/Bangkok'],
  tyo: ['โตเกียว', 35.6762, 139.6503, 'Asia/Tokyo'], lon: ['ลอนดอน', 51.5072, -0.1276, 'Europe/London'], nyc: ['นิวยอร์ก', 40.7128, -74.006, 'America/New_York'], syd: ['ซิดนีย์', -33.8688, 151.2093, 'Australia/Sydney']
};
N.place = () => { const p = N.places[N.S.place] || N.places.bkk; return { name: p[0], lat: p[1], lon: p[2], tz: p[3] }; };

/* ---------- สปริงหลายมิติ (หยุดกลางทาง/เปลี่ยนเป้าได้) ---------- */
N.spring = ({ from, to, vel = {}, k = 260, c = 28, on, done }) => {
  const x = { ...from }, v = {}, keys = Object.keys(to);
  keys.forEach(i => v[i] = vel[i] || 0);
  let raf, last = performance.now(), dead = false;
  const o = { x, v, to, stop() { dead = true; cancelAnimationFrame(raf); } };
  const step = now => {
    if (dead) return;
    let dt = Math.min(.05, (now - last) / 1000); last = now;
    let rest = true;
    for (let n = Math.max(1, Math.ceil(dt / .004)), s = dt / n; n--;) for (const i of keys) { v[i] += (-k * (x[i] - o.to[i]) - c * v[i]) * s; x[i] += v[i] * s; }
    for (const i of keys) if (Math.abs(v[i]) > 1.2 || Math.abs(x[i] - o.to[i]) > .35) rest = false;
    if (rest) { keys.forEach(i => x[i] = o.to[i]); on(x); dead = true; done?.(); return; }
    on(x); raf = requestAnimationFrame(step);
  };
  if (N.calm) { keys.forEach(i => x[i] = to[i]); on(x); dead = true; queueMicrotask(() => done?.()); }
  else raf = requestAnimationFrame(step);
  return o;
};

/* ---------- พิกัดภายในจอ (เผื่อกรอบเครื่องถูกย่อ) ---------- */
N.rect = el => { const r = el.getBoundingClientRect(), s = N.screen.getBoundingClientRect(); return { x: (r.left - s.left) / N.k, y: (r.top - s.top) / N.k, w: r.width / N.k, h: r.height / N.k }; };
N.pt = e => { const s = N.screen.getBoundingClientRect(); return { x: (e.clientX - s.left) / N.k, y: (e.clientY - s.top) / N.k }; };

// ท่าลาก: start(g) คืน false = ไม่รับ, move(g), end(g), tap(g). g = {x,y,dx,dy,vx,vy,x0,y0,t,e}
N.drag = (el, { start, move, end, tap, slop = 6 }) => {
  let g = null;
  el.addEventListener('pointerdown', e => {
    if (e.button > 0 || g) return;
    const p = N.pt(e);
    g = { x0: p.x, y0: p.y, x: p.x, y: p.y, dx: 0, dy: 0, vx: 0, vy: 0, t0: e.timeStamp, lt: e.timeStamp, on: false, id: e.pointerId, e, target: e.target };
    listen(true);
  });
  // ฟังที่ window ระหว่างลาก เพราะเมาส์อาจหลุดจากโซนแคบๆ ก่อนจับ pointer ได้
  const listen = on => { const f = on ? 'addEventListener' : 'removeEventListener'; window[f]('pointermove', mv); window[f]('pointerup', fin); window[f]('pointercancel', fin); };
  const mv = e => {
    if (!g || e.pointerId !== g.id) return;
    const p = N.pt(e), dt = Math.max(1, e.timeStamp - g.lt), a = Math.min(1, dt / 40);
    g.vx += ((p.x - g.x) / dt - g.vx) * a; g.vy += ((p.y - g.y) / dt - g.vy) * a;
    g.x = p.x; g.y = p.y; g.dx = p.x - g.x0; g.dy = p.y - g.y0; g.lt = e.timeStamp; g.e = e;
    if (!g.on) {
      if (Math.hypot(g.dx, g.dy) < slop) return;
      if (start && start(g) === false) { g = null; listen(false); return; }
      g.on = true; try { el.setPointerCapture(g.id); } catch {}
    }
    move?.(g);
  };
  const fin = e => {
    if (!g || e.pointerId !== g.id) return;
    const q = g; g = null; listen(false);
    if (e.timeStamp - q.lt > 90) q.vx = q.vy = 0;
    q.e = e; q.cancel = e.type === 'pointercancel';
    if (q.on) { end?.(q); const stop = c => { c.stopPropagation(); c.preventDefault(); }; el.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', stop, true), 60); }
    else if (!q.cancel) tap?.(q);
  };
};
// ให้เมาส์ลากแถวเลื่อนแนวนอนได้เหมือนนิ้ว
N.mouseScroll = el => {
  let s = null;
  el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && !e.target.closest('input,textarea')) s = { x: e.clientX, l: el.scrollLeft, m: false, id: e.pointerId }; });
  el.addEventListener('pointermove', e => { if (!s) return; const d = (e.clientX - s.x) / N.k; if (!s.m && Math.abs(d) > 6) { s.m = true; el.style.scrollSnapType = 'none'; } if (s.m) el.scrollLeft = s.l - d; });
  const up = e => {
    if (!s) return; const q = s; s = null; if (!q.m) return;
    const w = el.clientWidth, d = el.scrollLeft - q.l, i = Math.round(q.l / w) + (Math.abs(d) > 50 ? Math.sign(d) : 0);
    if (el.dataset.page != null) el.scrollTo({ left: i * w, behavior: 'smooth' });
    setTimeout(() => el.style.scrollSnapType = '', 350);
    const stop = c => { c.stopPropagation(); c.preventDefault(); }; el.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', stop, true), 60);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointerleave', up);
};
N.hold = (el, fn, ms = 420) => { // กดค้าง
  let t, x, y; const off = () => clearTimeout(t);
  el.addEventListener('pointerdown', e => { if (e.button > 0) return; x = e.clientX; y = e.clientY; off(); t = setTimeout(() => { N.buzz(12); const stop = c => { c.stopPropagation(); c.preventDefault(); }; el.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', stop, true), 900); fn(e); }, ms); });
  el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 8) off(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => el.addEventListener(n, off));
  el.addEventListener('contextmenu', e => { e.preventDefault(); if (e.pointerType === 'mouse' || e.button === 2) { off(); fn(e); } });
};
N.buzz = ms => { if (N.S.haptic) try { navigator.vibrate?.(ms); } catch {} };

/* ---------- เครื่องคิดเลข (พาร์เซอร์เอง ไม่ใช้ eval) ---------- */
N.calc = src => {
  const s = src.replace(/[,\s]/g, '').replace(/[×xX]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/π/g, '(3.141592653589793)');
  let i = 0;
  const num = () => { const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]); };
  const atom = () => {
    if (s[i] === '-') { i++; return -pow(); } if (s[i] === '+') { i++; return pow(); }
    let v; if (s[i] === '√') { i++; v = Math.sqrt(atom()); } else if (s[i] === '(') { i++; v = sum(); if (s[i] === ')') i++; else if (i < s.length) throw 0; } else v = num();
    while (s[i] === '%') { i++; v /= 100; } return v;
  };
  const pow = () => { const a = atom(); if (s[i] === '^') { i++; return Math.pow(a, pow()); } return a; };
  const mul = () => { let a = pow(); for (;;) { if (s[i] === '*') { i++; a *= pow(); } else if (s[i] === '/') { i++; a /= pow(); } else if (s[i] === '(' || s[i] === '√') a *= pow(); else return a; } };
  const sum = () => { let a = mul(); for (;;) { const o = s[i]; if (o !== '+' && o !== '-') return a; i++; const j = i, b = mul(); a = o === '+' ? a + b : a - b; if (s[i - 1] === '%' && /^[\d.]+%$/.test(s.slice(j, i))) { const base = o === '+' ? a - b : a + b; a = o === '+' ? base + base * b : base - base * b; } } };
  if (!s) throw 0; const v = sum(); if (i < s.length || !isFinite(v)) throw 0; return +v.toPrecision(12);
};
N.num = v => Math.abs(v) >= 1e12 || (v && Math.abs(v) < 1e-6) ? v.toExponential(5).replace(/\.?0+e/, 'e') : v.toLocaleString('en-US', { maximumFractionDigits: 9 });
