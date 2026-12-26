// Who is playing, and where: one small interface over three homes for the game.
//   Claude page   sign-in is the visitor's own Claude account, other players come through the page's live room
//   own website   Firebase: Google, Facebook, Apple, e-mail, phone ... (only when config.js is filled in)
//   anywhere      guest, progress kept in this browser
const KEY = 'npt-game', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; } };
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, word = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, n) : '';
/** Everything another player sends is checked before it is used. */
export const clean = p => p && typeof p === 'object' ? { n: word(p.n, 16) || 'ผู้เล่น', c: /^[mf][1-5]$/.test(p.c) ? p.c : 'm1', t: num(p.t, 0, 15) | 0, x: num(p.x, -9000, 9000), y: num(p.y, -5, 60), z: num(p.z, -9000, 9000), h: num(p.h, -100, 100), a: /^[a-z]{2,6}$/.test(p.a) ? p.a : 'idle', k: /^[a-z]{3,9}$/.test(p.k) ? p.k : '', cc: num(p.cc, 0, 9) | 0, v: num(p.v, -20, 60), s: num(p.s, -1, 1), co: num(p.co, 0, 9999999) | 0 } : null;

const TOWN = 16, QUIET = 15000;                                                 // players in one town; ms without news before somebody counts as gone

export class Net {
  constructor(change) { this.change = change; this.mode = 'guest'; this.user = null; this.providers = []; this.others = new Map(); this.data = read(); this.live = false; this.kept = false; this.rev = 0; this.every = 110; }
  async start() {
    if (window.claude?.use) { this.claude(); return; }
    let c = null; try { c = (await import('../config.js')).default; } catch { }
    if (c?.firebase?.apiKey) try { await this.firebase(c); } catch (e) { console.error(e); this.mode = 'guest'; this.change(); }
  }

  /* ---------- on claude.ai ---------- */
  claude() {
    this.mode = 'claude';
    claude.use('user').then(async user => {
      const id = await user?.id(); if (!id) return; this.user = { id, name: '', via: 'Claude' }; this.change();
      const db = await claude.use('db'); if (!db) return; const doc = db.doc(`data/users/${id}/save`), s = await doc.get().catch(() => null); if (!s) return;     // no answer: never write over what may be stored
      this.saver = d => doc.set(d); if (s.exists) { this.kept = true; this.merge(s.data()); } this.save({});
    }).catch(() => 0);
    claude.use('room').then(room => {
      if (!room) return; this.room = room;
      room.onPeers(({ peers }) => { this.others.clear(); for (const p of peers) if (!p.sameTab && p.kind === 'viewer') { const s = clean(p.presence?.g); if (s) this.others.set(p.peer, s); } }, () => { this.live = false; this.room = null; this.others.clear(); this.change(); });
      room.onConnection(c => { this.live = c; this.change(); });
    }).catch(() => 0);
  }

  /* ---------- on your own website ---------- */
  async firebase(c) {
    const V = `https://www.gstatic.com/firebasejs/${c.version || '13.5.1'}/firebase-`, [app, au, db] = await Promise.all(['app', 'auth', 'database'].map(n => import(V + n + '.js')));
    const A = app.initializeApp(c.firebase), auth = au.getAuth(A), D = db.getDatabase(A); auth.useDeviceLanguage(); this.mode = 'firebase'; this.every = 220;
    if (c.emulator) { au.connectAuthEmulator(auth, c.emulator.auth, { disableWarnings: true }); db.connectDatabaseEmulator(D, ...c.emulator.database); }
    const O = n => { const p = new au.OAuthProvider(n); return p; }, all = { google: ['Google', () => new au.GoogleAuthProvider()], facebook: ['Facebook', () => new au.FacebookAuthProvider()], apple: ['Apple', () => O('apple.com')], microsoft: ['Microsoft', () => O('microsoft.com')], x: ['X', () => new au.TwitterAuthProvider()], github: ['GitHub', () => new au.GithubAuthProvider()], yahoo: ['Yahoo', () => O('yahoo.com')], line: ['LINE', () => O('oidc.line')] };
    this.providers = (c.providers || ['google', 'email', 'guest']).filter(p => all[p] || p === 'email' || p === 'phone').map(p => ({ id: p, name: all[p]?.[0] || (p === 'email' ? 'อีเมล' : 'เบอร์โทร') }));

    /* sign in, sign up, sign out */
    const seen = async u => {
      const was = this.uid; this.uid = u?.uid || null; this.saver = null; this.kept = false;
      if (!u) { this.user = null; this.change(); return; }
      const via = (u.providerData[0]?.providerId || '').replace('.com', '').replace('password', 'อีเมล').replace('phone', 'เบอร์โทร').replace('oidc.', ''); this.user = u.isAnonymous ? null : { id: u.uid, name: word(u.displayName, 16), via: via[0]?.toUpperCase() + via.slice(1) };
      if (this.live && was && was !== u.uid) { await this.leave(); this.join().catch(() => 0); }
      const mine = db.ref(D, 'users/' + u.uid), s = await db.get(mine).catch(() => null); if (this.uid !== u.uid) return;
      if (s && this.user) { this.saver = d => db.set(mine, d); if (s.exists()) { this.kept = true; this.merge(s.val()); } this.save({}); } this.change();
    };
    const link = async (join, fresh) => {                                          // a guest who signs up keeps the same player
      const u = auth.currentUser; if (!u?.isAnonymous) return fresh();
      try { await join(u); } catch (e) { if (/credential-already-in-use|account-exists/.test(e.code)) return fresh(); throw e; } await seen(auth.currentUser);
    };
    this.signIn = async (id, f = {}) => {
      if (all[id]) { const p = all[id][1](); return link(u => au.linkWithPopup(u, p), () => au.signInWithPopup(auth, p)); }
      if (id === 'email') return f.new ? link(u => au.linkWithCredential(u, au.EmailAuthProvider.credential(f.email, f.pass)), () => au.createUserWithEmailAndPassword(auth, f.email, f.pass)) : au.signInWithEmailAndPassword(auth, f.email, f.pass);
      if (id === 'reset') return au.sendPasswordResetEmail(auth, f.email);
      if (id === 'phone') { this.cap?.clear(); this.cap = new au.RecaptchaVerifier(auth, f.box, { size: 'invisible' }); this.sms = await au.signInWithPhoneNumber(auth, f.phone, this.cap); return; }
      if (id === 'code') return this.sms.confirm(f.code);
    };
    this.signOut = async () => { await this.leave(); await au.signOut(auth); this.data = {}; write({}); location.reload(); };       // the next person on this device starts clean

    /* the shared town */
    this.leave = async () => 0;
    this.join = async () => {
      if (!auth.currentUser) await au.signInAnonymously(auth); const uid = auth.currentUser.uid, heard = new Map(); let n = 1;
      for (; n < 60; n++) { const s = await db.get(db.query(db.ref(D, 'live/t' + n), db.limitToFirst(TOWN))); if (s.size < TOWN) break; }
      const room = db.ref(D, 'live/t' + n), me = db.ref(D, `live/t${n}/${uid}`), drop = k => { heard.delete(k); this.others.delete(k); };
      const see = s => { const v = s.key !== uid && clean(s.val()); if (!v) return; heard.set(s.key, performance.now()); this.others.set(s.key, v); };
      await db.onDisconnect(me).remove(); this.town = n; this.live = true; this.put = v => db.set(me, { ...v, at: db.serverTimestamp() });
      const off = [db.onChildAdded(room, see), db.onChildChanged(room, see), db.onChildRemoved(room, s => drop(s.key))], sweep = setInterval(() => { for (const [k, t] of heard) if (performance.now() - t > QUIET) drop(k); }, 3000);
      this.leave = async () => { clearInterval(sweep); off.forEach(f => f()); this.put = null; this.live = false; this.others.clear(); this.leave = async () => 0; await db.remove(me).catch(() => 0); }; this.change();
    };
    au.onAuthStateChanged(auth, seen);
  }

  /* ---------- both ---------- */
  /** Where I am now. Call it every frame: it goes out a few times a second, and only when something changed. */
  send(s) {
    const t = performance.now(); if (t - (this.last || 0) < this.every || !(this.room || this.put)) return; const j = JSON.stringify(s); if (j === this.old && t - this.last < 4000) return;
    this.last = t; this.old = j; if (this.room) this.room.presence({ g: s }).catch(() => 0); else this.put(s).catch(() => 0);
  }
  /** Progress from the account joins what this browser has; nobody loses coins or places. */
  merge(d) {
    const a = this.data, max = (k, top) => Math.max(num(a[k], 0, top), num(d[k], 0, top)), seen = [...new Set([a.seen, d.seen].flatMap(v => Array.isArray(v) ? v : []))].filter(x => typeof x === 'string').slice(0, 99);
    this.data = { name: word(a.name, 16) || word(d.name, 16), char: /^[mf][1-5]$/.test(a.char) ? a.char : /^[mf][1-5]$/.test(d.char) ? d.char : 'm1', tint: num(a.tint ?? d.tint, 0, 15) | 0, coins: max('coins', 9999999), jobs: max('jobs', 99999), seen }; this.rev++; this.change();
  }
  save(d) {
    Object.assign(this.data, d); write(this.data); clearTimeout(this.wait); if (!this.saver) return;
    this.wait = setTimeout(() => { const { name = '', char = 'm1', tint = 0, coins = 0, jobs = 0, seen = [] } = this.data; this.saver?.({ name, char, tint, coins, jobs, seen }).then(() => { if (!this.kept) { this.kept = true; this.change(); } }, () => 0); }, 1500);
  }
}
