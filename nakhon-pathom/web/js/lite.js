// How much a device is asked to hold. Tablets and phones close a page that takes too much memory and load it again by themselves,
// so touch devices get smaller pictures, and a page that was closed on us once comes back lighter instead of falling over again.
import * as THREE from 'three';
import { area, town, here } from './areas.js';

const KEY = 'npt-run', PAGE = location.pathname.split('/').pop() || 'index.html', get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, put = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private window */ } };
export const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;          // an iPad with a trackpad says its pointer is fine
const tab = (() => { try { return sessionStorage.npt ||= Math.random().toString(36).slice(2); } catch { return ''; } })();
// a page that closes properly clears its mark; two windows side by side on a computer are not a fall
const s = get(), base = touch ? 1 : 0, fell = !!s.open && s.page === PAGE && (touch || s.tab === tab); let lost = false;
if (!fell) s.falls = 0; else { s.falls = (s.falls || 0) + 1; s.level = Math.min(2, (s.level ?? base) + 1); } s.open = 0; put(s);
/** 0 full pictures, 1 light, 2 lightest */
export const level = Math.min(2, Math.max(base, s.level ?? base)), again = fell;
export const choose = n => { put({ ...get(), level: Math.max(base, n), falls: 0, open: 0 }); location.reload(); }, best = base;

const mark = on => put({ ...get(), page: PAGE, tab, open: on ? Date.now() : 0 });
/** Call when loading begins. Waits for a tap when the page has already been closed twice in a row, so it never goes round in circles. */
export async function begin(ask) {
  if ((s.falls || 0) > 1) await ask();
  mark(!document.hidden); setInterval(() => document.hidden || lost || mark(true), 4000); setTimeout(() => put({ ...get(), falls: 0 }), 120000);          // two good minutes: forget the falls, keep the level
  document.addEventListener('visibilitychange', () => mark(!document.hidden)); addEventListener('pagehide', () => mark(false));
}
/** The picture was taken away by the system: say so and let the person open it again. */
export const guard = (canvas, say) => canvas.addEventListener('webglcontextlost', () => { lost = true; const o = get(); put({ ...o, open: 0, level: Math.min(2, Math.max(base, o.level ?? base) + (document.hidden ? 0 : 1)) }); say(); });

/* ---------- pictures ---------- */
const SIZE = { 'buildings.json': 1676, 'trees.csv': 292, 'roads.json': 413, 'town.json': 377, 'play.json': 9, 'tracks.json': 50 }, WEBP = [{ far: 655, city: 1379, city_mask: 290, temple: 543, temple_mask: 60, palace: 150, palace_mask: 25 }, { far: 265, city: 392, city_mask: 185, temple: 222, temple_mask: 52, palace: 53, palace_mask: 16 }];
/** Fetches the town's files. step(part) gets how much has arrived, 0 to 1. */
export function store(step, extra = []) {
  const total = here.files ? Object.values(here.files).reduce((a, b) => a + b) : [...Object.keys(SIZE).filter(n => n !== 'tracks.json'), ...extra].reduce((a, n) => a + SIZE[n], 0) + Object.values(WEBP[level ? 1 : 0]).reduce((a, b) => a + b); let got = 0;
  const grab = async n => { const r = await fetch('data/' + (town ? '' : area + '/') + n); if (!r.ok) throw Error(n + ' ' + r.status); const rd = r.body.getReader(), c = []; for (;;) { const { done, value } = await rd.read(); if (done) break; c.push(value); got += value.length; step(got / 1024 / total); } return new Blob(c); };
  const tex = async (n, max = 4096) => { const b = await grab((level && town ? 'lite/' : '') + n + '.webp'); if (level > 1) max = Math.min(max, n === 'city' || n === 'temple' ? 1536 : 768); let i = await createImageBitmap(b, { imageOrientation: 'flipY' }); if (i.width > max) { const w = i.width, h = i.height; i.close(); i = await createImageBitmap(b, { imageOrientation: 'flipY', resizeWidth: max, resizeHeight: Math.round(h * max / w), resizeQuality: 'high' }); } const t = new THREE.Texture(i); t.flipY = false; t.needsUpdate = true; return free(t); };
  return { grab, tex };
}
/** The picture itself is not needed once the graphics chip has its copy. */
export const free = t => { const c = t.image; if (level > 1 && c?.getContext && c.width > 1000) { const h = document.createElement('canvas'); h.width = c.width >> 1; h.height = c.height >> 1; h.getContext('2d').drawImage(c, 0, 0, h.width, h.height); c.width = c.height = 1; t.image = h; } t.onUpdate = () => { const i = t.image; t.onUpdate = null; if (i?.close) i.close(); else if (i?.getContext) i.width = i.height = 1; }; return t; };
/** Same for shapes that never change: keep the graphics chip's copy only. */
export const slim = (...roots) => { const drop = function () { this.array = null; }, seen = new Set(); for (const r of roots) r.traverse(o => { const g = o.geometry; if (!g || seen.has(g) || o.isSkinnedMesh) return; seen.add(g); if (!g.boundingSphere) g.computeBoundingSphere(); for (const a of [...Object.values(g.attributes), g.index]) if (a && a.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage) a.onUpload(drop); }); };
/** Dots per point of the screen: as sharp as the screen allows, up to a number of dots the device can carry. */
export const sharp = (w, h, most = 2) => Math.min(devicePixelRatio, most, Math.sqrt([6e6, 1.5e6, .85e6][level] / (w * h)));
let once = true; /** Say it one time only. */
export const told = f => { if (once) { once = false; f(); } };
/** A plain question over the loading screen; resolves when the button is pressed. */
export const pause = (msg, text, label) => new Promise(r => { const was = msg.textContent, b = document.createElement('button'); b.textContent = label; b.style.cssText = 'font: 600 17px/1.2 Kanit, sans-serif; min-height: 48px; padding: 8px 22px; border: 0; border-radius: 8px; background: #fff; color: #17321f; cursor: pointer'; msg.textContent = text; msg.after(b); b.onclick = () => { b.remove(); msg.textContent = was; r(); }; });
export const EASED = 'รอบก่อนหน้านี้เว็บปิดตัวเอง เลยลดความละเอียดภาพลงให้', HEAVY = 'หน้านี้ปิดตัวเองมาแล้วสองรอบ เครื่องน่าจะมีหน่วยความจำไม่พอ ปิดแท็บหรือแอปอื่นก่อน แล้วค่อยกดเปิดแบบภาพเบาที่สุด', OPEN = 'เปิดแบบภาพเบา';
/** The graphics chip took the picture back: offer to open the page again instead of staying black. */
export const watch = canvas => guard(canvas, () => { const d = document.createElement('div'), m = document.createElement('p'); d.style.cssText = 'position: fixed; inset: 0; z-index: 9; display: grid; place-content: center; justify-items: center; gap: 14px; padding: 24px; text-align: center; background: #143a29; color: #fff; font: 500 17px/1.5 Sarabun, sans-serif'; d.append(m); document.body.append(d); pause(m, 'เครื่องปิดภาพ 3 มิติของหน้านี้ไป กดปุ่มเพื่อเปิดใหม่', 'เปิดใหม่').then(() => location.reload()); });
