'use strict';
/* เสียงทั้งหมดสังเคราะห์สดด้วย Web Audio: เสียงระบบ แป้นโทรศัพท์ เสียงเรียกเข้า และเพลง */
{
let ac, master, fx, verb;
const boot = () => {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  ac = new C(); master = ac.createGain(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6;
  master.connect(lim).connect(ac.destination); fx = ac.createGain(); fx.connect(master);
  const len = ac.sampleRate * 3.2, ir = ac.createBuffer(2, len, ac.sampleRate), r = N.rng(7);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((r() * 2 - 1) - lp) * (1 - t * .85); d[i] = lp * Math.pow(1 - t, 2.6); } }
  verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .55; verb.connect(vg).connect(master);
  N.audio.level(); return ac;
};
const vol = () => Math.pow(N.S.volume / 100, 1.7) * .95;
const tone = (f, at, dur, { type = 'sine', g = .2, to = fx, a = .004, slide } = {}) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + dur); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g, at + a); e.gain.exponentialRampToValueAtTime(.0001, at + dur); o.connect(e).connect(to); o.start(at); o.stop(at + dur + .02); return e; };
N.audio = {
  get ctx() { return boot(); },
  level() { if (master) master.gain.setTargetAtTime(vol(), ac.currentTime, .03); },
  ui(kind) { // tick unlock lock note shutter sent received
    if (!N.S.uiSound || !boot()) return; const t = ac.currentTime + .005;
    if (kind === 'tick') tone(1900, t, .03, { g: .05 });
    else if (kind === 'unlock') { tone(523, t, .16, { g: .07 }); tone(784, t + .05, .28, { g: .07 }).connect(verb); }
    else if (kind === 'lock') { tone(420, t, .07, { g: .1, type: 'triangle', slide: 190 }); }
    else if (kind === 'note') { [880, 1174.7, 1760].forEach((f, i) => tone(f, t + i * .085, .5, { g: .09 }).connect(verb)); }
    else if (kind === 'sent') tone(620, t, .14, { g: .08, slide: 1240 });
    else if (kind === 'received') { tone(990, t, .11, { g: .08 }); tone(1320, t + .08, .22, { g: .08 }); }
    else if (kind === 'shutter') { const b = ac.createBuffer(1, ac.sampleRate * .12, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) { const s = i / ac.sampleRate; d[i] = (Math.random() * 2 - 1) * (Math.exp(-s * 160) + .8 * Math.exp(-Math.abs(s - .06) * 200)) * .5; } const n = ac.createBufferSource(); n.buffer = b; const g = ac.createGain(); g.gain.value = .35; n.connect(g).connect(fx); n.start(t); }
  },
  dtmf(k) { if (!boot()) return; const R = [697, 770, 852, 941], C = [1209, 1336, 1477], i = '123456789*0#'.indexOf(k), t = ac.currentTime; if (i < 0) return; tone(R[i / 3 | 0], t, .16, { g: .09, a: .002 }); tone(C[i % 3], t, .16, { g: .09, a: .002 }); },
  loop(kind) { // ring | dial | alarm → คืนฟังก์ชันหยุด
    if (!boot()) return () => {}; let on = true, tm; const g = ac.createGain(); g.connect(master); g.connect(verb);
    const go = () => { if (!on) return; const t = ac.currentTime + .02;
      if (kind === 'dial') { tone(425, t, 1, { g: .07, to: g }); tm = setTimeout(go, 5000); }
      else if (kind === 'alarm') { [784, 988, 1175, 988].forEach((f, i) => tone(f, t + i * .16, .3, { g: .2, to: g, type: 'triangle' })); tm = setTimeout(go, 1100); N.buzz([180, 90, 180]); }
      else { [659, 784, 988, 1319, 988, 784].forEach((f, i) => tone(f, t + i * .17, .8, { g: .13, to: g })); tm = setTimeout(go, 2100); N.buzz([300, 120, 300]); } };
    go(); return () => { on = false; clearTimeout(tm); g.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => g.disconnect(), 400); };
  }
};
N.on('set:volume', () => N.audio.level());

/* ---------- เครื่องเล่นเพลง ---------- */
const M = m => 440 * Math.pow(2, (m - 69) / 12);
// แต่ละเพลงคือสูตร: คอร์ดวน + แพตเทิร์น 16 สเต็ปต่อห้อง — เล่นซ้ำได้เหมือนเดิมทุกครั้งเพราะสุ่มจาก seed
N.tracks = [
  { id: 'cliffs', title: 'หน้าผาคารินา', artist: 'Nebula Sessions', bpm: 84, bars: 40, seed: 11, colors: ['#0f4450', '#ff9d6e', '#ffe0bd'], ch: [[45, 57, 60, 64, 71], [41, 57, 60, 65, 72], [48, 55, 60, 64, 74], [43, 55, 59, 62, 69]], beat: 1, arp: 1 },
  { id: 'rain', title: 'ฝนตกที่ทองหล่อ', artist: 'Nebula Sessions', bpm: 72, bars: 34, seed: 23, colors: ['#26304f', '#f2a7b8', '#fff0d0'], ch: [[50, 57, 60, 65, 69], [43, 53, 59, 62, 69], [48, 55, 59, 64, 71], [45, 55, 61, 64, 70]], beat: 2, arp: .5, keys: 1 },
  { id: 'orbit', title: 'วงโคจรต่ำ', artist: 'Kepler & ใบเตย', bpm: 112, bars: 56, seed: 37, colors: ['#7a1f2b', '#ffb24d', '#ffeccc'], ch: [[40, 55, 59, 64, 66], [36, 55, 60, 64, 67], [43, 55, 59, 62, 69], [38, 54, 57, 62, 69]], beat: 3, arp: 1.4 },
  { id: 'moss', title: 'ดอยหมอก', artist: 'ภูผา', bpm: 60, bars: 26, seed: 41, colors: ['#1c4a3c', '#b7d98b', '#f6f3dd'], ch: [[43, 55, 62, 66, 71], [40, 55, 59, 66, 71], [48, 55, 64, 67, 71], [50, 57, 62, 66, 69]], beat: 0, arp: .45, keys: 1 },
  { id: 'signal', title: 'สัญญาณสุดท้าย', artist: 'Kepler & ใบเตย', bpm: 96, bars: 46, seed: 53, colors: ['#101522', '#6fd9d3', '#e9fffb'], ch: [[42, 54, 57, 61, 68], [38, 54, 57, 62, 66], [45, 52, 57, 61, 68], [40, 56, 59, 64, 66]], beat: 1, arp: 1.1 }
];
N.tracks.forEach(t => { t.step = 60 / t.bpm / 4; t.steps = t.bars * 16; t.dur = t.steps * t.step; });
const P = N.player = {
  i: 0, playing: false, pos: 0, shuffle: false, repeat: false, bus: null, an: null,
  get t() { return N.tracks[this.i]; },
  get time() { return this.playing ? Math.min(this.t.dur, this.base + Math.max(0, ac.currentTime - this.at)) : this.pos; },
  play(i, pos) {
    if (!boot()) return; if (i != null && i !== this.i) { this.i = i; this.pos = 0; } if (pos != null) this.pos = pos;
    this.halt(); if (this.pos >= this.t.dur - .5) this.pos = 0;
    this.bus = ac.createGain(); this.bus.gain.setValueAtTime(0, ac.currentTime); this.bus.gain.linearRampToValueAtTime(.8, ac.currentTime + .25);
    this.an ||= Object.assign(ac.createAnalyser(), { fftSize: 256, smoothingTimeConstant: .82 });
    this.wet = ac.createGain(); this.wet.gain.value = .5; this.wet.connect(this.bus); const w = this.wetIn = ac.createGain(); w.connect(verb); w.gain.value = .42;
    this.bus.connect(master); this.bus.connect(this.an);
    this.next = Math.ceil(this.pos / this.t.step); this.base = this.pos; this.at = ac.currentTime + .08; this.playing = true;
    this.tm = setInterval(() => this.pump(), 60); this.pump(); N.emit('player');
  },
  halt() { clearInterval(this.tm); if (this.bus) { const b = this.bus, w = this.wetIn; b.gain.cancelScheduledValues(ac.currentTime); b.gain.setTargetAtTime(0, ac.currentTime, .06); w.gain.setTargetAtTime(0, ac.currentTime, .06); setTimeout(() => { b.disconnect(); w.disconnect(); }, 500); this.bus = null; } this.playing = false; },
  pause() { if (!this.playing) return; this.pos = this.time; this.halt(); N.emit('player'); },
  toggle() { this.playing ? this.pause() : this.play(); },
  seek(s) { this.pos = N.clamp(s, 0, this.t.dur - 1); if (this.playing) this.play(null, this.pos); else N.emit('player'); },
  skip(d) { if (d < 0 && this.time > 4) return this.seek(0); const n = N.tracks.length; let i = (this.i + d + n) % n; if (this.shuffle && d > 0) do i = Math.random() * n | 0; while (i === this.i && n > 1); const on = this.playing; this.halt(); this.i = i; this.pos = 0; on ? this.play() : N.emit('player'); },
  pump() { while (this.playing) { const at = this.at + this.next * this.t.step - this.base; if (at > ac.currentTime + .35) break; if (this.next >= this.t.steps) { if (this.time >= this.t.dur - .05) { if (this.repeat) this.play(null, 0); else this.skip(1); } return; } if (at >= ac.currentTime - .02) this.step(this.next, Math.max(at, ac.currentTime + .005)); this.next++; } },
  step(n, at) {
    const T = this.t, s = n % 16, bar = n / 16 | 0, ch = T.ch[bar % T.ch.length], r = N.rng(T.seed * 9176 + n * 131), sec = bar / T.bars, full = sec > .12 && sec < .9, st = T.step, out = this.bus, wet = this.wetIn;
    const voice = (f, d, { type = 'sine', g = .1, a = .01, cut, q = .6, w = 1, pan = 0 } = {}) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.value = f; let x = o; if (cut) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = q; l.frequency.setValueAtTime(cut[0], at); l.frequency.exponentialRampToValueAtTime(cut[1], at + d); x = o.connect(l); } e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g, at + a); e.gain.setTargetAtTime(0, at + Math.max(a, d * .5), d * .22); x.connect(e); let y = e; if (pan && ac.createStereoPanner) { y = ac.createStereoPanner(); y.pan.value = pan; e.connect(y); } y.connect(out); if (w) y.connect(wet); o.start(at); o.stop(at + d * 1.9); };
    if (s === 0) { ch.slice(1).forEach((m, i) => [-4, 4].forEach(ct => voice(M(m) * Math.pow(2, ct / 1200), st * 17, { type: 'sawtooth', g: .021, a: st * 4, cut: [420 + 500 * sec, 900 + r() * 700], pan: (i - 1.5) * .35 }))); voice(M(ch[0]), st * 14, { type: 'triangle', g: .17, a: .03, cut: [500, 160] }); }
    if (T.beat === 3 && s % 4 === 2) voice(M(ch[0]), st * 1.6, { type: 'sawtooth', g: .10, cut: [900, 200], q: 4 });
    if (r() < .34 * T.arp && (s % 2 === 0 || T.arp > 1)) { const m = ch[1 + (r() * 4 | 0)] + (r() < .55 ? 12 : 24); voice(M(m), T.keys ? 1.6 : .7, { type: T.keys ? 'sine' : 'triangle', g: .085, a: .004, pan: r() * 1.2 - .6 }); if (T.keys) voice(M(m) * 2.001, .5, { g: .022, a: .002 }); }
    if (T.beat && full) {
      const kick = T.beat === 3 ? s % 4 === 0 : T.beat === 2 ? s === 0 || s === 7 || s === 10 : s === 0 || s === 8 || (s === 11 && r() < .4);
      if (kick) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(120, at); o.frequency.exponentialRampToValueAtTime(42, at + .11); g.gain.setValueAtTime(.42, at); g.gain.exponentialRampToValueAtTime(.001, at + .26); o.connect(g).connect(out); o.start(at); o.stop(at + .3); }
      const nz = (d, f, g, type) => { this.nb ||= (() => { const b = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; return b; })(); const b = ac.createBufferSource(), l = ac.createBiquadFilter(), e = ac.createGain(); b.buffer = this.nb; l.type = type; l.frequency.value = f; e.gain.setValueAtTime(g, at); e.gain.exponentialRampToValueAtTime(.0008, at + d); b.connect(l).connect(e).connect(out); if (type === 'bandpass') e.connect(wet); b.start(at, r() * .2, d + .05); };
      if (s === 4 || s === 12) nz(.17, 1750, .17, 'bandpass');
      if (s % 2 === 0 || r() < .2) nz(s % 4 === 2 ? .09 : .035, 8200, .045 + r() * .02, 'highpass');
    }
  }
};
// ปกเพลง — วาดเป็น SVG จากสีของเพลง
N.cover = t => { const [a, b, c] = t.colors, r = N.rng(t.seed), k = t.seed % 5; let s = `<rect width="100" height="100" fill="${a}"/>`;
  if (t.id === 'cliffs') s += `<circle cx="66" cy="34" r="17" fill="${c}"/><path d="M0 62 18 50l14 7 20-16 16 14 14-6 18 14v35H0z" fill="${b}"/><path d="M0 78 26 64l22 14 24-12 28 16v18H0z" fill="#8f3d1f"/>`;
  else if (t.id === 'rain') s += Array.from({ length: 26 }, () => { const x = r() * 110, y = r() * 100, l = 8 + r() * 18; return `<path d="M${x} ${y}l-${l * .3} ${l}" stroke="${r() < .5 ? b : c}" stroke-width="${1 + r() * 1.8}" stroke-linecap="round"/>`; }).join('') + `<path d="M22 66a28 28 0 0 1 56 0z" fill="${b}"/><path d="M50 66v18a6 6 0 0 0 12 0" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
  else if (t.id === 'orbit') s += `<g fill="none" stroke="${b}" stroke-width="2"><ellipse cx="50" cy="50" rx="42" ry="15" transform="rotate(-24 50 50)"/><ellipse cx="50" cy="50" rx="34" ry="34"/></g><circle cx="50" cy="50" r="17" fill="${b}"/><circle cx="84" cy="50" r="5" fill="${c}"/><circle cx="13" cy="67" r="3.5" fill="${c}"/>`;
  else if (t.id === 'moss') s += `<circle cx="30" cy="28" r="10" fill="${c}"/>` + [[70, '#3b7359'], [80, '#7fb079'], [91, b]].map(([y, f], i) => `<path d="M0 ${y}Q${20 + i * 14} ${y - 32 + i * 6} ${46 + i * 6} ${y - 12}T100 ${y - 20 + i * 7}V100H0z" fill="${f}"/>`).join('');
  else s += Array.from({ length: 15 }, (_, i) => { const h = 6 + 60 * Math.pow(Math.sin((i + 1) / 16 * Math.PI), 2) * (.4 + .6 * r()); return `<rect x="${8 + i * 5.7}" y="${50 - h / 2}" width="3" height="${h}" rx="1.5" fill="${i === 9 ? c : b}"/>`; }).join('');
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`; };
}
