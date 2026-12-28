// Saved progress that follows the player. Where the page's host offers each signed-in player a private store, every save goes there as well as into this browser.
// A save found there that this device has never seen means another device has been playing. If nothing was done here since the two last agreed, it is simply taken over; otherwise the player chooses.
import { G } from './state.js';
import { KEY, clean, load, keep, onStore } from './save.js';

const NOTE = KEY + '-link', wait = ms => new Promise(r => setTimeout(r, ms));
/** What is worth sending soon. Walking about and the clock can wait. */
const gist = s => s ? JSON.stringify([s.money, s.done, s.boats, s.jumps, s.crates, s.outfits, s.outfit, s.has, s.armor, s.races, s.taxi, s.courier, s.sold, s.mods, s.tideKey, s.seen]) : '';

class Cloud {
  /** state: off, wait (no answer yet), on, split (both devices have new progress). other: the game from the other device while split. */
  constructor() { this.state = 'off'; this.other = null; this.base = 0; this.ours = []; this.doc = null; this.busy = this.dirty = false; this.timer = 0; this.due = 0; this.last = 0; this.fails = 0; this.sent = ''; this.answered = new Promise(r => (this.answer = r)); }
  /** Call once at the start. h.changed: something to show; h.prefs: settings to send along; h.usePrefs: settings from another device, for a browser that has none. */
  async link(h, memo) {
    this.h = h; let m = memo; try { m = JSON.parse(localStorage.getItem(NOTE)) || m; } catch { } if (m) { this.base = +m.base || 0; this.ours = Array.isArray(m.ours) ? m.ours : []; }
    onStore(() => this.push()); const c = globalThis.claude; if (typeof c?.use !== 'function') return this.answer(); this.state = 'wait';
    try { const [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = db && user ? await user.id() : null; if (!id) return this.off(); this.doc = db.doc(`data/users/${id}/king-tide`); this.listen(0); } catch { this.off(); }
  }
  listen(n) { this.doc.onSnapshot(s => { try { this.meet(s.exists ? s.data() : null, !s.metadata?.fromCache && !s.metadata?.hasPendingWrites); } catch (e) { console.error(e); this.off(); } }, e => { if (e?.code === 'unavailable' && n < 4) { if (this.state === 'on') this.state = 'wait'; this.answer(); setTimeout(() => this.listen(n + 1), 12000 * (n + 1)); } else this.off(); }); }
  off() { this.state = 'off'; this.other = null; clearTimeout(this.timer); this.timer = 0; this.answer(); this.h.changed?.(); }
  on() { const was = this.state; this.state = 'on'; this.other = null; this.answer(); if (was === 'on') return; const s = load(); if (s && s.at !== this.base) this.dirty = true; if (this.dirty) this.plan(2500); this.h.changed?.(); }
  memo() { return { base: this.base, ours: this.ours }; }
  note(at) { if (at) this.ours.push(at); this.ours = [...new Set(this.ours)].slice(-24); try { localStorage.setItem(NOTE, JSON.stringify(this.memo())); } catch { } }

  /** d: what the store holds now. sure: false for a copy from an earlier visit or our own write on its way. */
  meet(d, sure) {
    if (d?.prefs && this.h.usePrefs) { const f = this.h.usePrefs; this.h.usePrefs = null; f(d.prefs); } if (!d?.save) { if (sure) this.on(); return; } const at = +d.at || 0, mine = load(), k = this.ours.indexOf(at);
    if (k >= 0 || at === mine?.at) { if (sure) { if (k < 0 || k >= this.ours.indexOf(this.base)) this.base = at; this.on(); } return; } const s = clean(d.save); if (!s) { if (sure) this.off(); return; } s.at = at; if (!mine || !G.playing && mine.at === this.base) { this.adopt(s); if (sure) this.on(); this.h.changed?.(); return; } if (!sure) return; this.other = s; this.state = 'split'; clearTimeout(this.timer); this.timer = 0; this.answer(); this.h.changed?.();
  }
  adopt(s) { keep(s); this.base = s.at; this.sent = gist(s); this.dirty = false; this.note(s.at); }
  /** The player's choice while split: the game from the other device … */
  take() { const s = this.other; this.other = null; this.state = 'on'; this.adopt(s); return s; }
  /** … or the one here, which then replaces it. */
  mine() { if (!this.other) return; this.note(this.other.at); this.other = null; this.state = 'on'; this.dirty = true; this.plan(1500); }

  /* ---- sending: one write at a time, soon after something happened, now and then otherwise ---- */
  push() { this.dirty = true; if (this.state === 'on') this.plan(Math.max(gist(load()) !== this.sent ? 2500 : 90000, this.last + 12000 - Date.now())); }
  plan(ms) { const t = Date.now() + ms; if (this.timer && t >= this.due) return; clearTimeout(this.timer); this.due = t; this.timer = setTimeout(() => this.send(), ms); }
  flush() { if (this.dirty) this.send(); }
  async send() {
    clearTimeout(this.timer); this.timer = 0; if (this.state !== 'on' || !this.dirty || this.busy) return; const s = load(), at = s?.at || 0; this.busy = true; this.dirty = false; if (at) this.note(at); let ms = 12000;
    try { await this.doc.set(JSON.parse(JSON.stringify({ at, save: s, prefs: this.h.prefs?.() || null }))); this.base = at; this.sent = gist(s); this.fails = 0; this.note(); }
    catch (e) { this.dirty = true; const c = e?.code; if (c === 'unavailable' || c === 'resource_exhausted') { this.fails++; ms = c === 'unavailable' && this.fails < 2 ? 2000 + Math.random() * 3000 : 60000 * Math.min(5, this.fails); } else { this.busy = false; this.off(); return; } }
    this.last = Date.now(); this.busy = false; if (this.dirty && this.state === 'on') this.plan(ms);
  }
  /** Give the store a moment to answer before the title comes up. */
  settled(ms) { return Promise.race([this.answered, wait(ms)]); }
}
export const cloud = new Cloud();
