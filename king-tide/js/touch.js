// On-screen controls: a floating stick for the left thumb, drag anywhere on the right to look, and buttons that change with what you are doing.
import { G } from './state.js';
import { icon } from './icons.js';
import { tr } from './lang.js';
import { stage } from './stage.js';
import { clamp, approach } from './util.js';

const FOOT = [['fire', 'fist', 'Hit', 'a'], ['jump', 'jump', 'Jump', 'b'], ['sprint', 'run', 'Run', 'c'], ['aim', 'aim', 'Aim', 'd'], ['gun', 'swap', 'Weapon', 'e'], ['reload', 'reload', 'Reload', 'f']];
const CAR = [['gas', '', 'Gas', 'a'], ['brake', '', 'Brake', 'b'], ['hand', 'hand', 'Slide', 'c'], ['use', 'exit', 'Get out', 'd'], ['fire', 'pistol', 'Fire', 'e'], ['horn', 'horn', 'Horn', 'f'], ['radio', 'radio', 'Radio', 'g'], ['cam', 'cam', 'View', 'h']];

export class Touch {
  constructor(root, input) {
    this.I = input; this.root = root; this.stick = null; this.look = new Map(); this.st = 0; this.mode = ''; root.innerHTML = `<div class="tl-zone"></div><div class="tr-zone"></div><div class="stick rest"><i></i></div><div class="steer" hidden><button data-s="-1" aria-label="Steer left">${icon('left')}</button><button data-s="1" aria-label="Steer right">${icon('right')}</button></div><div class="pads foot"></div><div class="pads car"></div>`;
    this.b = {}; const mk = (box, list, kind) => list.forEach(([k, i, label, pos]) => { const e = document.createElement('button'); e.className = `tb b-${k} p-${pos}`; e.setAttribute('aria-label', tr(label)); e.innerHTML = `${icon(i)}<span>${tr(label)}</span>`; box.append(e); this.b[kind + k] = { e, k, label }; this.hold(e, k); });
    this.foot = root.querySelector('.foot'); this.car = root.querySelector('.car'); mk(this.foot, FOOT, 'f-'); mk(this.car, CAR, 'c-'); this.el = root.querySelector('.stick'); this.knob = this.el.firstChild; this.steer = root.querySelector('.steer'); for (const b of this.steer.children) { const s = +b.dataset.s, on = v => e => { e.preventDefault(); if (v) { try { b.setPointerCapture(e.pointerId); } catch { } } this['s' + s] = v; b.classList.toggle('on', v); }; b.addEventListener('pointerdown', on(true)); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, on(false)); }
    // a finger that starts at the very edge plays the game instead of turning the browser's page back
    for (const e of [root, input.el]) e.addEventListener('touchstart', v => v.preventDefault(), { passive: false });
    this.zones(); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { input.sawTouch = performance.now(); input.setTouch(true); } else if (e.pointerType === 'mouse' && performance.now() - (input.sawTouch || -1e9) > 1500) input.setTouch(false); }, true);
  }
  relabel() { for (const k in this.b) { const q = this.b[k]; q.e.lastChild.textContent = tr(q.label); q.e.setAttribute('aria-label', tr(q.label)); } }
  /** A button that acts while held. Dragging from it still turns the camera. */
  hold(e, k) {
    const I = this.I; let id = null, x = 0, y = 0; e.addEventListener('pointerdown', v => { v.preventDefault(); v.stopPropagation(); if (id !== null) return; id = v.pointerId; [x, y] = stage.at(v); try { e.setPointerCapture(id); } catch { } if (v.pointerType === 'touch') { I.sawTouch = performance.now(); I.setTouch(true); } if (k === 'sprint' || k === 'aim') { I.t[k] = !I.t[k]; e.classList.toggle('on', I.t[k]); } else { I.press(k); e.classList.add('on'); } });
    e.addEventListener('pointermove', v => { if (v.pointerId !== id || !['fire', 'aim', 'gas'].includes(k)) return; const [a, b] = stage.at(v); this.turn(a - x, b - y); x = a; y = b; }); const up = v => { if (v.pointerId !== id) return; id = null; if (k !== 'sprint' && k !== 'aim') { I.release(k); e.classList.remove('on'); } }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, up);
  }
  turn(dx, dy) { const s = this.I.sens * .0056; this.I.t.lx += dx * s; this.I.t.ly += dy * s * .75; }
  zones() {
    const L = this.root.querySelector('.tl-zone'), R = this.root.querySelector('.tr-zone'), T = this.I.t; L.addEventListener('pointerdown', e => { e.preventDefault(); if (this.stick) return; try { L.setPointerCapture(e.pointerId); } catch { } const [x, y] = stage.at(e); this.stick = { id: e.pointerId, x, y }; this.el.classList.remove('rest'); this.el.style.transform = `translate(${x}px,${y}px)`; this.knob.style.transform = ''; });
    L.addEventListener('pointermove', e => { const s = this.stick; if (!s || s.id !== e.pointerId) return; const [px, py] = stage.at(e); let dx = px - s.x, dy = py - s.y; const r = 52, l = Math.hypot(dx, dy); if (l > r * 1.35) { s.x += dx * (1 - r * 1.35 / l); s.y += dy * (1 - r * 1.35 / l); this.el.style.transform = `translate(${s.x}px,${s.y}px)`; dx = px - s.x; dy = py - s.y; } const k = Math.min(1, r / Math.max(1, Math.hypot(dx, dy))), X = dx * k / r, Y = dy * k / r; this.knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; s.X = X; s.Y = Y; });
    const up = e => { if (this.stick?.id !== e.pointerId) return; this.rest(); T.mx = T.my = T.steer = 0; }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) L.addEventListener(t, up);
    R.addEventListener('pointerdown', e => { e.preventDefault(); try { R.setPointerCapture(e.pointerId); } catch { } this.look.set(e.pointerId, stage.at(e)); this.I.press('skip'); setTimeout(() => this.I.release('skip'), 60); }); R.addEventListener('pointermove', e => { const o = this.look.get(e.pointerId); if (!o) return; const n = stage.at(e); this.turn(n[0] - o[0], n[1] - o[1]); this.look.set(e.pointerId, n); }); const end = e => this.look.delete(e.pointerId); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) R.addEventListener(t, end);
  }
  /** Let go of the stick: it goes back to where the thumb finds it. */
  rest() { this.stick = null; this.el.classList.add('rest'); this.el.style.transform = this.knob.style.transform = ''; }
  drop() { this.rest(); this.look.clear(); const T = this.I.t; T.mx = T.my = T.steer = T.gas = T.brake = T.lx = T.ly = 0; T.hold.clear(); for (const k in this.b) if (!['sprint', 'aim'].includes(this.b[k].k)) this.b[k].e.classList.remove('on'); }
  frame(dt) {
    const p = G.player, on = this.I.touch && G.playing && !G.story.block && !G.locked; if (this.vis !== on) { this.vis = on; this.root.hidden = !on; if (!on) this.drop(); } if (!on) return; const T = this.I.t, drive = p.state === 'drive', mode = drive ? (p.car?.s.boat ? 'boat' : 'car') : p.state === 'swim' ? 'swim' : p.carry ? 'carry' : 'foot', wheel = drive && this.scheme === 'buttons';
    if (mode !== this.mode) { this.mode = mode; this.root.dataset.mode = mode; T.sprint = T.aim = false; this.b['f-sprint'].e.classList.remove('on'); this.b['f-aim'].e.classList.remove('on'); T.mx = T.my = T.steer = 0; this.foot.hidden = drive; this.car.hidden = !drive; } if (this.wheel !== wheel) { this.wheel = wheel; this.steer.hidden = !wheel; this.el.hidden = !!wheel; }
    const s = this.stick; if (s && s.X !== undefined) { const l = Math.hypot(s.X, s.Y), k = l < .12 ? 0 : (l - .12) / .88 / l; if (drive) { const x = s.X; T.steer = Math.sign(x) * clamp((Math.abs(x) - .06) / .8, 0, 1) ** 1.35; T.mx = T.my = 0; } else { T.mx = s.X * k; T.my = -s.Y * k; T.steer = 0; } }
    if (wheel) { const w = (this.s1 ? 1 : 0) - (this['s-1'] ? 1 : 0); this.st = approach(this.st, w, dt * (w ? 4.6 : 8)); T.steer = this.st; }
    const g = p.gun, key = g + (drive ? 1 : 0) + (p.magN?.[g] ?? ''); if (key !== this.key) { this.key = key; const f = this.b['f-fire'].e, armed = g !== 'fist'; f.firstChild.outerHTML = icon(g); f.lastChild.textContent = tr(g === 'fist' ? 'Hit' : g === 'cracker' ? 'Throw' : 'Fire'); this.b['f-aim'].e.hidden = !armed; this.b['f-reload'].e.hidden = !(g === 'pistol' || g === 'smg'); this.b['c-fire'].e.hidden = !(g === 'pistol' || g === 'smg'); if (!armed && T.aim) { T.aim = false; this.b['f-aim'].e.classList.remove('on'); } } const many = p.list().length > 1; if (many !== this.many) { this.many = many; this.b['f-gun'].e.hidden = !many; }
  }
}
