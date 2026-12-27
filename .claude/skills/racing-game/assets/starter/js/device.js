// How much a device is asked to carry. Phones and tablets close a page that takes too much memory and open it again by themselves,
// which looks like a page that keeps refreshing. A page that was closed on us comes back lighter instead of falling over again.
import { GAME } from '../data.js';

const KEY = GAME.id + '-run', get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, put = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private window */ } };
export const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;          // an iPad with a trackpad says its pointer is fine
const s = get(), fell = touch && !!s.open; if (fell) put({ level: Math.min(2, (s.level || 1) + 1) });
/** 0 computer, 1 phone or tablet, 2 lightest */
export const level = touch ? Math.min(2, Math.max(1, get().level || 1)) : 0; export const small = level > 0;
const mark = on => put({ ...get(), open: on ? 1 : 0 }); export const begin = () => { mark(!document.hidden); document.addEventListener('visibilitychange', () => mark(!document.hidden)); addEventListener('pagehide', () => mark(false)); setTimeout(() => put({ ...get(), level: Math.max(1, level) }), 60000); };
/** Dots per point: as sharp as the screen allows, up to what the device can carry. */
export const sharp = (w, h) => Math.min(devicePixelRatio, 2, Math.sqrt([6e6, 1.5e6, .85e6][level] / (w * h)));
/** A phone held upright: the page is turned a quarter by CSS, so touches have to be turned as well. */
const upright = matchMedia('(pointer: coarse) and (orientation: portrait) and (max-width: 700px)'); export const turned = () => upright.matches; export const point = e => upright.matches ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(GAME.id + '-' + k)) ?? d; } catch { return d; } }, put(k, v) { try { localStorage.setItem(GAME.id + '-' + k, JSON.stringify(v)); } catch { /* private window */ } } };
