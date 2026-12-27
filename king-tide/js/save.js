// Saved progress. Stored in the browser; every read and write is allowed to fail quietly.
import { G } from './state.js';
const KEY = 'king-tide-save-1';
export const fresh = () => ({ v: 1, money: 60, done: [], boats: [], jumps: {}, crates: 0, outfits: [0], outfit: 0, has: { fist: 1 }, ammo: { pistol: 0, smg: 0, cracker: 0 }, mag: { pistol: 0, smg: 0 }, armor: 0, hp: 100, x: null, z: null, yaw: 0, time: 17.9, day: 1, races: {}, taxi: 0, courier: 0, sold: 0, mods: {}, station: 0, tideKey: false, stats: { ko: 0, km: 0, boatKm: 0, jump: 0, pinched: 0, out: 0, smashed: 0, earned: 0, time: 0, top: 0 }, seen: {}, set: {} });
export const settings = () => ({ quality: 'auto', music: .7, sfx: .8, sens: 1, invert: false, calm: null, easy: false, steer: 'stick', subs: true, lang: 'en' });
let mem = null, memSet = null;
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 1) { const f = fresh(); return { ...f, ...s, stats: { ...f.stats, ...s.stats }, ammo: { ...f.ammo, ...s.ammo }, mag: { ...f.mag, ...s.mag } }; } } catch { } return mem; }
export function store(s) { mem = s; try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export function wipe() { mem = null; try { localStorage.removeItem(KEY); } catch { } }
export function loadSet() { try { return { ...settings(), ...JSON.parse(localStorage.getItem(KEY + '-set') || '{}') }; } catch { return memSet || settings(); } }
export function storeSet(s) { memSet = s; try { localStorage.setItem(KEY + '-set', JSON.stringify(s)); } catch { } }
/** Copy live values into the save and write it. */
export function snapshot() {
  const s = G.save, p = G.player; if (!s || !p) return s; s.has = { ...p.has }; s.ammo = { ...p.ammo }; s.mag = { ...p.magN }; s.armor = p.armor; s.hp = Math.max(30, p.hp); s.time = G.env.time; s.day = G.env.day; s.outfit = p.outfitN || 0; if (!G.story?.active && p.state !== 'down' && p.alive) { const b = p.pos(); if (p.state === 'foot' || p.state === 'drive' && !p.car.s.boat) { s.x = b.x; s.z = b.z; s.yaw = b.yaw; } } return s;
}
export function autosave() { const s = snapshot(); if (s) store(s); }
