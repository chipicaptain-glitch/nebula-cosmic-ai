// Saved progress on several devices, against a stand-in for the player's private store. The clock is a pretend one, so this takes no time.
import { mock } from 'node:test';
import { G } from '../js/state.js';
import { cloud } from '../js/cloud.js';
import { KEY, fresh, load, store, keep, wipe, onStore } from '../js/save.js';

mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1.7e12 });
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('PROBLEM', m); } };
const settle = async () => { for (let i = 0; i < 25; i++) await Promise.resolve(); };
const pass = async s => { for (let t = 0; t < s * 1000; t += 250) { mock.timers.tick(250); await settle(); } };

/** One private document, seen by several devices. */
class Store {
  constructor() { this.v = null; this.subs = new Set(); this.writes = 0; this.now = 0; this.most = 0; this.fail = null; this.lag = 200; this.silent = false; }
  /** Everything a device hears, it hears with its own browser storage in place. */
  see(f, o = {}) { const v = o.v === undefined ? this.v : o.v, was = inHand; f.dev?.wake(); f({ exists: !!v, data: () => v ? structuredClone(v) : undefined, metadata: { fromCache: !!o.cache, hasPendingWrites: !!o.pending } }); was?.wake(); }
  tell() { for (const f of this.subs) this.see(f); }
  api(o = {}) {
    const S = this, doc = {
      onSnapshot(f, e) { f.dev = inHand; if (o.cached) S.see(f, { v: o.cached, cache: true }); if (S.silent) return () => { }; setTimeout(() => { if (o.deny) return e({ code: o.deny }); S.subs.add(f); S.see(f); }, o.slow || S.lag); return () => S.subs.delete(f); },
      async set(v) { S.now++; S.most = Math.max(S.most, S.now); S.writes++; v = structuredClone(v); for (const f of S.subs) if (o.echo) S.see(f, { v, pending: true }); await new Promise(r => setTimeout(r, S.lag)); S.now--; if (S.fail) throw { code: S.fail }; S.v = v; if (o.killed) return new Promise(() => { }); S.tell(); },
    };
    return { use: async k => k === 'db' ? { doc: p => { ok(/^data\/users\/u1\/[\w-]+$/.test(p), 'private path ' + p); return doc; } } : k === 'user' ? { id: async () => 'u1' } : null };
  }
}
let inHand = null;
class Device {
  constructor(name) { this.name = name; this.box = new Map(); this.playing = false; }
  /** Load the page on this device. */
  async open(claude, o = {}) {
    this.wake(); this.news = 0; this.prefs = { lang: this.lang || 'en' }; globalThis.claude = claude; const box = this.box; globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } }; wipe(); this.wake(); this.box = box; this.playing = G.playing = false;
    this.c = new cloud.constructor(); this.c.link({ changed: () => this.news++, prefs: () => this.prefs, usePrefs: o.usePrefs }, o.memo); await settle(); return this;
  }
  /** From here on, this is the device in the player's hands. */
  wake() { inHand = this; const b = this.box; globalThis.localStorage = { getItem: k => b.has(k) ? b.get(k) : null, setItem: (k, v) => b.set(k, String(v)), removeItem: k => b.delete(k) }; if (this.c) onStore(() => this.c.push()); G.playing = this.playing; }
  /** Carry on, or start afresh, and earn some money. */
  play(money, fromNew) { this.wake(); const s = !fromNew && load() || fresh(); this.playing = G.playing = true; s.money = money; store(s); return s; }
  get money() { this.wake(); return load()?.money; }
}
const away = async (d, s) => { d.wake(); await pass(s); };

{ // a page with no store at all
  const d = await new Device('plain').open(undefined); d.play(100); await pass(20); ok(d.c.state === 'off' && d.money === 100, 'works without a store'); let r = 0; d.c.settled(5000).then(() => r = 1); await settle(); ok(r, 'nothing to wait for');
}
{ // signed out: the store is not offered
  const d = await new Device('guest').open({ use: async () => null }); await pass(1); ok(d.c.state === 'off', 'signed out'); d.play(5); ok(d.money === 5, 'still saves here');
}
const S = new Store(), A = new Device('A'), B = new Device('B');
{ // first visit, then the same player on a second device, then back
  await A.open(S.api({ echo: 1 })); ok(A.c.state === 'wait', 'waiting'); await pass(1); ok(A.c.state === 'on' && !S.writes, 'an empty store is not filled by just looking'); A.play(200, true); await pass(4); ok(S.v?.save.money === 200, 'first save sent'); const w = S.writes;
  for (let i = 0; i < 40; i++) { A.play(200 + i); await pass(.5); } ok(S.writes - w <= 3, 'a burst of saves is a few writes, not ' + (S.writes - w)); ok(S.most === 1, 'one write at a time'); await pass(15); ok(S.v.save.money === 239, 'the last one arrives'); ok(!A.c.other, 'own echoes are no other device');
  await B.open(S.api()); await pass(1); ok(B.money === 239 && B.c.state === 'on' && B.news > 0, 'second device picks up the game'); B.play(500); await pass(15); ok(S.v.save.money === 500, 'and sends its own progress');
  A.playing = false; await A.open(S.api()); ok(A.money === 239, 'first device still has the old one'); await pass(1); ok(A.money === 500 && !A.c.other, 'first device takes over the newer game by itself');
}
{ // both have moved on: nothing is lost until the player chooses
  S.silent = true; await A.open(S.api()); A.play(610); await pass(5); S.silent = false; await B.open(S.api()); await pass(1); B.play(720); await pass(15); ok(S.v.save.money === 720, 'B sent');
  await A.open(S.api()); await pass(1); ok(A.c.state === 'split' && A.c.other?.money === 720 && A.money === 610, 'both games offered'); A.play(615); await pass(200); ok(S.v.save.money === 720, 'nothing sent before the choice');
  const got = A.c.take(); ok(got.money === 720 && A.money === 720 && A.c.state === 'on' && !A.c.other, 'took the other one'); A.play(730); await pass(15); ok(S.v.save.money === 730, 'and it goes on from there');
}
{ // the other answer: keep this one
  S.silent = true; await B.open(S.api()); B.play(50); await pass(3); S.silent = false; await B.open(S.api()); await pass(1); ok(B.c.state === 'split', 'split again'); B.c.mine(); await pass(5); ok(S.v.save.money === 50 && B.c.state === 'on', 'this one replaced it');
}
{ // a new game started before the store has answered must not wipe an old one
  const C = new Device('C'); S.v.save.money = 9000; S.v.at += 5; await C.open(S.api({ slow: 60000 })); C.play(60, true); await pass(50); ok(S.v.save.money === 9000, 'still waiting'); await pass(20); ok(C.c.state === 'split' && C.c.other.money === 9000 && S.v.save.money === 9000, 'the old game is found and kept'); ok(C.news > 0, 'and the player is told');
}
{ // a copy from an earlier visit is a stopgap, not an answer
  const D = new Device('D'), old = structuredClone(S.v); old.at -= 9; old.save.money = 8000; await D.open(S.api({ cached: old, slow: 5000 })); ok(D.money === 8000 && D.c.state === 'wait', 'shown meanwhile'); await pass(6); ok(D.money === 9000 && D.c.state === 'on', 'then the real one');
}
{ // sent, but the page closed before the answer came back
  await A.open(S.api({ killed: 1 })); await pass(1); A.play(9100); await pass(5); ok(S.v.save.money === 9100, 'arrived'); A.play(9150); await A.open(S.api()); await pass(1); ok(!A.c.other && A.c.state === 'on', 'own save is recognised'); await pass(5); ok(S.v.save.money === 9150, 'and the later one follows');
}
{ // refused, and briefly out of reach
  const V = new Device('viewer'); S.fail = 'invalid_argument'; await V.open(new Store().api()); const T = new Store(); T.fail = 'invalid_argument'; await V.open(T.api()); await pass(1); V.play(77, true); await pass(5); ok(V.c.state === 'off' && V.money === 77, 'refused: this browser only'); const w = T.writes; V.play(78); await pass(300); ok(T.writes === w, 'and it stops asking');
  const U = new Device('train'), R = new Store(); await U.open(R.api()); await pass(1); R.fail = 'unavailable'; U.play(10, true); await pass(12); ok(R.writes >= 2 && !R.v, 'tried again'); R.fail = null; await pass(120); ok(R.v?.save.money === 10, 'gets there in the end'); S.fail = null;
  const X = new Device('x'); await X.open(S.api({ deny: 'revoked' })); await pass(1); ok(X.c.state === 'off', 'taken away');
}
{ // another device saves while this one is in the middle of a game
  await A.open(S.api()); await B.open(S.api()); await pass(1); A.play(9200); await away(A, 15); B.wake(); ok(B.money === 9200, 'a waiting title screen follows along'); B.play(9300); await away(B, 15); ok(A.c.state === 'split' && A.c.other.money === 9300, 'a running game asks first');
}
{ // no storage in the browser at all, and the page is replaced by a new version while playing
  const N = new Device('private'); N.wake = function () { inHand = this; globalThis.localStorage = { getItem() { throw 1; }, setItem() { throw 1; }, removeItem() { throw 1; } }; if (this.c) onStore(() => this.c.push()); G.playing = this.playing; }; const R = new Store(); await N.open(R.api()); await pass(1); N.play(33, true); await pass(4); ok(R.v.save.money === 33, 'sent without local storage'); const memo = N.c.memo(), s = load(); await N.open(R.api(), { memo }); keep(s); N.play(34); await pass(15); ok(!N.c.other && R.v.save.money === 34, 'a new version of the page carries on');
}
{ // settings come along to a browser that has none
  const P = new Device('fresh'); let got = null; A.prefs.lang = 'th'; const R = new Store(); await A.open(R.api()); A.prefs = { lang: 'th' }; await pass(1); A.play(1); await pass(5); await P.open(R.api(), { usePrefs: p => (got = p) }); await pass(1); ok(got?.lang === 'th', 'language carried over');
}
{ // something unreadable in the store is left alone
  const R = new Store(); R.v = { at: 5, save: { v: 99, money: 1 } }; const Q = await new Device('q').open(R.api()); await pass(1); Q.play(3, true); await pass(120); ok(R.v.save.v === 99 && Q.money === 3, 'a save from a newer game is not overwritten');
}
console.log(bad ? `${bad} of ${n} problems` : `cloud OK, ${n} checks`); process.exit(bad ? 1 : 0);
