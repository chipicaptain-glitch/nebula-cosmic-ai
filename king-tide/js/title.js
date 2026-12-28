// The title screen: a slow tour of the live city behind the rising water, and the way in and out of the game.
import * as P from './plan.js';
import { G } from './state.js';
import { blank } from './input.js';
import { load } from './save.js';
import { cloud } from './cloud.js';
import { icon } from './icons.js';
import { MISSIONS } from './missions.js';
import { tr, lang } from './lang.js';
import { stage } from './stage.js';
import { PI, clamp, lerp, smooth, money } from './util.js';

const KT = () => window.KT, wait = ms => new Promise(r => setTimeout(r, ms)), T = s => tr(s);
/** Tour stops. from/to and look are [across, along, height] in street coordinates; t hour, d seconds. */
const TOUR = [
  { from: [-128, 45.4, -.35], to: [-176, 44.8, -.1], look: [-215, 45, 1.4], lto: [-262, 45, 1.9], t: 18.55, wet: .9, cloud: .35, d: 15, fov: 52 },
  { from: [-34, 196, 5], to: [-6, 120, 3.2], look: [60, -20, 22], lto: [120, -60, 30], t: 17.7, wet: .5, cloud: .3, d: 14, fov: 50 },
  { from: [-160, 4, 1.5], to: [-160, 66, 1.35], look: [-160, 60, 2.4], lto: [-160, 118, 2.2], t: 20.4, tide: 1, wet: 1, cloud: .5, d: 14, fov: 56 },
  { from: [-352, -292, 7], to: [-318, -300, 10], look: [-60, -150, 4], lto: [40, -120, 6], t: 7.3, wet: .35, cloud: .25, d: 13, fov: 46, up: 1 },
  { from: [236, -36, 2.4], to: [238, -92, 4.2], look: [252, -150, 7], lto: [252, -190, 8], t: 19.35, rain: .8, wet: 1, cloud: 1, d: 13, fov: 54 },
];
const at = (a, up) => { const [x, z] = P.toWorld(a[0], a[1]); return [x, a[2] + (up ? P.ground(x, z).h : 0), z]; };

export class Title {
  constructor(game) { this.g = game; this.el = document.getElementById('title'); this.nav = document.getElementById('start'); this.k = -1; this.t = 0; this.nav.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { game.wake(); G.snd?.play('click'); this.pick(b.dataset.a); } }); addEventListener('keydown', e => { if (!G.title || this.busy || game.ui.menus.open) return; const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.code]; if (d) { e.preventDefault(); this.step(d); } else if ((e.code === 'Enter' || e.code === 'Space') && !this.nav.contains(document.activeElement)) { e.preventDefault(); this.nav.querySelector('.main')?.click(); } }); }
  step(d) { const L = [...this.nav.querySelectorAll('button')], i = L.indexOf(document.activeElement); L[i < 0 ? 0 : (i + d + L.length) % L.length]?.focus(); }
  /** Bring up the title over the city. first: straight after loading. */
  show(first) {
    G.title = true; G.playing = false; this.busy = false; document.getElementById('hud').hidden = true; this.g.ui.reset(); this.k = -1; this.next(); const K = KT(); K.done = false; K.show = 1; K.goal = null; K.want = 1; this.el.hidden = false; this.el.className = 'live'; this.menu(); if (!first) K.goal = K.rest;
  }
  menu() {
    const s = load(), o = cloud.other, was = this.nav.contains(document.activeElement) && document.activeElement.dataset.a, far = q => `<small>${T(`${q.done.length} of ${MISSIONS.length} jobs`)}, ${money(q.money)}</small>`; this.saved = s;
    this.nav.innerHTML = (s ? `<button class="main" data-a="cont">${T(o ? 'Continue from this device' : 'Continue')}${far(s)}</button>` : '') + (o ? `<button class="main" data-a="other">${T('Continue from your other device')}${far(o)}</button>` : '') + `<button class="${s ? '' : 'main'}" data-a="new">${T('New game')}</button><button data-a="set">${T('Settings')}</button><button data-a="help">${T('Controls')}</button><button class="lang" data-a="lang" lang="${lang.id === 'th' ? 'en' : 'th'}">${lang.id === 'th' ? 'English' : 'ไทย'}</button><claude-share hidden><button class="lang">${T('Share')}</button></claude-share>${!s && cloud.state === 'wait' ? `<p role="status">${T('Looking for your saved game')}</p>` : ''}`; this.nav.hidden = false; if (was) this.nav.querySelector(`[data-a="${was}"]`)?.focus();
  }
  async pick(a) {
    const g = this.g, M = g.ui.menus; if (this.busy) return; if (a === 'lang') { await g.set('lang', lang.id === 'th' ? 'en' : 'th'); return; } if (a === 'set' || a === 'help') { this.nav.hidden = true; M.only(a, () => this.menu()); return; }
    if (!['cont', 'other', 'new'].includes(a)) return; const o = cloud.other, sure = (q, text, yes, no, s) => { this.nav.hidden = true; M.ask(q, text, yes, no, () => { M.close(); cloud.mine(); this.leave(s); }, () => { M.close(); this.menu(); }); };
    if (a === 'other') return o ? this.leave(cloud.take()) : this.menu(); if (a === 'new' && this.saved) return sure('Start over?', o ? 'This replaces both of your saved games.' : `This replaces your saved game: ${this.saved.done.length} of ${MISSIONS.length} jobs done.`, 'Start over', 'Keep my game', null);
    if (a === 'cont' && o) return sure('Continue from this device?', `This replaces the game from your other device: ${o.done.length} of ${MISSIONS.length} jobs done.`, 'Continue from this device', 'Go back', this.saved); this.leave(a === 'cont' ? this.saved : null);
  }
  /** The water rises over the screen, the game is set up behind it, and it drains away again. */
  async leave(save) {
    const K = KT(), g = this.g; if (this.busy) return; this.busy = true; stage.start(); this.nav.hidden = true; this.el.classList.add('flood'); K.goal = -.12; G.snd?.play('tide'); g.input.lock(); await wait(1050); this.el.classList.add('under'); await wait(60); this.stop(); g.begin(save); await wait(140); K.goal = 1.12; this.el.classList.remove('flood'); await wait(1100); this.el.hidden = true; this.el.className = ''; K.show = 0; K.done = true; this.busy = false;
  }
  stop() { const e = G.env; G.title = false; e.lock = null; e.tide = e.tideTarget = 0; e.tideLeft = 330; e.tideAuto = true; e.rain = 0; e.cloud = .45; e.wet = .85; e.weather = { rain: 0, cloud: .45, left: 150 }; G.locked = null; G.fade = G.fadeTo = 0; G.cam.mode = 'play'; }
  next() {
    this.k = (this.k + 1) % TOUR.length; this.t = 0; const s = TOUR[this.k], e = G.env, p = G.player, f = at(s.to, s.up), [x, z] = [f[0], f[2]]; this.p0 = at(s.from, s.up); this.p1 = f; this.l0 = at(s.look); this.l1 = at(s.lto); e.lock = s.t; e.tideAuto = false; e.tide = e.tideTarget = s.tide || 0; e.weather = { rain: s.rain || 0, cloud: s.cloud, left: 1e9 }; e.rain = s.rain || 0; e.cloud = s.cloud; e.wet = s.wet; e.step(0, false);
    p.leaveNow(); p.state = 'scene'; p.safe = true; p.x = x; p.z = z; p.y = 400; p.vy = 0; G.locked = 'title'; G.cam.mode = 'free'; this.move(0); G.traffic.clear(); G.crowd2.clear(); G.traffic.fill(x, z); G.crowd2.fill(x, z);
  }
  move(k) { const c = G.cam, m = (a, b, i) => lerp(a[i], b[i], k), s = TOUR[this.k]; c.x = m(this.p0, this.p1, 0); c.y = m(this.p0, this.p1, 1); c.z = m(this.p0, this.p1, 2); c.tx = m(this.l0, this.l1, 0); c.ty = m(this.l0, this.l1, 1); c.tz = m(this.l0, this.l1, 2); c.fov = s.fov * (G.aspect < .8 ? 1.28 : 1); c.yaw = Math.atan2(c.tx - c.x, c.tz - c.z); c.y = Math.max(c.y, G.env.level + .4); }
  frame(dt) {
    const s = TOUR[this.k]; this.t += dt; if (this.t > s.d && !this.busy) this.next(); const q = TOUR[this.k], k = clamp(this.t / q.d, 0, 1); this.move(G.calm ? .5 : k); G.player.y = 400; G.player.vy = 0; G.fade = this.busy ? 0 : Math.max(1 - smooth(0, .9, this.t), smooth(q.d - .8, q.d, this.t));
    const I = this.g.input; if (I.pad && !this.g.ui.menus.open && !this.busy) this.pad();
  }
  pad() { let g = null; try { g = [...navigator.getGamepads()].find(q => q && q.connected && q.mapping === 'standard'); } catch { } if (!g) return; const b = i => g.buttons[i].value > .5, o = this.pb || {}, n = { d: b(13) || b(15) || g.axes[1] > .6, u: b(12) || b(14) || g.axes[1] < -.6, a: b(0) || b(9) }; if (n.d && !o.d) this.step(1); if (n.u && !o.u) this.step(-1); if (n.a && !o.a) { const f = document.activeElement; if (this.nav.contains(f)) f.click(); else this.nav.querySelector('button')?.focus(); } this.pb = n; }
}

/** The opening shot of a new game: down from the river to Pim on the jetty. */
export class Intro {
  constructor(game) {
    this.g = game; this.t = 0; const p = G.player, a = P.toWorld(34, 96), b = P.toWorld(-6, 34), y = p.yaw, S = Math.sin(y), C = Math.cos(y); this.path = [[a[0], 26, a[1]], [b[0], 10, b[1]], [p.x - S * 6.5 + C * 2, p.y + 3.4, p.z - C * 6.5 - S * 2], [p.x - S * 3.6, p.y + 1.95, p.z - C * 3.6]]; const l = P.toWorld(-150, -20); this.look = [[l[0], 6, l[1]], [l[0] + 30, 3, l[1]], [p.x, p.y + 1.2, p.z], [p.x + S * 8, p.y + 1.1, p.z + C * 8]]; G.locked = 'intro'; G.cam.mode = 'free'; G.ui.bars(true); this.D = 10.5; this.step(0); this.said = false;
  }
  spline(P4, k) { const n = P4.length - 1, f = clamp(k, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, q = j => P4[clamp(j, 0, n)], o = []; for (let c = 0; c < 3; c++) { const a = q(i - 1)[c], b = q(i)[c], d = q(i + 1)[c], e = q(i + 2)[c]; o.push(.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t)); } return o; }
  /** Returns true when it is over. */
  step(dt) {
    this.t += dt; const c = G.cam, k = smooth(0, 1, clamp(this.t / this.D, 0, 1)), p = this.spline(this.path, k), l = this.spline(this.look, k); c.x = p[0]; c.y = Math.max(p[1], G.env.level + .5); c.z = p[2]; c.tx = l[0]; c.ty = l[1]; c.tz = l[2]; c.fov = lerp(48, 58, k) + (G.aspect < .8 ? 9 : 0); c.yaw = Math.atan2(l[0] - p[0], l[2] - p[2]);
    if (!this.said && this.t > 1.6) { this.said = true; G.ui.slip('Tamarind, early evening', 'King Tide', [], 4.2, 'title'); } if (!this.told && this.t > 6.3) { this.told = true; G.story.start('soup'); } if (this.t < this.D && !this.cut) return false; if (!this.told) G.story.start('soup'); G.ui.bars(false); G.locked = null; c.mode = 'play'; c.snap(G.player.yaw); c.pitch = .12; return true;
  }
}
