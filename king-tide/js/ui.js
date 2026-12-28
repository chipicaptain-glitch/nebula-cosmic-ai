// Everything drawn over the game while you play: the porthole map, money, objectives, subtitles, prompts and messages.
import { G } from './state.js';
import { icon, portrait } from './icons.js';
import { Chart, Guide, Porthole } from './map.js';
import { Menus } from './menu.js';
import { tr } from './lang.js';
import { GUNS } from './player.js';
import * as P from './plan.js';
import { money, clamp, sat, wrapA, damp, PI } from './util.js';

const mk = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const show = (e, on) => { if (e.hidden === on) e.hidden = !on; };
const text = (e, s) => { if (e._t !== s) { e._t = s; e.textContent = s; } };
/** Restart a CSS entrance. */
const play = (e, c = 'in') => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const NTH = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'];

/** What to press for each lesson: [keyboard, touch, gamepad]. */
const LESSON = {
  ride: ['Riding', 'Hold <k>W</k> to go and <k>S</k> to brake. <k>A</k> <k>D</k> steer, <k>Space</k> slides the back wheel.', 'Hold Gas to go. Steer with your left thumb. Drag on the right to look around.', 'Hold RT to go and LT to brake. Steer with the left stick, slide with A.'],
  fight: ['Fighting', '<k>Left click</k> to throw a punch. Keep clicking for a combination, and step back when they swing.', 'Tap Hit to throw a punch. Keep tapping for a combination.', 'Press RT to throw a punch. Keep going for a combination.'],
  tide: ['King tide', 'The river is coming up into the streets. The staff by the map shows how high. Small rides stall in deep water, so keep to high ground or take a boat.'],
  car: ['Taking a ride', 'Walk up to any vehicle and press <k>E</k>. People and Wardens notice, so be quick.', 'Walk up to any vehicle and tap Get in. People and Wardens notice, so be quick.', 'Walk up to any vehicle and press Y. People and Wardens notice, so be quick.'],
  heat: ['Losing the Wardens', 'The waves at the top show how badly they want you. Get out of sight and leave the blue circle on the map, change vehicle, or drive into a Fresh Coat.'],
  gun: ['Aiming', '<k>Right click</k> to aim, <k>Left click</k> to fire, <k>R</k> to reload. <k>Q</k> or the wheel changes weapon.', 'Tap Aim, drag to line up, and hold Fire. Drag on the Fire button to keep aiming.', 'Hold LT to aim and RT to fire. RB changes weapon.'],
  wash: ['Water beats trucks', 'You cannot outfight a truck, but you can sink it. Drive it down a slipway or off the quay, and get out before it goes under.'],
  boat: ['On the water', 'Boats turn from the back, so start turning early. Hold brake to go backwards. When the tide is up, any flooded street is open to you.'],
};

export class UI {
  constructor(game) {
    this.g = game; const r = this.root = document.getElementById('hud'), low = !!game.small; this.chart = new Chart(low ? 1.25 : 1.6); this.guide = new Guide();
    const a = (k, cls, html, tag) => (this[k] = mk(cls, html, tag)); a('tl', 'tl', '<canvas></canvas>'); a('tide', 'tidebox', '<b></b><span></span>'); a('spd', 'spd', '<b></b><i>km/h</i><em></em><u><s></s></u><small></small>'); a('place', 'place', '<b></b><span></span>'); this.tl.append(this.tide, this.spd, this.place);
    a('objE', 'obj'); a('trE', 'tr', `<div class="cash"></div><div class="delta"></div><div class="heat">${icon('wave').repeat(5)}</div><div class="gun"><span class="gi"></span><b></b><i></i></div>`); a('tc', 'tc', '<div class="race"><b></b><span></span><i></i><u><s></s></u></div><div class="timer"><b></b></div><div class="gauge"><span></span><u><s></s><q></q></u></div>'); a('toasts', 'toasts'); a('subE', 'sub', '<div class="face"></div><p><b></b><span></span></p>'); a('hintE', 'hint'); a('promptE', 'prompt', '', 'button'); a('bannerE', 'banner', '<b></b><span></span>'); a('ticket', 'ticket'); a('countE', 'count'); a('aimE', 'aimdot', '<i></i>'); a('lockE', 'lock'); a('dmgE', 'dmg'); a('radioE', 'station'); a('stam', 'stam', '<s></s>');
    a('mid', 'mid'); this.mid.append(this.objE, this.tc, this.subE, this.radioE, this.toasts, this.hintE); a('pbtn', 'pbtn', icon('pause'), 'button'); this.trE.append(this.pbtn); for (const e of [this.tl, this.mid, this.trE, this.promptE, this.aimE, this.lockE, this.dmgE, this.countE, this.bannerE, this.ticket]) r.append(e); this.tl.insertBefore(this.stam, this.tide); for (const e of [this.objE, this.subE, this.hintE, this.promptE, this.bannerE, this.ticket, this.countE, this.aimE, this.lockE, this.radioE, this.stam, this.spd, this.place, ...this.tc.children]) e.hidden = true;
    const q = (e, s) => e.querySelector(s); this.cashE = q(this.trE, '.cash'); this.deltaE = q(this.trE, '.delta'); this.heatE = q(this.trE, '.heat'); this.gunE = q(this.trE, '.gun'); this.raceE = q(this.tc, '.race'); this.timerE = q(this.tc, '.timer'); this.gaugeE = q(this.tc, '.gauge'); this.toasts.setAttribute('role', 'status'); this.subE.setAttribute('aria-live', 'polite');
    this.port = new Porthole(q(this.tl, 'canvas'), this.chart, this.guide); this.bar = document.getElementById('bars'); this.promptE.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); game.input.press('use'); setTimeout(() => game.input.release('use'), 60); }); const tap = (e, k) => e.addEventListener('pointerdown', v => { v.preventDefault(); v.stopPropagation(); game.input.press(k); setTimeout(() => game.input.release(k), 60); }); this.pbtn.setAttribute('aria-label', tr('Pause')); this.spd.children[1].textContent = tr('km/h'); tap(this.pbtn, 'pause'); tap(q(this.tl, 'canvas'), 'map'); this.cashN = 0; this.pt = 0; this.dmg = []; this.place0 = ''; this.menus = new Menus(this, game); this.size();
  }
  /** Put everything on screen into the new language. */
  relabel() { const o = this.ob; this.ob = null; this.obj(o); if (this.gz) this.gauge(this.gz); this.pk = null; this.place0 = this.placeN = ''; this.pbtn.setAttribute('aria-label', tr('Pause')); this.spd.children[1].textContent = tr('km/h'); }
  size() { const w = innerWidth, h = innerHeight, m = Math.min(w, h), r = m < 480 ? 48 : m < 820 ? 60 : 68; this.port.size(r, Math.min(devicePixelRatio || 1, 2.5)); this.root.style.setProperty('--port', r * 2 + 'px'); this.menus?.size(); }
  get keys() { const I = this.g.input; return I.touch ? 1 : I.pad ? 2 : 0; }
  /** Clear everything, for a fresh start or the title screen. */
  reset() { for (const e of [this.objE, this.subE, this.hintE, this.promptE, this.bannerE, this.ticket, this.countE, this.radioE, ...this.tc.children]) e.hidden = true; this.toasts.textContent = ''; this.dmgE.textContent = ''; this.dmg.length = 0; this.gz = this.tm = null; this.ob = null; this.cashN = G.save?.money || 0; this.cashT = -1; this.place0 = ''; this.bars(false); this.lastHint = 0; }

  /* ---- things the game says ---- */
  obj(t) { if (this.ob === t) return; this.ob = t; if (!t) { this.objE.hidden = true; return; } this.objE.innerHTML = `<span>${esc(tr(t))}</span>`; this.objE.hidden = false; play(this.objE); }
  sub(q) { const e = this.subE; if (!q) { e.hidden = true; return; } if (!q.text) return; const far = !G.story.block && q.who !== 'Pim' && !Object.values(G.story.npc).some(n => n?.nm === q.who && Math.hypot(n.x - G.player.x, n.z - G.player.z) < 14); if (e._w !== q.who) { e._w = q.who; e.children[0].innerHTML = portrait(q.who); } const p = e.children[1]; p.children[0].innerHTML = esc(tr(q.who)) + (far && ['Kwan', 'Dez', 'Ines'].includes(q.who) ? icon('phone') : ''); p.children[1].textContent = tr(q.text); e.hidden = false; play(e); }
  bars(on) { document.body.classList.toggle('cine', !!on); }
  gauge(o) { this.gz = o; show(this.gaugeE, !!o); if (!o) return; const g = this.gaugeE; text(g.children[0], tr(o.label)); g.dataset.k = o.warm ? 'warm' : o.foe ? 'foe' : 'band'; const b = g.children[1].children[1]; b.hidden = !o.band; if (o.band) { b.style.left = o.band[0] * 100 + '%'; b.style.right = (1 - o.band[1]) * 100 + '%'; } }
  timer(o) { this.tm = o; show(this.timerE, !!o); }
  count(n) { const e = this.countE; e.textContent = tr(String(n)); e.hidden = false; play(e); clearTimeout(this.ctT); this.ctT = setTimeout(() => (e.hidden = true), 900); }
  race(place, total, t, f) { const e = this.raceE; if (place === null) { e.hidden = true; return; } e.hidden = false; text(e.children[0], tr(NTH[place])); text(e.children[1], tr(`of ${total}`)); text(e.children[2], clock(t)); e.children[3].firstChild.style.transform = `scaleX(${clamp(f, 0, 1).toFixed(3)})`; }
  toast(t, secs = 2.8) { const s = tr(t), last = this.toasts.lastElementChild; if (last && last._s === s && !last._out) { last._end = performance.now() + secs * 1000; return; } const e = mk('toast', esc(s)); e._s = s; e._end = performance.now() + secs * 1000; this.toasts.append(e); while (this.toasts.childElementCount > 3) this.toasts.firstElementChild.remove(); }
  /** On a phone held sideways the job slip and the lesson card share one place: the slip goes first, and an urgent message replaces it. */
  tight() { return document.body.classList.contains('touch') && matchMedia('(max-height: 520px) and (min-aspect-ratio: 80/100)').matches; }
  hint(t, secs = 6, title = '') { if (this.tight() && !this.ticket.hidden) { if (title) secs += Math.max(0, this.tkEnd - performance.now()) / 1000; else this.ticket.hidden = true; } const e = this.hintE; e.innerHTML = (title ? `<b>${esc(tr(title))}</b>` : '') + `<span>${tr(t).replace(/<k>/g, '<kbd>').replace(/<\/k>/g, '</kbd>')}</span>`; e.hidden = false; play(e); this.hintEnd = performance.now() + secs * 1000; }
  teach(k) { const l = LESSON[k]; if (l) this.hint(l[1 + this.keys] || l[1], k === 'tide' || k === 'heat' || k === 'wash' || k === 'boat' ? 10 : 8, l[0]); }
  banner(t, sub = '', kind = '') { const e = this.bannerE; e.dataset.k = kind; text(e.children[0], tr(t)); text(e.children[1], tr(sub)); e.hidden = false; play(e); clearTimeout(this.bnT); this.bnT = setTimeout(() => (e.hidden = true), kind === 'bad' ? 2900 : 4200); }
  /** A printed ticket: mission titles and pay slips. */
  slip(head, name, rows, secs, cls = '') { const e = this.ticket; e.className = 'ticket ' + cls; e.innerHTML = `<small>${esc(tr(head))}</small><b>${esc(tr(name))}</b>${rows.map(([a, b]) => `<p><span>${esc(tr(a))}</span>${b ? `<i>${esc(b)}</i>` : ''}</p>`).join('')}`; e.hidden = false; play(e); clearTimeout(this.tkT); this.tkT = setTimeout(() => (e.hidden = true), secs * 1000); this.tkEnd = performance.now() + secs * 1000; if (this.tight() && !this.hintE.hidden) this.hintEnd += secs * 1000; }
  mission(name, again) { const d = G.story.ctx?.def, who = d?.side ? 'Side job' : d?.from === 'dez' ? 'A job for Dez' : 'A job for Kwan'; if (!again) this.slip(who, name, [], 3.6, 'title'); }
  passed(name, pay, bonus) { this.slip(G.story.lastSide ? 'Finished' : 'Job done', name, [...(pay ? [['Paid', money(pay)]] : []), ...(bonus ? [[bonus, '']] : [])], 5.2, 'done'); }
  failed(name, t, retry, quit) { this.menus.failed(name, t, retry, quit); }
  cash(n, why) { this.cashT = performance.now() + 2600; this.deltaN = (this.deltaN && performance.now() < this.dlEnd ? this.deltaN : 0) + n; const d = this.deltaE; d.textContent = (this.deltaN < 0 ? '−' : '+') + money(Math.abs(this.deltaN)); d.classList.toggle('neg', this.deltaN < 0); this.dlEnd = performance.now() + 2400; play(d); }
  ride(name) { this.rideN = name; this.rideT = performance.now() + 5200; }
  radio(name, tag, tune) { const e = this.radioE; e.innerHTML = `${icon('radio')}<b>${esc(name)}</b><span>${esc(tr(tag))}</span>`; e.hidden = false; play(e); clearTimeout(this.rdT); this.rdT = setTimeout(() => (e.hidden = true), 3400); }
  shop(site, items) { this.menus.shop(site, items); }
  credits() { this.g.extras.party = 26; const go = () => { if (G.title) return; if (this.menus.open || G.story.active) { setTimeout(go, 1500); return; } this.menus.credits(); }; setTimeout(go, 6500); }
  hurt(n, from) { if (!from) return; const x = from.x ?? from[0], z = from.z ?? from[2]; if (!isFinite(x)) return; const e = mk('d'); this.dmgE.append(e); this.dmg.push({ e, x, z, t: 0 }); if (this.dmg.length > 5) this.dmg.shift().e.remove(); }
  touchMode(v) { document.body.classList.toggle('touch', v); this.pk = null; if (v) this.g.input.unlock(); }
  heatUp(l) { play(this.heatE, 'up'); if (l >= 1 && !G.save.seen.heat && !G.story.active) { G.save.seen.heat = 1; this.teach('heat'); } }

  /* ---- every frame ---- */
  frame(dt) {
    const now = performance.now(), p = G.player, s = G.save, on = G.playing && s; for (const e of [...this.toasts.children]) if (!e._out && now > e._end) { e._out = 1; e.classList.add('out'); setTimeout(() => e.remove(), 260); } if (this.hintEnd && now > this.hintEnd) { this.hintE.hidden = true; this.hintEnd = 0; } this.menus.frame(dt); if (!on) return;
    this.guide.step(dt); this.pt -= dt; if (this.pt < 0) { this.pt = this.g.small ? .045 : .03; this.port.draw(.045); this.slow(now); }
    // money counts up
    if (this.cashN !== s.money) { const d = s.money - this.cashN; this.cashN = Math.abs(d) < 2 ? s.money : this.cashN + d * Math.min(1, dt * 7); } text(this.cashE, money(this.cashN)); show(this.deltaE, now < (this.dlEnd || 0));
    if (this.gz) { const f = clamp(this.gz.f(), 0, 1), e = this.gaugeE, b = this.gz.band; e.children[1].firstChild.style.transform = b ? `translateX(${(f * 100).toFixed(1)}%)` : `scaleX(${f.toFixed(3)})`; e.classList.toggle('low', b ? f < b[0] || f > b[1] : this.gz.warm && f < .3); } if (this.tm) { text(this.timerE.firstChild, clock(this.tm.left)); this.timerE.classList.toggle('low', this.tm.left < 10); }
    this.act(); this.sight(dt);
  }
  /** Parts that only need a few updates a second. */
  slow(now) {
    const p = G.player, e = G.env, c = p.car, pol = G.police, s = G.save; const hi = e.level > P.KING - .5, rise = e.tideTarget; text(this.tide.children[0], tr(rise ? (hi ? 'King tide' : 'Water rising') : e.tide > .15 ? 'Water falling' : 'Low tide')); text(this.tide.children[1], !e.tideAuto && !rise ? '' : rise ? (e.tideLeft < 900 ? tr(`Falls in ${clock(e.tideLeft)}`) : '') : tr(`King tide in ${clock(e.tideLeft)}`)); this.tide.classList.toggle('hot', !!rise);
    show(this.spd, !!c); if (c) { const S = this.spd.children; text(S[0], String(Math.round(c.speed * 3.6))); text(S[2], tr(c.s.name)); const f = sat(c.hp / c.s.hp); S[3].firstChild.style.transform = `scaleX(${f.toFixed(2)})`; S[3].classList.toggle('low', f < .32); const d = c.s.boat ? 0 : c.depth; text(S[4], c.fire > 0 ? tr('On fire') : d > .12 ? tr(`Water ${d.toFixed(1)} m`) : c.flat ? tr('Flat tyres') : ''); S[4].classList.toggle('bad', c.fire > 0 || d > .6); }
    show(this.stam, p.stam < .99 && !c); this.stam.firstChild.style.transform = `scaleX(${p.stam.toFixed(2)})`; this.stam.classList.toggle('low', !!p.puff);
    // place names as you cross into them
    const b = p.pos(), d = P.DIST[P.districtAt(b.x, b.z)] || ''; if (d && d !== this.place0) { if (d === this.placeN) { if (now - this.placeT > 1300) { this.place0 = d; text(this.place.children[0], tr(d)); text(this.place.children[1], tr(P.streetAt(b.x, b.z) || '')); this.place.hidden = false; play(this.place); this.placeE = now + 4200; } } else { this.placeN = d; this.placeT = now; } } if (this.placeE && now > this.placeE) { this.place.hidden = true; this.placeE = 0; } this.place.style.visibility = this.keys === 1 && !this.subE.hidden ? 'hidden' : '';
    // heat
    const k = pol.level; if (k !== this.hk || pol.seen !== this.hs) { this.hk = k; this.hs = pol.seen; this.heatE.dataset.n = k; [...this.heatE.children].forEach((q, i) => q.classList.toggle('on', i < k)); this.heatE.classList.toggle('lost', k > 0 && !pol.seen); } const g = p.gun, m = GUNS[g], n = m.mag ? p.magN[g] : g === 'cracker' ? p.ammo.cracker : ''; if (g !== this.gk) { this.gk = g; this.gunE.children[0].innerHTML = icon(g); play(this.gunE); } text(this.gunE.children[1], p.reloadT > 0 ? '··' : String(n)); text(this.gunE.children[2], m.mag ? String(p.ammo[g]) : ''); show(this.gunE, g !== 'fist' || p.list().length > 1);
  }
  /** The action prompt. */
  act() {
    const q = G.prompt, e = this.promptE, p = G.player, key = q ? q.text + (q.sub || '') + this.keys + (q.off ? 1 : 0) + p.state : ''; if (key === this.pk) return; this.pk = key; if (!q || G.story.block) { e.hidden = true; return; } const k = ['<kbd>E</kbd>', `<em>${icon(q.car ? 'enter' : 'hand')}</em>`, '<kbd>Y</kbd>'][this.keys]; e.classList.toggle('off', !!q.off); e.innerHTML = (q.off ? '' : k) + `<span>${esc(tr(q.text))}${q.sub ? `<small>${esc(tr(q.sub))}</small>` : ''}</span>`; if (e.hidden) { e.hidden = false; play(e); }
  }
  /** Crosshair, target bracket and damage arrows. */
  sight(dt) {
    const p = G.player, c = G.cam, gun = GUNS[p.gun], cam = this.g.view.cam, armed = p.gun !== 'fist' && (p.aimOn || p.lockHold > 0) && c.mode === 'play' && !G.story.block, t = armed ? p.target : null; show(this.aimE, armed && !t); show(this.lockE, !!t); if (t) { const v = this.v3 ||= cam.position.clone(); v.set(t.x, t.y + 1.25, t.z).project(cam); this.lockE.style.transform = `translate(${((v.x * .5 + .5) * innerWidth).toFixed(1)}px,${((-v.y * .5 + .5) * innerHeight).toFixed(1)}px)`; this.lockE.classList.toggle('soft', !(t.foe || t.cop)); }
    for (let k = this.dmg.length - 1; k >= 0; k--) { const d = this.dmg[k]; d.t += dt; if (d.t > 1.1) { d.e.remove(); this.dmg.splice(k, 1); continue; } const b = p.pos(), a = wrapA(Math.atan2(d.x - b.x, d.z - b.z) - c.yaw); d.e.style.transform = `rotate(${(-a * 180 / PI).toFixed(1)}deg)`; d.e.style.opacity = sat(1.6 - d.t * 1.5).toFixed(2); }
  }
}
