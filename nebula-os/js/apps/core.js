'use strict';
/* บริการกลางที่ทุกแอปใช้ร่วมกัน: รายชื่อ ปฏิทิน โน้ต จับเวลา นาฬิกาปลุก และคำสั่งของผู้ช่วย */
{
const { S, store } = N;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6); N.uid = uid;

// รายชื่อตัวอย่าง (สมมติ) — persona ใช้ตอนให้ AI ตอบแชต
N.people = [
  { id: 'ploy', name: 'พลอย', tel: '081-555-0142', c: '#ff7550', persona: 'เพื่อนสนิทวัยยี่สิบปลาย ชอบดูดาวและกาแฟ พูดสั้น เป็นกันเอง ขี้แซวนิดๆ', alt: ['โอเค เดี๋ยวดูก่อนนะ', 'จริงดิ เล่าต่อหน่อย', 'ได้เลย ไว้เจอกัน', 'ฮ่าๆ อันนี้เห็นด้วย'] },
  { id: 'mom', name: 'แม่', tel: '089-555-0117', c: '#0e7c7b', persona: 'คุณแม่ชาวไทย ใจดี ห่วงเรื่องกินข้าวและพักผ่อน พิมพ์สั้นๆ ลงท้ายด้วย ลูก หรือ จ้ะ', alt: ['กินข้าวหรือยังลูก', 'จ้ะ ดูแลตัวเองด้วยนะ', 'ว่างเมื่อไหร่โทรหาแม่บ้างนะ'] },
  { id: 'kong', name: 'ก้อง ช่างภาพ', tel: '086-555-0163', c: '#5a1036', persona: 'ช่างภาพสายถ่ายดาว จริงจังเรื่องอุปกรณ์และแสง ให้คำแนะนำตรงๆ', alt: ['ลองเปิดหน้ากล้องกว้างสุดก่อน', 'คืนนี้ฟ้าเปิด น่าออกไปถ่าย', 'เดี๋ยวส่งโลเคชันให้'] },
  { id: 'trip', name: 'ทริปดอยเสมอดาว', tel: '', c: '#2f97cf', persona: 'กลุ่มเพื่อนสี่คนที่กำลังวางแผนทริปดูดาวที่จังหวัดน่าน ตอบในนามเพื่อนคนใดคนหนึ่งในกลุ่ม', alt: ['จองลานกางเต็นท์แล้วนะ', 'ใครเอาเตาไปบ้าง', 'เจอกันตีห้าที่ปั๊มเดิม'] },
  { id: 'clinic', name: 'คลินิกทันตกรรม', tel: '02-555-0188', c: '#8b9794', persona: 'เจ้าหน้าที่คลินิกทันตกรรม สุภาพ เป็นทางการ ช่วยเรื่องนัดหมาย', alt: ['รับทราบค่ะ ขอตรวจสอบคิวสักครู่นะคะ', 'ยืนยันนัดเรียบร้อยค่ะ'] }
];
N.person = id => N.people.find(p => p.id === id);
N.avatar = (p, s = 48) => N.h('span.av', { style: { background: p.c, width: s + 'px', height: s + 'px', fontSize: s * .42 + 'px' } }, p.name.replace(/^[เแโใไ]/, '')[0]);

// ปฏิทิน
const COL = ['#ff7550', '#2f97cf', '#0e9c86', '#d9a514', '#a1386b'];
const HOL = { '01-01': 'วันขึ้นปีใหม่', '04-06': 'วันจักรี', '04-13': 'วันสงกรานต์', '04-14': 'วันสงกรานต์', '04-15': 'วันสงกรานต์', '05-01': 'วันแรงงาน', '05-04': 'วันฉัตรมงคล', '06-03': 'วันเฉลิมฯ พระราชินี', '07-28': 'วันเฉลิมฯ ร.10', '08-12': 'วันแม่แห่งชาติ', '10-13': 'วันนวมินทรมหาราช', '10-23': 'วันปิยมหาราช', '12-05': 'วันพ่อแห่งชาติ', '12-10': 'วันรัฐธรรมนูญ', '12-31': 'วันสิ้นปี' };
N.late = new Date().getHours() >= 18; // เปิดครั้งแรกหลังหกโมงเย็น นัดมื้อเย็นเลื่อนเป็นพรุ่งนี้
const seedEv = () => { const t = new Date(), D = n => N.ymd(N.addDays(t, n)); return [{ id: 'e1', title: 'ประชุมทีมประจำสัปดาห์', d: D(0), t: '10:30', c: COL[1] }, { id: 'e2', title: 'กินข้าวกับพลอย', d: D(+N.late), t: '19:00', c: COL[0] }, { id: 'e3', title: 'นัดหมอฟัน', d: D(1), t: '14:00', c: COL[2] }, { id: 'e4', title: 'ทริปดอยเสมอดาว', d: D(5), t: '', c: COL[3] }, { id: 'e5', title: 'ทริปดอยเสมอดาว', d: D(6), t: '', c: COL[3] }]; };
let ev = store.get('events', null); if (!ev) store.set('events', ev = seedEv());
N.events = { colors: COL, all: () => ev, on(d) { const k = N.ymd(d), h = HOL[k.slice(5)]; return [...(h ? [{ id: 'h' + k, title: h, d: k, t: '', c: '#e2432e', hol: true }] : []), ...ev.filter(e => e.d === k).sort((a, b) => (a.t || '').localeCompare(b.t || ''))]; }, put(e) { e.id ||= uid(); e.c ||= COL[ev.length % COL.length]; ev = [...ev.filter(x => x.id !== e.id), e]; store.set('events', ev); N.emit('events'); return e; }, del(id) { ev = ev.filter(e => e.id !== id); store.set('events', ev); N.emit('events'); } };

// โน้ต
let nt = store.get('notes', null); if (!nt) store.set('notes', nt = [{ id: 'n1', text: 'ของที่ต้องเอาไปดูดาว\n\n- ไฟฉายแสงแดง\n- เสื้อกันหนาว\n- ขาตั้งกล้อง\n- กาแฟดริป\n- แผนที่ดาวในแอปท้องฟ้า', at: Date.now() - 36e5 * 5, pin: true }, { id: 'n2', text: 'ไอเดียของขวัญวันเกิดแม่\n\nผ้าคลุมไหล่ หรือพาไปกินร้านริมน้ำ', at: Date.now() - 864e5 * 2 }, { id: 'n3', text: 'ตั้งค่ากล้องถ่ายทางช้างเผือก\n\nf/2.8, 15 วินาที, ISO 3200\nโฟกัสที่ดาวสว่าง แล้วล็อก', at: Date.now() - 864e5 * 4 }]);
N.notesDb = { all: () => [...nt].sort((a, b) => (!!b.pin - !!a.pin) || b.at - a.at), get: id => nt.find(n => n.id === id), put(n) { n.id ||= uid(); n.at = Date.now(); nt = [...nt.filter(x => x.id !== n.id), n]; store.set('notes', nt); N.emit('notesDb'); return n; }, del(id) { nt = nt.filter(n => n.id !== id); store.set('notes', nt); N.emit('notesDb'); } };

// จับเวลา
let tm = store.get('timer', null), stopRing; // {end,dur,left?,ring?}
const save = () => { store.set('timer', tm); N.emit('timer'); };
N.timer = {
  get v() { return tm; }, left: () => !tm ? 0 : tm.left ?? Math.max(0, (tm.end - Date.now()) / 1000),
  start(sec) { stopRing?.(); stopRing = null; N.audio.ctx; tm = { dur: sec, end: Date.now() + sec * 1000 }; save(); halo(); },
  toggle() { if (!tm) return; if (tm.left != null) { tm.end = Date.now() + tm.left * 1000; delete tm.left; } else tm.left = this.left(); save(); }, add(s) { if (!tm) return; if (tm.left != null) tm.left += s; else tm.end += s * 1000; tm.dur += s; save(); },
  cancel() { tm = null; stopRing?.(); stopRing = null; N.halo.del('timer'); save(); },
  check() { if (tm && tm.left == null && !tm.ring && Date.now() >= tm.end) { tm.ring = true; stopRing = N.audio.loop('alarm'); N.notify({ app: 'clock', title: 'หมดเวลา', body: `ครบ ${N.dur(tm.dur)} แล้ว`, args: { tab: 'timer' }, silent: true }); N.power?.(true); halo(); document.querySelector('#halo').classList.add('big'); save(); setTimeout(() => tm?.ring && N.timer.cancel(), 60000); } }
};
N.dur = s => { s = Math.round(s); const a = Math.floor(s / 3600), b = Math.floor(s / 60) % 60, c = s % 60; return [a && a + ' ชั่วโมง', b && b + ' นาที', c && c + ' วินาที'].filter(Boolean).join(' ') || '0 วินาที'; };
const halo = () => { if (!tm) return; let big, pb; N.halo.set('timer', { pri: tm.ring ? 9 : 5, height: 128, open: () => N.open('clock', { tab: 'timer' }), mini: () => [N.g('timer', 16), N.mmss(N.timer.left())], tick() { if (big) big.textContent = tm?.ring ? 'หมดเวลา' : N.mmss(N.timer.left()); if (pb && tm) { const k = tm.left != null ? 'play' : 'pause'; if (pb.dataset.k !== k) { pb.dataset.k = k; pb.replaceChildren(N.g(k)); } } }, big: () => N.h('div.hrow', { style: { paddingTop: '14px' } }, N.h('span', { style: { flex: 1 } }, N.h('small', 'จับเวลา'), big = N.h('b.hnum')), tm.ring ? null : pb = N.h('button.orb.fill', { type: 'button', 'aria-label': 'หยุด/เล่นต่อ', onclick: () => N.timer.toggle() }), N.h('button.orb', { type: 'button', 'aria-label': 'ยกเลิก', style: { background: '#e2432e' }, onclick: () => N.timer.cancel() }, N.g('x'))) }); };
if (tm) { if (tm.ring) tm = null; else setTimeout(halo, 0); }

// นาฬิกาปลุก
let al = store.get('alarms', [{ id: 'a1', t: '06:30', label: 'ตื่นเช้า', days: [1, 2, 3, 4, 5], on: false }, { id: 'a2', t: '04:45', label: 'ดูฝนดาวตก', days: [], on: false }]), fired = '';
N.alarms = { all: () => [...al].sort((a, b) => a.t.localeCompare(b.t)), put(a) { a.id ||= uid(); al = [...al.filter(x => x.id !== a.id), a]; store.set('alarms', al); N.emit('alarms'); return a; }, del(id) { al = al.filter(a => a.id !== id); store.set('alarms', al); N.emit('alarms'); },
  check() { const d = new Date(), k = N.ymd(d) + N.hm(d); if (fired === k) return; const a = al.find(a => a.on && a.t === N.hm(d) && (!a.days.length || a.days.includes(d.getDay()))); if (!a) return; fired = k; const stop = N.audio.loop('alarm'); N.power(true); if (!a.days.length) this.put({ ...a, on: false });
    const end = () => { stop(); w.remove(); }, w = N.h('div#ring', N.h('div.rt', a.t), N.h('p', a.label || 'นาฬิกาปลุก'), N.h('button.big', { type: 'button', onclick: end }, 'ปิดเสียงปลุก'), N.h('button.lnk', { type: 'button', onclick: () => { end(); const x = new Date(Date.now() + 3e5); N.alarms.put({ t: N.hm(x), label: (a.label || 'ปลุก') + ' (เลื่อน)', days: [], on: true }); N.toast('เลื่อนไปอีก 5 นาที'); } }, 'เลื่อน 5 นาที')); N.screen.append(w); setTimeout(() => w.isConnected && end(), 120000); } };

/* ---------- สิ่งที่ผู้ช่วยสั่งระบบได้ ---------- */
const appId = q => { q = String(q || '').trim().toLowerCase(); return N.order.find(id => id === q || N.apps[id].name === q) || N.order.find(id => (q && (N.apps[id].name.includes(q) || q.includes(N.apps[id].name))) || (N.apps[id].kw || '').split(' ').some(k => k && q.includes(k))); };
const TOG = { dark_mode: v => N.set('theme', v ? 'dark' : 'light'), wifi: v => N.set('wifi', v), bluetooth: v => N.set('bt', v), airplane: v => N.set('air', v), do_not_disturb: v => N.set('dnd', v), night_light: v => N.set('night', v) };
const str = d => ({ type: 'string', description: d });
N.act = {
  open_app: { description: 'เปิดแอป: ' + 'phone messages nebula camera photos music clock calendar weather sky notes calculator settings terminal', inputSchema: { type: 'object', properties: { app: str('รหัสแอป') }, required: ['app'] }, execute: ({ app }) => { const id = appId(app); if (!id) throw new Error('ไม่พบแอป ' + app); setTimeout(() => N.open(id), 700); return 'เปิด' + N.apps[id].name + 'แล้ว'; } },
  set_timer: { description: 'เริ่มจับเวลาถอยหลัง', inputSchema: { type: 'object', properties: { seconds: { type: 'number' } }, required: ['seconds'] }, execute: ({ seconds }) => { seconds = Math.round(+seconds); if (!(seconds > 0 && seconds <= 86400)) throw new Error('เวลาไม่ถูกต้อง'); N.timer.start(seconds); return 'ตั้งเวลา ' + N.dur(seconds) + ' แล้ว'; } },
  set_alarm: { description: 'ตั้งนาฬิกาปลุก', inputSchema: { type: 'object', properties: { time: str('HH:MM แบบ 24 ชั่วโมง'), label: str('ชื่อ') }, required: ['time'] }, execute: ({ time, label }) => { const m = /^(\d{1,2}):(\d{2})$/.exec(time); if (!m || m[1] > 23 || m[2] > 59) throw new Error('รูปแบบเวลาไม่ถูกต้อง'); const t = N.pad(+m[1]) + ':' + m[2]; N.alarms.put({ t, label: label || '', days: [], on: true }); return 'ตั้งปลุก ' + t + ' แล้ว'; } },
  create_note: { description: 'สร้างโน้ตใหม่ บรรทัดแรกคือหัวข้อ', inputSchema: { type: 'object', properties: { text: str('เนื้อหา') }, required: ['text'] }, execute: ({ text }) => { N.notesDb.put({ text: String(text) }); return 'จดโน้ตแล้ว'; } },
  add_event: { description: 'เพิ่มนัดในปฏิทิน', inputSchema: { type: 'object', properties: { title: str('ชื่อนัด'), date: str('YYYY-MM-DD'), time: str('HH:MM หรือเว้นว่างถ้าทั้งวัน') }, required: ['title', 'date'] }, execute: ({ title, date, time }) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('วันที่ไม่ถูกต้อง'); N.events.put({ title: String(title), d: date, t: /^\d{2}:\d{2}$/.test(time) ? time : '' }); return `เพิ่ม “${title}” ${N.dateShort(N.fromYmd(date))} ${time || ''} แล้ว`; } },
  change_setting: { description: 'เปลี่ยนการตั้งค่า: ' + Object.keys(TOG).join(' ') + ' (true/false), brightness volume (0-100), wallpaper (' + Object.keys(N.papers).join(' ') + ')', inputSchema: { type: 'object', properties: { key: str('ชื่อการตั้งค่า'), value: str('ค่า') }, required: ['key', 'value'] }, execute: ({ key, value }) => { if (TOG[key]) TOG[key](String(value) === 'true'); else if (key === 'brightness' || key === 'volume') N.set(key, N.clamp(+value || 0, key === 'brightness' ? 8 : 0, 100)); else if (key === 'wallpaper' && N.papers[value]) N.set('wallpaper', value); else throw new Error('ไม่รู้จักการตั้งค่านี้'); return 'ปรับแล้ว'; } },
  play_music: { description: 'เล่น หยุด หรือข้ามเพลง', inputSchema: { type: 'object', properties: { action: str('play pause next'), track: str('ชื่อเพลง: ' + N.tracks.map(t => t.title).join(', ')) }, required: ['action'] }, execute: ({ action, track }) => { const P = N.player; if (action === 'pause') { P.pause(); return 'หยุดเพลงแล้ว'; } if (action === 'next') { P.skip(1); if (!P.playing) P.play(); } else { const i = track ? N.tracks.findIndex(t => t.title === track || t.title.includes(track)) : -1; P.play(i >= 0 ? i : null); } return 'กำลังเล่น ' + P.t.title; } },
  phone_status: { description: 'อ่านข้อมูลในเครื่อง: เวลา สภาพอากาศ ท้องฟ้าคืนนี้ นัด โน้ต การตั้งค่า', inputSchema: { type: 'object', properties: {} }, execute: () => { const d = new Date(), w = N.wx.now(), s = N.astro.sun(), p = N.astro.phase(), t = N.astro.tonight(); return { now: N.dateLong(d) + ' ' + d.getFullYear() + ' ' + N.hm(d), date: N.ymd(d), place: N.place().name, weather: { temp: w.t, text: w.name, real: N.wx.live }, sunrise: N.astro.hm(s.rise), sunset: N.astro.hm(s.set), moon: p.name + ' ' + Math.round(p.lit * 100) + '%', tonight: t.t + ' ' + t.d, events: ev.filter(e => e.d >= N.ymd(d)).sort((a, b) => (a.d + a.t).localeCompare(b.d + b.t)).slice(0, 8).map(e => `${e.d} ${e.t} ${e.title}`), notes: N.notesDb.all().slice(0, 6).map(n => n.text.slice(0, 300)), alarms: al.filter(a => a.on).map(a => a.t), settings: { dark: N.isDark(), volume: S.volume, brightness: S.brightness, wallpaper: S.wallpaper } }; } }
};
// ตัวเข้าใจคำสั่งในเครื่อง (ไม่ต้องใช้เน็ต) — คืน null ถ้าไม่เข้าใจ
N.local = q => {
  const A = (n, a) => { try { return N.act[n].execute(a); } catch (e) { return e.message; } }, off = /ปิด|เลิก/.test(q.replace(/เปิด/g, '')); let m;
  if (/(ตั้งเวลา|จับเวลา|นับถอยหลัง|เตือนใน)/.test(q)) { let s = 0; for (const x of q.matchAll(/(\d+(?:\.\d+)?)\s*(ชั่วโมง|ชม|นาที|วินาที|วิ)/g)) s += x[1] * ({ ช: 3600, น: 60, ว: 1 }[x[2][0]]); if (s) return A('set_timer', { seconds: s }); }
  if (/ปลุก/.test(q)) { if ((m = /(\d{1,2})\s*[:.]\s*(\d{2})/.exec(q))) return A('set_alarm', { time: m[1] + ':' + m[2] }); if ((m = /ตี\s*(\d|หนึ่ง|สอง|สาม|สี่|ห้า)/.exec(q))) return A('set_alarm', { time: ({ หนึ่ง: 1, สอง: 2, สาม: 3, สี่: 4, ห้า: 5 }[m[1]] || m[1]) + ':' + (/ครึ่ง/.test(q) ? '30' : '00') }); if ((m = /บ่าย\s*(\d)/.exec(q))) return A('set_alarm', { time: +m[1] + 12 + ':00' }); if ((m = /(\d{1,2})\s*(โมง|ทุ่ม)/.exec(q))) { let H = +m[1]; if (m[2] === 'ทุ่ม') H += 18; else if (/เย็น/.test(q) && H < 12) H += 12; return A('set_alarm', { time: (H % 24) + ':' + (/ครึ่ง/.test(q) ? '30' : '00') }); } }
  if ((m = /^(?:ช่วย)?(?:จดโน้ต|จดว่า|จด|โน้ตว่า)\s*[:：]?\s*(.+)/s.exec(q))) { A('create_note', { text: m[1] }); return `จด “${m[1]}” ไว้ในโน้ตแล้ว`; }
  if (/(โหมดมืด|ธีมมืด|ดาร์กโหมด)/.test(q)) { A('change_setting', { key: 'dark_mode', value: String(!off) }); return off ? 'กลับเป็นโหมดสว่างแล้ว' : 'เปิดโหมดมืดแล้ว'; }
  if (/โหมดสว่าง/.test(q)) { A('change_setting', { key: 'dark_mode', value: 'false' }); return 'เปิดโหมดสว่างแล้ว'; }
  if (/ห้ามรบกวน/.test(q)) { N.set('dnd', !off); return off ? 'ปิดห้ามรบกวนแล้ว' : 'เปิดห้ามรบกวนแล้ว'; }
  if (/ไฟฉาย/.test(q)) { N.torch(); return 'สลับไฟฉายแล้ว'; }
  if (/(หยุด|พัก)เพลง/.test(q)) return A('play_music', { action: 'pause' }); if (/เพลงถัดไป|ข้ามเพลง/.test(q)) return A('play_music', { action: 'next' }); if (/(เล่น|เปิด)เพลง/.test(q)) return A('play_music', { action: 'play', track: N.tracks.find(t => q.includes(t.title))?.title });
  if ((m = /(เสียง|ความสว่าง|จอ).{0,8}?(\d{1,3})/.exec(q))) { A('change_setting', { key: m[1] === 'เสียง' ? 'volume' : 'brightness', value: m[2] }); return `ปรับ${m[1] === 'เสียง' ? 'เสียง' : 'ความสว่าง'}เป็น ${Math.min(100, m[2])}% แล้ว`; }
  if (/(ดาวอะไร|มีดาว|ดูดาว|ดาวเคราะห์|คืนนี้.*ดาว)/.test(q)) { const t = N.astro.tonight(), p = N.astro.phase(); return `${t.t} ${t.d} ส่วนดวงจันทร์เป็น${p.name} สว่าง ${Math.round(p.lit * 100)}%`; }
  if (/(ดวงจันทร์|พระจันทร์|จันทร์เต็มดวง|ข้างขึ้น|ข้างแรม)/.test(q)) { const p = N.astro.phase(), f = Astronomy.SearchMoonPhase(180, new Date(), 40).date; return `ตอนนี้${p.name} สว่าง ${Math.round(p.lit * 100)}% เต็มดวงครั้งถัดไป ${N.dateLong(f)}`; }
  if (/(อากาศ|ฝนตก|อุณหภูมิ|ร้อนไหม|หนาวไหม)/.test(q)) { const w = N.wx.now(), d = N.wx.days()[0]; return `${N.place().name} ตอนนี้ ${w.t}° ${w.name} วันนี้ ${d.lo}–${d.hi}° โอกาสฝน ${d.rain}%${N.wx.live ? '' : ' (ข้อมูลจำลอง)'}`; }
  if (/(กี่โมง|เวลาเท่าไ|วันนี้วันอะไร|วันที่เท่าไ)/.test(q)) return `${N.dateLong(new Date())} เวลา ${N.hm()} น.`;
  if (/(มีนัด|นัดอะไร|ตาราง|นัดวันนี้|นัดพรุ่งนี้)/.test(q)) { const tmr = /พรุ่งนี้/.test(q), e = N.events.on(N.addDays(new Date(), tmr ? 1 : 0)); return e.length ? `${tmr ? 'พรุ่งนี้' : 'วันนี้'}มี ` + e.map(x => `${x.t ? x.t + ' ' : ''}${x.title}`).join(', ') : `${tmr ? 'พรุ่งนี้' : 'วันนี้'}ไม่มีนัด`; }
  if ((m = /^(?:ช่วย)?เปิด\s*(?:แอป)?\s*(.+?)(?:หน่อย|ให้หน่อย|ครับ|ค่ะ)?$/.exec(q.trim()))) { const id = appId(m[1]); if (id) return A('open_app', { app: id }); }
  const c = q.replace(/(คำนวณ|เท่ากับเท่าไ\S*|เท่าไ\S*|=|\?)/g, '').trim(); if (/^[\d\s.,()+\-*/×÷^%√π]+$/.test(c) && /\d\s*[-+*/×÷^%]/.test(c)) try { return `${c} = ${N.num(N.calc(c))}`; } catch {}
  return null;
};
// ตัวเชื่อม Claude (มีเฉพาะเมื่อเปิดผ่าน claude.ai) — null = ใช้ไม่ได้
let samp; N.ai = { ok: null, get() { return samp ||= (async () => { try { const s = window.claude?.use ? await window.claude.use('sample') : null; this.ok = !!s; N.emit('ai'); return s; } catch { this.ok = false; return null; } })(); }, soon(ms) { return Promise.race([this.get(), new Promise(r => setTimeout(r, ms, null))]); } };
N.ai.get();
}
