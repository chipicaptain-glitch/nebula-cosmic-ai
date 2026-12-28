// Racing with a friend: open a room, find one, agree on the clock, keep two screens in step.
// Each player's own machine decides about their own car. One of the two also drives the rivals; the other takes over if that one drops out.
//   Claude page   the page's live room is the list of open rooms, each race is a named room inside it
//   own website   Firebase, with a guest sign-in nobody has to see (only when config.js is filled in)
//   anywhere      two windows on one computer
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, word = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, n) : '', turn = (a, b) => { const d = b - a; return d - Math.round(d / 6.28318531) * 6.28318531; };
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789', some = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => ABC[b % 31]).join('');      // no i l o 0 1: codes get read aloud
export const CODE = /^[a-hj-kmnp-z2-9]{4}$/, tidy = n => word(n, 16);
const LOST = 2000, GONE = 12000, listing = r => r && typeof r === 'object' && CODE.test(r.c) ? { c: r.c, n: word(r.n, 16) || 'ผู้เล่น', t: word(r.t, 12), k: word(r.k, 8), l: num(r.l, 1, 9, 3) | 0, m: r.m === 1 ? 1 : 0, f: num(r.f, 0, 2) | 0 } : null;      // f: 0 waiting, 1 full, 2 racing

/* ---------- three homes, one shape: watch(list), post(my room), join(code) ---------- */
async function onClaude() {
  const room = await claude.use('room'); if (!room) return null;
  return { kind: 'claude', every: 50, post: r => room.presence({ r }).catch(() => 0),
    watch: (see, down) => room.onPeers(({ peers }) => see(peers.filter(p => !p.sameTab && p.kind === 'viewer').map(p => p.presence?.r)), down),
    async join(code, hear, left) { const q = await room.join('race-' + code); q.onPeers(({ joined, updated, left: L }) => { for (const p of [...joined, ...updated]) if (!p.sameTab && p.kind === 'viewer' && p.presence?.s) hear(p.peer, p.presence.s); for (const p of L) if (!p.sameTab) left(p.peer); }, () => left(null)); return { id: () => q.peers().find(p => p.sameTab)?.peer, send: s => q.presence({ s }).catch(() => 0), leave: () => q.leave().catch(() => 0) }; } };
}
async function onFirebase(c) {
  const { signIn } = await import('./signed.js'), V = `https://www.gstatic.com/firebasejs/${c.version || '13.5.1'}/firebase-`, [app, au, db] = await Promise.all(['app', 'auth', 'database'].map(n => import(V + n + '.js'))), A = app.initializeApp(c.firebase), auth = await signIn(au, A, c.firebase), D = db.getDatabase(A);
  if (c.emulator) { au.connectAuthEmulator(auth, c.emulator.auth, { disableWarnings: true }); db.connectDatabaseEmulator(D, ...c.emulator.database); } await auth.authStateReady(); if (!auth.currentUser) await au.signInAnonymously(auth);
  const u = auth.currentUser.uid, id = u + '_' + some(4), R = p => db.ref(D, 'race/' + p); let mine = null, seat = null, skew = 0; db.onValue(db.ref(D, '.info/serverTimeOffset'), s => { skew = s.val() || 0; });
  const list = () => mine && (db.onDisconnect(R('list/' + mine.c)).remove(), db.set(R('list/' + mine.c), { ...mine, u, at: db.serverTimestamp() })); db.onValue(db.ref(D, '.info/connected'), s => { if (!s.val()) return; Promise.resolve(list()).catch(() => 0); if (seat) db.onDisconnect(seat).remove(); });
  return { kind: 'firebase', every: 100, post: async r => { if (mine && mine.c !== r?.c) await db.remove(R('list/' + mine.c)).catch(() => 0); mine = r; await list(); },
    watch: (see, down) => db.onValue(db.query(R('list'), db.limitToFirst(80)), s => see(Object.entries(s.val() || {}).filter(([c, r]) => c !== mine?.c && Date.now() + skew - r.at < 100000).map(([c, r]) => ({ ...r, c }))), down),
    async join(code, hear, left) { const all = R('play/' + code); seat = R(`play/${code}/${id}`); const mySeat = seat; await db.onDisconnect(mySeat).remove(); const f = s => { if (s.key === id) return; let v = null; try { v = JSON.parse(s.val().s); } catch { return; } hear(s.key, v); }, off = [db.onChildAdded(all, f), db.onChildChanged(all, f), db.onChildRemoved(all, s => left(s.key))]; return { id: () => id, send: s => db.set(mySeat, { s: JSON.stringify(s), at: db.serverTimestamp() }).catch(() => 0), leave: async () => { off.forEach(o => o()); if (seat === mySeat) seat = null; await db.remove(mySeat).catch(() => 0); } }; } };
}
function inTabs() {
  if (!window.BroadcastChannel) return null; const id = some(8), b = new BroadcastChannel('npt-race'), rooms = new Map(); let mine = null, see = null, ch = null; const show = () => see?.([...rooms.values()]);
  b.onmessage = ({ data: m }) => { if (m.ask) { if (mine) b.postMessage({ id, r: mine }); } else if ('r' in m) { m.r ? rooms.set(m.id, m.r) : rooms.delete(m.id); show(); } else if (ch && m.q === ch.code) m.bye ? ch.left(m.id) : ch.hear(m.id, m.s); }; addEventListener('pagehide', () => { b.postMessage({ id, r: null }); if (ch) b.postMessage({ id, q: ch.code, bye: 1 }); });
  return { kind: 'tabs', every: 50, post: async r => { mine = r; b.postMessage({ id, r }); }, watch: s => { see = s; show(); b.postMessage({ ask: 1 }); return () => { see = null; }; }, async join(code, hear, left) { const me = ch = { code, hear, left }; return { id: () => id, send: async s => b.postMessage({ id, q: code, s }), leave: async () => { b.postMessage({ id, q: code, bye: 1 }); if (ch === me) ch = null; } }; } };
}

/* ---------- a car on the wire ---------- */
const r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000;
export const pack = c => [c.team, r2(c.x), r2(c.z), r3(c.yaw % 6.28318531), r2(c.vx), r2(c.vz), r2(c.w), r2(c.prog), r2(c.inp.steer), Math.round(c.inp.gas * 3) | Math.round(c.inp.brake * 3) << 2 | (c.inp.drift ? 16 : 0) | (c.inp.boost ? 32 : 0), r2(c.nitro), c.laps.length, r3(c.best), c.done === Infinity ? -1 : r3(c.done), c.dr, r2(c.inp.own ?? c.inp.steer), r2(c.charge), c.pts, c.top1];
const row = r => Array.isArray(r) && r.length === 19 && r.every(v => typeof v === 'number' && isFinite(v)) ? [num(r[0], 0, 7) | 0, num(r[1], -9000, 9000), num(r[2], -9000, 9000), num(r[3], -7, 7), num(r[4], -110, 110), num(r[5], -110, 110), num(r[6], -6, 6), num(r[7], -500, 60000), num(r[8], -1, 1), r[9] & 63, num(r[10], 0, 1), num(r[11], 0, 9) | 0, num(r[12], 0, 3600), r[13] < 0 ? Infinity : num(r[13], 0, 7200), Math.sign(r[14]), num(r[15], -1, 1), num(r[16], 0, 60), num(r[17], 0, 1e7) | 0, num(r[18], 0, 1e7) | 0] : null;
/** News about a car, `age` seconds old: carry it forward to now along its curve. Small differences are eased away, big ones jump. */
export function pull(c, r, age) {
  const T = c.T, a = num(age, 0, .6), h = r[6] * a, C = Math.cos(h / 2), S = Math.sin(h / 2), x = r[1] + (r[4] * C + r[5] * S) * a, z = r[2] + (r[5] * C - r[4] * S) * a, yaw = r[3] + h, C2 = Math.cos(h), S2 = Math.sin(h), first = !c.heard; c.heard = 1;
  c.vx = r[4] * C2 + r[5] * S2; c.vz = r[5] * C2 - r[4] * S2; c.w = r[6]; c.nitro = r[10]; Object.assign(c.inp, { steer: r[8], gas: (r[9] & 3) / 3, brake: (r[9] >> 2 & 3) / 3, drift: !!(r[9] & 16), boost: !!(r[9] & 32), own: r[15], way: 0 }); c.dr = r[14]; c.charge = r[16]; c.pts = r[17]; c.top1 = r[18];
  const p = r[7] + (c.vx * c.at.tx + c.vz * c.at.tz) * a, L = T.L, dx = x - c.x, dz = z - c.z; if (first || dx * dx + dz * dz > 64) { c.x = x; c.z = z; c.yaw = yaw; c.ex = c.ez = c.ey = 0; T.locate(x, z, undefined, c.at); c.s = c.at.s; c.prog = c.s + Math.round((p - c.s) / L) * L; } else { c.ex = dx; c.ez = dz; c.ey = turn(c.yaw, yaw); c.prog += Math.round((p - c.prog) / L) * L; }
  while (c.laps.length < r[11]) c.laps.push(0); c.best = r[12]; c.done = r[13];
}
export const ease = (c, dt) => { if (!c.ex && !c.ez && !c.ey) return; const k = 1 - Math.exp(-dt * 9); c.x += c.ex * k; c.z += c.ez * k; c.yaw += c.ey * k; c.ex -= c.ex * k; c.ez -= c.ez * k; c.ey -= c.ey * k; };

export class Duo {
  constructor(change) { this.change = change; this.state = 'off'; this.rooms = []; this.name = ''; this.team = 0; this.now = () => Date.now(); this.away = false; this.clear(); }
  clear() { this.code = ''; this.host = false; this.in = false; this.full = false; this.pal = null; this.cfg = null; this.go = { k: 0, at: 0, a: [0, 1] }; this.played = 0; this.epoch = 0; this.ready = ''; this.rows = null; this.news = null; this.score = [0, 0]; this.last = 0; this.greeted = 0; this.open = true; }
  /** Finds out which home this page has. state: off, wait, on, none. */
  connect() { return this.link ||= (async () => {
    this.state = 'wait'; this.change(); let h = null; try { if (window.claude?.use) { h = await onClaude(); this.why = 'claude'; } else { let c = null; try { c = (await import('../config.js')).default; } catch { /* no config: two windows only */ } this.home = c?.home; h = c?.firebase?.apiKey ? await onFirebase(c) : inTabs(); } } catch (e) { console.warn('two players:', e); }
    if (window.claude?.use) try { this.home = (await import('../config.js')).default?.home; } catch { /* the share button has the link */ }
    this.net = h; this.state = h ? 'on' : 'none'; if (h) { h.watch(L => { const seen = new Set(); this.rooms = L.map(listing).filter(r => r && !seen.has(r.c) && seen.add(r.c)); this.change(); }, () => { this.state = 'none'; this.why = h.kind; this.net = null; this.ch = null; this.change(); }); setInterval(() => this.beat(), 250); } else this.link = null; this.change(); return h;
  })(); }
  get url() { return (this.home || location.origin + location.pathname) + '#room-' + this.code; }

  /* ---------- rooms ---------- */
  async sit(code, host) { const n = this.net; if (!n) return false; await this.leave(); const seat = this.seat = {}; this.code = code; this.host = host; const ch = await n.join(code, (id, s) => { if (this.seat === seat) this.hear(id, s); }, id => { if (this.seat === seat) this.left(id); }).catch(e => (console.warn('room:', e), null)); if (this.seat !== seat) { ch?.leave(); return false; } if (!ch) { this.clear(); this.change(); return false; } this.ch = ch; this.since = this.now(); this.say(); this.change(); return true; }
  /** Opens a room with these choices; `code` brings back one lost to a reload. */
  async start(cfg, code) { const c = code || some(4), ok = await this.sit(c, true); if (ok) { this.cfg = cfg; this.in = true; this.say(); this.post(); this.change(); } return ok; }
  enter(code) { return this.sit(code, false); }
  async leave() { const c = this.ch, was = this.host && c; this.seat = null; this.ch = null; this.wasHost = !!was; this.clear(); if (was) this.net?.post(null)?.catch?.(() => 0); this.posted = ''; if (c) await c.leave(); }
  post() { if (!this.host || !this.net || !this.cfg) return; const r = this.open ? { c: this.code, n: this.name || 'ผู้เล่น', t: this.cfg.track, k: this.cfg.kind, l: this.cfg.laps, m: this.cfg.mode === 'drift' ? 1 : 0, f: this.rows ? 2 : this.pal ? 1 : 0 } : null, j = JSON.stringify(r), t = this.now(); if (j === this.posted && t - this.postT < 25000) return; this.posted = j; this.postT = t; this.net.post(r)?.catch?.(() => 0); }
  tell(o) { Object.assign(this, o); if (this.ch) { this.say(); this.post(); } this.change(); }

  /* ---------- talking ---------- */
  say() { const P = this.pal, t = this.now(); this.last = t; this.ch?.send({ v: 2, n: this.name, a: this.team, t, ...(P?.t ? { e: [P.t, t - P.at] } : {}), ...(this.away ? { z: 1 } : {}), ...(this.host ? this.cfg ? { h: { ...this.cfg, g: P?.id || '', k: this.go.k, at: this.go.at, a: this.go.a } } : {} : { r: this.ready }), ...(this.rows && !this.away ? { k: this.played, b: this.epoch, ct: t + this.off, c: this.rows() } : {}) }); }
  beat() { if (!this.ch) return; const t = this.now(); if (this.pal && !this.rows && t - this.pal.at > GONE && this.host) { this.pal = null; this.change(); } if (t - this.last >= (this.rows && !this.settled ? this.net.every : 400)) this.say(); if (this.host) this.post(); const q = this.lost + '|' + this.away; if (q !== this.mood) { this.mood = q; this.change(); } }
  left(id) { if (id === null) { const c = this.code, h = this.host, g = this.cfg; if (this.rows) return; h ? this.start(g, c) : this.enter(c); return; } const P = this.pal; if (!P || P.id !== id) return; P.at = Math.min(P.at, this.now() - LOST - 1); P.out = true; if (!this.rows && this.host) this.pal = null; this.change(); }
  hear(id, s) {
    if (!s || typeof s !== 'object' || s.v !== 2) return; const r = this.now(), h = s.h && typeof s.h === 'object' ? s.h : null; let P = this.pal;
    if (this.host) { if (h) return; if (!P) P = this.pal = { id, S: [] }; else if (P.id !== id) { if (!this.rows || r - P.at < GONE) return; P = this.pal = { id, S: [] }; } }
    else { if (!h) return; if (!P || P.id !== id && r - P.at > LOST) P = this.pal = { id, S: [] }; else if (P.id !== id) return; }
    const was = JSON.stringify([P.n, P.team, P.r, P.z, this.in, this.full, this.cfg, this.go.k, P.out]); Object.assign(P, { n: word(s.n, 16) || 'เพื่อน', team: num(s.a, 0, 7) | 0, t: num(s.t, 0, 1e15), at: r, z: s.z === 1, r: word(s.r, 60), out: false });
    /* whose clock says what: the quickest round trip tells it best */
    if (Array.isArray(s.e)) { const rtt = r - num(s.e[0], 0, 1e15) - num(s.e[1], 0, 1e7); if (rtt >= 0 && rtt < 4000) { P.S.push([rtt, P.t + rtt / 2 - r, r]); while (P.S.length > 40 || r - P.S[0][2] > 20000) P.S.shift(); const b = P.S.reduce((a, b) => b[0] < a[0] ? b : a); P.rtt = b[0]; P.off = b[1]; } }
    if (h) { this.cfg = { track: word(h.track, 12), kind: word(h.kind, 8), laps: num(h.laps, 1, 9, 3) | 0, hour: word(h.hour, 8), level: word(h.level, 8), riv: h.riv !== false, mode: h.mode === 'drift' ? 'drift' : 'race' }; const mine = this.ch?.id(); this.in = !!mine && h.g === mine; this.full = !!h.g && !this.in; const a = Array.isArray(h.a) ? h.a.map(v => num(v, 0, 7) | 0) : [0, 1]; this.go = { k: num(h.k, 0, 1e6) | 0, at: num(h.at, 0, 1e15), a: a.length === 2 && a[0] !== a[1] ? a : [0, 1] }; }
    if (Array.isArray(s.c) && s.k === this.played && this.rows) { const b = num(s.b, 0, 1e6) | 0; if (b > this.epoch) this.epoch = b; this.news = { t: num(s.ct, 0, 1e15), boss: b === this.epoch && (b % 2 === 0) !== this.host, L: s.c.slice(0, 8).map(row).filter(Boolean) }; }
    if (was !== JSON.stringify([P.n, P.team, P.r, P.z, this.in, this.full, this.cfg, this.go.k, P.out])) this.change(); if (!this.host && !this.greeted) { this.greeted = 1; this.say(); }
  }

  /* ---------- during a race ---------- */
  /** The room owner's clock, on both machines. */
  get off() { return this.host ? 0 : this.pal?.off || 0; }
  shared() { return this.now() + this.off; }
  get lost() { const P = this.pal; return !P || P.z || P.out || this.now() - P.at > LOST; }
  get quiet() { return this.pal ? this.now() - this.pal.at : 1e9; }
  /** Do I drive the rivals? */
  get boss() { return (this.epoch % 2 === 0) === this.host; }
  launch() { if (!this.host || !this.pal) return; this.go = { k: this.go.k + 1, at: this.now() + 1400, a: [this.team, this.pal.team] }; this.say(); this.change(); }
  /** A start that has been called and not yet joined. */
  get due() { return this.in && this.pal && this.go.k !== this.played && (this.host || this.pal.off !== undefined) && this.shared() < this.go.at + 4600; }
  begin(rows) { this.played = this.go.k; this.epoch = 0; this.settled = false; this.news = null; this.rows = rows; this.say(); this.post(); }
  end() { this.rows = null; this.settled = false; this.post(); this.change(); }
}
