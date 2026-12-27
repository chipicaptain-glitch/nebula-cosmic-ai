// What the screen is made of: line icons, pictures of the game's own models (data/ui, made by tools/ui_pictures.js), cards and rows. No game rules in here.
const D = {
  close: 'M6 6l12 12M18 6L6 18', run: 'M14.500 3.200a1.700 1.700 0 1 0 .01 0M5.500 11l3.800-3.200 4.200 1.700-2.600 4.700 3.300 2.300V21M10.900 14.200l-2.200 2.500H4.800M13.500 9.500l2.300 2.400h3.200', jump: 'M12 15V4M7 9l5-5 5 5M6 20h12',
  wave: 'M8.200 12V6.300a1.500 1.500 0 0 1 3 0V11M11.200 10.500V4.800a1.500 1.500 0 0 1 3 0V11M14.200 11V6.300a1.500 1.500 0 0 1 3 0V14c0 4-2.400 7-6 7-2.900 0-4.400-1.400-6-4.400L3.700 14a1.500 1.500 0 0 1 2.600-1.500l1.900 2.300',
  eat: 'M5.500 3v5a2.700 2.700 0 0 0 5.400 0V3M8.200 3v18M16.500 3a2.800 4 0 0 0 0 8 2.800 4 0 0 0 0-8zM16.500 11v10', drink: 'M6.300 8h11.400l-1.400 13H7.700zM5 8h14M12 8l1.300-5.500H16', pause: 'M9 5v14M15 5v14', bag: 'M5.500 9h13l1 12h-15zM9 9V7a3 3 0 0 1 6 0v2',
  exit: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9', enter: 'M14 4h5v16h-5M10 8l4 4-4 4M14 12H4', gas: 'M7 12l5-5 5 5M7 18l5-5 5 5', brake: 'M12 3a9 9 0 1 0 .01 0M9 9h6v6H9z', horn: 'M4 10v4h3l7 4V6l-7 4zM17.500 9a4 4 0 0 1 0 6', drift: 'M5 20c0-6 3-9 8-9h5M14 7l4 4-4 4', bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  seat: 'M7 3v18M7 13h10v8', tap: 'M9 12.500V5a1.500 1.500 0 0 1 3 0v6l5 1.200c1.300.3 2 1.300 1.800 2.600L18 20.500h-7L6 14a1.400 1.400 0 0 1 2.200-1.700z', drop: 'M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z', star: 'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z', way: 'M12 3l7 17-7-4-7 4z',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', share: 'M12 14V4M8 8l4-4 4 4M5 12v8h14v-8', plus: 'M12 5v14M5 12h14', chat: 'M4 5h16v11H10l-5 4v-4H4z', sound: 'M4 10v4h3l5 4V6l-5 4zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11', mute: 'M4 10v4h3l5 4V6l-5 4zM16 9.500l5 5M21 9.500l-5 5',
  dawn: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 4v5M9.500 6.500L12 4l2.500 2.500M4.500 11l1.700 1.200M19.500 11l-1.700 1.200', noon: 'M12 8a4 4 0 1 0 .01 0M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400', dusk: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 4v5M9.500 6.500L12 9l2.500-2.500M4.500 11l1.700 1.200M19.500 11l-1.700 1.200', moon: 'M20 14A8 8 0 1 1 10 4a6.500 6.500 0 0 0 10 10z',
  lamp: 'M12 2.500V5M9 5h6M8 5c-3 3-3 8 0 11h8c3-3 3-8 0-11M10 16v2h4v-2M12 18v3.500', ramp: 'M3 19h18V8z', flag: 'M5 21V4M5 4h14l-3 4.500 3 4.500H5', car: 'M3 16v-3l2-1 2-4h9l3 4 2 1v3zM7 8l1 4h11M7.500 14.500a2 2 0 1 0 .01 0M16.500 14.500a2 2 0 1 0 .01 0', pin: 'M12 21s7-6.300 7-11.500a7 7 0 0 0-14 0C5 14.700 12 21 12 21zM12 7a2.500 2.500 0 1 0 .01 0', shop: 'M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-5h4v5',
  shirt: 'M8.500 4c1 2 6 2 7 0L21 7.500l-2.500 3.500L17 10v10H7V10l-1.500 1L3 7.500z', pill: 'M12 5v14M5 12h14M3.500 3.500h17v17h-17z', chain: 'M6 3c0 7 2.500 10.500 6 10.500S18 10 18 3M12 13.500a3 3 0 1 0 .01 0', basket: 'M3.500 10h17l-2 10h-13zM8 10l3-6M16 10l-3-6', glass: 'M5 4h14l-7 8zM12 12v8M8 20h8', me: 'M12 4a4 4 0 1 0 .01 0M4 21c.8-4.500 4-6.500 8-6.500s7.200 2 8 6.500', key: 'M8 8a4 4 0 1 0 .01 0M11.500 12H21v4M17 12v3', gear: 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4', check: 'M5 12.500l4.500 4.500L19 7.500',
};
export const ic = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', D[n] || D.tap); s.append(p); return s; };
export const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
/** One picture out of a sheet: pic('food', 3). */
const GRID = { food: [5, 4], wear: [6, 1], face: [5, 2], jobs: [8, 1], cars: [7, 1] };
export const pic = (sheet, i) => { const k = sheet.split('-')[0], [c, r] = GRID[k], e = el('i', { className: 'pic ' + k }); e.style.cssText = `background-image: url(data/ui/${sheet}.webp); background-size: ${c * 100}% ${r * 100}%; background-position: ${c > 1 ? i % c / (c - 1) * 100 : 0}% ${r > 1 ? Math.floor(i / c) / (r - 1) * 100 : 0}%`; return e; };
/** A button that carries an icon beside its word. */
export const ib = (icon, t, f, c = '') => { const b = el('button', { className: 'ib ' + c, onclick: f }, ic(icon)); if (t) b.append(el('span', { textContent: t })); return b; };
/** Change what a round button says without rebuilding it every time. */
export const say = (b, t, icon) => { if (b.dataset.t === t) return; b.dataset.t = t; b.replaceChildren(ic(icon), el('span', { textContent: t })); };
export const coin = (n, c = '') => el('span', { className: 'coin ' + c, textContent: n.toLocaleString('th-TH') });
export const soft = t => el('p', { className: 'soft', textContent: t }), h3 = t => el('h3', { textContent: t }), line = (...k) => el('div', { className: 'row' }, ...k), grid = (...k) => el('div', { className: 'grid' }, ...k), card = (...k) => el('div', { className: 'card' }, ...k), list = (...k) => el('ul', {}, ...k);
/** Name with a smaller line under it. */
export const two = (name, note) => el('span', { className: 'two' }, el('b', { textContent: name }), ...note ? [el('small', { textContent: note })] : []);
export const row = (lead, name, note, ...k) => el('li', {}, ...lead ? [typeof lead === 'string' ? el('i', { className: 'dot' }, ic(lead)) : lead] : [], two(name, note), ...k);
/** A row of choices, one of them on. */
export const seg = (...k) => el('div', { className: 'seg' }, ...k);
export const pips = (n, of) => { const e = el('i', { className: 'pips' }); for (let i = 0; i < of; i++) e.append(el('i', { className: i < n ? 'on' : '' })); return e; };
