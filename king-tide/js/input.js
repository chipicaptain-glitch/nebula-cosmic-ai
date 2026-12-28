// Keyboard, mouse, gamepad and touch, all folded into one set of actions.
import { G } from './state.js';
import { stage } from './stage.js';
import { clamp } from './util.js';

const HITS = ['jump', 'use', 'fire', 'reload', 'cam', 'radio', 'map', 'pause', 'horn', 'ok', 'skip'];
export class Input {
  constructor(el) {
    this.el = el; this.key = new Set(); this.edge = new Set(); this.mx = this.my = this.lx = this.ly = this.gas = this.brake = this.steer = 0; this.fire = this.aim = this.sprint = this.hand = this.horn = this.back = false; this.gunStep = 0; this.gunPick = null; this.touch = false; this.pad = false; this.sens = 1; this.inv = false; this.mdx = this.mdy = 0; this.mb = new Set(); this.wheel = 0; this.t = { mx: 0, my: 0, steer: 0, gas: 0, brake: 0, lx: 0, ly: 0, hold: new Set(), sprint: false }; this.pp = []; this.st = 0; this.locked = false; for (const h of HITS) this[h + 'Hit'] = false;
    addEventListener('keydown', e => { if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const k = e.code; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(k) && G.playing) e.preventDefault(); if (e.repeat) return; this.key.add(k); this.edge.add(k); this.setTouch(false); });
    addEventListener('keyup', e => this.key.delete(e.code)); addEventListener('blur', () => { this.key.clear(); this.mb.clear(); this.t.hold.clear(); });
    el.addEventListener('mousedown', e => { if (this.sawTouch && performance.now() - this.sawTouch < 900) return; this.mb.add(e.button); this.edge.add('M' + e.button); if (G.playing && !this.locked && !this.touch) this.lock(); }); addEventListener('mouseup', e => this.mb.delete(e.button)); el.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { this.cx = stage.at(e)[0] / stage.w; if (this.locked || (G.playing && (this.noLock && !this.touch || this.mb.size))) { this.mdx += clamp(e.movementX || 0, -160, 160); this.mdy += clamp(e.movementY || 0, -160, 160); } }); el.addEventListener('wheel', e => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (this.locked) this.everLocked = true; if (was && !this.locked && G.playing && !G.paused) this.pauseHit = this._pl = true; }); document.addEventListener('pointerlockerror', () => this.refused());
  }
  /** Some pages never allow the mouse to be captured. After a few refusals, steer the camera with the free mouse instead. */
  refused() { const t = performance.now(); if (t - (this.lockT || 0) < 400) return; this.lockT = t; this.miss = (this.miss || 0) + 1; if (this.miss > 2 && !this.everLocked) this.noLock = true; }
  lock() { if (this.noLock || this.touch) return; try { if (!this.el.requestPointerLock) { this.noLock = true; return; } this.el.requestPointerLock()?.catch?.(() => this.refused()); } catch { this.refused(); } }
  unlock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch { } }
  setTouch(v) { if (this.touch !== v) { this.touch = v; G.ui?.touchMode(v); } }
  rumble(a) { try { const g = navigator.getGamepads?.()[this.padI]; g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 120, strongMagnitude: a, weakMagnitude: a * .6 })?.catch?.(() => { }); if (this.touch && a > .4) navigator.vibrate?.(30); } catch { } }
  press(k) { this.edge.add('T:' + k); this.t.hold.add(k); } release(k) { this.t.hold.delete(k); }
  /** Collect everything once per frame. */
  poll(dt) {
    const K = this.key, E = this.edge, T = this.t, H = T.hold, on = (...k) => k.some(q => K.has(q)), hit = (...k) => k.some(q => E.has(q)), drive = G.player?.state === 'drive'; let mx = (on('KeyD', 'ArrowRight') ? 1 : 0) - (on('KeyA', 'ArrowLeft') ? 1 : 0), my = (on('KeyW', 'ArrowUp') ? 1 : 0) - (on('KeyS', 'ArrowDown') ? 1 : 0); const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    const k = .0023 * this.sens; this.lx = this.mdx * k + T.lx; this.ly = (this.mdy * k + T.ly) * (this.inv ? -1 : 1); if (this.noLock && !this.touch && this.cx !== undefined) { const c = this.cx; this.lx += (c > .94 ? (c - .94) * 30 : c < .06 ? (c - .06) * 30 : 0) * dt * 1.3; } this.mdx = this.mdy = 0; T.lx = T.ly = 0; let gas = on('KeyW', 'ArrowUp') ? 1 : 0, brake = on('KeyS', 'ArrowDown') ? 1 : 0; const kst = (on('KeyD', 'ArrowRight') ? 1 : 0) - (on('KeyA', 'ArrowLeft') ? 1 : 0); this.st += clamp(kst - this.st, -dt * (kst ? 5.5 : 8), dt * (kst ? 5.5 : 8)); let steer = this.st;
    this.fire = this.mb.has(0) && !this.touch || H.has('fire') || on('ControlLeft'); this.aim = this.mb.has(2) || H.has('aim') || T.aim; this.sprint = on('ShiftLeft', 'ShiftRight') || T.sprint; this.hand = on('Space') || H.has('hand'); this.horn = on('KeyH') || H.has('horn'); this.back = on('KeyB') || H.has('back'); this.gunStep = this.wheel ? Math.sign(this.wheel) : hit('KeyQ', 'Tab', 'T:gun') ? 1 : 0; this.wheel = 0; this.gunPick = hit('Digit1') ? 'fist' : hit('Digit2') ? 'pistol' : hit('Digit3') ? 'smg' : hit('Digit4', 'KeyG') ? 'cracker' : null;
    const h = { jump: hit('Space', 'T:jump'), use: hit('KeyE', 'KeyF', 'Enter', 'T:use'), fire: hit('M0', 'T:fire', 'ControlLeft') && !(this.touch && hit('M0') && !hit('T:fire')), reload: hit('KeyR', 'T:reload'), cam: hit('KeyV', 'KeyC', 'T:cam'), radio: hit('KeyR', 'T:radio'), map: hit('KeyM', 'T:map'), pause: hit('Escape', 'KeyP', 'T:pause') || this._pl, horn: hit('KeyH', 'T:horn'), ok: hit('Enter', 'KeyE', 'Space', 'T:ok'), skip: hit('Enter', 'KeyE', 'Space', 'T:skip', 'M0') }; this._pl = false;
    if (this.touch) { if (T.mx || T.my) { mx = T.mx; my = T.my; } if (T.steer) steer = T.steer; gas = Math.max(gas, H.has('gas') ? 1 : 0, T.gas); brake = Math.max(brake, H.has('brake') ? 1 : 0, T.brake); }
    // gamepad
    let gp = null; try { for (const g of navigator.getGamepads?.() || []) if (g && g.connected && g.mapping === 'standard') { gp = g; break; } } catch { } if (gp) {
      this.padI = gp.index; const dz = v => (Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84), b = i => gp.buttons[i]?.value || 0, pr = i => b(i) > .5 && !(this.pp[i] > .5), X = dz(gp.axes[0]), Y = dz(gp.axes[1]), RX = dz(gp.axes[2]), RY = dz(gp.axes[3]); if (X || Y || RX || RY || gp.buttons.some(q => q.pressed)) { this.pad = true; this.setTouch(false); } if (this.key.size || this.mb.size) this.pad = false;
      if (X || Y) { mx = X; my = -Y; steer = Math.sign(X) * Math.abs(X) ** 1.4; } this.lx += RX * Math.abs(RX) * dt * 3.1 * this.sens; this.ly += RY * Math.abs(RY) * dt * 2.1 * this.sens * (this.inv ? -1 : 1); if (drive) { gas = Math.max(gas, b(7)); brake = Math.max(brake, b(6)); this.hand ||= b(0) > .5; this.horn ||= b(10) > .5; h.horn ||= pr(10); this.back ||= b(11) > .5; h.radio ||= pr(15) || pr(14); this.fire ||= b(5) > .5; h.fire ||= pr(5); } else { this.fire ||= b(7) > .4; h.fire ||= b(7) > .4 && !(this.pp[7] > .4); this.aim ||= b(6) > .4; this.sprint ||= b(0) > .5; h.jump ||= pr(2); h.reload ||= pr(1); if (pr(5)) this.gunStep = 1; if (pr(4)) this.gunStep = -1; }
      h.use ||= pr(3); h.cam ||= pr(12); h.map ||= pr(8); h.pause ||= pr(9); h.ok ||= pr(0); h.skip ||= pr(0); this.pp = gp.buttons.map(q => q.value);
    }
    this.mx = mx; this.my = my; this.gas = gas; this.brake = brake; this.steer = clamp(steer, -1, 1); for (const n of HITS) this[n + 'Hit'] = !!h[n]; this.edge.clear();
  }
  /** Forget one-off presses and mouse travel once the first step of a frame has used them. */
  used() { this.lx = this.ly = 0; this.gunStep = 0; this.gunPick = null; for (const n of HITS) this[n + 'Hit'] = false; }
  clear() { this.key.clear(); this.mb.clear(); this.t.hold.clear(); this.used(); this.edge.clear(); this.mdx = this.mdy = this.wheel = 0; for (const n of HITS) this[n + 'Hit'] = false; }
}
/** Stand-in used by tests and cut-scenes. */
export const blank = () => ({ mx: 0, my: 0, lx: 0, ly: 0, gas: 0, brake: 0, steer: 0, fire: false, aim: false, sprint: false, hand: false, horn: false, back: false, gunStep: 0, gunPick: null, jumpHit: false, useHit: false, fireHit: false, reloadHit: false, camHit: false, radioHit: false, mapHit: false, pauseHit: false, hornHit: false, okHit: false, skipHit: false, touch: false, pad: false });
