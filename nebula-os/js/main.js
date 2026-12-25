'use strict';
/* เริ่มระบบ */
{
const { h, g, $ } = N;
$('#tips').append(...[['chevron-up', 'ปัดขึ้นจากขอบล่าง', 'ปลดล็อก หรือกลับหน้าโฮม'], ['layers', 'ปัดขึ้นแล้วค้าง', 'สลับแอป ปัดการ์ดขึ้นเพื่อปิด'], ['chevron-down', 'ปัดลงจากขอบบน', 'ซ้ายคือแจ้งเตือน ขวาคือศูนย์ควบคุม'], ['chevron-right', 'ปัดเข้าจากขอบข้าง', 'ย้อนกลับ'], ['grid-3x3', 'กดค้างที่ไอคอน', 'ทางลัดและจัดเรียง'], ['keyboard', 'Esc และ Home', 'ย้อนกลับ และหน้าโฮม']].map(([i, a, b]) => h('li', g(i, 24), h('span', h('b', a), b))));
N.fit(); N.theme(); N.wall.init(); N.stat(); N.lockClock(); N.homeDraw(); N.wall.run(true);
$('#home').style.opacity = 0; document.fonts?.ready.then(() => N.emit('fonts'));

// แจ้งเตือนชุดแรกมาจากข้อมูลในเครื่องและท้องฟ้าจริง
if (!N.store.get('booted', false)) {
  const t = N.astro.tonight(), now = Date.now(), nx = N.events.on(new Date()).find(e => e.t > N.hm()) || N.events.on(N.addDays(new Date(), 1))[0];
  N.notes = [{ id: 's1', app: 'messages', title: 'พลอย', body: `${N.late ? 'พรุ่งนี้เย็น' : 'เย็นนี้'}ร้านเดิมนะ จองไว้ทุ่มนึง`, args: { chat: 'ploy' }, at: now - 9e5 }, { id: 's2', app: 'sky', title: t.t, body: t.d, args: { tonight: 1 }, at: now - 24e5 }, nx && { id: 's3', app: 'calendar', title: nx.title, body: (nx.d === N.ymd() ? 'วันนี้ ' : 'พรุ่งนี้ ') + (nx.t ? nx.t + ' น.' : 'ทั้งวัน'), args: { d: nx.d }, at: now - 6e6 }].filter(Boolean);
  N.store.set('notes.sys', N.notes); N.store.set('booted', true);
}
N.emit('notes');

// นาฬิการะบบ
let mn = '';
const tick = () => { N.timer.check(); N.alarms.check(); const k = N.hm(); if (k !== mn) { mn = k; N.stat(); N.lockClock(); N.aodDraw(); N.widgets(); N.emit('minute'); } };
setInterval(tick, 500); document.addEventListener('visibilitychange', () => document.hidden || tick());

// ข้อความเข้าสดหลังปลดล็อกครั้งแรก
const once = N.on('unlock', () => { once(); if (N.store.get('hello', false)) return; setTimeout(() => { N.store.set('hello', true); N.receive('kong', 'คืนนี้ฟ้าน่าจะเปิด ลองเปิดแอปท้องฟ้าดู เดี๋ยวพี่ส่งพิกัดให้'); }, 22000); });

// จำสถานะไว้ตอนหน้ารีโหลดเพราะมีเวอร์ชันใหม่
const hot = window.claude?.hot; const boot = d => { if (d?.open && N.apps[d.app]) { N.wm.locked && !N.S.pin && N.unlock(() => N.open(d.app)); } };
hot?.snapshot?.(() => ({ open: !N.wm.locked && !!N.wm.cur, app: N.wm.cur?.id || null })); hot?.ready ? hot.ready(boot) : boot(hot?.data);

// ติดตั้งเป็นแอปได้เมื่อโฮสต์เอง
if (!window.claude && /^https?:/.test(location.protocol)) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); navigator.serviceWorker?.register('sw.js').catch(() => {}); }
}
