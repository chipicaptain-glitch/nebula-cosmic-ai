// Gangs and the fight mode. Nobody is hurt from outside: a blow is only an announcement ("I hit you"), and the one who is hit takes it off their own
// strength, and only while they have the mode on themselves. Whoever has it off is never touched. No blood; knocked down means five seconds on the ground.
import * as THREE from 'three';
import { HUES } from './look.js';
import { tame, linked } from './talk.js';
import { el, soft, h3, line, card, list, two, row } from './ui.js';

export const BLOW = { p: { name: 'ต่อย', reach: 2.1, harm: 9, every: .42, shove: .3, t: .34 }, k: { name: 'เตะ', reach: 2.5, harm: 16, every: .95, shove: .75, t: .5 } }, DOWN = 5, SAFE = 3, SLACK = 1.4;
/** A gang travels as one word: its colour (one letter of the paint box) and its name. */
export const gang = g => { const h = parseInt(String(g || '')[0], 36), n = tame(String(g || '').slice(1)).slice(0, 14); return n && h > 0 && h < HUES.length ? { h, n, c: HUES[h] } : null; }, crew = s => s.r || (s.hp && gang(s.g) ? 'g~' + s.g : '');
const same = (a, b) => !!a && a === b;
/** What one announced blow does to me: 0 when I am not in it. */
export const harm = (me, foe, k, d) => !me.on || me.down > 0 || me.safe > 0 || me.away || !(foe.hp > 0) || foe.k || same(me.g, foe.g) || d > BLOW[k].reach + SLACK ? 0 : BLOW[k].harm;

const v = new THREE.Vector3(), lim = (x, a, b) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x);
const limb = (p, L, w, x, y, z, pole) => { p.root.updateWorldMatrix(true, false); p.bones[0].updateMatrixWorld(true); p.root.worldToLocal(v.setFromMatrixPosition(p.by[L[2]].matrixWorld)); p.reach(...L, v.x + (x - v.x) * w, v.y + (y - v.y) * w, v.z + (z - v.z) * w, pole); };
const ARM = { L: ['B_L_UpperArm', 'B_L_Forearm', 'B_L_Hand'], R: ['B_R_UpperArm', 'B_R_Forearm', 'B_R_Hand'] }, LEG = ['B_R_Thigh', 'B_R_Calf', 'B_R_Foot'];
/** Fists up, the blow itself, and lying on the ground, put on top of whatever the body is doing. f is this person's own bit of memory. */
export function stance(p, f, { up, down }, dt) {
  f.up = lim((f.up || 0) + (up && !down ? dt : -dt) * 5, 0, 1); f.lie = lim((f.lie || 0) + (down ? dt : -dt) * 2.6, 0, 1); const h = p.high / .93, B = f.blow;
  if (f.up > 0) { const w = ease(f.up); limb(p, ARM.L, w, .13 * h, 1.45 * h, .34 * h, [.7, -.8, -.1]); limb(p, ARM.R, w, -.1 * h, 1.43 * h, .24 * h, [-.7, -.8, -.1]); }
  if (B && (B.t += dt) < BLOW[B.k].t) { const s = Math.sin(Math.PI * Math.min(1, B.t / BLOW[B.k].t)); if (B.k === 'p') { const o = B.left ? 1 : -1; limb(p, ARM[B.left ? 'L' : 'R'], s, .02 * o * h, 1.44 * h, .74 * h, [.8 * o, -.5, 0]); } else limb(p, LEG, s, -.06 * h, .98 * h, .86 * h, [-.1, .6, .8]); } else f.blow = null;
  if (p.level < 1 && f.up > .5) for (const n of ['L', 'R']) p.fist(n);
  p.root.rotation.order = 'YXZ'; if (f.lie > 0) { const e = ease(f.lie); p.root.rotation.x = -1.5 * e; p.root.position.y += .13 * e; }
}

export function makeGang(G) {
  const { me, net, btn, toast, sound, view } = G, my = { on: false, hp: 100, down: 0, safe: 0, g: '', away: false }, foes = new Map(), pose = {}; let clock = 0, word = '', wordT = 0, count = Math.floor(Math.random() * 1e6), next = 0, hurtT = -99, wins = 0, colour = 4;
  const ready = () => net.mode !== 'firebase' || net.v3 === true, mute = () => net.ban?.m > net.now(), mine = () => mute() ? '' : net.data.gang || '', called = id => net.fairOf(id, net.others.get(id)?.n || 'ผู้เล่น'), look = () => G.life().look();
  const turn = on => { if (on === my.on) return; if (on && !ready()) return toast('ยังเปิดไม่ได้ รอแอดมินเปิดระบบนี้ก่อน'); if (on && G.life().race) return toast('แข่งให้จบก่อนนะ'); if (!on && (my.down > 0 || clock - hurtT < 8)) return toast('เพิ่งโดนตี รอสักครู่ค่อยออก'); my.on = on; my.hp = 100; my.down = 0; my.safe = on ? SAFE : 0; if (!on) { me.down = 0; pose.blow = null; } look(); G.pad(); toast(on ? 'เข้าโหมดสู้แล้ว เจอเฉพาะคนที่เปิดเหมือนกัน' : 'ออกจากโหมดสู้แล้ว'); };
  const join = g => { net.save({ gang: g }); look(); const q = gang(g); toast(q ? 'อยู่แก๊ง ' + q.n + ' แล้ว' : 'ออกจากแก๊งแล้ว'); };
  const enemy = s => s.hp > 0 && !s.k && !same(my.g, s.g);
  const strike = k => { if (!my.on || my.down > 0 || my.away || me.air || clock < next) return; const b = BLOW[k]; next = clock + b.every; let id = '-', bd = b.reach, at = null; for (const [i, s] of net.others) { const o = G.others.get(i) || s, d = Math.hypot(o.x - me.x, o.z - me.z); if (d < bd && enemy(s) && Math.abs(s.y - me.y) < 1.2) { bd = d; id = i; at = o; } } if (at) { me.yaw = Math.atan2(at.x - me.x, at.z - me.z); foes.set(id, { ...foes.get(id), mineT: clock }); } me.emote = 0; my.safe = 0; pose.blow = { k, t: 0, left: count % 2 }; word = `${id}~${k}~${(++count).toString(36)}`; wordT = clock + .9; sound.whoosh(.1); if (at) setTimeout(() => sound.bump(k === 'k' ? .5 : .32), 110); };
  const hurt = (k, id, s) => { const h = harm(my, s, k, Math.hypot(s.x - me.x, s.z - me.z)); if (!h) return; const b = BLOW[k]; my.hp -= h; hurtT = clock; sound.bump(k === 'k' ? .6 : .4); view.shake = .1; const a = Math.atan2(me.x - s.x, me.z - s.z), q = G.world.push(me.x + Math.sin(a) * b.shove, me.z + Math.cos(a) * b.shove, .27, me.y + .05); if (!G.world.blocked(q[0], q[1], me.y)) { me.x = q[0]; me.z = q[1]; } if (my.hp <= 0) { my.hp = 0; my.down = me.down = DOWN; me.emote = 0; toast(`${called(id)}ล้มเราได้ เดี๋ยวลุกเอง`, 3000); } };
  const tell = () => ({ g: mine(), hp: my.on ? my.down > 0 ? -1 : Math.max(1, Math.round(my.hp)) : 0, j: my.on && clock < wordT ? word : '' });
  const bar = document.getElementById('hp');
  return {
    my, turn, join, strike, tell, crew: () => crew({ ...tell(), r: '' }), get wins() { return wins; },
    tick: dt => { clock += dt; my.g = mine(); my.away = !!me.car || !!G.rooms()?.here || !!G.life().race || !!me.fly; if (my.on && G.life().race) my.on = false; if (my.safe > 0) my.safe -= dt; if (my.down > 0 && (me.down = my.down -= dt) <= 0) { my.down = me.down = 0; my.hp = 100; my.safe = SAFE; } else if (my.on && !my.down && clock - hurtT > 6) my.hp = Math.min(100, my.hp + 5 * dt);
      for (const [id, s] of net.others) { const f = foes.get(id) || {}; if (f.j === undefined) f.j = s.j; else if (s.j && s.j !== f.j) { f.j = s.j; const [to, k] = s.j.split('~'), b = BLOW[k]; if (b && clock >= (f.next || 0)) { f.next = clock + b.every * .7; f.blow = { k, t: 0, left: (f.n = (f.n || 0) + 1) % 2 }; if (to === net.uid) hurt(k, id, s); else if (Math.hypot(s.x - me.x, s.z - me.z) < 25) sound.bump(.12); } } if (s.hp < 0 && f.hp > 0 && clock - (f.mineT ?? -9) < 2.5) { wins++; toast(`ล้ม${called(id)}ได้แล้ว`); sound.chime(0); } f.hp = s.hp; foes.set(id, f); } for (const id of foes.keys()) if (!net.others.has(id)) foes.delete(id);
      bar.hidden = !my.on; if (my.on) { const t = my.down > 0 ? `ล้มอยู่ อีก ${Math.ceil(my.down)} วิ` : `โหมดสู้ พลัง ${Math.ceil(my.hp)}`; if (bar.textContent !== t) { bar.textContent = t; bar.style.setProperty('--hp', my.hp + '%'); } } },
    /** Called after a body has taken its step: mine, and everybody else's. */
    stand: (p, dt, id) => { if (!id) { if (my.on || pose.up || pose.lie) stance(p, pose, { up: my.on && !my.away && me.v < 3.2 && (clock - hurtT < 5 || clock < wordT + 3 || [...net.others.values()].some(s => enemy(s) && Math.hypot(s.x - me.x, s.z - me.z) < 7)), down: my.down > 0 }, dt); return; } const s = net.others.get(id), f = foes.get(id); if (f && s && (s.hp || f.up || f.lie)) stance(p, f, { up: s.hp > 0 && s.v < 3.2 && Math.hypot(s.x - me.x, s.z - me.z) < 14, down: s.hp < 0 }, dt); },
    page: (again, chips, swatch, NAMES) => { if (!ready()) return [soft('โหมดแก๊งยังไม่เปิด รอเจ้าของเว็บวางกฎชุดใหม่ก่อน')]; const q = gang(net.data.gang), L = new Map(); for (const [id, s] of net.others) { const g = gang(s.g); if (g) (L.get(s.g) || L.set(s.g, []).get(s.g)).push(called(id)); } const fighters = [...net.others.values()].filter(s => s.hp).length, flag = g => { const e = el('i', { className: 'dot' }); e.style.background = g.c; return e; }, name = el('input', { id: 'gang-name', maxLength: 14, autocomplete: 'off', placeholder: 'ชื่อแก๊ง', ariaLabel: 'ชื่อแก๊ง' });
      const found = () => { const n = tame(name.value).slice(0, 14); if (n.length < 2) return toast('ตั้งชื่ออย่างน้อย 2 ตัวอักษร'); if (n.includes('***') || linked(n)) return toast('ใช้ชื่อนี้ไม่ได้'); if (mute()) return toast('แอดมินปิดแชทไว้ก่อน ตั้งชื่อยังไม่ได้'); join(colour.toString(36) + n); again(); };
      return [el('div', { className: 'card' + (my.on ? ' now' : '') }, two('โหมดสู้', my.on ? `เปิดอยู่ มีคนเปิดเหมือนกัน ${fighters} คน${wins ? ` ล้มไปแล้ว ${wins} ครั้ง` : ''}` : `สู้ได้เฉพาะคนที่เปิดโหมดนี้เหมือนกัน คนที่ไม่เปิดไม่โดนอะไรเลย ตอนนี้มีคนเปิดอยู่ ${fighters} คน`), line(btn(my.on ? 'ออกจากโหมดสู้' : 'เข้าโหมดสู้', () => { turn(!my.on); again(); }, my.on ? '' : 'go'))), soft('ล้มแล้วลุกเองใน 5 วินาที ไม่เสียเหรียญ ไม่เสียของ คนแก๊งเดียวกันตีกันไม่เข้า'),
        h3('แก๊งของเรา'), q ? list(row(flag(q), q.n, `ออนไลน์ ${1 + (L.get(net.data.gang)?.length || 0)} คน` + (L.get(net.data.gang) ? ' · ' + L.get(net.data.gang).join(', ') : ''), btn('ออก', () => { join(''); again(); }))) : card(two('ตั้งแก๊งใหม่', 'เลือกสี แล้วตั้งชื่อ เวลาเปิดโหมดสู้จะใส่เสื้อแก๊งสีนี้'), swatch(HUES.slice(1), colour - 1, i => { colour = i + 1; }, NAMES.slice(1)), el('div', { className: 'one2' }, name, btn('ตั้งแก๊ง', found, 'go'))),
        ...[...L.keys()].filter(g => g !== net.data.gang).length ? [h3('แก๊งที่ออนไลน์อยู่'), list(...[...L].filter(([g]) => g !== net.data.gang).map(([g, who]) => row(flag(gang(g)), gang(g).n, `${who.length} คน · ${who.join(', ')}`, btn('เข้าแก๊งนี้', () => { join(g); again(); }, 'go'))))] : []]; },      // shortcut: anybody may join any gang; add an invitation when gangs start to mind who gets in
  };
}
