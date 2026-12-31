// Typing to each other: what may be sent, the last lines on the screen, the bubble over my own head, and what everybody is doing.
import { ic } from './ui.js';
/** Links and phone numbers never go out. firebase/make-rules.js reads this line, so the database refuses the same things. */
export const LINK = [/(https?:|www[.])/i, /[.](com|net|org|io|gg|me|app|xyz|link|th)[^a-z]/i, /[.](com|net|org|io|gg|me|app|xyz|link|th)$/i, /[^0-9]0[0-9][- 0-9]{7,}/, /^0[0-9][- 0-9]{7,}/], linked = t => LINK.some(r => r.test(t));
const gap = w => [...w].join('[\\s._*-]*'), BAD = RegExp([...['ควย', 'เย็ด', 'เหี้ย', 'แตด', 'เงี่ยน', 'ส้นตีน', 'อีดอก', 'ดอกทอง', 'ไอ้สัตว์', 'ไอสัส', 'สัส', 'พ่อมึงตาย', 'แม่มึงตาย', 'fuck', 'shit', 'bitch', 'pussy', 'cunt', 'asshole', 'nigger', 'nigga', 'porn'].map(gap), 'หี(?!บ)', 'สัด(?!ส่วน)', '\\bdick\\b'].join('|'), 'gi');
/** What was typed, made fit to show: one line, Thai figures as 0-9, rude words starred. */
export const tame = t => String(t || '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/[๐-๙]/g, d => d.charCodeAt(0) - 0xe50).replace(/([^\d])\1{5,}/gu, '$1$1$1').replace(BAD, '***').replace(/\s+/g, ' ').trim();
export const STATES = ['ว่าง คุยได้', 'หาเพื่อนเล่น', 'กำลังทำงาน', 'กำลังกินข้าว', 'ขอเดินเล่นเงียบๆ', 'เดี๋ยวกลับมา'];

export function makeTalk(G, { LINES, chips }) {
  const { net, me, el, toast, btn } = G, $ = id => document.getElementById(id), box = $('chat'), form = $('type'), inp = $('type-in'), more = $('type-more'), life = () => G.life(), own = el('b', { className: 'say mine' }), state = el('b', { className: 'who mine' }), sent = [];
  let open = false, idle = performance.now(), warned = false; $('tags').append(state, own);
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { idle = performance.now(); }, true);
  /** One more line in the corner; it fades by itself. */
  const show = (who, text, c = '') => { const p = el('p', { className: c }, el('b', { textContent: who }), ' ' + text); box.append(p); while (box.children.length > 5) box.firstChild.remove(); setTimeout(() => p.classList.add('old'), 14000); setTimeout(() => p.remove(), 15000); };
  const free = () => net.server || net.v3 === true, hushed = () => net.ban?.m > net.now();
  /** May these words go out? t: the words made fit, why: what is wrong. to: a friend's id when it is a message to one person. */
  const vet = (raw, to) => {
    const ready = /^q\d+$/.test(raw), t = ready ? raw : tame(raw).slice(0, to ? 120 : 100), no = why => ({ t, why }); if (!t) return no(''); const now = performance.now(); while (sent.length && now - sent[0][0] > 15000) sent.shift();
    if (hushed()) return no('แอดมินปิดแชทไว้ก่อน รอสักครู่'); if (!to && !ready && !free()) return no(net.live ? 'พิมพ์เองได้เมื่อเจ้าของเว็บวางกฎชุดใหม่ ตอนนี้ใช้ข้อความสำเร็จรูปก่อน' : 'ยังไม่ออนไลน์ พิมพ์คุยยังไม่ได้'); if (linked(t)) return no('ส่งลิงก์หรือเบอร์โทรในแชทไม่ได้'); if (sent.length > 5 || sent.length && now - sent[sent.length - 1][0] < 900) return no('พิมพ์รัวไป พักแป๊บนะ'); if (sent.length > 1 && sent.slice(-2).every(a => a[1] === t)) return no('ข้อความนี้เพิ่งส่งไป');
    sent.push([now, t]); return no(''); };
  /** Send words or a ready-made line; gives back what is wrong, or nothing. */
  const send = raw => { const r = vet(raw); if (r.t && !r.why) life().say(r.t); return r.why; };
  const close = () => { open = false; form.hidden = true; inp.blur(); $('a-chat').setAttribute('aria-expanded', false); }, pop = () => { if (open) return close(); open = true; form.hidden = false; fill(); $('a-chat').setAttribute('aria-expanded', true); inp.disabled = !free(); inp.placeholder = free() ? 'พิมพ์คุยกับทุกคนที่นี่' : 'ตอนนี้ใช้ข้อความสำเร็จรูปด้านล่าง'; if (free()) inp.focus(); if (!warned && free()) { warned = true; toast('อย่าบอกชื่อจริง ที่อยู่ โรงเรียน หรือเบอร์โทรในแชทนะ', 4200); } };
  const set = t => { t = tame(t).slice(0, 24); if (linked(t)) return toast('ใส่ลิงก์หรือเบอร์โทรในสถานะไม่ได้'); net.save({ st: t }); toast(t ? 'สถานะบนหัว: ' + t : 'เอาสถานะออกแล้ว'); fill(); };
  const fill = () => { const s = net.data.st || ''; more.replaceChildren(el('span', { textContent: 'ส่งเลย' }), chips(LINES.map((t, i) => ['q' + i, t]), '', k => { const e = send(k); if (e) toast(e); close(); }, 'small'), el('span', { textContent: 'สถานะบนหัว' }), chips([['', 'ไม่ใส่'], ...STATES.map(t => [t, t]), ...s && !STATES.includes(s) ? [[s, s]] : [], ['+', 'ใช้คำที่พิมพ์']], s, k => { if (k !== '+') return set(k); if (!inp.value.trim()) { toast('พิมพ์สถานะในช่องด้านบนก่อน'); return fill(); } set(inp.value); inp.value = ''; }, 'small')); };
  form.onsubmit = e => { e.preventDefault(); const bad = send(inp.value); if (bad) return toast(bad, 3600); inp.value = ''; close(); }; $('a-chat').onclick = pop; $('type-x').onclick = close; $('a-chat').prepend(ic('chat'));
  /** The line under my name that others read. */
  const doing = () => { const r = life().race, s = open && inp.value ? 'กำลังพิมพ์' : performance.now() - idle > 120000 ? 'ไม่อยู่หน้าจอ' : r ? 'กำลังแข่ง' : net.data.st || (life().duty || life().task ? 'กำลังทำงาน' : ''); return hushed() ? '' : s; };
  /** My own bubble and state, so I see what others see. */
  const heads = put => { const y = me.y + (me.car ? 2.5 : 2.05 * (G.powers()?.size || 1)), t = life().mine, s = doing(), on = G.playing() && !G.rooms()?.here; if (own.textContent !== t) own.textContent = t; if (state.textContent !== s) state.textContent = s; put(state, me.x, y, me.z, on && !!s && !open, 0); put(own, me.x, y, me.z, on && !!t, 0, s ? 24 : 0); };
  return { show, vet, send, pop, close, set, doing, heads, get open() { return open; } };
}
