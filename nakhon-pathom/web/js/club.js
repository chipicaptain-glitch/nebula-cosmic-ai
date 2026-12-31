// Everything between players beyond walking about: names with a password, friends, the list of servers, and what the admins may do.
// What is allowed is decided by firebase/database.rules.json, never here: a page can be changed by whoever opens it, the rules cannot.
import { CALLS, STOP, called, lasts } from './calls.js';
import { abroad, home } from './areas.js';
export const MAIL = '@nakhon-game.firebaseapp.com', OWNER = 'DneSQactdUYkNG8LBm0VzqsBrO02';                              // names sign in through an address made from the name; no letter is ever sent to it
const STAFF = { [OWNER]: 'กัปตัน', Lck90NbKS9d8IRaykDZDBJWzpWz2: 'Admin1', '1nJ96dwWpKdSf8eludflyIRyMJN2': 'Admin2', fFT99GLlUsf7bpoL7kakMRc7cI62: 'Admin3' };       // account ids only; the passwords live in Firebase Authentication
export const tidy = n => String(n || '').normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16), key = async n => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tidy(n).replace(/ /g, '').toLowerCase()))), b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
/** Names that would make people think an admin is talking. The rules say the same. */
export const FAKE = /^ *(กัปตัน|admin *\d*|แอดมิน.*|owner) *$/i, isTown = c => /^t\d{1,2}$/.test(c);
const fail = code => { throw Object.assign(Error(code), { code }); }, denied = e => /permission/i.test((e?.code || '') + (e?.message || '')), num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
export const SKIES = ['sun', 'cloud', 'rain', 'storm', 'fog', 'snow'];

export function club(net, { db, D, au, auth, now, enter, again }) {
  const ref = p => p ? db.ref(D, p) : db.ref(D), at = db.serverTimestamp, read = async p => (await db.get(ref(p))).val(), tell = (k, v) => net.heard?.(k, v), real = () => auth.currentUser && !auth.currentUser.isAnonymous ? auth.currentUser.uid : fail('need/account'), SAW = Date.now();
  Object.assign(net, { v2: null, v3: null, admin: null, staff: new Map(), world: { w: 'sun', h: -1, y: 0 }, ban: {}, pals: new Map(), asks: new Map(), now });
  let offs = [], tuned = '', desk_ = false; const seats = new Map(), on = (p, f, bad) => { const o = db.onValue(ref(p), s => f(s.val(), s), e => bad?.(e)); offs.push(o); return o; };

  /* ---------- names with a password ---------- */
  const named = f => { const n = tidy(f); if (n.length < 2) fail('name/short'); return n; };
  net.nameIn = async (name, pass) => { const n = named(name); await net.signIn('email', { email: await key(n) + MAIL, pass }); };
  net.nameUp = async (name, pass) => {
    const n = named(name); if (FAKE.test(n)) fail('name/staff'); if (String(pass).length < 6) fail('auth/weak-password'); const k = await key(n), me = await enter(), held = await read('names/' + k).catch(() => null); if (held && held.u !== me) fail('name/taken'); net.pending = n;
    try { await net.signIn('email', { email: k + MAIL, pass, new: true }); } catch (e) { if (e.code === 'auth/email-already-in-use') fail('name/taken'); throw e; } await au.updateProfile(auth.currentUser, { displayName: n }).catch(() => 0); await claim();
  };
  /** An admin's real password at Firebase is the first code and the typed one together, so knowing only one of them opens nothing, from this page or from anywhere else. */
  const both = (code, pass) => code ? code + ':' + pass : pass;
  net.bossIn = async (name, code, pass) => net.signIn('email', { email: await key(named(name)) + MAIL, pass: both(code, pass) });
  net.newPass = async (old, pass, code) => { const u = auth.currentUser; if (String(pass).length < 6) fail('auth/weak-password'); old = both(code, old); pass = both(code, pass); await au.reauthenticateWithCredential(u, au.EmailAuthProvider.credential(u.email, old)); await au.updatePassword(u, pass); };
  /** Keep my name for me, so friends can find it. */
  const claim = async () => { const u = auth.currentUser; if (!u || u.isAnonymous || !net.v2) return; const n = net.user?.named ? net.user.name : tidy(net.data.name); if (n.length < 2 || FAKE.test(n) && !net.admin) return; const k = await key(n); let was = ''; try { was = localStorage.getItem('npt-nk') || ''; } catch { } const got = await db.set(ref('names/' + k), { u: u.uid, n }).then(() => 1, () => 0); if (!got) return; if (was && was !== k && !net.user?.named) db.remove(ref('names/' + was)).catch(() => 0); try { localStorage.setItem('npt-nk', k); } catch { } };
  /** What I am called where others can see it. */
  net.fair = n => FAKE.test(n || '') && !net.admin ? 'ผู้เล่น' : tidy(n) || 'ผู้เล่น';

  net.fairOf = (id, n) => FAKE.test(n || '') && !net.staff.has(id) ? 'ผู้เล่น' : n;

  /* ---------- listening: starts when somebody is signed in, guests too ---------- */
  const tune = uid => {
    if (tuned === uid) return; offs.forEach(f => f()); offs = []; for (const f of seats.values()) f(); seats.clear(); net.pals.clear(); net.asks.clear(); net.staff.clear(); net.admin = null; net.ban = {}; net.pass.clear(); net.apps.clear(); desk_ = false; tuned = uid; if (!uid) return;
    on('world', w => { net.world = { w: SKIES.includes(w?.w) ? w.w : 'sun', h: num(w?.h, -1, 24, -1), y: num(w?.y, 0, 2) | 0 }; if (net.v2 !== true) { net.v2 = true; rest(uid); } tell('world', net.world); net.change(); }, e => { if (denied(e)) { net.v2 = false; net.admin = STAFF[uid] ? { n: STAFF[uid], r: 'wait' } : null; net.change(); } });
    if (net.v2) rest(uid);
  };
  /** Who asks to be let into a job; only an admin may read that. */
  const desk = () => { if (desk_ || !net.admin || net.admin.r === 'wait' || !net.v3) return; desk_ = true; on('apply', L => { for (const k of [...net.apps.keys()]) if (!L?.[k]) net.apps.delete(k); for (const [k, v] of Object.entries(L || {})) { const o = { n: FAKE.test(v?.n) ? 'ผู้เล่น' : tidy(v?.n) || 'ผู้เล่น', j: String(v?.j), t: tidy2(v?.t, 80), x: num(v?.x, 0, 99999) | 0, at: num(v?.at, 0, 9e15) }, had = net.apps.get(k); net.apps.set(k, o); if (!had) tell('apply', o); } net.change(); }, () => { desk_ = false; }); };
  const rest = uid => {
    on('quiz', v => { if (net.v3 !== true) { net.v3 = true; later(uid); net.save({}); desk(); net.change(); } if (v?.k && now() - v.at < 20000 && v.at > SAW - 6000 && v.at > asked_) { asked_ = v.at; tell('quiz', { k: v.k, q: num(v.q, 0, 999) | 0, n: tidy(v.n), at: v.at }); } }, e => { if (denied(e)) { net.v3 = false; net.change(); } });
    const fresh = (v, ms) => v && now() - v.at < ms && v.at > SAW - 6000, once = (k, ms) => { let last = 0; return v => { if (!fresh(v, ms) || v.at <= last) return; last = v.at; tell(k, v); }; };
    on('admins', L => { net.staff.clear(); for (const [u, a] of Object.entries(L || {})) if (a?.r !== 'off') net.staff.set(u, { n: tidy(a?.n), r: a?.r }); const was = net.admin; net.admin = net.staff.get(uid) || null; if (STAFF[uid]) for (const u of uid === OWNER ? Object.keys(STAFF) : [uid]) if (!L?.[u]) db.set(ref('admins/' + u), { n: STAFF[u], r: u === OWNER ? 'owner' : 'admin' }).catch(() => 0); if (!was !== !net.admin) claim(); desk(); net.change(); });
    on('say', once('say', 12000)); on('drop', once('drop', 60000)); { const ask = once('meet', 45000); let last = 0; on('meet', v => { v = v && home({ ...v, x: num(v.x, -6e4, 6e4), z: num(v.z, -6e4, 6e4) }); const k = v && called(v.t); if (!k) return ask(v); if (!(v.at > last) || now() - v.at > lasts(k) * 1000) return; last = v.at; tell('storm', { k, n: tidy(v.n), at: v.at, p: String(v.p), x: v.x, z: v.z }); }); } { const P = Object.fromEntries(['rain', 'gold', 'box', 'fire'].map(k => [k, once('party', k === 'fire' ? 30000 : 90000)])); on('party', v => { for (const k in P) if (v?.[k]) P[k]({ ...v[k], k }); }); }
    offs.push(db.onChildAdded(ref('gift/' + uid), s => { const v = s.val(); db.remove(s.ref).then(() => tell('gift', { c: num(v?.c, 0, 1e6) | 0, i: String(v?.i || ''), n: tidy(v?.n) }), () => 0); }, () => 0));
    on('ban/' + uid, b => { const was = net.ban.t > now(), had = net.ban; net.ban = { t: num(b?.t, 0, 9e15), m: num(b?.m, 0, 9e15), c: num(b?.c, 0, 9e15), w: num(b?.w, 0, 9e15), r: tidy2(b?.r, 40), by: tidy(b?.b) }; if (net.ban.c > now() && net.ban.c !== had.c) tell('tow', net.ban); if (net.ban.w && net.ban.w !== had.w) tell('warn', net.ban); if (net.ban.t > now()) { if (!was) tell('ban', net.ban); if (net.live) again(true); } tell('hush', net.ban.m > now()); net.change(); }, () => 0);
    on('asks/' + uid, L => { for (const k of [...net.asks.keys()]) if (!L?.[k]) net.asks.delete(k); for (const [k, v] of Object.entries(L || {})) if (!net.asks.has(k)) { net.asks.set(k, { n: net.staff.has(k) ? net.staff.get(k).n : FAKE.test(v?.n) ? 'ผู้เล่น' : tidy(v?.n) || 'ผู้เล่น' }); tell('ask', net.asks.get(k)); } tell('pals'); }, () => 0);
    on('friends/' + uid, L => {
      for (const [k, f] of seats) if (!L?.[k]) { f(); seats.delete(k); net.pals.delete(k); }
      for (const k of Object.keys(L || {}).slice(0, 60)) if (!seats.has(k)) { const o = { n: 'เพื่อน', c: 'm1', p: '', on: false }; net.pals.set(k, o); read('who/' + k).then(w => { if (w) { o.n = tidy(w.n) || 'เพื่อน'; o.c = w.c; tell('pals'); } }, () => 0); let first = true; seats.set(k, db.onValue(ref('seat/' + k), s => { const v = s.val(), was = o.on; o.p = isTown(v?.p) || /^[a-z0-9]{6}$/.test(v?.p) ? v.p : ''; o.on = !!o.p; if (o.on && !was && !first) { read('who/' + k).then(w => { if (w) { o.n = tidy(w.n) || o.n; o.c = w.c; } tell('friend', o); }, () => 0); } first = false; tell('pals'); }, () => 0)); } tell('pals');
    }, () => 0);
    if (net.live) here(net.town_, true);
  };
  let asked_ = 0;
  /** What came with the third set of rules. */
  const later = uid => {
    on('pass/' + uid, L => { const was = new Set(net.pass); net.pass.clear(); for (const k of Object.keys(L || {})) net.pass.add(k); tell('pass', [...net.pass].filter(k => !was.has(k) && L[k].at > SAW)); net.change(); }, () => 0);
    offs.push(db.onChildAdded(ref('dm/' + uid), s => { const v = s.val(); db.remove(s.ref).then(() => tell('mail', { f: String(v?.f || ''), n: tidy(v?.n) || 'เพื่อน', t: tidy2(v?.t, 120), at: num(v?.at, 0, 9e15) }), () => 0); }, () => 0));      // shortcut: whichever device is open first gets the message; keep a copy per device when people play on two
    on('apply/' + uid, v => { net.applied = v?.j || ''; tell('applied'); }, () => 0);
  };
  /** Ask the admins for a job, or take the question back. */
  net.apply = async (j, t = '') => { const me = real(); if (net.v3 !== true) fail('rules'); await (j ? db.set(ref('apply/' + me), { n: net.fair(net.data.name), j, t: String(t).slice(0, 80), x: net.data.xp?.[j === 'pol' ? 'cop' : j] || 0, at: at() }) : db.remove(ref('apply/' + me))); };
  /** A message to one friend. */
  net.write = async (id, t) => { const me = real(); if (net.v3 !== true) fail('rules'); await db.set(db.push(ref('dm/' + id)), { f: me, n: net.fair(net.data.name), t, at: at() }); };
  /** Where friends can find me. */
  const here = (p, in_) => { net.town_ = p; if (!net.v2 || !tuned) return; const me = ref('seat/' + tuned); if (!in_) { db.remove(me).catch(() => 0); return; } db.onDisconnect(me).remove().catch(() => 0); db.set(me, { p, at: at() }).catch(() => 0); db.set(ref('who/' + tuned), { n: net.fair(net.data.name), c: net.data.char || 'm1' }).catch(() => 0); claim(); };

  /* ---------- friends ---------- */
  net.find = async name => { const n = named(name), r = await read('names/' + await key(n)); return r && { id: r.u, n: tidy(r.n) }; };
  net.accept = async id => { const me = real(); await db.update(ref(''), { [`friends/${me}/${id}`]: at(), [`friends/${id}/${me}`]: at(), [`asks/${me}/${id}`]: null }); };
  net.refuse = id => db.remove(ref(`asks/${real()}/${id}`)); net.part = async id => { const me = real(); await db.update(ref(''), { [`friends/${me}/${id}`]: null, [`friends/${id}/${me}`]: null }); };
  /** Ask somebody to be friends; if that player asked first, it is a yes. */
  net.ask = async id => { const me = real(); if (id === me) fail('friend/self'); if (net.pals.has(id)) fail('friend/already'); if (net.asks.has(id)) { await net.accept(id); return 'yes'; } await db.set(ref(`asks/${id}/${me}`), { n: net.fair(net.data.name), at: at() }); return 'sent'; };

  /* ---------- the list of servers ---------- */
  const heads = (v, ms) => Object.values(v || {}).filter(o => now() - (o?.at || 0) < ms).length;
  net.servers = async (TOWN, STALE) => {
    const towns = [], count = async n => heads((await db.get(db.query(ref('live/t' + n), db.limitToFirst(40)))).val(), STALE); for (let n = 1; n < 7; n++) { const c = await count(n); if (n > 1 && !c && towns[n - 2].c < TOWN) break; towns.push({ code: 't' + n, n: 'เมืองรวม ' + n, c, x: TOWN }); if (!c) break; } if (!net.v2) return { towns, open: [] };
    const L = []; (await db.get(db.query(ref('list'), db.orderByChild('at'), db.limitToLast(30)))).forEach(s => { const v = s.val(); if (/^[a-z0-9]{6}$/.test(s.key)) L.push({ code: s.key, n: tidy2(v.n), x: num(v.x, 2, 16, 16) | 0, b: FAKE.test(v.b || '') && !['กัปตัน', 'Admin1', 'Admin2', 'Admin3'].includes(v.b) ? 'ผู้เล่น' : tidy(v.b) || 'ผู้เล่น', at: v.at }); });
    const C = await Promise.all(L.map(o => read('slots/' + o.code).then(v => heads(v, STALE), () => 0))); L.forEach((o, i) => { o.c = C[i]; }); return { towns, open: L.filter(o => o.c || now() - o.at < 7 * 864e5).sort((a, b) => b.c - a.c || b.at - a.at) };
  };
  const tidy2 = (n, k = 0) => String(n || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, k || 20) || (k ? '' : 'เซิร์ฟ');

  /* ---------- the admins' desk ---------- */
  const cast = (p, v = {}) => db.set(ref(p), { ...v, n: net.admin.n, at: at() }), mark = async (id, n, p) => { const b = await read('ban/' + id).catch(() => null) || {}, v = { t: b.t || 0, m: b.m || 0, ...net.v3 ? { c: b.c || 0, w: b.w || 0, r: b.r || '' } : {}, ...p }; if (!net.v3) delete v.r; await db.set(ref('ban/' + id), { ...v, n: tidy(n) || 'ผู้เล่น', b: net.admin.n, at: at() }); };
  net.boss = {
    say: t => cast('say', { t: String(t).replace(/\s+/g, ' ').trim().slice(0, 120), u: tuned }), world: p => cast('world', { ...net.world, ...p }), drop: (c, i) => cast('drop', { ...c ? { c } : {}, ...i ? { i } : {} }), give: (id, c, i) => cast(`gift/${id}/${db.push(ref('gift/' + id)).key}`, { ...c ? { c } : {}, ...i ? { i } : {} }), quiz: q => cast('quiz', { k: 'quiz', q }), party: k => cast('party/' + k), meet: o => cast('meet', abroad(o)), storm: (k, p, x, y, z) => cast('meet', { p, ...abroad({ x, z }), y: Math.min(60, y), t: k === 'stop' ? STOP : CALLS[k].t }),
    out: (id, n, min, r = '') => mark(id, n, { t: Math.round(now() + min * 6e4), r }), hush: (id, n, min, r = '') => mark(id, n, { m: Math.round(now() + min * 6e4), r }), tow: (id, n, min, r = '') => mark(id, n, { c: Math.round(now() + min * 6e4), r }), warn: (id, n, r) => mark(id, n, { w: Math.round(now()), r }),
    grant: async (id, n, j) => { await db.set(ref(`pass/${id}/${j}`), { n: tidy(n) || 'ผู้เล่น', b: net.admin.n, at: at() }); if (net.apps.get(id)?.j === j) await db.remove(ref('apply/' + id)); }, deny: id => db.remove(ref('apply/' + id)), revoke: (id, j) => db.remove(ref(`pass/${id}/${j}`)), holders: async () => Object.entries(await read('pass') || {}).flatMap(([id, L]) => Object.entries(L || {}).map(([j, v]) => ({ id, j, n: tidy(v?.n) || 'ผู้เล่น', b: tidy(v?.b) }))), lift: id => db.remove(ref('ban/' + id)), bans: async () => Object.entries(await read('ban') || {}).filter(([, b]) => b.t > now() || b.m > now() || b.c > now()).map(([id, b]) => ({ id, n: tidy(b.n), t: b.t || 0, m: b.m || 0, c: b.c || 0, r: tidy2(b.r, 40), b: tidy(b.b) })),
    close: async c => { await db.remove(ref('list/' + c)); await db.remove(ref('servers/' + c)); }, trust: (id, yes) => db.set(ref('admins/' + id), { n: STAFF[id], r: yes ? 'admin' : 'off' }), team: async () => { const L = await read('admins') || {}; return Object.entries(STAFF).filter(([u]) => u !== OWNER).map(([id, n]) => ({ id, n, on: L[id]?.r !== 'off' })); },
  };
  return { tune, here, claim };
}
