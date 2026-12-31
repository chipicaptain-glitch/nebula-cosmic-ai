// Who is playing, and where: one small interface over three homes for the game.
//   Claude page   sign-in is the visitor's own Claude account, other players come through the page's live room
//   own website   Firebase: Google, Facebook, Apple, e-mail, phone ... (only when config.js is filled in)
//   anywhere      guest, progress kept in this browser
// Names, friends, the server list and the admins are in club.js; the microphone is in voice.js.
import { club, MAIL, isTown, tidy } from './club.js';
import { signIn, atLeast } from './signed.js';
import { abroad, home, town } from './areas.js';
export const FAR = 60000;                                   // metres from the great stupa; districts further out are part of the same world
const KEY = 'npt-game', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; } };
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, word = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, n) : '';
/** Everything another player sends is checked before it is used. */
const fits = (r, v) => typeof v === 'string' && r.test(v) ? v : '';
export const clean = p => p && typeof p === 'object' ? home({ n: word(p.n, 16) || 'ผู้เล่น', c: /^[mf][1-5]$/.test(p.c) ? p.c : 'm1', t: num(p.t, 0, 15) | 0, x: num(p.x, -FAR, FAR), y: num(p.y, -5, 300), z: num(p.z, -FAR, FAR), h: num(p.h, -100, 100), a: /^[a-z]{2,6}$/.test(p.a) ? p.a : 'idle', k: /^[a-z]{3,9}$/.test(p.k) ? p.k : '', cc: num(p.cc, 0, 9) | 0, v: num(p.v, -20, 60), s: num(p.s, -1, 1), co: num(p.co, 0, 9999999) | 0, r: /^[a-z]{2,5}$/.test(p.r) ? p.r : '', w: fits(/^[a-z,]{3,60}$/, p.w), no: num(p.no, 1, 99, 7) | 0, e: /^[a-z]{2,6}~[a-z0-9]{3}~[wgf]~[0-9.]{1,7}$/.test(p.e) ? p.e : '', m: word(p.m, 110), b: word(p.b, 24), mi: num(p.mi, 0, 2) | 0, qz: num(p.qz, 0, 999) | 0, l: fits(/^[0-9a-z]{1,40}$/, p.l), d: fits(/^[0-9a-z]{1,24}$/, p.d), i: fits(/^(c~[0-9a-z]{3}~(cop|aid|fire)|g~[0-9a-z]{3})$/, p.i), g: word(p.g, 20), hp: num(p.hp, -1, 100) | 0, j: fits(/^([0-9A-Za-z-]{1,40}~[pk]|ny~(rocket|lamp|bell)~[0-9]{1,2})~[0-9a-z]{1,6}$/, p.j), sv: /^[a-z0-9]{6}$/.test(p.sv) ? p.sv : '' }) : null;
/** What the first version of the database rules allows; used until the new rules are pasted in. */
const FIRST = ['n', 'c', 't', 'x', 'y', 'z', 'h', 'a', 'k', 'cc', 'v', 's', 'co'], only = (o, L) => Object.fromEntries(L.filter(k => k in o).map(k => [k, o[k]])), denied = e => /permission/i.test((e?.code || '') + (e?.message || ''));
const cut = (s, n) => { while (s.length > n) s = s.slice(0, Math.max(0, s.lastIndexOf(','))); return s; };
/** The same player as the second set of rules knows one: until the owner pastes the third, nothing newer may be sent, or the whole message is refused. */
const before = ({ b, l, d, i, j, g, hp, qz, tr, ...o }) => ({ ...o, w: cut(o.w || '', 28), ...o.m ? { m: o.m.slice(0, 66) } : {} }), kept = ({ look, tune, bag, gang, st, ...o }) => ({ ...o, own: cut(o.own || '', 120), got: cut(o.got || '', 120), worn: cut(o.worn || '', 28) });
export const CODE = /^[a-z0-9]{6}$/, fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
export const rooms = s => String(s || '').split(';').map(r => r.split('|')).filter(([c]) => CODE.test(c)).map(([c, n]) => [c, word(n, 20) || 'เซิร์ฟ']);

const TOWN = 16, QUIET = 15000, STALE = 45000, nap = ms => new Promise(r => setTimeout(r, ms)), FINAL = /^(gone|ban|full)$/; export { TOWN };                                                 // players in one town; ms without news before somebody counts as gone

export class Net {
  constructor(change) { this.change = change; this.mode = 'guest'; this.user = null; this.providers = []; this.others = new Map(); this.data = read(); this.live = false; this.kept = false; this.rev = 0; this.every = 110; this.server = null; this.hope = false; this.want = null; this.tries = 0; this.why = ''; this.past = new Set(); this.pals = new Map(); this.asks = new Map(); this.ban = { t: 0, m: 0, c: 0, w: 0 }; this.pass = new Set(); this.apps = new Map(); this.staff = new Map(); this.admin = null; this.world = { w: 'sun', h: -1, y: 0 }; this.now = () => Date.now(); this.fair = n => n; this.fairOf = (id, n) => n; this.town = 0; }
  async start() {
    if (window.claude?.use) { this.claude(); return; }
    let c = null; try { c = (await import('../config.js')).default; } catch { }
    if (!c?.firebase?.apiKey) return; this.hope = true;
    for (let i = 1; ; i++) try { await this.firebase(c); this.ready?.(); return; } catch (e) { console.error(e); this.mode = 'guest'; this.tries = i; this.why = 'net'; this.change(); if (i > 4) return; await nap(i * 1500); }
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
      room.onPeers(({ peers }) => { this.others.clear(); for (const p of peers) if (!p.sameTab && p.kind === 'viewer') { const s = clean(p.presence?.g); if (s && s.sv === (this.server?.code || '')) this.others.set(p.peer, s); } }, () => { this.live = false; this.room = null; this.others.clear(); this.change(); });
      room.onConnection(c => { this.live = c; this.change(); });
      const to = (code, name, mine) => { this.server = code ? { code, name, mine, free: false } : null; this.others.clear(); this.old = ''; this.last = 0; this.change(); };
      this.make = async name => { const c = fresh(), n = word(name, 20) || 'เซิร์ฟ'; to(c, n, false); this.keep(c, n); return c; }; this.go = async c => { if (!CODE.test(c)) throw Error('gone'); const n = rooms(this.data.srv).find(r => r[0] === c)?.[1] || 'เซิร์ฟ ' + c; to(c, n, false); this.keep(c, n); }; this.home = async () => to(''); this.change(); this.ready?.();
    }).catch(() => 0);
  }

  /* ---------- on your own website ---------- */
  async firebase(c) {
    const V = `https://www.gstatic.com/firebasejs/${c.version || '13.5.1'}/firebase-`, [app, au, db] = await Promise.all(['app', 'auth', 'database'].map(n => import(V + n + '.js')));
    const A = app.initializeApp(c.firebase), auth = await signIn(au, A, c.firebase), D = db.getDatabase(A); auth.useDeviceLanguage(); this.mode = 'firebase'; this.every = 220;
    if (c.emulator) { au.connectAuthEmulator(auth, c.emulator.auth, { disableWarnings: true }); db.connectDatabaseEmulator(D, ...c.emulator.database); }
    const O = n => { const p = new au.OAuthProvider(n); return p; }, all = { google: ['Google', () => new au.GoogleAuthProvider()], facebook: ['Facebook', () => new au.FacebookAuthProvider()], apple: ['Apple', () => O('apple.com')], microsoft: ['Microsoft', () => O('microsoft.com')], x: ['X', () => new au.TwitterAuthProvider()], github: ['GitHub', () => new au.GithubAuthProvider()], yahoo: ['Yahoo', () => O('yahoo.com')], line: ['LINE', () => O('oidc.line')] };
    this.providers = (c.providers || ['google', 'email', 'guest']).filter(p => all[p] || p === 'email' || p === 'phone').map(p => ({ id: p, name: all[p]?.[0] || (p === 'email' ? 'อีเมล' : 'เบอร์โทร') }));

    /* sign in, sign up, sign out */
    const seen = async u => {
      const was = this.uid; this.uid = u?.uid || null; this.saver = null; this.kept = false; C.tune(this.uid);
      if (!u) { this.user = null; this.change(); return; }
      const via = (u.providerData[0]?.providerId || '').replace('.com', '').replace('password', 'อีเมล').replace('phone', 'เบอร์โทร').replace('oidc.', ''); const named = !!u.email?.endsWith(MAIL); this.user = u.isAnonymous ? null : { id: u.uid, name: tidy(u.displayName || (named ? this.pending : '')), named, via: via[0]?.toUpperCase() + via.slice(1) };
      if (was && was !== u.uid && this.want != null) { this.past.add(was); turn++; if (this.live) await this.leave(); hold(); }
      const mine = db.ref(D, 'users/' + u.uid); let s = null; for (let i = 1; i < 6 && !s && this.uid === u.uid; i++) s = await db.get(mine).catch(() => nap(i * 600)) || null; if (this.uid !== u.uid) return;
      if (s && this.user) { this.saver = d_ => { const d = this.v3 ? d_ : kept(d_); return db.set(mine, !this.v2 && 'ny' in d ? (({ ny, ...o }) => this.plain ? only(o, ['name', 'char', 'tint', 'coins', 'jobs', 'seen']) : o)(d) : this.plain ? only(d, ['name', 'char', 'tint', 'coins', 'jobs', 'seen']) : d).catch(e => { if (!denied(e) || this.plain) throw e; this.plain = true; return this.saver(d); }); }; if (s.exists()) { this.kept = true; this.merge(s.val()); } this.save(named && this.user.name ? { name: this.user.name } : {}); } this.change();
    };
    const swap = f => { const on = this.want != null; if (this.live) this.leave(); return f().finally(() => { if (on && this.want != null) hold(); }); };          // step out of the town before becoming somebody else, so no copy stays behind
    let known = false; const link = async (join, fresh, kind) => {                                          // a guest who signs up keeps the same player
      const u = auth.currentUser; if (!u?.isAnonymous || known) return fresh().then(() => { known = false; });
      try { await join(u); } catch (e) { if (!/credential-already-in-use|account-exists/.test(e.code)) throw e; const k = kind?.credentialFromError?.(e); if (k) return swap(() => au.signInWithCredential(auth, k)); known = true; return fresh().then(() => { known = false; }); } await seen(auth.currentUser);          // no second window when it can be helped: Safari blocks it, and then the next tap goes straight to that account
    };
    this.signIn = async (id, f = {}) => {
      if (all[id]) { const p = all[id][1](); return link(u => au.linkWithPopup(u, p), () => swap(() => au.signInWithPopup(auth, p)), p.constructor); }
      if (id === 'email') return f.new ? link(u => au.linkWithCredential(u, au.EmailAuthProvider.credential(f.email, f.pass)), () => swap(() => au.createUserWithEmailAndPassword(auth, f.email, f.pass))) : swap(() => atLeast(au, auth, () => au.signInWithEmailAndPassword(auth, f.email, f.pass)));
      if (id === 'reset') return au.sendPasswordResetEmail(auth, f.email);
      if (id === 'phone') { this.cap?.clear(); this.cap = new au.RecaptchaVerifier(auth, f.box, { size: 'invisible' }); this.sms = await au.signInWithPhoneNumber(auth, f.phone, this.cap); return; }
      if (id === 'code') return this.sms.confirm(f.code);
    };
    this.signOut = async () => { this.want = null; await this.leave(); await au.signOut(auth); this.data = {}; write({}); location.reload(); };       // the next person on this device starts clean

    /* the shared town. Once somebody is in, they stay in until they say otherwise: a dropped line, a slow phone or a change of account only means trying again */
    let turn = 0, holding = null, skew = 0, second = null; const now = () => Date.now() + skew, here = (L, not) => { let k = 0; L.forEach(s => { if (s.key !== not && !this.past.has(s.key) && now() - (s.val()?.at || 0) < STALE) k++; }); return k; };
    const tab = v => { try { if (v) sessionStorage.setItem('npt-live', v); return sessionStorage.getItem('npt-live'); } catch { return ''; } }, within = (p, ms) => Promise.race([p, nap(ms).then(() => { throw Error('net'); })]);
    db.onValue(db.ref(D, '.info/serverTimeOffset'), s => { skew = s.val() || 0; }); this.leave = async () => 0;
    const enter = async () => { await auth.authStateReady(); if (!auth.currentUser) await au.signInAnonymously(auth); return auth.currentUser.uid; }, C = club(this, { db, D, au, auth, now, enter, again: g => again(g) });
    /** Is this the first code of the admins? Asked of Firebase, by signing in to an account that is nothing else, beside whoever is playing. */
    this.gate = async code => { const B = app.initializeApp(c.firebase, 'gate' + Date.now()), a = au.initializeAuth(B, { persistence: au.inMemoryPersistence }); if (c.emulator) au.connectAuthEmulator(a, c.emulator.auth, { disableWarnings: true }); try { await au.signInWithEmailAndPassword(a, 'gate' + MAIL, code); } catch (e) { throw /credential|wrong-password|user-not-found/.test(e.code) ? { code: 'gate/wrong' } : e; } finally { app.deleteApp(B).catch(() => 0); } };
    /* one account can be open on two screens; the second screen gets a guest pass of its own so the two can see each other */
    const pass = async () => {
      if (!second) { const B = app.initializeApp(c.firebase, 'second'), a = au.initializeAuth(B, { persistence: [au.browserSessionPersistence, au.inMemoryPersistence] }), d = db.getDatabase(B); if (c.emulator) { au.connectAuthEmulator(a, c.emulator.auth, { disableWarnings: true }); db.connectDatabaseEmulator(d, ...c.emulator.database); } second = { a, D: d }; }
      await second.a.authStateReady(); if (!second.a.currentUser) await au.signInAnonymously(second.a); return { D: second.D, who: second.a.currentUser.uid };
    };
    /** One try at getting in. code: a private server. Without one, the first shared town with room. */
    const attempt = async code => {
      const my = ++turn, still = () => { if (my !== turn) throw Error('old'); }, uid = await enter(); still(); if (this.ban?.t > now()) throw Error('out'); const heard = new Map(), town = isTown(code) ? +code.slice(1) : 0; let n = town || 1, meta = null, L = null, q = null, place = null; if (town) code = '';
      if (code) { const s = await db.get(db.ref(D, 'servers/' + code)).catch(e => { throw Error(denied(e) ? 'rules' : 'net'); }); meta = s.val(); if (!meta) throw Error('gone'); if (meta.ban?.[uid]) throw Error('ban'); L = await db.get(db.query(db.ref(D, 'live/' + code), db.limitToFirst(40))); if (here(L, uid) >= (meta.x || TOWN) && !this.admin && meta.o !== uid) throw Error('full'); }
      else for (; n < 60; n++) { L = await db.get(db.query(db.ref(D, 'live/t' + n), db.limitToFirst(40))); if (here(L, uid) < TOWN || this.admin && town) break; if (town) throw Error('full'); }
      still(); let P = { D, who: uid }; const other = L.child(uid).val(); if (this.twin === uid || other && now() - other.at < 12000 && tab() !== uid) { P = await pass(); still(); if (meta?.ban?.[P.who]) throw Error('ban'); }
      if (meta?.x && this.v2) {                                          // a server with a limit: take one of its numbered places, or it is full
        const S = 'slots/' + code + '/s', had = (await db.get(db.ref(P.D, 'slots/' + code))).val() || {}, I = Array.from({ length: meta.x }, (_, i) => i).filter(i => { const o = had['s' + i]; return !o || o.u === P.who || now() - o.at > STALE; }).sort((a, b) => (had['s' + b]?.u === P.who) - (had['s' + a]?.u === P.who));
        for (const i of I) try { const o = db.ref(P.D, S + i); await db.set(o, { u: P.who, i, at: db.serverTimestamp() }); q = i; place = { ref: o, take: () => db.set(o, { u: P.who, i, at: db.serverTimestamp() }).catch(() => 0) }; db.onDisconnect(o).remove().catch(() => 0); break; } catch (e) { if (!denied(e)) throw e; } if (my !== turn) { if (place) db.remove(place.ref).catch(() => 0); throw Error('old'); } if (!place && !this.admin && meta.o !== uid) throw Error('full');
      }
      const who = P.who, at = code || 't' + n, room = db.ref(P.D, 'live/' + at), me = db.ref(P.D, `live/${at}/${who}`), drop = k => { heard.delete(k); this.others.delete(k); }; let sent = null, odd = 0, no = 0;
      const see = s => {
        const r = s.val(); if (s.key === who) { if (sent && r && ['x', 'z', 'h', 'a'].some(k => r[k] !== sent[k])) { if (++odd > 1 && who === uid) { this.twin = uid; again(); } } else odd = 0; return; }
        if (this.past.has(s.key) || s.key === uid && who === uid) return; const v = clean(r); if (!v || now() - (r.at || 0) > STALE) return; heard.set(s.key, performance.now()); this.others.set(s.key, v);
      };
      await db.onDisconnect(me).remove(); still(); tab(who); this.uidNow = who; this.town = n; this.live = this.linked = true; this.why = ''; this.old = ''; this.last = 0; this.server = code ? { code, name: word(meta.n, 20) || 'เซิร์ฟ', mine: meta.o === uid, free: !!meta.f, max: meta.x || TOWN, open: !!meta.p } : null; this.io = { db, D: P.D, who, at }; C.here(at, true); const beat = place && setInterval(place.take, 15000);
      this.put = v => { sent = v; return db.set(me, { ...(this.plain ? only(v, FIRST) : this.v3 ? v : this.v2 ? before(v) : (({ mi, ...o }) => o)(before(v))), n: this.fair(v.n), ...q === null ? {} : { q }, at: db.serverTimestamp() }).then(() => { no = 0; }, e => { if (my !== turn || !denied(e)) return; this.old = ''; no++; if (no === 3 && !code) this.plain = !this.plain; else if (no > 6) again(); }); };
      const off = [...code ? [db.onValue(db.ref(D, 'servers/' + code), s => { const v = s.val(); if (!v || v.ban?.[uid] || v.ban?.[who]) { this.home().catch(() => 0); this.say?.(v ? 'เจ้าของเซิร์ฟให้ออกจากเซิร์ฟนี้แล้ว' : 'เซิร์ฟนี้ถูกปิดแล้ว'); return; } if (this.server?.code === code) { this.server.free = !!v.f; this.server.max = v.x || TOWN; this.server.open = !!v.p; this.server.name = word(v.n, 20) || 'เซิร์ฟ'; this.change(); } }, () => 0)] : [],
        db.onValue(db.ref(P.D, '.info/connected'), s => { const on = s.val() === true; if (on && this.linked === false) { db.onDisconnect(me).remove().catch(() => 0); if (place) { db.onDisconnect(place.ref).remove().catch(() => 0); place.take(); } C.here(at, true); this.old = ''; this.last = 0; } this.linked = on; }), db.onChildAdded(room, see, () => my === turn && again()), db.onChildChanged(room, see, () => 0), db.onChildRemoved(room, s => drop(s.key), () => 0)], sweep = setInterval(() => { for (const [k, t] of heard) if (performance.now() - t > QUIET) drop(k); }, 3000);
      this.leave = async (gone = true) => { turn++; clearInterval(sweep); clearInterval(beat); this.io = null; this.dropped?.(); off.forEach(f => f()); this.put = null; this.live = false; this.others.clear(); this.leave = async () => 0; const od = db.onDisconnect(me).cancel().catch(() => 0); if (gone) { C.here(at, false); await Promise.race([Promise.all([od, db.remove(me), ...place ? [db.remove(place.ref)] : []]).catch(() => 0), nap(1500)]); } }; this.change();
    };
    const hold = () => holding ||= (async () => { let w = 500; while (this.want != null && !this.live) { const code = this.want; try { await within(attempt(code), 12000); } catch (e) { if (this.live) break; if (e.message === 'old') { await nap(60); continue; } turn++; if (code && FINAL.test(e.message)) { this.want = ''; this.server = null; this.say?.('ออกจากเซิร์ฟส่วนตัวแล้ว กลับมาเมืองรวม'); continue; } console.warn('online:', e.message); this.tries++; this.why = e.message === 'out' ? 'out' : denied(e) || e.message === 'rules' ? 'rules' : 'net'; this.change(); await nap(w); w = Math.min(w * 1.8, 10000); } } this.tries = 0; holding = null; })(), again = gone => { this.leave(!!gone); hold(); };
    this.join = (code = '') => { this.want = code; return hold(); }; this.places = () => this.servers(TOWN, STALE);
    /* private servers: whoever has the code may come in; only the owner can change or close one */
    this.make = async (name, max = 0, open = false) => {
      const code = fresh(), n = word(name, 20) || 'เซิร์ฟ', put = async () => db.set(db.ref(D, 'servers/' + code), { n, o: await enter(), at: db.serverTimestamp(), ...this.v2 && max ? { x: max, p: !!open } : {} }); await within(put().catch(e => nap(900).then(put)), 12000).catch(e => { throw Error(denied(e) ? 'rules' : 'net'); });
      if (this.v2 && max && open) await this.show(code, n, max); await this.go(code); return code; };
    this.show = (code, n, x) => db.set(db.ref(D, 'list/' + code), { n, x, b: this.fair(this.data.name), at: db.serverTimestamp() });
    this.go = async code => {
      if (!CODE.test(code) && !isTown(code)) throw Error('gone'); const was = this.want ?? ''; this.want = null; await this.leave(); this.server = null;
      for (let i = 1; ; i++) try { await within(attempt(code), 12000); break; } catch (e) { if (this.live) break; if (FINAL.test(e.message) || i > 3) { turn++; this.want = was; hold(); throw e; } await nap(i * 500); }
      this.want = code; if (this.server) { this.keep(code, this.server.name); if (this.server.open && this.v2) db.set(db.ref(D, `list/${code}/at`), db.serverTimestamp()).catch(() => 0); }
    };
    this.home = async () => { this.want = ''; await this.leave(); this.server = null; await this.join(''); };
    this.set = async p => { const s = this.server; await db.update(db.ref(D, 'servers/' + s.code), p); if (this.v2 && ('p' in p || 'x' in p)) { const open = p.p ?? s.open; open ? await this.show(s.code, s.name, p.x || s.max) : await db.remove(db.ref(D, 'list/' + s.code)); } }; this.kick = id => db.set(db.ref(D, `servers/${this.server.code}/ban/${id}`), true); this.close = async () => { const c = this.server.code; await this.home(); if (this.v2) await db.remove(db.ref(D, 'list/' + c)).catch(() => 0); await db.remove(db.ref(D, 'servers/' + c)); this.drop(c); };
    au.onAuthStateChanged(auth, seen);
  }

  /** May I take this job? Only the third set of rules knows who was let in; before it, and when nobody else is there to ask, everybody may. */
  passed(j) { return this.mode !== 'firebase' || j === 'fire' && this.v3 !== true || !!this.admin || this.pass.has(j); }

  /* ---------- both ---------- */
  /** Where I am now. Call it every frame: it goes out a few times a second, and only when something changed. */
  send(s) {
    const t = performance.now(); if (t - (this.last || 0) < this.every || !(this.room || this.put)) return; s = abroad(s); if (!town && this.put && !this.v3) for (const k of ['x', 'z']) s[k] = Math.min(9000, Math.max(-9000, s[k]));          // the rules before the third set know no place further out
    const j = JSON.stringify(s); if (j === this.old && t - this.last < 4000) return;
    this.last = t; this.old = j; if (this.room) this.room.presence({ g: s }).catch(() => 0); else this.put(s).catch(() => 0);
  }
  /** Servers I have been in, newest first. */
  keep(code, name) { this.save({ srv: [[code, name.replace(/[|;]/g, ' ')], ...rooms(this.data.srv).filter(r => r[0] !== code)].slice(0, 8).map(r => r.join('|')).join(';') }); }
  drop(code) { this.save({ srv: rooms(this.data.srv).filter(r => r[0] !== code).map(r => r.join('|')).join(';') }); }
  /** Progress from the account joins what this browser has. Money can be spent, so for the same account the newer save counts; a guest who signs in keeps the larger sum. */
  merge(d) {
    const a = this.data, id = this.user?.id, same = !!id && a.uid === id && a.at && d.at, gift = !a.uid && !(a.jobs > 0) && num(a.coins, 0, 9999999) <= 300 && !!d.own, top = same ? (a.at >= d.at ? a : d) : gift ? d : null, max = (k, top) => Math.max(num(a[k], 0, top), num(d[k], 0, top)), seen = [...new Set([a.seen, d.seen].flatMap(v => Array.isArray(v) ? v : []))].filter(x => typeof x === 'string').slice(0, 99), list = k => [...new Set([a[k], d[k]].flatMap(v => typeof v === 'string' ? v.split(',') : []))].filter(x => /^[a-z]{2,9}$/.test(x)).slice(0, 60).join(','), each = (k, f, m) => { const o = {}; for (const q of [a[k], d[k]]) for (const [n, v] of Object.entries(q || {})) if (/^[a-z]{2,6}$/.test(n) && num(v, 0, m)) o[n] = n in o ? f(o[n], num(v, 0, m)) : num(v, 0, m); return o; };
    this.data = { name: word(a.name, 16) || word(d.name, 16), char: /^[mf][1-5]$/.test(a.char) ? a.char : /^[mf][1-5]$/.test(d.char) ? d.char : 'm1', tint: num(a.tint ?? d.tint, 0, 15) | 0, coins: top ? num(top.coins, 0, 9999999) : max('coins', 9999999), jobs: max('jobs', 99999), seen, no: num(a.no ?? d.no, 1, 99, 0) | 0, own: list('own'), got: list('got'), worn: typeof (top || a).worn === 'string' ? (top || a).worn : word(d.worn, 60), xp: each('xp', Math.max, 99999), best: { ...each('best', Math.min, 99999), ...(o => Object.fromEntries(['jump', 'drift', 'fish', 'fishes'].filter(k => o[k]).map(k => [k, o[k]])))(each('best', Math.max, 99999)) }, ny: [a.ny, d.ny].map(v => /^[0-9a-z:,-]{1,60}$/.test(v) ? v : '').sort().pop(), ...(o => Object.fromEntries(['look', 'bag', 'gang', 'st', 'tune'].filter(k => o[k]).map(k => [k, o[k]])))({ ...a === top ? d : a, ...top || {}, ...top === d ? {} : a }), srv: [...new Map([...rooms(d.srv), ...rooms(a.srv)])].slice(-8).map(r => r.join('|')).join(';'), at: Math.max(a.at || 0, d.at || 0), uid: id || '' }; if (!this.data.no) delete this.data.no; this.rev++; this.change();
  }
  save(d) {
    Object.assign(this.data, d); if (Object.keys(d).length) this.data.at = Date.now(); if (this.user?.id && this.saver) this.data.uid = this.user.id; write(this.data); clearTimeout(this.wait); if (!this.saver) return;
    this.wait = setTimeout(() => { const { name = '', char = 'm1', tint = 0, coins = 0, jobs = 0, seen = [], no = 0, own = '', got = '', worn = '', xp = {}, best = {}, srv = '', ny = '', look = '', tune = {}, bag = '', gang = '', st = '', at = 0 } = this.data; this.saver?.({ look, tune, bag, gang, st, name, char, tint, coins, jobs, seen, no, own, got, worn, xp, best, srv, ny, at }).then(() => { if (!this.kept) { this.kept = true; this.change(); } }, () => 0); }, 1500);
  }
}
