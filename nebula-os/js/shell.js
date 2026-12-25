'use strict';
/* แกนระบบ: ธีม หน้าต่าง ท่าปัด สลับแอป ฮาโล แจ้งเตือน ศูนย์ควบคุม หน้าล็อก */
{
const { h, g, btn, $, S, clamp, lerp, smooth, clear } = N;
N.screen = $('#screen');
const scr = N.screen, home = $('#home'), wins = $('#wins'), rec = $('#recents'), status = $('#status'), zb = $('#z-bottom');

/* ---------- ขนาดจอและธีม ---------- */
N.fit = () => {
  const framed = innerWidth >= 560 && innerHeight >= 480, d = $('#device'); d.classList.toggle('framed', framed);
  if (framed) { const k = Math.min(1, (innerHeight - 60) / 844); d.style.setProperty('--dk', k); d.style.setProperty('--dw', 390 * k + 'px'); d.style.setProperty('--dh', 844 * k + 'px'); N.k = k; } else N.k = 1;
  const w = scr.clientWidth, H = scr.clientHeight, ch = w !== N.W || H !== N.H; N.W = w; N.H = H; N.framed = framed;
  scr.style.setProperty('--w', Math.min(w, 460) + 'px'); scr.style.setProperty('--h', H + 'px');
  scr.style.setProperty('--ic', Math.round(clamp(Math.min(w / 6.4, (H - 250) / 9.4), 46, 68)) + 'px');
  return ch;
};
const mq = matchMedia('(prefers-color-scheme: dark)');
N.isDark = () => { const r = document.documentElement.dataset.theme; return S.theme === 'dark' || (S.theme === 'auto' && (r ? r === 'dark' : mq.matches)); };
N.theme = () => {
  const dark = N.isDark(), P = N.papers[S.wallpaper] || N.papers.carina, st = scr.style; scr.dataset.mode = dark ? 'dark' : 'light'; scr.dataset.icons = S.icons;
  st.setProperty('--acc', dark ? P.dark : P.light); st.setProperty('--acc-d', P.dark); dark ? st.setProperty('--bg', P.base) : st.removeProperty('--bg');
  st.setProperty('--card', dark ? `color-mix(in oklab,${P.base} 88%,#fff)` : ''); st.setProperty('--card2', dark ? `color-mix(in oklab,${P.base} 80%,#fff)` : '');
  st.setProperty('--fs', S.text); $('#nightlight').style.opacity = S.night ? .28 : 0; $('#dim').style.opacity = (100 - S.brightness) / 100 * .72;
  st.setProperty('--ck-w', S.clock.wght); st.setProperty('--ck-d', S.clock.wdth); st.setProperty('--ck-f', S.clock.fig); bars();
};
['theme', 'wallpaper', 'icons', 'text', 'night', 'brightness', 'clock'].forEach(k => N.on('set:' + k, N.theme)); mq.addEventListener('change', N.theme);
new MutationObserver(N.theme).observe(document.documentElement, { attributeFilter: ['data-theme'] });

/* ---------- ตัวจัดการหน้าต่าง ---------- */
const W = N.wm = { list: [], cur: null, mode: 'home', locked: true };
const full = () => ({ cx: N.W / 2, cy: N.H / 2, w: N.W, h: N.H, r: 0 });
const put = (w, q) => { // q = กรอบที่มองเห็น {cx,cy,w,h,r}
  w.q = q; const s = q.w / N.W, st = w.el.style; const cut = Math.max(0, N.H - q.h / s);
  st.transform = `translate3d(${q.cx - q.w / 2}px,${q.cy - q.h / 2}px,0) scale(${s})`; st.clipPath = s > .999 && cut < 1 && q.r < 1 ? '' : `inset(0 0 ${cut}px 0 round ${q.r / s}px)`;
  const iw = w.iw || 60; w.cover.style.opacity = 1 - smooth(iw * 1.15, iw * 2.7, q.w);
};
const homeFx = p => { home.style.transform = p ? `scale(${1 - .07 * p})` : ''; home.style.opacity = 1 - .75 * p; };
const iconTarget = w => {
  const els = [...home.querySelectorAll(`.app[data-app=${w.id}] .ic`)].filter(e => { const r = N.rect(e); return r.x > -5 && r.x + r.w < N.W + 5; });
  if (els[0]) { const r = N.rect(els[0]); w.iw = r.w; w.icon = els[0].parentNode; return { cx: r.x + r.w / 2, cy: r.y + r.h / 2, w: r.w, h: r.w, r: r.w * .29 }; }
  w.icon = null; w.iw = 40; return { cx: N.W / 2, cy: N.H * .62, w: 40, h: 40, r: 12 };
};
const go = (w, to, o = {}) => { w.sp?.stop(); w.el.classList.add('move'); w.sp = N.spring({ from: w.q, to, vel: o.vel, k: o.k || 250, c: o.c || 27, on: q => { put(w, { ...q, w: Math.max(12, q.w), h: Math.max(12, q.h), r: Math.max(0, q.r) }); o.on?.(q); }, done: () => { w.el.classList.remove('move'); o.done?.(); } }); };
const show = w => { w.el.style.display = 'flex'; };
const hide = w => { w.el.style.display = 'none'; if (w.live) { w.live = false; w.app.hide?.(); } if (w.icon) w.icon.classList.remove('away'); };
const wake = w => { if (!w.live) { w.live = true; w.app.show?.(); } };

N.app = a => { N.apps[a.id] = a; N.order.push(a.id); };
N.open = (id, args, quiet) => {
  const def = N.apps[id]; if (!def) return; if (W.locked) { N.unlock(() => N.open(id, args)); return; }
  N.shut(); let w = W.list.find(x => x.id === id); const had = !!w;
  if (!w) {
    const body = h('div.appbody'); w = { id, body, bar: 'auto', args }; w.cover = h('div.cover', { html: N.iconSvg(id) }); w.el = h('section.win', { 'aria-label': def.name, 'data-app': id }, body, w.cover);
    w.nav = N.nav(body, w); w.el.style.display = 'none'; wins.append(w.el); W.list.push(w);
    try { w.app = def.mount(w) || {}; } catch (e) { console.error(id, e); w.app = {}; N.add(body, h('p.empty', 'แอปนี้เปิดไม่สำเร็จ')); }
  } else { W.list.splice(W.list.indexOf(w), 1); W.list.push(w); }
  const was = W.cur, from = w.el.style.display !== 'none' && w.q ? w.q : iconTarget(w); show(w); wins.append(w.el);
  put(w, from); if (args && had) w.app.args?.(args); wake(w);
  W.cur = w; W.mode = 'app'; scr.classList.add('inapp'); w.icon?.classList.add('away'); N.buzz(5); bars();
  if (rec.classList.contains('on')) closeRec();
  go(w, full(), { on: q => homeFx(smooth(60, N.W, q.w)), done: () => { if (W.cur !== w || W.mode !== 'app') return; home.style.visibility = 'hidden'; w.icon?.classList.remove('away'); W.list.forEach(x => x !== w && hide(x)); N.wall.run(false); } });
  N.emit('app', id);
};
N.home = (vel = {}) => {
  N.shut(); const w = W.cur; home.style.visibility = ''; N.wall.run(true); scr.classList.remove('inapp'); document.activeElement?.blur?.();
  if (rec.classList.contains('on')) { closeRec(); W.list.forEach(x => x !== w && hide(x)); }
  W.cur = null; W.mode = 'home'; bars(); if (!w) { homeFx(0); return; }
  const t = iconTarget(w); w.icon?.classList.add('away');
  go(w, t, { vel, k: 210, c: 25, on: q => { homeFx(smooth(60, N.W, q.w)); if (!w.icon) w.el.style.opacity = smooth(40, 120, q.w); }, done: () => { w.el.style.opacity = ''; if (W.cur !== w) hide(w); homeFx(W.cur ? 1 : 0); } });
};
W.kill = w => { w.sp?.stop(); hide(w); w.app.kill?.(); w.el.remove(); W.list = W.list.filter(x => x !== w); if (W.cur === w) W.cur = null; N.emit('kill', w.id); };
N.back = () => {
  if ($('#menu').classList.contains('on')) return N.menu(null); if ($('#search').classList.contains('on')) return N.search(false); if (openShade) return N.shut(); if (rec.classList.contains('on')) return N.home();
  if (home.classList.contains('edit')) return N.emit('editdone'); const w = W.cur; if (!w || W.locked) return; if (w.app.back?.()) return; if (w.nav.back()) return; N.home();
};
// กองหน้าจอภายในแอป
N.nav = (body, w) => { const st = []; return { st,
  push(el, bar) { const p = st[st.length - 1]; el.classList.add('view'); el._bar = bar; body.append(el); st.push(el); if (p) { el.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: N.calm ? 0 : 320, easing: 'cubic-bezier(.2,.9,.25,1)' }); const a = p.animate([{ transform: 'none' }, { transform: 'translateX(-24%)' }], { duration: N.calm ? 0 : 320, easing: 'cubic-bezier(.2,.9,.25,1)' }); a.onfinish = () => { if (st[st.length - 1] !== p) p.style.visibility = 'hidden'; }; } this.sync(); return el; },
  back() { if (st.length < 2) return false; const el = st.pop(), p = st[st.length - 1]; p.style.visibility = ''; el._out?.(); el.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: N.calm ? 0 : 260, easing: 'cubic-bezier(.3,0,.3,1)' }).onfinish = () => el.remove(); p.animate([{ transform: 'translateX(-24%)' }, { transform: 'none' }], { duration: N.calm ? 0 : 260, easing: 'cubic-bezier(.3,0,.3,1)' }); p._in?.(); this.sync(); return true; },
  root() { while (st.length > 2) st.splice(st.length - 2, 1)[0].remove(); this.back(); },
  sync() { w.bar = st[st.length - 1]?._bar || 'auto'; bars(); } }; };

/* ---------- สีแถบสถานะ/แถบล่าง ---------- */
function bars() {
  const w = W.cur; let ink = false; // ink = ตัวอักษรเข้ม
  if (w && W.mode === 'app' && !W.locked && !openShade) ink = w.bar === 'auto' ? !N.isDark() : w.bar === 'dark';
  status.classList.toggle('ink', ink); zb.classList.toggle('ink', ink);
}
N.bars = bars;

/* ---------- ท่าปัดแถบล่าง ---------- */
let still, held;
N.drag(zb, {
  start(q) { if (W.locked) return true; held = false; clearTimeout(still); still = 0; if (openShade || $('#search').classList.contains('on')) return true; if (W.cur) { W.cur.sp?.stop(); W.cur.el.classList.add('move'); home.style.visibility = ''; } return true; },
  move(q) {
    if (W.locked) return N.lockDrag(q); if (openShade || $('#search').classList.contains('on')) return;
    const up = Math.max(0, -q.dy), w = W.cur; if (up < 70 || Math.abs(q.vy) > .25) { clearTimeout(still); still = 0; }
    else if (!still && !held) still = setTimeout(() => { held = true; N.buzz(8); if (W.cur) peek(q); }, 110); // นิ้วช้าลงกลางทาง = ค้าง
    if (w && W.mode === 'app') { const s = clamp(1 - up / N.H * .95, .3, 1); put(w, { cx: N.W / 2 + q.dx * (.55 + .45 * s), cy: N.H / 2 - up * .42, w: N.W * s, h: N.H * s, r: lerp(0, 40, smooth(0, 90, up + Math.abs(q.dx) * .3)) }); homeFx(clamp((s - .3) / .7, 0, 1)); if (held) peek(q); }
    else if (W.mode === 'home') home.style.transform = `translateY(${-up * .12}px)`;
  },
  end(q) {
    clearTimeout(still); if (W.locked) return N.lockEnd(q); if (openShade) return N.shut(); if ($('#search').classList.contains('on')) return N.search(false);
    const up = -q.dy, w = W.cur;
    if (W.mode === 'home') { home.style.transition = 'transform .3s'; home.style.transform = ''; setTimeout(() => home.style.transition = '', 320); if (held || (up > 120 && q.vy > -.9)) recents(); return; }
    if (W.mode === 'recents') { if (up > 40) N.home(); return; } if (!w) return;
    if (held) return recents();
    if (Math.abs(q.dx) > 50 && Math.abs(q.dx) > up * 1.1) return swap(q.dx > 0 ? -1 : 1);
    if (up > 60 && (q.vy < -.25 || up > N.H * .22)) return N.home({ cy: clamp(q.vy * 1000, -2600, 2600), cx: clamp(q.vx * 1000, -1600, 1600) });
    go(w, full(), { on: a => homeFx(smooth(60, N.W, a.w)), done: () => { home.style.visibility = 'hidden'; } });
  },
  tap() { if (W.locked) return N.lockTap(); if (openShade || $('#search').classList.contains('on') || rec.classList.contains('on') || W.cur) N.home(); }
});
zb.addEventListener('dblclick', () => { if (!W.locked) recents(); });
const swap = d => { const i = W.list.indexOf(W.cur), n = W.list[i + d], w = W.cur; if (!n) return go(w, full(), { done: () => home.style.visibility = 'hidden' }); show(n); wake(n); put(n, { ...full(), cx: N.W / 2 + d * N.W * 1.05, r: 40, w: N.W * .97, h: N.H * .97 }); W.cur = n; bars(); go(n, full(), { done: () => { if (W.cur === n) { hide(w); home.style.visibility = 'hidden'; } } }); go(w, { ...full(), cx: N.W / 2 - d * N.W * 1.05, r: 40 }); };

/* ---------- สลับแอป ---------- */
const CS = .68; let off = 0, tag = h('div#rc-tag'), all = h('button#rc-all', { type: 'button', onclick: e => { e.stopPropagation(); [...W.list].forEach(w => go(w, { ...w.q, cy: -N.H * .6 }, { done: () => W.kill(w) })); setTimeout(() => N.home(), 240); } }, 'ปิดทั้งหมด'), none = h('div#rc-none', 'ยังไม่มีแอปที่เปิดอยู่');
N.add(rec, [none, tag, all]);
const card = i => { const w = N.W * CS, hh = N.H * CS, d = i - off; return { cx: N.W / 2 + d * (w + 14), cy: N.H * .485, w, h: hh, r: 30 }; };
const peek = q => { const i = W.list.indexOf(W.cur); [i - 1, i + 1].forEach(j => { const n = W.list[j]; if (!n) return; if (n.el.style.display === 'none') { show(n); wins.prepend(n.el); put(n, { cx: N.W / 2 + (j - i) * N.W, cy: N.H * .485, w: N.W * CS, h: N.H * CS, r: 30 }); } const c = W.cur.q; go(n, { cx: c.cx + (j - i) * (c.w / 2 + N.W * CS / 2 + 14), cy: c.cy, w: N.W * CS, h: N.H * CS, r: 30 }); }); };
const label = () => { const w = W.list[clamp(Math.round(off), 0, W.list.length - 1)]; none.hidden = !!w; all.hidden = !w; tag.style.top = N.H * (.485 - CS / 2) - 44 + 'px'; if (tag.dataset.id !== w?.id) { tag.dataset.id = w?.id; clear(tag); if (w) N.add(tag, [N.icon(w.id), N.apps[w.id].name]); } };
function recents() {
  W.mode = 'recents'; const i = W.cur ? W.list.indexOf(W.cur) : W.list.length - 1; off = Math.max(0, i); home.style.visibility = ''; scr.classList.remove('inapp'); homeFx(1);
  rec.classList.add('on'); rec.animate([{ opacity: rec.style.opacity || 0 }, { opacity: 1 }], 220); rec.style.opacity = 1; wins.style.zIndex = 'auto'; label(); W.cur = null; bars();
  W.list.forEach((w, j) => { if (w.el.style.display === 'none') { show(w); put(w, { ...card(j), cx: card(j).cx + (j < i ? -1 : 1) * 120 }); } w.el.style.pointerEvents = 'none'; go(w, card(j)); }); rec.style.zIndex = 0; scr.insertBefore(rec, wins);
}
N.recents = recents;
function closeRec() { rec.classList.remove('on'); rec.style.opacity = 0; W.list.forEach(w => w.el.style.pointerEvents = ''); }
let grab, o0;
N.drag(rec, {
  start(q) { o0 = off; W.list.forEach(w => w.sp?.stop()); grab = Math.abs(q.dy) > Math.abs(q.dx) * 1.2 ? W.list.find(w => w.q && Math.abs(q.x0 - w.q.cx) < w.q.w / 2 && Math.abs(q.y0 - w.q.cy) < w.q.h / 2) : null; },
  move(q) { if (grab) { const c = card(W.list.indexOf(grab)); put(grab, { ...c, cy: c.cy + (q.dy < 0 ? q.dy : q.dy * .2) }); } else { off = o0 - q.dx / (N.W * CS + 14); if (off < 0) off *= .35; const m = W.list.length - 1; if (off > m) off = m + (off - m) * .35; W.list.forEach((w, i) => put(w, card(i))); label(); } },
  end(q) {
    if (grab) { const w = grab; grab = null; if (q.dy < -110 || q.vy < -.6) { N.buzz(6); go(w, { ...w.q, cy: -N.H * .5 }, { vel: { cy: q.vy * 1000 } }); setTimeout(() => { W.kill(w); off = clamp(Math.round(off), 0, Math.max(0, W.list.length - 1)); label(); W.list.forEach((x, i) => go(x, card(i))); if (!W.list.length) setTimeout(() => W.mode === 'recents' && N.home(), 500); }, 160); return; } go(w, card(W.list.indexOf(w))); return; }
    off = clamp(Math.round(off - q.vx * 260 / N.W), 0, Math.max(0, W.list.length - 1)); label(); W.list.forEach((w, i) => go(w, card(i)));
  },
  tap(q) { if (q.target.closest('#rc-all')) return; const w = W.list.find(w => w.q && Math.abs(q.x - w.q.cx) < w.q.w / 2 && Math.abs(q.y - w.q.cy) < w.q.h / 2); w ? N.open(w.id) : N.home(); }
});

/* ---------- ปัดขอบเพื่อย้อนกลับ ---------- */
const bh = $('#backhint'); bh.append(g('chevron-left', 24));
[['#z-left', 1], ['#z-right', -1]].forEach(([s, d]) => N.drag($(s), { move(q) { const p = clamp(q.dx * d / 80, 0, 1); bh.style.left = d > 0 ? p * 34 + 'px' : N.W - p * 34 + 'px'; bh.style.top = q.y + 'px'; bh.style.opacity = p; bh.style.transform = `scale(${.6 + .4 * p})`; }, end(q) { bh.style.opacity = 0; if (q.dx * d > 46 || q.vx * d > .5) { N.buzz(6); N.back(); } } }));

/* ---------- แผงเลื่อนลง ---------- */
let openShade = null; const sn = $('#shade-n'), sc = $('#shade-c');
const shadeP = (el, p) => { el.style.visibility = p > 0 ? 'visible' : 'hidden'; el.style.opacity = Math.min(1, p * 1.25); el.firstChild.style.transform = `translateY(${(p - 1) * 70}px)`; };
const shadeTo = (el, on, v = 0) => { const from = +el.dataset.p || 0; el._sp?.stop(); if (on) { openShade = el; bars(); } else if (openShade === el) { openShade = null; bars(); } el._sp = N.spring({ from: { p: from * 100 }, to: { p: on ? 100 : 0 }, vel: { p: v }, k: 230, c: 28, on: q => { el.dataset.p = q.p / 100; shadeP(el, clamp(q.p / 100, 0, 1.08)); } }); };
N.shade = which => { const el = which === 'c' ? sc : sn; if (openShade && openShade !== el) shadeTo(openShade, false); el === sc ? drawCC() : drawNotes(); shadeTo(el, true); };
N.shut = () => { if (openShade) shadeTo(openShade, false); if ($('#search').classList.contains('on')) N.search?.(false); if ($('#menu').classList.contains('on')) N.menu(null); };
let sh;
N.drag($('#z-top'), {
  start(q) { if (q.dy < 0 && !openShade) return false; sh = q.x0 > N.W * .5 ? sc : sn; if (sh === sc) drawCC(); else drawNotes(); },
  move(q) { const p = clamp(q.dy / (N.H * .42), 0, 1); sh.dataset.p = p; shadeP(sh, p); }, end(q) { shadeTo(sh, q.dy > N.H * .13 || q.vy > .35, q.vy * 200); },
  tap(q) { if (Math.abs(q.x - N.W / 2) < 90 && $('#halo').classList.contains('on')) return $('#halo').click(); if (openShade) return N.shut(); N.shade(q.x > N.W / 2 ? 'c' : 'n'); }
});
[sn, sc].forEach(el => N.drag(el, { start(q) { const hz = Math.abs(q.dx) > Math.abs(q.dy), nl = $('#nlist'); if (q.target.closest('.vs') || (hz && q.target.closest('.note')) || (!hz && nl.contains(q.target) && nl.scrollHeight > nl.clientHeight + 2)) return false; return hz || q.dy < 0; }, move(q) { if (Math.abs(q.dx) > Math.abs(q.dy)) return; const p = clamp(1 + q.dy / (N.H * .5), 0, 1); el.dataset.p = p; shadeP(el, p); }, end(q) { if (Math.abs(q.dx) > 70 && Math.abs(q.dx) > Math.abs(q.dy)) return N.shade(el === sn ? 'c' : 'n'); shadeTo(el, !(q.dy < -80 || q.vy < -.3)); }, tap(q) { if (q.target === el || q.target.classList.contains('in')) N.shut(); } }));

/* ---------- แจ้งเตือน ---------- */
N.notes = N.store.get('notes.sys', []); const saveN = () => N.store.set('notes.sys', N.notes.slice(0, 30));
const noteEl = (n, live) => {
  const el = h('button.note', { type: 'button', onclick: () => { N.dismiss(n.id); N.open(n.app, n.args); } }, N.icon(n.app), h('b', n.title), h('time', live ? '' : N.ago(n.at)), h('p', n.body));
  N.drag(el, { start: q => Math.abs(q.dx) > Math.abs(q.dy) || (live && q.dy < 0), move(q) { el.style.transform = live && Math.abs(q.dy) > Math.abs(q.dx) ? `translateY(${Math.min(0, q.dy)}px)` : `translateX(${q.dx}px)`; el.style.opacity = 1 - Math.abs(q.dx) / 260; }, end(q) { if (Math.abs(q.dx) > 90 || Math.abs(q.vx) > .6) { el.style.transition = '.2s'; el.style.transform = `translateX(${Math.sign(q.dx) * 420}px)`; setTimeout(() => N.dismiss(n.id), 160); } else if (live && q.dy < -24) { el.classList.add('out'); setTimeout(() => el.remove(), 250); } else { el.style.transition = 'transform .25s'; el.style.transform = ''; el.style.opacity = ''; setTimeout(() => el.style.transition = '', 260); } } });
  return el;
};
N.notify = ({ app, title, body, args, silent }) => {
  const n = { id: Date.now() + Math.random().toString(36).slice(2, 6), app, title, body, args, at: Date.now() }; N.notes.unshift(n); saveN(); N.emit('notes');
  if (S.dnd || silent) return; N.audio.ui('note'); N.buzz([20, 40, 20]);
  if ($('#aod').classList.contains('on')) N.power(true); if (W.locked) return;
  const el = noteEl(n, true); $('#toasts').append(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, 4600);
};
N.dismiss = id => { N.notes = N.notes.filter(n => n.id !== id); saveN(); N.emit('notes'); };
N.toast = t => { const el = h('div.snack', { role: 'status' }, t); const T = $('#toasts'); T.querySelectorAll('.snack').forEach(e => e.remove()); T.append(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, 2200); };
N.add(sn, h('div.in', h('div.hd', h('h2#sn-t'), h('button.pill', { type: 'button', onclick: () => { N.notes = []; saveN(); N.emit('notes'); } }, 'ล้างทั้งหมด')), h('div#nlist')));
const drawNotes = () => { const d = new Date(); clear($('#sn-t')); N.add($('#sn-t'), [N.hm(d), h('small', N.dateLong(d))]); const l = clear($('#nlist')); $('#shade-n .pill').hidden = !N.notes.length; N.add(l, N.notes.length ? N.notes.map(n => noteEl(n)) : h('p', { style: { textAlign: 'center', marginTop: '30vh', opacity: .75 } }, 'ไม่มีการแจ้งเตือน')); };
const drawLockNotes = () => { const l = $('#lk-notes'); if (l) { clear(l); N.add(l, N.notes.slice(0, N.H > 760 ? 3 : 2).map(n => noteEl(n))); } };
N.on('notes', () => { drawNotes(); drawLockNotes(); });

/* ---------- ศูนย์ควบคุม ---------- */
N.add(sc, h('div.in'));
const tg = (k, ic, name, sub) => h('button.tile.w2' + (S[k] ? '.on' : ''), { type: 'button', 'aria-pressed': String(!!S[k]), onclick: () => { N.set(k, !S[k]); N.buzz(6); N.audio.ui('tick'); } }, g(ic), h('span', name, h('small', sub)));
const small = (on, ic, name, fn, cls = '') => h('button.tile' + (on ? '.on' : '') + cls, { type: 'button', 'aria-label': name, title: name, 'aria-pressed': String(!!on), onclick: () => { N.buzz(6); N.audio.ui('tick'); fn(); } }, g(ic, 25));
const vs = (k, ic, name) => { const f = h('i', { style: { height: S[k] + '%' } }), el = h('div.vs', { role: 'slider', tabindex: 0, 'aria-label': name, 'aria-valuenow': S[k], 'aria-valuemin': 0, 'aria-valuemax': 100, onkeydown: e => { const d = { ArrowUp: 5, ArrowDown: -5 }[e.key]; if (d) { e.preventDefault(); upd(S[k] + d); } } }, f, g(ic, 24)); const upd = v => { v = Math.round(clamp(v, k === 'brightness' ? 8 : 0, 100)); f.style.height = v + '%'; el.setAttribute('aria-valuenow', v); if (v !== S[k]) N.set(k, v); }; const at = e => { const r = el.getBoundingClientRect(); upd((1 - (e.clientY - r.top) / r.height) * 100); }; el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); at(e); el.onpointermove = at; }); ['pointerup', 'pointercancel'].forEach(n => el.addEventListener(n, () => { el.onpointermove = null; if (k === 'volume') N.audio.ui('tick'); })); return el; };
let ccRaf; const drawCC = () => {
  const b = clear(sc.firstChild), p = N.player, t = p.t;
  N.add(b, [h('div.hd', h('h2', 'ควบคุม'), h('span', { style: { display: 'flex', gap: '4px' } }, btn('settings', 'การตั้งค่า', () => N.open('settings')), btn('power', 'ปิดหน้าจอ', () => { N.shut(); N.powerMenu(); }))),
    h('div.cc', tg('wifi', S.wifi && !S.air ? 'wifi' : 'wifi-off', 'Wi-Fi', S.air ? 'โหมดเครื่องบิน' : S.wifi ? (navigator.onLine ? 'เชื่อมต่อแล้ว' : 'ไม่มีอินเทอร์เน็ต') : 'ปิด'), tg('bt', 'bluetooth', 'บลูทูธ', S.bt ? 'เปิด' : 'ปิด'),
      h('div.ccm', h('button.r', { type: 'button', style: { textAlign: 'start' }, onclick: () => N.open('music') }, h('span.cv', { html: N.cover(t) }), h('span', t.title, h('small', t.artist))), h('div.r.ctl', btn('skip-back', 'เพลงก่อนหน้า', () => p.skip(-1), '.fill'), btn(p.playing ? 'pause' : 'play', p.playing ? 'หยุดชั่วคราว' : 'เล่น', () => p.toggle(), '.fill'), btn('skip-forward', 'เพลงถัดไป', () => p.skip(1), '.fill'))),
      vs('brightness', 'sun', 'ความสว่าง'), vs('volume', S.volume ? 'volume-2' : 'volume-x', 'ระดับเสียง'),
      small(S.air, 'plane', 'โหมดเครื่องบิน', () => N.set('air', !S.air)), small(S.dnd, 'moon', 'ห้ามรบกวน', () => N.set('dnd', !S.dnd)), small(N.isDark(), 'contrast', 'โหมดมืด', () => N.set('theme', N.isDark() ? 'light' : 'dark')), small(S.night, 'eye', 'ถนอมสายตา', () => N.set('night', !S.night)),
      small(torch, 'flashlight', 'ไฟฉาย', () => N.torch()), small(false, 'timer', 'จับเวลา', () => N.open('clock', { tab: 'timer' })), small(false, 'camera', 'กล้อง', () => N.open('camera')), small(false, 'sparkles', 'ถาม Nebula', () => N.open('nebula')))]);
};
N.on('set', k => { if (openShade === sc && k !== 'brightness' && k !== 'volume') drawCC(); }); N.on('player', () => openShade === sc && drawCC());
let torch = false, tstream;
N.torch = async () => { // ใช้ไฟแฟลชจริงถ้าเบราว์เซอร์อนุญาต ไม่งั้นใช้จอสว่างแทน
  torch = !torch; $('#lk-torch')?.classList.toggle('on', torch); if (openShade === sc) drawCC();
  if (!torch) { tstream?.getTracks().forEach(t => t.stop()); tstream = null; $('#torch')?.remove(); return; }
  try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }), t = s.getVideoTracks()[0]; if (!t.getCapabilities?.().torch) { t.stop(); throw 0; } await t.applyConstraints({ advanced: [{ torch: true }] }); tstream = s; if (!torch) { t.stop(); tstream = null; } }
  catch { if (torch && !$('#torch')) scr.append(h('button#torch', { type: 'button', onclick: () => N.torch(), style: { position: 'absolute', inset: 0, background: '#fff', color: '#333', zIndex: 5 } }, 'ใช้หน้าจอเป็นไฟฉาย แตะเพื่อปิด')); }
};

/* ---------- ฮาโล (กิจกรรมสด) ---------- */
const halo = $('#halo'), acts = new Map(); let hb;
N.halo = { set(id, a) { acts.set(id, a); draw(); }, del(id) { if (acts.delete(id)) draw(); }, close() { halo.classList.remove('big'); } };
const top = () => [...acts.values()].sort((a, b) => (b.pri || 0) - (a.pri || 0))[0];
const draw = () => { const a = top(); halo.classList.toggle('on', !!a && !W.locked); if (!a) { halo.classList.remove('big'); setTimeout(() => !acts.size && clear(halo), 300); return; } clear(halo); hb = [h('span'), h('span')]; N.add(halo, [h('div.hc', ...hb), h('div.he', a.big())]); halo.style.setProperty('--hb', (a.height || 150) + 'px'); tickH(); };
const tickH = () => { const a = top(); if (!a || !hb) return; const [l, r] = a.mini(); if (l?.nodeType ? hb[0].firstChild !== l : hb[0].textContent !== l) { clear(hb[0]); N.add(hb[0], l); } if (hb[1].textContent !== r) hb[1].textContent = r; a.tick?.(); };
N.halo.draw = draw; N.on('halo', draw);
halo.addEventListener('click', e => { if (e.target.closest('button')) return; const a = top(); if (!a) return; if (halo.classList.contains('big')) { halo.classList.remove('big'); a.open?.(); } else { halo.classList.add('big'); N.buzz(6); } });
document.addEventListener('pointerdown', e => { if (!halo.contains(e.target) && e.target.id !== 'z-top') halo.classList.remove('big'); }, true);
setInterval(tickH, 250);

/* ---------- แถบสถานะ ---------- */
let bat = { level: .86, charging: false, real: false };
navigator.getBattery?.().then(b => { const u = () => { bat = { level: b.level, charging: b.charging, real: true }; stat(); N.emit('battery'); }; b.onlevelchange = b.onchargingchange = u; u(); }).catch(() => {});
N.battery = () => bat;
const sig = () => S.air ? g('plane', 17) : h('span.g', { html: `<svg viewBox="0 0 18 12" width="18" height="12"><g fill="currentColor" stroke="none"><rect y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" width="3" height="12" rx="1"/></g></svg>` });
const stat = () => { clear(status); const l = Math.round(bat.level * 100); N.add(status, [h('div', W.locked ? 'Nebula' : N.hm(), S.dnd ? g('moon', 14) : null), h('div', sig(), S.air ? null : S.wifi && navigator.onLine ? g('wifi', 18) : h('span', { style: { fontSize: '13px' } }, '5G'), h('span.batt' + (bat.charging ? '.chg' : l < 20 ? '.low' : ''), { title: l + '%' }, h('i', { style: { width: l + '%' } })))]); };
N.stat = stat; ['air', 'wifi', 'dnd'].forEach(k => N.on('set:' + k, stat)); addEventListener('online', stat); addEventListener('offline', stat);

/* ---------- เมนูลอย ---------- */
N.menu = (at, items) => { const m = $('#menu'); if (!at) { m.classList.remove('on'); return; } clear(m); const p = h('div.pop', { role: 'menu' }, items.filter(Boolean).map(([ic, t, fn, bad]) => h('button' + (bad ? '.bad' : ''), { type: 'button', role: 'menuitem', onclick: () => { N.menu(null); fn(); } }, g(ic, 21), t))); m.append(p); m.classList.add('on'); const r = { w: p.offsetWidth, h: p.offsetHeight }; p.style.left = clamp(at.x, 12, N.W - r.w - 12) + 'px'; p.style.top = (at.y + r.h > N.H - 40 ? Math.max(50, (at.top ?? at.y) - r.h - 8) : at.y) + 'px'; p.style.transformOrigin = 'top left'; p.querySelector('button')?.focus({ preventScroll: true }); };
$('#menu').addEventListener('pointerdown', e => e.target.id === 'menu' && N.menu(null));
// แผ่นเลื่อนขึ้นภายในแอป
N.sheet = (w, title, ...kids) => { const s = h('div.sheet', h('div.grip'), title ? h('h3', title) : null, ...kids), b = h('div.scrim', { onclick: e => e.target === b && close() }, s); const close = () => { b.classList.add('off'); setTimeout(() => b.remove(), N.calm ? 0 : 240); w._sheet = null; }; N.drag(s, { start: q => q.dy > 0 && Math.abs(q.dy) > Math.abs(q.dx) && !q.target.closest('input,textarea,.scr') , move(q) { s.style.transform = `translateY(${Math.max(0, q.dy)}px)`; }, end(q) { if (q.dy > 110 || q.vy > .5) close(); else { s.style.transition = 'transform .25s'; s.style.transform = ''; setTimeout(() => s.style.transition = '', 260); } } }); w.body.append(b); w._sheet = close; return close; };
const ob = N.back; N.back = () => { if (W.cur?._sheet && !openShade && !W.locked && !$('#menu').classList.contains('on')) return W.cur._sheet(); ob(); };

/* ---------- ปุ่มเสียง/เปิดปิด ---------- */
const hud = $('#hud'); let ht; N.add(hud, [h('i'), g('volume-2', 22)]);
N.volume = d => { N.set('volume', clamp(S.volume + d, 0, 100)); hud.firstChild.style.height = S.volume + '%'; hud.classList.add('on'); clearTimeout(ht); ht = setTimeout(() => hud.classList.remove('on'), 1200); N.audio.ui('tick'); };
$('#b-vup').onclick = () => N.volume(8); $('#b-vdn').onclick = () => N.volume(-8); $('#b-power').onclick = () => N.power();
const aod = $('#aod'); const aodDraw = () => { clear(aod); const d = new Date(); N.add(aod, [h('div', { html: N.astro.moonSvg(d, 34), style: { opacity: .7, marginBottom: '18px' } }), h('div.t', N.hm(d)), h('p', N.dateLong(d)), h('p', { style: { marginTop: '34px', fontSize: '14px' } }, 'แตะเพื่อปลุกหน้าจอ')]); };
N.power = on => { const isOff = aod.classList.contains('on'); if (on === undefined) on = isOff; if (on) { aod.classList.remove('on'); N.wall.run(true); } else { N.lock(); aodDraw(); aod.classList.add('on'); N.wall.run(false); N.audio.ui('lock'); } };
aod.onclick = () => N.power(true); N.aodDraw = () => aod.classList.contains('on') && aodDraw();
N.powerMenu = () => N.menu({ x: N.W / 2 - 110, y: N.H * .4 }, [['lock', 'ล็อกหน้าจอ', () => N.lock()], ['moon', 'ปิดหน้าจอ', () => N.power(false)], ['rotate-cw', 'รีสตาร์ท', () => N.reboot()]]);
N.reboot = () => { [...W.list].forEach(W.kill); N.home(); N.lock(); const b = $('#boot'); clear(b); N.add(b, [h('div', { html: N.iconSvg('nebula') }), 'Nebula OS']); b.classList.add('on'); setTimeout(() => { b.animate([{ opacity: 1 }, { opacity: 0 }], 400).onfinish = () => b.classList.remove('on'); }, 2100); };

/* ---------- หน้าล็อก ---------- */
const lk = $('#lock'), ck = $('#lockclock'), fr = $('#wp-front');
N.add(lk, [h('div#lk-notes'), h('div#lk-foot', h('button.orb#lk-torch', { type: 'button', 'aria-label': 'ไฟฉาย', onclick: () => N.torch() }, g('flashlight')), h('button#lk-hint', { type: 'button', onclick: () => N.unlock() }, 'ปัดขึ้นเพื่อปลดล็อก'), h('button.orb', { type: 'button', 'aria-label': 'กล้อง', onclick: () => N.open('camera') }, g('camera')))]);
const lockP = p => { ck.style.transform = `translateY(${-p * 190}px) scale(${1 - p * .12})`; ck.style.opacity = 1 - p * 1.3; lk.style.transform = `translateY(${-p * 150}px)`; lk.style.opacity = 1 - p * 1.5; fr.style.opacity = 1 - smooth(.12, .6, p); home.style.opacity = smooth(.35, 1, p); home.style.transform = `scale(${1.12 - .12 * p})`; };
let lp = 0, lsp; const lockTo = (t, done) => { lsp?.stop(); lsp = N.spring({ from: { p: lp * 100 }, to: { p: t * 100 }, k: 190, c: 27, on: q => { lp = q.p / 100; lockP(clamp(lp, -.1, 1)); }, done }); };
N.lockClock = () => { const d = new Date(); $('#lk-date').textContent = N.dateLong(d); const t = $('#lk-time'), a = N.pad(d.getHours()), b = N.pad(d.getMinutes()); if (t.dataset.t !== a + b) { t.dataset.t = a + b; clear(t); N.add(t, [h('span', a), h('span', b)]); } };
N.lock = () => { N.shut(); N.halo.close(); if (W.locked) return; if (W.mode === 'recents') N.home(); W.locked = true; clear($('#pin') || h('div')); $('#pin')?.remove(); wins.style.visibility = 'hidden'; home.style.visibility = ''; lk.style.display = ck.style.display = fr.style.display = ''; drawLockNotes(); lp = 1; lockTo(0); N.wall.run(true); stat(); bars(); draw(); N.emit('lock'); };
let then = null;
N.unlock = cb => { if (!W.locked) return cb?.(); then = cb || null; S.pin ? askPin() : openUp(); };
const openUp = () => { W.locked = false; lockTo(1, () => { lk.style.display = ck.style.display = fr.style.display = 'none'; }); lk.style.pointerEvents = 'none'; setTimeout(() => lk.style.pointerEvents = '', 400); wins.style.visibility = ''; N.audio.ui('unlock'); N.buzz(8); stat(); draw(); const c = then; then = null; if (W.cur && !c) { home.style.visibility = 'hidden'; N.wall.run(false); wins.animate([{ opacity: 0, transform: 'scale(1.05)' }, { opacity: 1, transform: 'none' }], N.calm ? 0 : 280); } bars(); N.emit('unlock'); if (c) setTimeout(c, 60); };
N.lockDrag = q => { lp = clamp(-q.dy / 330, -.05, 1); lockP(lp); };
N.lockEnd = q => { if (-q.dy > 90 || q.vy < -.45) N.unlock(); else lockTo(0); };
N.lockTap = () => N.unlock();
N.drag(lk, { start: q => !q.target.closest('.note,#pin') || Math.abs(q.dy) > Math.abs(q.dx), move(q) { if (!$('#pin')) N.lockDrag(q); }, end(q) { if (!$('#pin')) N.lockEnd(q); }, tap(q) { if (!q.target.closest('button') && !$('#pin')) { lp = .12; lockTo(0); } } });
const askPin = () => { lockTo(0); if ($('#pin')) return; let v = ''; const dots = h('div.dots', [0, 1, 2, 3].map(() => h('i'))), p = h('div#pin', h('h2', 'ใส่รหัสผ่าน'), dots, h('div.pad', '123456789'.split('').map(k => h('button', { type: 'button', onclick: () => key(k) }, k)), h('button.ghost', { type: 'button', onclick: () => { p.remove(); then = null; } }, 'ยกเลิก'), h('button', { type: 'button', onclick: () => key('0') }, '0'), h('button.ghost', { type: 'button', 'aria-label': 'ลบ', onclick: () => { v = v.slice(0, -1); upd(); } }, g('delete', 26))));
  const upd = () => [...dots.children].forEach((d, i) => d.classList.toggle('on', i < v.length)); const key = k => { if (v.length > 3) return; v += k; upd(); N.audio.ui('tick'); if (v.length === 4) N.hash(v).then(x => { if (x === S.pin) { p.remove(); openUp(); } else { N.buzz([40, 40, 40]); dots.classList.add('no'); setTimeout(() => { dots.classList.remove('no'); v = ''; upd(); }, 420); } }); };
  p.tabIndex = -1; p.addEventListener('keydown', e => { if (/^\d$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') { v = v.slice(0, -1); upd(); } }); lk.append(p); p.focus(); };
N.hash = async s => { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nebula:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch { let x = 5381; for (const c of 'nebula:' + s) x = (x * 33 ^ c.charCodeAt()) >>> 0; return 'x' + x; } };

/* ---------- คีย์บอร์ดและพารัลแลกซ์ ---------- */
addEventListener('keydown', e => { const inp = e.target.closest?.('input,textarea'); if (e.key === 'Escape') { inp?.blur(); if (aod.classList.contains('on')) N.power(true); else N.back(); } else if (!inp && W.locked && (e.key === 'ArrowUp' || e.key === ' ') && e.target === document.body) { e.preventDefault(); aod.classList.contains('on') ? N.power(true) : N.unlock(); } else if (e.key === 'Home' && !inp && !W.locked) N.home(); });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && W.mode !== 'app') N.wall.shift(clamp((e.clientX / innerWidth - .5) * 2, -1, 1), clamp((e.clientY / innerHeight - .5) * 2, -1, 1)); });
addEventListener('deviceorientation', e => { if (e.gamma != null && W.mode !== 'app') N.wall.shift(clamp(e.gamma / 30, -1, 1), clamp((e.beta - 45) / 40, -1, 1)); });
let rt; addEventListener('resize', () => { if (N.fit()) { if (W.cur && W.mode === 'app') { W.cur.sp?.stop(); put(W.cur, full()); } clearTimeout(rt); rt = setTimeout(() => N.emit('resize'), 180); } });
}
