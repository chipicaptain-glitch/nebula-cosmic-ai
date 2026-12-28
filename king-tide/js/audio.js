// The sound desk: builds the samples a little at a time, plays effects where they happen, keeps engines, sirens and weather running, and conducts the music.
import * as P from './plan.js';
import { G } from './state.js';
import { BOOK, INST, SR, hz, render } from './synth.js';
import { STATIONS, THEME, CHASE, JINGLE } from './songs.js';
import { clamp, sat, damp, lerp, PI, TAU } from './util.js';

const { abs, min, max, floor, hypot, random: rnd } = Math, R = (a, b) => a + rnd() * (b - a);
/** Loudness of the named one-shots. */
const VOL = { click: .3, no: .4, cash: .42, boat: .4, heal: .36, gate2: .32, clear: .34, phone: .34, beep: .34, go: .4, spotted: .28, heat: .4, tune: .22, tide: .6, jump: .16, land: .34, swing: .24, throw: .26, punch: .6, thump: .5, hurt: .55, swap: .26, reload: .34, huh: .2, splash: .5, door: .5, start: .34, spray: .3, gate: .6 };
const DESK = new Set(['click', 'no', 'cash', 'boat', 'heal', 'gate2', 'clear', 'phone', 'beep', 'go', 'spotted', 'heat', 'tune', 'tide']);
/** Voices: pitch, speed. */
const WHO = { Pim: [1.18, 1.08], Kwan: [.98, .86], Dez: [.68, 1], Ines: [1.08, 1.04], Harrow: [.58, .84], King: [.5, .78], Noi: [1.34, 1.1] }, FORMS = { a: 'a', e: 'e', i: 'i', o: 'o', u: 'u', y: 'i' };
/** Engine by vehicle: sample, firing rate at rest and flat out, gears, level. */
const ENG = { gnat: ['e-two', 58, 196, 1, .3], putter: ['e-two', 46, 150, 1, .32], heron: ['e-long', 30, 128, 1, .4], marlin: ['e-boat', 30, 118, 1, .4], harbor: ['e-boat', 30, 118, 1, .4], parcel: ['e-big', 24, 84, 4, .42], bastion: ['e-big', 24, 80, 4, .46], bus: ['e-big', 20, 70, 5, .48] }, CARENG = ['e-four', 27, 172, 5, .38];
const HARD = { lamp: 'clank', signal: 'clank', sign: 'clank', hydrant: 'clank', bin: 'bash', bench: 'crack', crate: 'crack', stall: 'crack', table: 'crack', tree: 'crack', fence: 'crack' };

export class Sound {
  constructor(ctx) {
    this.raw = {}; this.buf = {}; this.L = {}; this.last = {}; this.mv = .7; this.sv = .8; this.st = 0; this.live = false; this.near = []; this.nt = 0; this.i = 0; this.song = null; this.rv = .2; this.talkT = 0; this.gust = 6; this.vs = []; const all = Object.keys(BOOK), first = ['click', 'tide', 'no', ...this.needs(THEME)]; this.todo = [...new Set([...first, ...all])]; if (ctx) this.wire(ctx);
  }
  needs(s) { return s.need.flatMap(n => (INST[n] ? INST[n].map(m => `${n}:${m}`) : [n])); }

  /* ---------- wiring ---------- */
  wire(c) {
    this.c = c; const g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }; const out = this.out = c.createDynamicsCompressor(); out.threshold.value = -13; out.knee.value = 10; out.ratio.value = 5; out.attack.value = .004; out.release.value = .18; out.connect(c.destination);
    this.mus = g(0, out); this.mlp = c.createBiquadFilter(); this.mlp.type = 'lowpass'; this.mlp.frequency.value = 16000; this.mlp.connect(this.mus); this.fx = g(0, out); this.wld = g(1, this.fx); this.desk = g(1, this.fx);
    const sr = c.sampleRate, n = sr * 1.2 | 0, ir = c.createBuffer(2, n, sr); for (let k = 0; k < 2; k++) { const a = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / sr; y += (rnd() * 2 - 1 - y) * (.55 - .4 * i / n); a[i] = y * Math.exp(-t * 5) * min(1, t * 90); } } const rev = c.createConvolver(); rev.buffer = ir; this.rev = g(1, rev); rev.connect(g(.9, this.mlp)); const rv2 = c.createConvolver(); rv2.buffer = ir; this.revW = g(1, rv2); rv2.connect(g(.8, this.wld)); this.levels(true);
  }
  levels(now) { if (!this.c) return; const t = this.c.currentTime, m = this.mv ** 2 * (this.paused ? .35 : this.talkT > 0 ? .5 : 1), s = this.sv ** 2 * 1.2, set = (p, v, k) => (now ? p.setValueAtTime(v, t) : p.setTargetAtTime(v, t, k)); set(this.mus.gain, m, .12); set(this.fx.gain, s, .03); set(this.wld.gain, this.paused ? 0 : 1, .06); set(this.mlp.frequency, this.paused ? 700 : 16000, .12); }
  volume(m, s) { this.mv = m; this.sv = s; this.levels(); }
  /** Browsers only allow sound after a tap or key press. */
  unlock() { if (!this.c) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { this.wire(new A({ latencyHint: 'interactive' })); } catch { return; } } if (this.c.state !== 'running' && !(globalThis.document && document.hidden)) try { this.c.resume()?.catch?.(() => { }); } catch { } }
  start() { this.st = clamp(G.save?.station | 0, 0, STATIONS.length); this.paused = false; this.levels(); }
  pause(on) { this.paused = on; if (globalThis.document && document.hidden) { try { this.c?.suspend()?.catch?.(() => { }); } catch { } } else { if (this.c && this.c.state !== 'running') this.unlock(); this.levels(); } }

  /* ---------- samples ---------- */
  make(name) { this.raw[name] = render(name); }
  /** Work through the list for a few milliseconds. */
  build(ms) { const t = performance.now(); while (this.todo.length && performance.now() - t < ms) { const n = this.todo.shift(); if (!this.raw[n] && !this.buf[n]) this.make(n); } }
  b(name) { let b = this.buf[name]; if (b) return b; if (!BOOK[name]) return null; if (!this.raw[name]) this.make(name); const a = this.raw[name]; b = this.c.createBuffer(1, a.length, SR); b.copyToChannel(a, 0); this.buf[name] = b; delete this.raw[name]; return b; }
  has(name) { return !!(this.buf[name] || this.raw[name]); }

  /* ---------- playing one sample ---------- */
  fire(b, { v = .5, rate = 1, pan = 0, at = 0, dur = 0, a = 0, r = .06, lp = 0, bus = this.wld, rev = 0, loop = 0, off = 0, vib = 0 } = {}) {
    const c = this.c, t = max(at || c.currentTime, c.currentTime), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; if (loop) s.loop = true; if (a) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + min(a, dur || a)); } else g.gain.setValueAtTime(v, t);
    if (vib && dur > .4) { const o = c.createOscillator(), d = c.createGain(); o.frequency.value = 5.6; d.gain.setValueAtTime(0, t + .25); d.gain.linearRampToValueAtTime(rate * .011, t + .6); o.connect(d).connect(s.playbackRate); o.start(t); o.stop(t + dur + r); } if (dur) { g.gain.setTargetAtTime(0, t + dur, r / 2.5); } let n = s; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = .4; n.connect(f); n = f; } n.connect(g); n = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); n.connect(p); n = p; } n.connect(bus);
    if (rev) { const q = c.createGain(); q.gain.value = rev; n.connect(q).connect(bus === this.wld ? this.revW : this.rev); } s.start(t, off); if (dur) s.stop(t + dur + r * 2.4); return { s, g };
  }
  /** How loud and how far to one side something at x, y, z is. */
  spot(x, y, z, ref = 9, far = 90) { const c = G.cam, dx = x - c.x, dy = y - c.y, dz = z - c.z, d = hypot(dx, dy, dz); if (d > far) return null; const e = 1 - (d / far) ** 2; return { v: ref / (ref + d) * e * e * 1.25, pan: clamp((-dx * Math.cos(c.yaw) + dz * Math.sin(c.yaw)) / max(d, 5), -1, 1) * .75 }; }
  world3(name, x, y, z, v, rate = 1, ref = 9, far = 90, o = {}) { if (!this.live) return; const p = this.spot(x, y, z, ref, far); if (!p || p.v * v < .008) return; const b = this.b(name); if (b) this.fire(b, { v: v * p.v, pan: p.pan, rate, ...o }); }
  gap(k, ms) { const n = performance.now(); if (n - (this.last[k] || 0) < ms) return true; this.last[k] = n; return false; }

  /* ---------- what the game asks for ---------- */
  play(name) {
    if (!this.live || this.gap(name, 45)) return; const J = JINGLE[name]; if (J) { const t = this.c.currentTime + .02; for (const [o, i, m, v, d] of J) { const L = INST[i], q = L.reduce((a, b) => (abs(b - m) < abs(a - m) ? b : a)), b = this.b(`${i}:${q}`); this.fire(b, { at: t + o, v: v * 1.1, rate: 2 ** ((m - q) / 12), dur: d, r: .3, bus: this.desk }); } this.hold = this.c.currentTime + 2.4; return; }
    const b = this.b(name); if (b) this.fire(b, { v: VOL[name] ?? .4, rate: DESK.has(name) ? 1 : R(.94, 1.07), bus: DESK.has(name) ? this.desk : this.wld });
  }
  step(speed, wet) { if (!this.live) return; this.sn = ((this.sn || 0) + 1 + (rnd() * 1.6 | 0)) % 3; this.fire(this.b((wet ? 'wet' : 'step') + this.sn), { v: (wet ? .16 : .13) * (.6 + speed * .09), rate: R(.92, 1.1) }); }
  at(name, x, y, z) { this.world3(name, x, y, z, .7, R(.88, 1.15), 14, 180, { rev: .3 }); }
  shot(kind, x, y, z, me) { this.world3(kind === 'smg' ? 'shot-smg' : 'shot-pistol', x, y, z, me ? .5 : .6, R(.95, 1.06), 12, 190, { rev: .22 }); }
  boom(x, y, z, k) { this.world3('boom', x, y, z, .95 * k, R(.85, 1.02) / (.6 + .4 * k), 30, 420, { rev: .35 }); if (k > .8) this.world3('smash', x, y, z, .3, .9, 16, 120); }
  thud(c, imp) { if (this.gap('thud', 90)) return; this.world3('thud', c.x, c.y, c.z, clamp(imp * .07, .1, .8), R(.85, 1.1) / (c.s.mass > 2 ? 1.25 : 1), 10, 80); }
  clank(c, type) { if (this.gap('clank', 60)) return; this.world3(HARD[type] || 'bash', c.x, c.y, c.z, .55, R(.85, 1.2), 11, 95, { rev: .12 }); }
  crash(c, dv) { if (dv < 1.2 || this.gap('crash', dv > 7 ? 60 : 130)) return; const v = clamp(dv * .075, .1, .95), q = 1 / (c.s.mass > 2 ? 1.2 : c.s.bike ? .8 : 1); if (dv > 6.5) this.world3('crash', c.x, c.y, c.z, v, R(.88, 1.1) * q, 13, 130, { rev: .16 }); else this.world3('bash', c.x, c.y, c.z, v, R(.85, 1.15) * q, 10, 80); if (dv > 10) this.world3('smash', c.x, c.y, c.z, .4, R(.9, 1.1), 11, 80); }
  horn(c, v = 1) { if (c.hornT && this.c && this.c.currentTime - c.hornT < .28) return; if (this.c) c.hornT = this.c.currentTime; const s = c.s; this.world3(s.boat ? 'horn-boat' : s.bike || s.three ? 'horn-small' : s.mass > 2 ? 'horn-big' : 'horn-car', c.x, c.y, c.z, .36 * v, 1 + ((c.id || 0) * 37 % 17 - 8) * .009, 14, 130, { rev: .15 }); }
  scream(p) { if (this.gap('scream', 420)) return; this.world3('scream', p.x, p.y + 1.5, p.z, .34, p.vp ||= R(.78, 1.3), 9, 60); } grunt(p) { if (this.gap('grunt', 160)) return; this.world3('grunt', p.x, p.y + 1.5, p.z, .4, p.vp ||= R(.78, 1.3), 8, 45); }
  board(c) { this.sayRadio = .9; } unboard() { this.sayRadio = 0; }
  thunder() { if (!this.live) return; this.fire(this.b('thunder'), { at: this.c.currentTime + R(.3, 1.8), v: R(.4, .7), rate: R(.8, 1.1), lp: this.inside ? 700 : 0 }); }
  /** Soft wordless speech that follows the letters of the line. */
  voice(who, secs, text) {
    this.talkT = min(secs, 6); for (const q of this.vs) try { q.g.gain.setTargetAtTime(0, this.c.currentTime, .03); } catch { } this.vs = []; if (!this.live) return; const [p, sp] = WHO[who] || [.8 + (who.length * 13 % 7) * .08, 1], c = this.c; let t = c.currentTime + .06, n = 0; const end = t + min(secs - .25, 5), W = text.toLowerCase().split(/(\s+|[,.!?;:]+)/), ask = /\?\s*$/.test(text), total = text.length; let at = 0;
    for (const w of W) { at += w.length; if (/^[,.!?;:]+$/.test(w)) { t += .19 / sp; continue; } const L = w.match(/[aeiouy]+/g); if (!L) { t += .02; continue; } for (const v of L) { if (t > end) break; const k = at / total, m = (ask && k > .7 ? (k - .7) * 14 : -k * 2.2) + Math.sin(n * 2.4) * 1.1 + R(-.5, .5), b = this.b('v-' + FORMS[v[0]]), len = .115 / sp * (v.length > 1 ? 1.3 : 1); this.vs.push(this.fire(b, { at: t, v: .15 * (n % 3 ? .8 : 1), rate: p * 2 ** (m / 12), dur: len, r: .05, bus: this.desk })); t += len + .035; n++; } }
  }

  /* ---------- radio ---------- */
  next() { const n = STATIONS.length + 1; this.st = (this.st + 1) % n; if (G.save) G.save.station = this.st; this.play('tune'); this.hold = (this.c?.currentTime || 0) + .3; this.show(); }
  show() { const s = STATIONS[this.st]; if (s) G.ui?.radio(s.name, s.tag); else G.ui?.radio('Radio off', ''); }
  /** Which piece should be playing now. */
  want() { const p = G.player, c = p?.car; if (G.title) return THEME; if (!G.playing) return null; if (c && !c.dead && !(c.depth > 1.2 && !c.s.boat) && G.locked !== 'out') return STATIONS[this.st] || (G.police.level > 1 ? CHASE : null); return G.police.level > 1 && !G.locked ? CHASE : null; }
  music() {
    const c = this.c, now = c.currentTime, w = this.hold > now ? this.song : this.want(), s = this.song; if (w !== s) { if (this.bus) { const b = this.bus; b.gain.setTargetAtTime(0, now, s && !s.name ? .5 : .07); setTimeout(() => { try { b.disconnect(); } catch { } }, 3200); } for (const k in this.L) if (k.startsWith('bed')) this.loop(k, null, 0); this.song = w; this.bus = null; if (w) { this.pend = 1; } }
    if (!w) return; if (this.pend) { const L = this.needs(w).filter(n => !this.has(n)); if (L.length) { this.todo = [...L, ...this.todo.filter(n => !L.includes(n))]; return; } this.open(w, now); }
    if (this.nt < now - .05) { const k = Math.ceil((now + .05 - this.nt) / this.d16); this.i = (this.i + k) % (w.bars * 16); this.nt += k * this.d16; } this.heat = G.police?.level || 0; this.upto(w, now + .34);
  }
  /** Put a song on the desk: its own bus, echo and pumping channel. Stations are always on the air, so they start mid-programme. */
  open(w, now, from) {
    this.pend = 0; const c = this.c, b = this.bus = c.createGain(), v = w.gain ?? 1, beat = 60 / w.bpm, d = this.dly = c.createDelay(1.2), fb = c.createGain(), f = c.createBiquadFilter(), n = w.bars * 16; b.gain.setValueAtTime(0, now); b.gain.linearRampToValueAtTime(v, now + (w.name ? .25 : .9)); b.connect(this.mlp); this.side = c.createGain(); this.side.connect(b); this.strips = new Map(); d.delayTime.value = min(1.1, beat * .75); fb.gain.value = .42; f.type = 'lowpass'; f.frequency.value = 2300; d.connect(f); f.connect(fb); fb.connect(d); f.connect(b);
    this.d16 = beat / 4; this.i = from ?? (w.name ? floor(((this.epoch ||= rnd() * 200) + now) / this.d16 / 16) * 16 % n : 0); this.nt = now + .08;
  }
  /** Write the notes that fall before time t. */
  upto(w, t) { while (this.nt < t) { w.step(this, this.i, this.nt + (this.i & 1 ? w.swing * this.d16 : 0), this.d16); this.i = (this.i + 1) % (w.bars * 16); this.nt += this.d16; } }
  /* the hands of a song */
  /** A shared channel of filter, pan and sends. Notes plug into one of a few of these, so each note is only a source and a fader. */
  strip(o) {
    const q = o.lp ? Math.round(Math.log2(o.lp) * 5) / 5 : 0, k = `${q}|${o.pan || 0}|${o.rev || 0}|${o.echo || 0}|${o.side ? 1 : 0}`, S = this.strips; let n = S.get(k); if (n) return n; const c = this.c, end = o.side ? this.side : this.bus; n = c.createGain(); let m = n; if (q) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2 ** q; f.Q.value = .4; m.connect(f); m = f; } if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = o.pan; m.connect(p); m = p; } m.connect(end); for (const [v, to] of [[o.rev, this.rev], [o.echo, this.dly]]) if (v) { const g = c.createGain(); g.gain.value = v; m.connect(g).connect(to); } S.set(k, n); return n;
  }
  n(inst, m, t, v, dur, o = {}) { const L = INST[inst], q = L.length > 1 ? L.reduce((a, b) => (abs(b - m) < abs(a - m) ? b : a)) : L[0], b = this.b(`${inst}:${q}`), lp = !!BOOK[`${inst}:${q}`].loop; this.fire(b, { a: o.a, r: o.r, vib: o.vib, at: t + rnd() * .004, v: v * R(.92, 1.05), rate: 2 ** ((m - q) / 12), dur: lp ? dur : min(dur || 9, b.duration * q / m * 1.3 + 1), loop: lp, off: lp ? rnd() * b.duration : 0, bus: this.strip(o) }); }
  d(name, t, v, o = {}) { if (v > .004) this.fire(this.b(name), { at: t, v: v * R(.92, 1.05), bus: this.strip(o) }); }
  duck(t, len) { const g = this.side.gain; g.setValueAtTime(.35, t); g.linearRampToValueAtTime(1, t + len); }
  bed(name, v) { this.loop('bed-' + name, name, v, 1, 0, 0, this.bus); }

  /* ---------- things that keep sounding ---------- */
  loop(key, name, v, rate = 1, pan = 0, lp = 0, bus = this.wld) {
    let L = this.L[key]; const c = this.c, t = c.currentTime; if (L && (v < .003 || L.name !== name)) { L.g.gain.setTargetAtTime(0, t, .09); try { L.s.stop(t + .7); } catch { } delete this.L[key]; L = null; } if (v < .003 || !name) return; if (!L) { if (!this.has(name)) { if (this.todo[0] !== name) this.todo.unshift(name); return; } const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner?.(); s.buffer = this.b(name); s.loop = true; f.type = 'lowpass'; f.frequency.value = lp || 15000; f.Q.value = .3; g.gain.value = 0; s.connect(f); f.connect(g); if (p) { g.connect(p); p.connect(bus); } else g.connect(bus); s.playbackRate.value = rate; s.start(t, rnd() * s.buffer.duration); L = this.L[key] = { s, g, f, p, name }; }
    L.g.gain.setTargetAtTime(v, t, .06); L.s.playbackRate.setTargetAtTime(rate, t, .05); L.f.frequency.setTargetAtTime(lp || 15000, t, .06); if (L.p) L.p.pan.setTargetAtTime(pan, t, .06);
  }
  /** Firing rate and strain of a vehicle's engine, with gear changes. */
  revs(c, st, dt, me) {
    const [name, lo, hi, n, vol] = ENG[c.s.id] || CARENG, v = c.speed, top = c.s.top * (c.boost || 1), thr = me ? max(c.thr, c.brk * (v < 1 ? 1 : .2)) : .35, w = top / (n * .94); let g = st.g || 0; if (n > 1) { if (v > w * (g + 1) * 1.02 && g < n - 1) { g++; st.shift = .16; } else if (v < w * g * .84 && g > 0) g--; st.g = g; } st.shift = max(0, (st.shift || 0) - dt);
    const f = n > 1 ? (v - w * g * .62) / (w * (g + 1) - w * g * .62) : sat(v / top) * .72 + thr * .28, slip = c.ground === false || c.s.boat && c.air ? .3 * thr : 0, r = clamp(max(f, thr * (n > 1 ? .34 : .42)) + slip, 0, 1.12) * (st.shift > 0 ? .8 : 1); st.r = damp(st.r ?? r, r, st.shift > 0 ? 16 : 7, dt); st.t = damp(st.t ?? thr, st.shift > 0 ? 0 : thr, 9, dt); return { name, hz: lerp(lo, hi, st.r), v: vol * (.42 + .4 * st.t + .22 * st.r), lp: 480 + 1500 * st.r + 2400 * st.t };
  }
  places(dt) {
    const p = G.player, c = p.car, e = G.env, m = G.cam, on = G.playing || G.title, b = G.title ? m : p.pos(), closed = this.inside = !!c && !c.s.open && !G.title, night = e.uNight || 0, [u, v] = P.toLogic(b.x, b.z), D = P.districtAt(b.x, b.z); this.me ||= {};
    // our own vehicle
    if (c && !G.title && c !== this.mc) { this.mc = c; this.me = {}; } if (c && !G.title && !c.dead && !c.drown) { const q = this.revs(c, this.me, dt, true); this.loop('me', q.name, q.v * (closed ? .8 : 1), q.hz / BOOK[q.name].f, 0, q.lp * (closed ? .75 : 1.15)); } else this.loop('me', null, 0); const sp = c && !G.title ? c.speed : 0, gr = c && c.ground && !c.s.boat; this.loop('skid', 'skid', gr && c.slip > .1 && sp > 4 && !(c.depth > .15) ? clamp((c.slip - .08) * 1.1, 0, .34) * (e.wet > .6 ? .45 : 1) : 0, .86 + sp * .006, 0, e.wet > .6 ? 2600 : 0);
    this.loop('roll', 'roll', gr ? sat(sp / 40) * .5 : 0, .7 + sp * .018); this.loop('hiss', 'hiss', gr && e.wet > .4 ? sat(sp / 34) * .13 * e.wet : 0, .8 + sp * .01, 0, closed ? 2200 : 0); this.loop('wash', 'wash', c ? (c.s.boat ? sat(sp / 16) * .42 : c.depth > .1 ? sat(sp / 9) * .5 : 0) : p.state === 'swim' ? .12 : 0, .8 + sp * .015); this.loop('wind', 'wind', sat((sp - 11) / 34) * (closed ? .16 : .42) + (p.state === 'fall' ? .1 : 0) + (D === 'H' && !c ? .07 : 0), .8 + sp * .012);
    // other traffic: the three nearest engines
    this.nT = (this.nT || 0) - dt; if (this.nT < 0) { this.nT = .3; const L = []; for (const k of G.cars) { if (k === c || k.gone || k.dead || !k.driver || k.drown) continue; const d = hypot(k.x - m.x, k.z - m.z); if (d < 48) L.push([d - (this.near.some(n => n?.c === k) ? 6 : 0), k]); } L.sort((a, b) => a[0] - b[0]); const want = L.slice(0, 3).map(q => q[1]); for (let k = 0; k < 3; k++) if (this.near[k] && !want.includes(this.near[k].c)) this.near[k] = null; for (const k of want) if (!this.near.some(n => n?.c === k)) { const i = [0, 1, 2].find(q => !this.near[q]); if (i !== undefined) this.near[i] = { c: k }; } }
    for (let k = 0; k < 3; k++) { const n = this.near[k]; if (!n) { this.loop('t' + k, null, 0); continue; } const q = this.revs(n.c, n, dt), s = this.spot(n.c.x, n.c.y + .6, n.c.z, 5, 52); this.loop('t' + k, q.name, s && on ? q.v * s.v * .85 : 0, q.hz / BOOK[q.name].f, s?.pan || 0, q.lp * (closed ? .5 : .9)); }
    // sirens, helicopter, train
    const S = []; for (const k of G.cars) if (k.siren && !k.gone && k !== c) { const d = hypot(k.x - m.x, k.z - m.z); if (d < 190) S.push([d, k]); } S.sort((a, b) => a[0] - b[0]); for (let k = 0; k < 2; k++) { const q = S[k]?.[1], s = q && this.spot(q.x, q.y + 1.5, q.z, 22, 190); this.loop('w' + k, 'wail', s ? .17 * s.v * (k ? .7 : 1) : 0, k ? 1.09 : .97, s?.pan || 0, closed ? 1300 : 2600); } const h = G.police?.copter, hs = h && this.spot(h.x, h.y, h.z, 34, 260); this.loop('chop', 'chop', hs ? .55 * hs.v : 0, 1, hs?.pan || 0, closed ? 800 : 0); const T = G.train, ts = T && T.sp > .5 && this.spot(T.x, T.y, T.z, 16, 95); this.loop('rail', 'rail', ts ? ts.v * (.2 + T.sp * .028) : 0, .55 + T?.sp * .03 || 1, ts?.pan || 0);
    // weather and places
    const wet = e.rain || 0; this.loop('rain', 'rain', on ? wet * (closed ? .2 : .3) : 0, 1, 0, closed ? 1300 : 0); const rd = max(0, abs(u - P.riverC(v)) - 70), wd = G.title ? 0 : D === 'C' ? 10 : rd, tide = sat(e.tide); this.loop('water', 'water', on ? (closed ? .3 : 1) * max(.3 * (1 - sat(wd / 45)), .22 * tide * (b.y < e.level + 3 ? 1 : .3)) : 0, 1); this.loop('city', 'city', on ? (D === 'C' ? .1 : .2) * (1 - night * .35) * (closed ? .5 : 1) : 0); this.loop('crick', 'crick', on && night > .5 && wet < .2 && !closed && sp < 12 ? (D === 'H' || D === 'P' ? .055 : .014) : 0, 1, .2);
    if (on && (this.gust -= dt) < 0) { this.gust = R(3, 9); if (night < .4 && wet < .3 && !closed) { if (rd < 50 && rnd() < .6) this.fire(this.b('gull'), { v: R(.03, .08), rate: R(.85, 1.1), pan: R(-.7, .7), rev: .5 }); else if (D === 'P' || D === 'H' || D === 's' || rnd() < .4) this.fire(this.b('bird'), { v: R(.02, .055), rate: R(.8, 1.2), pan: R(-.8, .8), rev: .4 }); } }
  }
  frame(dt) {
    this.build(!this.c ? (G.title ? 7 : 3) : this.pend ? 7 : G.title ? 5 : 2); const c = this.c; this.live = !!c && c.state === 'running'; if (!this.live) return; const w = this.talkT > 0; this.talkT = max(0, this.talkT - dt); if (w !== this.talkT > 0) this.levels(); if (this.sayRadio > 0 && (this.sayRadio -= dt) <= 0 && G.player.car) this.show(); this.music(); if (!this.paused) this.places(dt);
  }
}
