'use strict';
/* หน้าโฮม: กริดไอคอน วิดเจ็ตสด โหมดจัดเรียง และค้นหา */
{
const { h, g, $, clear, clamp } = N;
const home = $('#home');
const DEF = { pages: [[{ w: 'sky' }, { a: 'photos' }, { a: 'music' }, { a: 'clock' }, { a: 'weather' }, { w: 'cal' }, { w: 'moon' }, { a: 'sky' }, { a: 'notes' }, { a: 'calculator' }, { a: 'settings' }], [{ w: 'music' }, { a: 'calendar' }, { a: 'terminal' }, { w: 'world' }, { w: 'note' }]], dock: ['phone', 'messages', 'nebula', 'camera'] };
let L = N.store.get('layout', null) || DEF;
const size = { sky: [4, 2], cal: [2, 2], moon: [2, 2], music: [2, 2], world: [4, 2], note: [4, 2] };
let page = 0, edit = false;

const appEl = id => {
  const a = N.apps[id], n = N.badge(id), el = h('button.app', { type: 'button', 'data-app': id, 'aria-label': a.name + (n ? ` มี ${n} รายการใหม่` : ''), onclick: () => { if (!edit) N.open(id); } }, N.icon(id), h('span.lb', a.name), n ? h('span.n', String(n)) : null);
  N.hold(el, () => { if (edit) return; const r = N.rect(el); N.menu({ x: r.x, y: r.y + r.h + 4, top: r.y }, [...(a.quick || []).map(([ic, t, args]) => [ic, t, () => N.open(id, args)]), ['layout-grid', 'จัดเรียงหน้าโฮม', () => setEdit(true)]]); });
  return el;
};
N.badge = id => N.apps[id]?.badge?.() || 0;
const wEl = id => { const [w, r] = size[id], el = h('button.widget.w-' + id, { type: 'button', style: { gridColumn: `span ${w}`, gridRow: `span ${r}` }, 'data-w': id }); draws[id](el); N.hold(el, () => !edit && N.menu({ x: N.W / 2 - 110, y: N.rect(el).y + 30 }, [['layout-grid', 'จัดเรียงหน้าโฮม', () => setEdit(true)]])); return el; };

/* ---------- วิดเจ็ต ---------- */
const draws = {
  note(el) { clear(el); const n = N.notesDb.all()[0], [t, ...r] = (n?.text || 'ยังไม่มีโน้ต\nแตะเพื่อเริ่มจด').split('\n'); N.add(el, [h('b', t), ...r.map(x => x.trim()).filter(Boolean).slice(0, 5).map(x => h('span', x.replace(/^- /, '')))]); el.onclick = () => !edit && N.open('notes', n ? { id: n.id } : { fresh: 1 }); },
  sky(el) { // เส้นทางดวงอาทิตย์วันนี้ คำนวณจากตำแหน่งจริง
    const s = N.astro.sun(), now = Date.now(), wx = N.wx.now(), dl = s.set - s.rise, f = (now - s.rise) / dl, day = f > 0 && f < 1, gold = day && (f < .1 || f > .9) || Math.abs(f) < .04 || Math.abs(f - 1) < .04;
    const [a, b, c] = gold ? ['#d4694a', '#f5a564', '#7d3147'] : day ? ['#2a83bd', '#79bfe0', '#1d5f80'] : ['#0b1a33', '#1f3f63', '#081222'];
    const X = t => 24 + t * 312, Y = t => 112 - Math.sin(clamp(t, -.12, 1.12) * Math.PI) * 74, pts = Array.from({ length: 41 }, (_, i) => { const t = i / 40; return `${X(t).toFixed(1)} ${Y(t).toFixed(1)}`; });
    const m = N.astro.where('Moon'), stars = day ? '' : Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 73) % 360}" cy="${(i * 37) % 96}" r="${.6 + (i % 3) * .45}" fill="#fff" opacity="${.35 + (i % 4) * .15}"/>`).join('');
    const done = Math.round(clamp(f, 0, 1) * 40);
    el.innerHTML = `<svg viewBox="0 0 360 160" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true"><defs><linearGradient id="wsk" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="360" height="160" fill="url(#wsk)"/>${stars}<path d="M${pts.join('L')}" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round"/>${day ? `<path d="M${pts.slice(0, done + 1).join('L')}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="${X(f)}" cy="${Y(f)}" r="19" fill="#ffe08a" opacity=".3"/><circle cx="${X(f)}" cy="${Y(f)}" r="10.5" fill="#ffe9a8"/>` : `<g transform="translate(276 26)">${N.astro.moonSvg(new Date(), 34)}</g>`}<path d="M0 118Q60 100 120 112T240 108T360 114V160H0z" fill="${c}" opacity=".85"/><path d="M0 134Q80 118 170 130T360 126V160H0z" fill="${c}"/></svg>`;
    N.add(el, [h('span.wt', h('b', wx.t + '°'), h('span', N.place().name, h('br'), wx.name)), h('span.wb', h('span', g('sunrise', 17), N.astro.hm(s.rise)), h('span', g('sunset', 17), N.astro.hm(s.set)))]); el.setAttribute('aria-label', `สภาพอากาศ ${N.place().name} ${wx.t} องศา ${wx.name}`); el.onclick = () => !edit && N.open('weather');
  },
  cal(el) { clear(el); const d = new Date(), ev = N.events.on(d).filter(e => !e.t || e.t >= N.hm(d)).slice(0, 2), tm = ev.length ? [] : N.events.on(N.addDays(d, 1)).slice(0, 2); N.add(el, [h('span.cd', h('i', N.wd(d, 'long')), h('b', d.getDate())), ...(ev.length ? ev : tm).map(e => h('span.ce', { style: { '--c': e.c } }, h('small', (tm.length ? 'พรุ่งนี้ ' : '') + (e.t || 'ทั้งวัน')), e.title)), ev.length + tm.length ? null : h('span.ce', 'ไม่มีนัดแล้ววันนี้')]); el.onclick = () => !edit && N.open('calendar'); },
  moon(el) { const p = N.astro.phase(); clear(el); N.add(el, [h('span.mo', { html: N.astro.moonSvg(new Date(), 82) }), h('b', p.name), h('small', `สว่าง ${Math.round(p.lit * 100)}%`)]); el.onclick = () => !edit && N.open('sky'); },
  music(el) { const p = N.player, t = p.t; el.innerHTML = N.cover(t); N.add(el, [h('span.mt', h('b', t.title), h('small', t.artist)), h('span.mp', g(p.playing ? 'pause' : 'play', 22))]); el.lastChild.classList.add('fill'); el.lastChild.onclick = e => { if (edit) return; e.stopPropagation(); p.toggle(); }; el.setAttribute('aria-label', 'เพลง ' + t.title); el.onclick = () => !edit && N.open('music'); },
  world(el) { clear(el); const now = new Date(); N.add(el, ['bkk', 'tyo', 'lon', 'nyc'].map(k => { const [n, , , tz] = N.places[k], [H, M] = N.astro.hm(now, tz).split(':').map(Number), nt = H < 6 || H >= 18; return h('span.wc', h('span', { html: `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="29" fill="${nt ? '#13242b' : '#fff'}"/><g stroke="${nt ? '#fff' : '#13242b'}" stroke-linecap="round"><path d="M30 31V16" stroke-width="4" transform="rotate(${(H % 12) * 30 + M / 2} 30 30)"/><path d="M30 32V9" stroke-width="2.6" transform="rotate(${M * 6} 30 30)"/></g><circle cx="30" cy="30" r="2.8" fill="#ff5a36"/></svg>` }), h('b', n), h('small', N.pad(H) + ':' + N.pad(M))); })); el.onclick = () => !edit && N.open('clock', { tab: 'world' }); }
};
N.widgets = (only) => home.querySelectorAll('.widget').forEach(e => { if (!only || e.dataset.w === only) draws[e.dataset.w](e); });
['player', 'events', 'wx', 'notesDb'].forEach(e => N.on(e, () => N.widgets({ player: 'music', events: 'cal', wx: 'sky', notesDb: 'note' }[e]))); N.on('set:place', () => N.widgets());

/* ---------- วาดหน้าโฮม ---------- */
let pages, dots;
N.homeDraw = () => {
  clear(home); pages = h('div#pages', { 'data-page': '', onscroll: () => { const i = Math.round(pages.scrollLeft / pages.clientWidth); if (i !== page) { page = i; [...dots.children].forEach((d, j) => d.classList.toggle('on', j === i)); } } });
  L.pages.forEach(items => pages.append(h('div.page', items.map(x => x.a ? N.apps[x.a] && appEl(x.a) : draws[x.w] && wEl(x.w)))));
  dots = h('span.dotsp', L.pages.map((_, i) => h('i' + (i === page ? '.on' : ''))));
  N.add(home, [pages, h('button#ask' + (edit ? '.done' : ''), { type: 'button', onclick: () => edit ? setEdit(false) : N.search(true) }, edit ? 'เสร็จสิ้น' : [g('search', 19), 'ค้นหาหรือสั่งงาน'], dots), h('div#dock', L.dock.map(appEl))]);
  pages.scrollLeft = page * pages.clientWidth; N.mouseScroll(pages);
  N.drag(pages, { slop: 14, start: q => !edit && q.dy > 0 && Math.abs(q.dy) > Math.abs(q.dx) * 1.4, end: q => { if (q.dy > 50) N.search(true); } });
  if (edit) wireEdit();
};
N.badges = () => { home.querySelectorAll('.app').forEach(e => { const n = N.badge(e.dataset.app), o = e.querySelector('.n'); if (o && String(n) === o.textContent) return; o?.remove(); if (n) e.append(h('span.n', String(n))); }); };
const setEdit = v => { edit = v; home.classList.toggle('edit', v); if (!v) N.store.set('layout', L); N.homeDraw(); if (v) N.toast('ลากเพื่อย้ายไอคอนและวิดเจ็ต'); };
N.on('editdone', () => setEdit(false));
N.layoutReset = () => { N.store.set('layout', null); L = JSON.parse(JSON.stringify(DEF)); N.homeDraw(); };
L = JSON.parse(JSON.stringify(L));
// ลากสลับตำแหน่ง: จับตำแหน่งใกล้สุดแล้วเรียงใหม่แบบ FLIP
const wireEdit = () => home.querySelectorAll('.app,.widget').forEach(el => {
  el.style.touchAction = 'none'; let base, last = 0;
  N.drag(el, { start() { base = N.rect(el); el.classList.add('drag'); N.buzz(6); }, move(q) {
    el.style.transform = `translate(${q.dx + base.x - (el._bx ?? base.x)}px,${q.dy + base.y - (el._by ?? base.y)}px)`; if (performance.now() - last < 160) return;
    const sibs = [...home.querySelectorAll('.app,.widget')].filter(x => x !== el), hit = sibs.find(x => { const r = N.rect(x); return q.x > r.x + r.w * .12 && q.x < r.x + r.w * .88 && q.y > r.y + r.h * .08 && q.y < r.y + r.h * .92; }); if (!hit) return;
    const inDock = x => x.parentNode.id === 'dock'; if (inDock(hit) && !el.dataset.app) return; if (inDock(hit) !== inDock(el) && !hit.dataset.app) return; last = performance.now();
    const all = [...home.querySelectorAll('.app,.widget')].filter(x => x !== el), old = all.map(x => N.rect(x));
    if (inDock(hit) !== inDock(el)) { const mk = document.createComment(''); el.before(mk); hit.before(el); mk.replaceWith(hit); } else { const a = [...hit.parentNode.children], fw = el.parentNode === hit.parentNode && a.indexOf(el) < a.indexOf(hit); fw ? hit.after(el) : hit.before(el); }
    el.style.transform = ''; const r = N.rect(el); el._bx = r.x; el._by = r.y; el.style.transform = `translate(${q.dx + base.x - r.x}px,${q.dy + base.y - r.y}px)`;
    all.forEach((x, i) => { const b = N.rect(x), dx = old[i].x - b.x, dy = old[i].y - b.y; if (dx || dy) x.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: N.calm ? 0 : 240, easing: 'cubic-bezier(.2,.9,.25,1)' }); }); N.buzz(4);
  }, end() { el.classList.remove('drag'); el.style.transform = ''; el._bx = el._by = undefined; L.pages = [...home.querySelectorAll('.page')].map(p => [...p.children].map(x => x.dataset.app ? { a: x.dataset.app } : { w: x.dataset.w })); L.dock = [...$('#dock').children].map(x => x.dataset.app); N.store.set('layout', L); } });
});

/* ---------- ค้นหา ---------- */
const S = $('#search'), inp = h('input#sr-in', { type: 'search', placeholder: 'แอป โน้ต คำสั่ง หรือโจทย์เลข', autocomplete: 'off', 'aria-label': 'ค้นหา', oninput: () => res(), onkeydown: e => { if (e.key === 'Enter') out.querySelector('button')?.click(); } }), out = h('div#sr-out');
N.add(S, [h('div#sr-box', g('search', 20), inp, N.btn('x', 'ปิดการค้นหา', () => N.search(false))), out]);
N.search = on => { S.classList.toggle('on', on); if (on) { inp.value = ''; res(); inp.focus({ preventScroll: true }); } else inp.blur(); };
const row = (ic, t, sub, fn) => h('button.srow', { type: 'button', onclick: () => { N.search(false); fn(); } }, N.icons[ic] ? N.icon(ic) : g(ic, 24), h('span', t, sub ? h('small', sub) : null));
const res = () => {
  clear(out); const q = inp.value.trim(), lo = q.toLowerCase(), has = s => s && s.toLowerCase().includes(lo);
  if (!q) { N.add(out, [h('h3', 'แอปทั้งหมด'), h('div.sgrid', N.order.map(id => { const e = appEl(id); e.onclick = () => N.search(false); return e; })), h('h3', 'ลองสั่ง'), ...['ตั้งเวลา 10 นาที', 'เปิดโหมดมืด', 'จดโน้ต ซื้อกาแฟ', 'คืนนี้มีดาวอะไรบ้าง'].map(t => row('sparkles', t, '', () => N.open('nebula', { ask: t })))]); return; }
  try { if (/[\d)]\s*[-+*/×÷^%]/.test(q)) out.append(row('calculator', N.num(N.calc(q)), q, () => N.open('calculator', { expr: q }))); } catch {}
  const A = N.order.filter(id => has(N.apps[id].name) || has(id) || has(N.apps[id].kw)); if (A.length) N.add(out, [h('h3', 'แอป'), ...A.map(id => row(id, N.apps[id].name, '', () => N.open(id)))]);
  const add = (t, xs) => xs.length && N.add(out, [h('h3', t), ...xs]);
  add('รายชื่อ', N.people.filter(p => has(p.name)).map(p => row('user', p.name, p.tel || '', () => N.open('messages', { chat: p.id }))));
  add('โน้ต', N.notesDb.all().filter(n => has(n.text)).slice(0, 5).map(n => row('notes', n.text.split('\n')[0] || 'โน้ต', N.dateShort(new Date(n.at)), () => N.open('notes', { id: n.id }))));
  add('ปฏิทิน', N.events.all().filter(e => has(e.title)).slice(0, 4).map(e => row('calendar', e.title, N.dateShort(N.fromYmd(e.d)) + (e.t ? ' ' + e.t : ''), () => N.open('calendar', { d: e.d }))));
  add('การตั้งค่า', N.settingsIndex.filter(s => has(s[1]) || has(s[2])).map(s => row('settings', s[1], s[2], () => N.open('settings', { go: s[0] }))));
  N.add(out, [h('h3', 'ผู้ช่วย'), row('nebula', `ถาม Nebula: “${q}”`, '', () => N.open('nebula', { ask: q }))]);
};
}
