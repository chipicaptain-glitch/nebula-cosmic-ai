// Everything that stops the clock: pause sheet with map, timetable, record, settings and controls, plus shops, retries and credits.
import * as P from './plan.js';
import { G } from './state.js';
import { icon } from './icons.js';
import { BigMap } from './map.js';
import { MISSIONS, RACES } from './missions.js';
import { SHOPS } from './shops.js';
import { fmt } from './jobs.js';
import { SPEC } from './models.js';
import { tr, lang } from './lang.js';
import { cloud } from './cloud.js';
import { stage } from './stage.js';
import { money } from './util.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), T = s => esc(tr(s));
const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const TABS = [['map', 'Map'], ['jobs', 'Jobs'], ['log', 'Record'], ['set', 'Settings'], ['help', 'Controls']];
const calmNow = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Settings: key, label, then either choices or a slider range. */
const SETS = [
  ['lang', 'Language', [['en', 'English'], ['th', 'ไทย']]],
  ['easy', 'Difficulty', [[false, 'Normal'], [true, 'Easier']]],
  ['music', 'Music', [0, 1, .05]], ['sfx', 'Sound effects', [0, 1, .05]],
  ['sens', 'Look speed', [.3, 2.5, .1]], ['invert', 'Look up and down', [[false, 'Normal'], [true, 'Flipped']]],
  ['steer', 'Touch steering', [['stick', 'Stick'], ['buttons', 'Arrows']]],
  ['calm', 'Camera shake', [[false, 'On'], [true, 'Off']]],
  ['quality', 'Picture quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]],
];
const HELP = {
  keys: ['Keyboard and mouse', [['On foot', [['Move', 'W A S D'], ['Look', 'Mouse'], ['Sprint', 'Shift'], ['Jump, climb', 'Space'], ['Hit or fire', 'Left click'], ['Aim', 'Right click'], ['Reload', 'R'], ['Change weapon', 'Q / 1–4'], ['Get in, talk, use', 'E']]], ['Driving and boats', [['Go, brake, reverse', 'W / S'], ['Steer', 'A / D'], ['Slide', 'Space'], ['Fire from the window', 'Left click'], ['Radio', 'R'], ['Horn', 'H'], ['Look back', 'B'], ['Get out', 'E']]], ['Any time', [['Map', 'M'], ['Camera distance', 'V'], ['Pause', 'Esc / P']]]]],
  touch: ['Touch', [['On foot', [['Move', 'Left thumb'], ['Look', 'Drag on the right'], ['Everything else', 'Buttons on the right'], ['Get in, talk, use', 'Tap the message']]], ['Driving and boats', [['Steer', 'Left thumb'], ['Go, brake, reverse', 'Gas and Brake'], ['Slide', 'Round P button'], ['Look', 'Drag on the right']]], ['Any time', [['Map', 'Tap the round map'], ['Pause', 'Button at the top']]]]],
  pad: ['Gamepad', [['On foot', [['Move', 'Left stick'], ['Look', 'Right stick'], ['Sprint', 'A'], ['Jump, climb', 'X'], ['Hit or fire', 'RT'], ['Aim', 'LT'], ['Reload', 'B'], ['Change weapon', 'LB / RB'], ['Get in, talk, use', 'Y']]], ['Driving and boats', [['Go, brake, reverse', 'RT / LT'], ['Slide', 'A'], ['Fire from the window', 'RB'], ['Radio', 'Left / Right'], ['Horn', 'L3'], ['Look back', 'R3'], ['Get out', 'Y']]], ['Any time', [['Map', 'View'], ['Camera distance', 'Up'], ['Pause', 'Menu']]]]],
};

export class Menus {
  constructor(ui, game) {
    this.ui = ui; this.g = game; this.box = document.getElementById('menu'); this.kind = null; this.tab = 'map'; this.pb = []; this.rep = 0;
    addEventListener('keydown', e => this.key(e)); this.box.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { G.snd?.play('click'); this.act(b.dataset.a, b); } });
    this.box.addEventListener('input', e => { const i = e.target; if (i.type !== 'range') return; this.g.set(i.dataset.k, +i.value); this.fill(i); });
    // Sliders under a finger. The browser's own only follow a finger that moves across its screen, and on a phone held upright the picture lies on its side.
    let S = null; const slide = e => { const i = S.i, b = stage.box(i), r = 14, f = (stage.at(e)[0] - b.left - r) / Math.max(1, b.width - r * 2); i.value = +i.min + Math.max(0, Math.min(1, f)) * (i.max - i.min); if (i.value !== S.v) { S.v = i.value; i.dispatchEvent(new Event('input', { bubbles: true })); } };
    this.box.addEventListener('pointerdown', e => { const r = e.target.closest('.range'), i = r?.querySelector('input'); if (!i || i === e.target || S) return; const x = stage.at(e)[0]; if (x > stage.box(i).right + 8) return; S = { i, x, id: e.pointerId, v: i.value }; try { r.setPointerCapture(e.pointerId); } catch { } });
    this.box.addEventListener('pointermove', e => { if (S?.id === e.pointerId && (S.on ||= Math.abs(stage.at(e)[0] - S.x) > 5)) slide(e); }); this.box.addEventListener('pointerup', e => { if (S?.id === e.pointerId) slide(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) this.box.addEventListener(t, e => { if (S?.id === e.pointerId) S = null; });
  }
  get open() { return !!this.kind; }
  size() { if (this.map) { this.map.size(); this.map.draw(); } }
  fill(i) { i.style.setProperty('--f', ((i.value - i.min) / (i.max - i.min) * 100).toFixed(1) + '%'); const o = i.parentElement.querySelector('output'); if (o) o.textContent = i.dataset.k === 'sens' ? (+i.value).toFixed(1) + '×' : Math.round(i.value * 100) + '%'; }

  /* ---- opening and closing ---- */
  show(kind, html, cls = '') { const from = this.kind; this.kind = kind; this.map = null; this.box.className = 'menu ' + kind + ' ' + cls; this.box.innerHTML = html; this.box.hidden = false; if (!from) { this.wasFocus = document.activeElement; this.g.menuOpened?.(kind); this.held = true; } for (const i of this.box.querySelectorAll('input[type=range]')) this.fill(i); this.first(); }
  first() { if (this.ui.g.input.touch) return; const q = this.box.querySelector('[data-first]') || this.items()[0]; q?.focus({ preventScroll: true }); }
  close() { if (!this.kind) return; const k = this.kind; this.kind = null; this.map = null; this.box.hidden = true; this.box.innerHTML = ''; this.onClose = null; this.g.menuClosed?.(k); }
  /** One step back: out of a question first, then out of the sheet. */
  back() { const k = this.kind; if (k === 'ask') { const f = this.no; this.no = null; f?.(); return; } if (k === 'failed') { this.act('quitjob'); return; } if (k === 'sheet' && this.solo) { const f = this.solo; this.solo = null; this.close(); f(); return; } G.snd?.play('click'); this.close(); }

  pause(tab) { if (tab) this.tab = tab; this.solo = null; this.sheet(); }
  /** Settings or controls on their own, from the title screen. */
  only(tab, done) { this.tab = tab; this.solo = done; this.sheet(); }
  sheet() {
    const s = this.solo, e = G.env, tide = !e ? '' : e.tideTarget ? (e.tideLeft < 900 ? `Falls in ${clock(e.tideLeft)}` : 'King tide') : e.tideAuto ? `King tide in ${clock(e.tideLeft)}` : 'Low tide';
    this.show('sheet', `<div class="paper" role="dialog" aria-modal="true" aria-label="${T(s ? TABS.find(t => t[0] === this.tab)[1] : 'Paused')}"><header><button class="back" data-a="back">${icon(s ? 'left' : 'close')}<span>${T(s ? 'Back' : 'Resume')}</span></button>${s ? `<h2>${T(TABS.find(t => t[0] === this.tab)[1])}</h2>` : `<nav>${TABS.map(([k, n]) => `<button data-a="tab" data-t="${k}" ${k === this.tab ? 'aria-current="page"' : ''}>${T(n)}</button>`).join('')}</nav><p class="when"><b>${T(`Day ${e.day}`)}, ${e.clock()}</b><span>${T(tide)}</span></p>`}</header><section class="page p-${this.tab}">${this['page_' + this.tab]()}</section></div>`);
    if (this.tab === 'map') { this.map = new BigMap(this.box.querySelector('canvas'), this.ui.chart, this.ui.guide); this.map.k = Math.min(stage.w, stage.h) < 500 ? .85 : 1.15; this.map.onMark = () => this.marks(); this.map.size(); this.map.draw(); this.marks(); }
  }
  swap(d) { const k = TABS.findIndex(t => t[0] === this.tab); this.tab = TABS[(k + d + TABS.length) % TABS.length][0]; G.snd?.play('click'); this.sheet(); }

  /* ---- pages ---- */
  page_map() {
    const L = [['bowl', 'Auntie Kwan'], ['wrench', 'Dez'], ['paint', 'Fresh Coat'], ['gun', 'Tackle & Pawn'], ['shirt', 'Threadbare'], ['noodle', 'Noodle Boat'], ['cross', 'Riverside Clinic'], ['home', 'Your houseboat'], ...(G.save?.done.includes('race') ? [['flag', 'Race']] : [])];
    return `<div class="chart"><canvas tabindex="0" data-first aria-label="${T('City map. Tap to set a marker.')}"></canvas><i class="cross" aria-hidden="true"></i><div class="zoom"><button data-a="zin" aria-label="${T('Zoom in')}">${icon('plus')}</button><button data-a="zout" aria-label="${T('Zoom out')}">${icon('minus')}</button><button data-a="me" aria-label="${T('Find me')}">${icon('here')}</button></div><p class="tip"></p></div><ul class="legend">${L.map(([i, n]) => `<li><button data-a="find" data-n="${esc(n)}"><i>${icon(i)}</i>${T(n)}</button></li>`).join('')}</ul>`;
  }
  marks() { const t = this.box.querySelector('.tip'); if (t) t.innerHTML = G.way ? `<button data-a="clear">${icon('close')}${T('Clear your marker')}</button>` : `<span>${T(this.g.input.touch ? 'Tap the map to set a marker' : this.g.input.pad ? 'Press A to set a marker' : 'Click the map to set a marker')}</span>`; }
  row(ic, name, note, end, o = {}) { return `<li class="${o.cls || ''}"><i>${icon(ic)}</i><div><b>${T(name)}</b><small>${T(note)}</small></div>${o.go ? `<button class="mark" data-a="go" data-x="${o.go.x}" data-z="${o.go.z}">${T('Mark')}</button>` : `<span>${end === undefined ? '' : T(String(end))}</span>`}</li>`; }
  page_jobs() {
    const s = G.save, S = G.story, J = G.jobs, busy = S.active, o = []; const near = l => { const b = G.player.pos(); return l.map(q => [q, Math.hypot(q.x - b.x, q.z - b.z)]).sort((a, b) => a[1] - b[1])[0][0]; };
    o.push(`<h3>${T('Story')}</h3><ul class="rows">`); if (busy) o.push(this.row('here', S.ctx.def.name, S.ctx.text || 'In progress', 'Now', { cls: 'now' })); else if (S.failed) o.push(this.row('here', S.failed.def.name, 'You can try again from the last checkpoint', '')); for (const m of S.avail || []) { if (busy && S.ctx.def === m) continue; const g = S.givers[m.from]; o.push(this.row(m.from === 'kwan' ? 'bowl' : 'wrench', m.name, m.from === 'kwan' ? 'See Auntie Kwan at the noodle boat' : 'See Dez at Monsoon Motors', '', busy ? {} : { go: g })); } if (!busy && !S.avail?.length) o.push(this.row('check', 'Every story job is done', 'The river does what you say now.', '')); o.push('</ul>');
    const n = near(SHOPS.filter(q => q.t === 'noodle')), go = q => (busy ? {} : { go: q }), jumps = Object.keys(s.jumps).length, boats = s.boats.length, nb = P.PAPER.length, nr = P.RAMPS.length;
    o.push(`<h3>${T('Work around town')}</h3><ul class="rows">`, this.row('noodle', 'Noodle runs', s.courier ? `${s.courier} finished` : 'Ask at any noodle boat', '', s.done.length ? go(n) : {}), this.row('exit', 'Taxi fares', s.taxi ? `${s.taxi} passengers so far` : 'Get into any taxi and look for a wave', ''), this.row('wrench', 'On Dez’s list today', G.shops.list().map(k => SPEC[k].name).join(', '), '', go(SHOPS.find(q => q.t === 'dez'))), this.row('crate', 'Salvage', 'Crates float into the streets on a king tide', s.crates || ''), this.row('boat', 'Paper boats', boats >= nb ? 'You found every one' : 'Folded for luck and left all over the city', `${boats} / ${nb}`), this.row('jump', 'Stunt jumps', jumps >= nr ? 'You have landed them all' : 'Look for wooden ramps', `${jumps} / ${nr}`), '</ul>');
    o.push(`<h3>${T('Races')}</h3><ul class="rows">`); if (!J.racesOn()) o.push(this.row('lock', 'Not yet', 'Finish Low Tide, High Speed for Dez first', '')); else for (const r of J.races) { const t = s.races[r.id]; o.push(this.row('flag', r.name, t ? `Best time ${fmt(t)}` : r.boat ? 'Bring a boat' : 'Any car or scooter', '', go(r))); } o.push('</ul>'); return `<div class="cols">${o.join('').replace(/<h3>/g, '</div><div class="col"><h3>').replace('</div>', '')}</div></div>`;
  }
  page_log() {
    const s = G.save, t = s.stats, m = s.done.length, M = MISSIONS.length, r = RACES.filter(q => s.races[q.id]).length, b = s.boats.length, j = Object.keys(s.jumps).length, pc = Math.round(60 * m / M + 15 * b / P.PAPER.length + 12 * j / P.RAMPS.length + 13 * r / RACES.length), h = Math.floor(t.time / 3600), mi = Math.floor(t.time / 60) % 60;
    const L = [['Story jobs', `${m} / ${M}`], ['Paper boats', `${b} / ${P.PAPER.length}`], ['Stunt jumps', `${j} / ${P.RAMPS.length}`], ['Races finished', `${r} / ${RACES.length}`], ['Money earned', money(t.earned)], ['Vehicles sold', s.sold], ['Driven', `${t.km.toFixed(1)} km`], ['By boat', `${t.boatKm.toFixed(1)} km`], ['Top speed', `${Math.round(t.top)} km/h`], ['Longest jump', `${t.jump.toFixed(1)} m`], ['Knocked out', t.ko], ['Things broken', t.smashed], ['Times pinched', t.pinched], ['Times out cold', t.out]];
    return `<div class="log"><div class="score"><b>${pc}%</b><span>${T('of Tamarind')}</span><u><s style="width:${pc}%"></s></u><small>${T('Time played')} ${T(h ? `${h} h ${mi} min` : `${mi} min`)}</small></div><dl>${L.map(([a, v]) => `<div><dt>${T(a)}</dt><dd>${T(String(v))}</dd></div>`).join('')}</dl></div>`;
  }
  page_set() {
    const s = this.g.settings; let full = false; try { full = !!document.fullscreenEnabled; } catch { } const now = { ...s, lang: lang.id, calm: s.calm ?? calmNow() };
    return `<div class="set">${SETS.map(([k, n, o]) => `<div class="opt"><span id="l-${k}">${T(n)}</span>${Array.isArray(o[0]) ? `<div class="seg" role="group" aria-labelledby="l-${k}">${o.map(([v, t]) => `<button data-a="opt" data-k="${k}" data-v="${v}" aria-pressed="${now[k] === v}">${k === 'lang' ? t : T(t)}</button>`).join('')}</div>` : `<div class="range"><input type="range" data-k="${k}" min="${o[0]}" max="${o[1]}" step="${o[2]}" value="${now[k]}" aria-labelledby="l-${k}"><output></output></div>`}</div>`).join('')}<div class="more">${full ? `<button data-a="full">${icon('full')}${T('Full screen')}</button>` : ''}${this.solo ? '' : `<button data-a="title">${icon('exit')}${T('Save and go to the title')}</button>`}<claude-share hidden><button>${icon('share')}${T('Share')}</button></claude-share></div><p class="kept">${T(cloud.state === 'on' ? 'Your progress is saved to your account, so you can carry on from another device.' : 'Your progress is saved in this browser.')}</p></div>`;
  }
  page_help() { const i = this.g.input, o = i.touch ? ['touch', 'keys', 'pad'] : i.pad ? ['pad', 'keys', 'touch'] : ['keys', 'touch', 'pad']; return `<div class="help">${o.map((k, n) => { const [name, L] = HELP[k]; return `<details ${n ? '' : 'open'}><summary>${T(name)}</summary><div class="hc">${L.map(([h, r]) => `<div><h3>${T(h)}</h3><dl>${r.map(([a, b]) => `<div><dt>${T(a)}</dt><dd>${T(b)}</dd></div>`).join('')}</dl></div>`).join('')}</div></details>`; }).join('')}</div>`; }

  /* ---- smaller cards ---- */
  ask(title, text, yes, no, f, back) { this.no = back; this.show('ask', `<div class="card" role="dialog" aria-modal="true" aria-label="${T(title)}"><h2>${T(title)}</h2><p>${T(text)}</p><div class="btns"><button class="main" data-a="yes">${T(yes)}</button><button data-a="no" data-first>${T(no)}</button></div></div>`); this.yes = f; }
  failed(name, text, retry, quit) { const o = () => { if (!G.story.failed || this.kind) return; this.rq = [retry, quit]; this.show('failed', `<div class="card" role="dialog" aria-modal="true" aria-label="${T(name)}"><small>${T(name)}</small><h2>${T(text)}</h2><div class="btns"><button class="main" data-a="retry" data-first>${T('Try again')}</button><button data-a="quitjob">${T('Leave it for now')}</button></div></div>`); }; clearTimeout(this.ft); this.ft = setTimeout(o, 900); }
  shop(site, items) {
    this.site = site; this.items0 = items; const L = items.map((q, i) => { const sw = q.sw ? `<i class="sw">${q.sw.map(c => `<s style="background:#${(c >>> 0).toString(16).padStart(6, '0')}"></s>`).join('')}</i>` : '', body = `${sw}<div><b>${T(q.name)}</b><small>${T(q.note)}</small></div>`, end = q.locked ? icon('lock') : q.on ? icon('check') : q.pay ? '+' + money(q.pay) : q.own ? T('Yours') : q.cost ? money(q.cost) : ''; return q.info ? `<li class="info">${body}</li>` : `<li><button data-a="buy" data-i="${i}" ${q.locked || q.on ? 'disabled' : ''} class="${q.cost > G.save.money ? 'dear' : ''}">${body}<span class="${q.pay ? 'plus' : ''}">${end}</span></button></li>`; }).join('');
    this.show('shop', `<div class="paper" role="dialog" aria-modal="true" aria-label="${T(site.name)}"><header><i>${icon(site.icon)}</i><h2>${T(site.name)}</h2><b class="purse">${money(G.save.money)}</b></header><ul class="goods">${L}</ul><footer><button data-a="back">${icon('left')}${T('Leave')}</button></footer></div>`);
  }
  credits() { this.show('credits', `<div class="roll" tabindex="0" data-first><h1>King Tide</h1><p>${T('An original game. Tamarind, its river and everybody in it are made up.')}</p><h3>${T('In order of appearance')}</h3><p>${['Pim Arroyo', 'Auntie Kwan', 'Dez Marlow', 'Ines Vail', 'Mr Harrow', 'Augustin King'].map(T).join('<br>')}</p><h3>${T('Story, city, vehicles, pictures, music and sound')}</h3><p>${T('Made from scratch in code, for this game')}</p><h3>${T('Built with')}</h3><p>three.js (MIT)<br>Dela Gothic One, Kanit (SIL OFL)</p><p class="bye">${T('The barrier key is on your houseboat. The rest of the city is still out there.')}</p><button class="main" data-a="back">${T('Carry on')}</button></div>`); }

  /* ---- what the buttons do ---- */
  act(a, b) {
    const g = this.g; if (a === 'back') return this.back(); if (a === 'tab') { this.tab = b.dataset.t; return this.sheet(); } if (a === 'no') return this.back(); if (a === 'yes') { const f = this.yes; this.yes = null; return f?.(); }
    if (a === 'retry' || a === 'quitjob') { const f = this.rq?.[a === 'retry' ? 0 : 1]; this.rq = null; this.close(); return f?.(); }
    if (a === 'opt') { const v = b.dataset.v, k = b.dataset.k, y = this.box.querySelector('.page').scrollTop; Promise.resolve(g.set(k, v === 'true' ? true : v === 'false' ? false : v)).then(() => { if (this.kind !== 'sheet') return; this.sheet(); this.box.querySelector('.page').scrollTop = y; this.box.querySelector(`[data-k="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true }); }); return; }
    if (a === 'full') { stage.full(); return; }
    if (a === 'title') { const busy = G.story.active; const go = () => { this.close(); g.toTitle(); }; return busy ? this.ask('Leave this job?', 'The city is saved, but this job starts again from the beginning.', 'Leave', 'Keep playing', go, () => this.sheet()) : go(); }
    if (a === 'go') { G.way = { x: +b.dataset.x, z: +b.dataset.z }; this.ui.guide.t = 0; this.close(); this.ui.toast('Marked on your map'); return; }
    if (a === 'buy') { const q = this.items0[+b.dataset.i], ok = q.run(); if (ok && q.close) return this.close(); if (this.kind !== 'shop') return; const i = b.dataset.i, y = this.box.querySelector('.goods').scrollTop; this.shop(this.site, G.shops.items(this.site)); this.box.querySelector('.goods').scrollTop = y; (this.box.querySelector(`[data-i="${i}"]:not([disabled])`) || this.items()[0])?.focus({ preventScroll: true }); return; }
    const m = this.map; if (!m) return; if (a === 'zin') m.zoom(1.45); if (a === 'zout') m.zoom(1 / 1.45); if (a === 'me') { const p = G.player.pos(); m.x = p.x; m.z = p.z; m.k = Math.max(m.k, 1.2); m.dirty = 1; } if (a === 'clear') { G.way = null; this.ui.guide.t = 0; this.ui.guide.step(0); m.dirty = 1; this.marks(); }
    if (a === 'find') { const n = b.dataset.n, p = G.player.pos(), L = n === 'Auntie Kwan' ? [G.story.givers.kwan] : n === 'Dez' ? [G.story.givers.dez] : n === 'Race' ? G.jobs.races : SHOPS.filter(q => q.name === n), q = [...L].sort((u, v) => Math.hypot(u.x - p.x, u.z - p.z) - Math.hypot(v.x - p.x, v.z - p.z)); if (!q.length) return; this.fi = this.fn === n ? (this.fi + 1) % q.length : 0; this.fn = n; m.x = q[this.fi].x; m.z = q[this.fi].z; m.k = Math.max(m.k, 1.5); m.dirty = 1; }
  }

  /* ---- keyboard and gamepad ---- */
  items() { return [...this.box.querySelectorAll('button:not([disabled]),input,summary,canvas[tabindex]')].filter(e => e.offsetParent !== null && (!e.closest('details:not([open])') || e.tagName === 'SUMMARY')); }
  key(e) {
    if (!this.kind || e.ctrlKey || e.metaKey) return; const k = e.code, a = document.activeElement, onMap = this.map && a === this.map.cv; if (k === 'Escape' || (k === 'KeyP' || k === 'KeyM') && this.kind === 'sheet') { if (e.repeat) return; e.preventDefault(); this.back(); return; } if (this.kind === 'sheet' && !this.solo && !e.repeat && (k === 'KeyQ' || k === 'KeyE')) { this.swap(k === 'KeyE' ? 1 : -1); return; }
    const d = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[k]; if (onMap) { if (d) { this.map.x += d[0] * 46 / this.map.k; this.map.z += d[1] * 46 / this.map.k; this.map.dirty = 1; e.preventDefault(); } if (k === 'Equal' || k === 'NumpadAdd') this.map.zoom(1.25); if (k === 'Minus' || k === 'NumpadSubtract') this.map.zoom(.8); if (k === 'Enter' || k === 'Space') { e.preventDefault(); this.map.tap(0, 0); } return; }
    if (d) { if (d[0] && a?.type === 'range') return; e.preventDefault(); this.move(...d); }
  }
  move(dx, dy) { const L = this.items(), a = document.activeElement; if (!L.includes(a)) { this.first(); return; } const r = stage.box(a), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2; let b = null, bd = 1e9; for (const q of L) { if (q === a) continue; const s = stage.box(q), X = (s.left + s.right) / 2 - cx, Y = (s.top + s.bottom) / 2 - cy, al = X * dx + Y * dy; if (al < 5) continue; const ov = dx ? Math.max(0, Math.max(s.top, r.top) - Math.min(s.bottom, r.bottom)) : Math.max(0, Math.max(s.left, r.left) - Math.min(s.right, r.right)), d = al + ov * 3 + (dx ? Math.abs(Y) : Math.abs(X)) * .25; if (d < bd) { bd = d; b = q; } } if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }
  frame(dt) {
    if (this.map?.dirty) this.map.draw(); if (!this.kind) { this.pb = []; return; } let g = null; try { for (const q of navigator.getGamepads?.() || []) if (q && q.connected && q.mapping === 'standard') { g = q; break; } } catch { } if (!g) return; const b = i => (g.buttons[i]?.value || 0) > .5, pr = i => b(i) && !this.pb[i] && !this.held, x = g.axes[0], y = g.axes[1], M = this.map && document.activeElement === this.map.cv; if (this.held && !g.buttons.some(q => q.pressed)) this.held = false;
    if (M && (Math.abs(x) > .2 || Math.abs(y) > .2)) { this.map.x += x * 420 * dt / this.map.k; this.map.z += y * 420 * dt / this.map.k; this.map.dirty = 1; } if (M && (b(6) || b(7))) this.map.zoom(1 + (b(7) ? 1.4 : -1.2) * dt); this.rep -= dt; const dx = b(15) || !M && x > .6 ? 1 : b(14) || !M && x < -.6 ? -1 : 0, dy = b(13) || !M && y > .6 ? 1 : b(12) || !M && y < -.6 ? -1 : 0; if (!dx && !dy) this.rep = 0; else if (this.rep <= 0 && !this.held) { this.rep = this.rp1 ? .13 : .34; this.rp1 = 1; const a = document.activeElement; if (dx && a?.type === 'range') { a.value = +a.value + dx * a.step; a.dispatchEvent(new Event('input', { bubbles: true })); } else this.move(dx, dy); } if (!dx && !dy) this.rp1 = 0;
    if (pr(0)) { if (M) this.map.tap(0, 0); else document.activeElement?.click?.(); } else if (pr(1) || pr(9) && this.kind === 'sheet') this.back(); else if (this.kind === 'sheet' && !this.solo) { if (pr(4)) this.swap(-1); if (pr(5)) this.swap(1); } this.pb = g.buttons.map((_, i) => b(i));
  }
}
