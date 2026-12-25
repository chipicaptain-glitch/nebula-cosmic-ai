'use strict';
/* โทรศัพท์ ข้อความ และผู้ช่วย Nebula */
{
const { h, g, btn, clear } = N;

/* ---------- โทรศัพท์ ---------- */
const log = () => N.store.get('calls', [{ p: 'mom', dir: 'in', at: Date.now() - 36e5 * 3, s: 412 }, { p: 'ploy', dir: 'miss', at: Date.now() - 36e5 * 8 }, { p: 'kong', dir: 'out', at: Date.now() - 864e5, s: 96 }, { p: 'clinic', dir: 'out', at: Date.now() - 864e5 * 3, s: 187 }]);
const addLog = c => N.store.set('calls', [c, ...log()].slice(0, 40));
let live = null;
const startCall = (who, incoming) => {
  if (live) return; const p = typeof who === 'string' ? { name: who, num: who, c: '#0e7c7b' } : who; let t0 = 0, stop = N.audio.loop(incoming ? 'ring' : 'dial'), tm, mute = false, spk = false, st, big;
  const end = miss => { stop(); clearTimeout(tm); clearInterval(iv); addLog({ p: p.id, num: p.num, dir: miss ? 'miss' : incoming ? 'in' : 'out', at: Date.now(), s: t0 ? Math.round((Date.now() - t0) / 1000) : 0 }); N.halo.del('call'); scr.classList.add('bye'); setTimeout(() => scr.remove(), 300); live = null; N.emit('calls'); };
  const pick = () => { stop(); stop = () => {}; t0 = Date.now(); draw(); };
  const text = () => t0 ? N.mmss((Date.now() - t0) / 1000) : incoming ? 'สายเรียกเข้า' : 'กำลังโทร…'; const iv = setInterval(() => { if (st) st.textContent = text(); if (big) big.textContent = text(); }, 500);
  const scr = h('div#call', { style: { '--c': p.c } }), rb = (ic, t, fn, cls = '') => h('button.cb' + cls, { type: 'button', onclick: fn }, h('span', g(ic, 28)), t);
  const draw = () => { clear(scr); N.add(scr, [h('div.cw', p.id ? N.avatar(p, 120) : N.avatar({ name: '#', c: '#fff3' }, 120), h('h2', p.name), st = h('p', text()), h('small', 'โหมดจำลอง ไม่มีการโทรออกจริง'), p.num ? h('a.lnk', { href: 'tel:' + p.num.replace(/[^\d+*#]/g, '') }, 'โทรจริงด้วยแอปโทรศัพท์ของเครื่องนี้') : null), incoming && !t0 ? h('div.cr', rb('phone-off', 'ปฏิเสธ', () => end(true), '.no'), rb('phone', 'รับสาย', pick, '.yes')) : [h('div.cr', rb(mute ? 'mic-off' : 'mic', 'ปิดไมค์', () => { mute = !mute; draw(); }, mute ? '.on' : ''), rb('volume-2', 'ลำโพง', () => { spk = !spk; draw(); }, spk ? '.on' : ''), rb('chevron-down', 'ย่อ', () => { scr.hidden = true; })), h('div.cr', rb('phone-off', 'วางสาย', () => end(false), '.no'))]]); };
  draw(); N.screen.append(scr); if (!incoming) tm = setTimeout(pick, 3600); else tm = setTimeout(() => live && !t0 && end(true), 25000); if (N.wm.locked) N.power(true);
  live = p; N.halo.set('call', { pri: 8, height: 112, open: () => { scr.hidden = false; }, mini: () => [g('phone', 15), text()], tick() {}, big: () => h('div.hrow', { style: { paddingTop: '10px' } }, h('span', { style: { flex: 1 } }, h('b', p.name), h('br'), big = h('small', text())), h('button.orb', { type: 'button', 'aria-label': 'วางสาย', style: { background: '#e2432e' }, onclick: () => end(false) }, g('phone-off'))) });
};
N.ringTest = () => startCall(N.person('ploy'), true);
N.app({ id: 'phone', name: 'โทรศัพท์', kw: 'โทร เบอร์ call', quick: [['phone-incoming', 'จำลองสายเรียกเข้า', { ring: 1 }], ['clock', 'ล่าสุด', { tab: 1 }]],
  mount(w) {
    let tab = 0, num = ''; const body = h('div.scr'), tabs = h('nav.tabs'), v = h('div.col', body, tabs); w.nav.push(v);
    const pad = () => { const out = h('output.dial', num || ' '), sub = h('p.dsub'); const upd = () => { out.textContent = num || ' '; const m = N.people.find(p => p.tel && num.length > 3 && p.tel.replace(/\D/g, '').startsWith(num)); sub.textContent = m ? m.name : ''; del.style.visibility = num ? '' : 'hidden'; }; const L = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ', '', '+', '']; const del = btn('delete', 'ลบ', () => { num = num.slice(0, -1); upd(); }); N.hold(del, () => { num = ''; upd(); }); setTimeout(upd);
      return h('div.dialer', out, sub, h('div.keys', '123456789*0#'.split('').map((k, i) => h('button', { type: 'button', onclick: () => { if (num.length < 16) num += k; N.audio.dtmf(k); N.buzz(5); upd(); } }, k, h('small', L[i])))), h('div.drow', h('span'), h('button.call', { type: 'button', 'aria-label': 'โทรออก', onclick: () => { if (!num) return N.toast('ใส่หมายเลขก่อน'); const m = N.people.find(p => p.tel.replace(/\D/g, '') === num); startCall(m || num.replace(/^(\d{3})(\d{3})(\d+)$/, '$1-$2-$3')); } }, g('phone', 30)), del)); };
    const recent = () => h('div', h('h1', 'ล่าสุด'), log().map(c => { const p = N.person(c.p) || { name: c.num || 'ไม่ทราบ', c: '#8b9794' }, miss = c.dir === 'miss'; return h('button.row', { type: 'button', onclick: () => startCall(p.id ? p : p.name) }, N.avatar(p, 44), h('span.rx', h('b', { style: miss ? { color: 'var(--bad)' } : {} }, p.name), h('small', g({ in: 'phone-incoming', out: 'phone-outgoing', miss: 'phone-missed' }[c.dir], 14), ' ' + (miss ? 'ไม่ได้รับ' : c.s ? N.dur(c.s) : 'ยกเลิก'))), h('small', N.ago(c.at))); }));
    const people = () => h('div', h('h1', 'รายชื่อ'), N.people.filter(p => p.tel).map(p => h('div.row', N.avatar(p, 48), h('span.rx', h('b', p.name), h('small', p.tel)), btn('message-circle', 'ส่งข้อความถึง ' + p.name, () => N.open('messages', { chat: p.id })), btn('phone', 'โทรหา ' + p.name, () => startCall(p)))), h('p.fine', 'รายชื่อเป็นตัวอย่างสมมติ'));
    const draw = () => { clear(body); clear(tabs); body.append([pad, recent, people][tab]()); N.add(tabs, [['grid-3x3', 'แป้นโทร'], ['clock', 'ล่าสุด'], ['user', 'รายชื่อ']].map(([i, t], k) => h('button' + (k === tab ? '.on' : ''), { type: 'button', onclick: () => { tab = k; draw(); } }, g(i, 24), t))); };
    draw(); const off = N.on('calls', () => tab === 1 && draw()); const args = a => { if (a?.tab != null) { tab = a.tab; draw(); } if (a?.ring) setTimeout(() => N.ringTest(), 500); }; args(w.args); return { args, kill: off };
  } });

/* ---------- ข้อความ ---------- */
const now = Date.now();
let chats = N.store.get('chats', null) || { ploy: { un: 1, m: [{ me: 0, t: 'เมื่อคืนเห็นดาวตกตั้งสามดวงแน่ะ', at: now - 72e5 }, { me: 1, t: 'จริงดิ อยู่ตรงไหนของกรุงเทพฯ เนี่ย', at: now - 71e5 }, { me: 0, t: 'ดาดฟ้าคอนโด ไฟน้อยกว่าที่คิด', at: now - 70e5 }, { me: 0, t: `${N.late ? 'พรุ่งนี้เย็น' : 'เย็นนี้'}ร้านเดิมนะ จองไว้ทุ่มนึง`, at: now - 9e5 }] }, trip: { un: 0, m: [{ me: 0, t: 'พยากรณ์บอกฟ้าเปิดทั้งสัปดาห์', at: now - 9e6 }, { me: 1, t: 'เยี่ยม งั้นเอากล้องไปสองตัว', at: now - 88e5 }, { me: 0, t: 'ใครเอาเก้าอี้พับไปบ้าง', at: now - 87e5 }] }, mom: { un: 0, m: [{ me: 0, t: 'กินข้าวหรือยังลูก', at: now - 2e7 }, { me: 1, t: 'กินแล้วครับแม่ วันนี้ต้มยำ', at: now - 199e5 }, { me: 0, t: 'ดีแล้วจ้ะ อย่านอนดึกนะ', at: now - 198e5 }] }, kong: { un: 0, m: [{ me: 1, t: 'พี่ก้อง เลนส์ 14mm พอไหมครับ', at: now - 1e8 }, { me: 0, t: 'พอเลย เปิด f/2.8 แล้วดัน ISO 3200', at: now - 99e6 }] }, clinic: { un: 0, m: [{ me: 0, t: 'แจ้งเตือนนัดหมายพรุ่งนี้เวลา 14:00 น. ค่ะ', at: now - 16e7 }] } };
const saveC = () => { N.store.set('chats', chats); N.emit('chats'); N.badges(); };
let openChat = null; const typing = new Set();
N.receive = (id, t) => { const c = chats[id]; c.m.push({ me: 0, t, at: Date.now() }); const seen = openChat === id && N.wm.cur?.id === 'messages' && !N.wm.locked; if (!seen) { c.un++; N.notify({ app: 'messages', title: N.person(id).name, body: t, args: { chat: id } }); } else N.audio.ui('received'); saveC(); };
const reply = async id => {
  const p = N.person(id), c = chats[id]; typing.add(id); N.emit('chats'); let t;
  const s = await N.ai.soon(1500); const wait = new Promise(r => setTimeout(r, 1100 + Math.random() * 1200));
  if (s) try { const hist = c.m.slice(-14).map(m => (m.me ? 'ผู้ใช้: ' : p.name + ': ') + m.t).join('\n'); const r = await s(`คุณกำลังสวมบท "${p.name}" ในแอปแชตจำลอง ลักษณะ: ${p.persona}\nตอบข้อความล่าสุดของผู้ใช้เป็นภาษาไทย 1-2 ประโยคสั้นแบบแชตจริง ห้ามใส่ชื่อหรือเครื่องหมายคำพูดนำหน้า\n\nบทสนทนา:\n${hist}`); t = r.text.trim().slice(0, 600); } catch {}
  await wait; typing.delete(id); if (!t) t = p.alt[c.m.length % p.alt.length]; N.receive(id, t);
};
N.app({ id: 'messages', name: 'ข้อความ', kw: 'แชต แชท sms line', quick: [['square-pen', 'ข้อความถึงพลอย', { chat: 'ploy' }]], badge: () => Object.values(chats).reduce((a, c) => a + c.un, 0),
  mount(w) {
    const list = h('div.scr'), v = h('div.col', h('header.top', h('h1', 'ข้อความ')), list); w.nav.push(v);
    const drawL = () => { clear(list); N.add(list, [...Object.entries(chats).sort((a, b) => b[1].m.at(-1).at - a[1].m.at(-1).at).map(([id, c]) => { const p = N.person(id), m = c.m.at(-1); return h('button.row.chat' + (c.un ? '.un' : ''), { type: 'button', onclick: () => chat(id) }, N.avatar(p, 54), h('span.rx', h('b', p.name), h('small.one', typing.has(id) ? 'กำลังพิมพ์…' : (m.me ? 'คุณ: ' : '') + m.t)), h('span.rr', h('small', N.ago(m.at)), c.un ? h('i.n', String(c.un)) : null)); }), h('p.fine', 'คู่สนทนาเป็นตัวละครสมมติ' + (N.ai.ok ? ' ตอบโดย AI' : ''))]); };
    let cur, box, drawM;
    const chat = id => {
      const p = N.person(id), c = chats[id]; openChat = id; c.un = 0; saveC(); N.notes.filter(n => n.app === 'messages' && n.args?.chat === id).forEach(n => N.dismiss(n.id)); box = h('div.scr.msgs', { 'aria-live': 'polite' });
      const inp = h('input#msg-in', { placeholder: 'ข้อความ', autocomplete: 'off', 'aria-label': 'ข้อความ', value: c.draft || '', oninput: () => { c.draft = inp.value; N.store.set('chats', chats); } });
      drawM = () => { clear(box); let last = 0; c.m.forEach((m, i) => { if (m.at - last > 36e5) box.append(h('time', N.ymd(new Date(m.at)) === N.ymd() ? N.hm(new Date(m.at)) : N.dateShort(new Date(m.at)) + ' ' + N.hm(new Date(m.at)))); last = m.at; box.append(h('p.b' + (m.me ? '.me' : '') + (c.m[i + 1]?.me === m.me ? '.mid' : ''), m.t)); }); if (typing.has(id)) box.append(h('p.b.ty', { 'aria-label': 'กำลังพิมพ์' }, h('i'), h('i'), h('i'))); box.scrollTop = 1e6; };
      const el = h('div.col', h('header.bar', btn('chevron-left', 'กลับ', () => w.nav.back()), N.avatar(p, 36), h('b', p.name), p.tel ? btn('phone', 'โทรหา ' + p.name, () => startCall(p)) : null), box, h('form.comp', { onsubmit: e => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; inp.value = ''; c.draft = ''; c.m.push({ me: 1, t, at: Date.now() }); saveC(); N.audio.ui('sent'); reply(id); } }, inp, h('button.send', { 'aria-label': 'ส่ง' }, g('arrow-up', 22)))); el._out = () => { openChat = null; cur = null; drawL(); }; cur = id; w.nav.push(el); drawM();
    };
    drawL(); const off = N.on('chats', () => { cur ? drawM() : drawL(); }); const args = a => { if (a?.chat && cur !== a.chat) { if (cur) w.nav.back(); chat(a.chat); } }; if (w.args) setTimeout(args, 0, w.args); return { args, show: () => { openChat = cur; if (cur) { chats[cur].un = 0; saveC(); } else drawL(); }, hide: () => { openChat = null; }, kill: off };
  } });

/* ---------- ผู้ช่วย Nebula ---------- */
let conv = N.store.get('nebula.chat', []);
N.app({ id: 'nebula', name: 'Nebula', kw: 'ผู้ช่วย ai เอไอ ถาม', quick: [['wand-sparkles', 'เริ่มบทสนทนาใหม่', { fresh: 1 }]],
  mount(w) {
    const box = h('div.scr.msgs.neb', { 'aria-live': 'polite' }), web = h('button.chip', { type: 'button', 'aria-pressed': 'false', hidden: true, onclick: () => { const on = web.classList.toggle('on'); web.setAttribute('aria-pressed', on); } }, g('globe', 17), 'ค้นเว็บ'), inp = h('input#neb-in', { placeholder: 'ถามหรือสั่งงาน', autocomplete: 'off', 'aria-label': 'ถาม Nebula' });
    const note = h('p.fine'); const mode = () => { note.textContent = N.ai.ok ? 'ตอบโดย Claude และสั่งงานเครื่องนี้ได้' : 'โหมดในเครื่อง: เข้าใจคำสั่งพื้นฐานโดยไม่ใช้เน็ต'; };
    let ctl = null; const sendB = h('button.send', { 'aria-label': 'ส่ง' }, g('arrow-up', 22));
    const v = h('div.col.nebula', h('header.bar', h('span.orbm', { html: N.iconSvg('nebula') }), h('b', 'Nebula'), btn('square-pen', 'เริ่มใหม่', () => { ctl?.abort(); conv = []; N.store.set('nebula.chat', conv); draw(); })), box, h('form.comp', { onsubmit: e => { e.preventDefault(); if (ctl) return ctl.abort(); const t = inp.value.trim(); if (t) { inp.value = ''; ask(t); } } }, inp, sendB), h('div.chips', web, note)); w.nav.push(v); mode();
    N.ai.get().then(async s => { mode(); try { if (s && (await s.limits()).webSearch) web.hidden = false; } catch {} });
    const bub = m => { const p = h('p.b' + (m.me ? '.me' : ''), m.t); const o = [p]; if (m.did?.length) o.unshift(...m.did.map(d => h('span.did', g('check', 15), d))); if (m.src?.length) o.push(h('div.srcs', m.src.filter(s => /^https?:\/\//.test(s.url)).slice(0, 5).map(s => h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title || s.url)))); return o; };
    const draw = () => { clear(box); if (!conv.length) { const hr = new Date().getHours(), t = N.astro.tonight(); N.add(box, h('div.hello', h('h1', hr < 11 ? 'สวัสดีตอนเช้า' : hr < 16 ? 'สวัสดีตอนบ่าย' : hr < 19 ? 'สวัสดีตอนเย็น' : 'สวัสดีตอนค่ำ'), h('p', t.t + ' ' + t.d), h('div.sugg', [['timer', 'ตั้งเวลา 10 นาที'], ['telescope', 'คืนนี้มีดาวอะไรบ้าง'], ['calendar', 'พรุ่งนี้มีนัดอะไร'], ['moon', 'เปิดโหมดมืด'], ['play', 'เล่นเพลงวงโคจรต่ำ'], ['cloud-sun', 'อากาศเป็นยังไง']].map(([i, t]) => h('button', { type: 'button', onclick: () => ask(t) }, g(i, 20), t))))); return; } conv.forEach(m => N.add(box, bub(m))); box.scrollTop = 1e6; };
    const ask = async t => {
      if (ctl) return; if (!conv.length) clear(box); const me = { me: 1, t }; conv.push(me); N.add(box, bub(me)); const wait = h('p.b.ty', h('i'), h('i'), h('i')); box.append(wait); box.scrollTop = 1e6; const out = { me: 0, t: '', did: [] };
      const simple = t.length < 34 && !/(แล้วก็|และ|จากนั้น|ด้วย)/.test(t), useWeb = web.classList.contains('on'); let r = simple && !useWeb ? N.local(t) : null;
      if (r) { await new Promise(x => setTimeout(x, 320)); out.t = r; }
      else {
        const s = await N.ai.soon(6000); if (!s) out.t = N.local(t) || 'ตอนนี้ใช้ได้เฉพาะคำสั่งในเครื่อง เช่น ตั้งเวลา ตั้งปลุก จดโน้ต เปิดแอป ถามสภาพอากาศหรือดาวคืนนี้ ถ้าเปิด Nebula OS ผ่าน claude.ai จะคุยได้ทุกเรื่อง';
        else { ctl = new AbortController(); sendB.replaceChildren(g('square', 18)); const st = N.act.phone_status.execute(); let live;
          const sys = `คุณคือ Nebula ผู้ช่วยในโทรศัพท์ Nebula OS ตอบเป็นภาษาเดียวกับผู้ใช้ กระชับ เป็นธรรมชาติ ไม่ใช้ Markdown ไม่ใช้อีโมจิ ใช้เครื่องมือเมื่อผู้ใช้ต้องการให้ทำอะไรกับเครื่อง ข้อมูลเครื่องตอนนี้: ${JSON.stringify({ now: st.now, date: st.date, place: st.place })}\n\n`;
          const input = conv.slice(-16).map(m => ({ role: m.me ? 'user' : 'assistant', content: m.t || '…' })); while (input[0].role !== 'user') input.shift(); input[0] = { role: 'user', content: sys + input[0].content };
          const opt = { signal: ctl.signal, onText: ({ text }) => { if (!live) { wait.remove(); live = h('p.b'); box.append(live); } live.textContent = text; box.scrollTop = 1e6; } }; if (useWeb) opt.webSearch = true; else opt.tools = Object.entries(N.act).map(([name, a]) => ({ name, description: a.description, inputSchema: a.inputSchema, execute: async i => { const x = await a.execute(i || {}); if (typeof x === 'string') { out.did.push(x); N.buzz(6); } return x; } }));
          try { const a = await s(input, opt); out.t = a.text; out.src = a.sources; } catch (e) { out.t = e?.text || ({ not_granted: 'ยังไม่ได้อนุญาตให้ใช้ Claude ในหน้านี้ ระหว่างนี้ใช้คำสั่งในเครื่องได้', rate_limited: 'ใช้งานถี่เกินไป รอสักครู่แล้วลองใหม่' }[e?.code] || (ctl.signal.aborted ? 'หยุดแล้ว' : 'ติดต่อผู้ช่วยไม่สำเร็จ ลองใหม่อีกครั้ง')); } live?.remove(); ctl = null; sendB.replaceChildren(g('arrow-up', 22)); } }
      wait.remove(); conv.push(out); N.store.set('nebula.chat', conv.slice(-40)); N.add(box, bub(out)); box.scrollTop = 1e6; N.audio.ui('received');
    };
    draw(); const args = a => { if (a?.fresh) { conv = []; draw(); } if (a?.ask) setTimeout(ask, 350, a.ask); }; args(w.args); return { args };
  } });
}
