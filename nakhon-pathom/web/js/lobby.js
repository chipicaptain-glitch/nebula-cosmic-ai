// The two-player screens: find a friend's room, open one, wait in it together.
import { CODE, tidy } from './duo.js';

const $ = id => document.getElementById(id), el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; }, up = c => c.toUpperCase();
const mem = { get() { try { return sessionStorage.getItem('npt-room') || ''; } catch { return ''; } }, put(c) { try { c ? sessionStorage.setItem('npt-room', c) : sessionStorage.removeItem('npt-room'); } catch { /* private window: a reload just leaves the room */ } } };
export const hashCode = () => { const m = /^#room-([a-z0-9]{4})$/i.exec(location.hash), c = m?.[1].toLowerCase(); return CODE.test(c) ? c : ''; };

/** g: what the race lends us { opt, tracks, TEAMS, CLASS, LEVEL, HOURS, touch, apply(cfg), teams(), swatch(i), pane(name), name(v) } */
export function lobby(duo, g) {
  const { opt } = g, cfg = () => ({ track: opt.track, kind: opt.kind, laps: opt.laps, hour: opt.hour, level: opt.level, riv: opt.riv !== false, mode: opt.mode }), key = c => [c.track, c.kind, c.laps, c.hour, c.level, c.riv ? 1 : 0, c.mode].join('|'), good = c => g.tracks[c.track] && g.CLASS[c.kind] && g.HOURS[c.hour] && g.LEVEL[c.level] && [2, 3, 5].includes(c.laps);
  const SET = [['แบบแข่ง', 'mode', ['race', 'drift'], v => g.MODES[v][0]], ['สนาม', 'track', Object.keys(g.tracks), v => g.tracks[v].name], ['รถ', 'kind', Object.keys(g.CLASS), v => g.CLASS[v].name], ['รอบ', 'laps', [2, 3, 5], v => v + ' รอบ'], ['เวลา', 'hour', Object.keys(g.HOURS), v => g.HOURS[v][0]], ['ความยาก', 'level', Object.keys(g.LEVEL), v => g.LEVEL[v].name], ['คู่แข่งอื่น', 'riv', [true, false], v => v ? '6 คัน' : 'ไม่มี']];
  let wish = '', note = '', busy = Promise.resolve(), doing = '', t0 = 0, tw = 0; const say = t => { note = t; draw(); };
  const hash = c => { const h = c ? '#room-' + c : ''; if (location.hash !== h && (c || hashCode())) { hash.own = h; location.hash = h; } };
  /* what the room owner chose is loaded here before "ready" is said */
  const load = c => { const k = key(c); if (doing === k) return busy; doing = k; duo.ready = ''; busy = busy.then(async () => { if (doing !== k) return; await g.apply(c); if (doing !== k) return; duo.tell({ ready: k }); }).catch(e => { console.error(e); doing = ''; say('โหลดสนามไม่สำเร็จ ลองเข้าห้องใหม่อีกครั้ง'); }); return busy; };
  const free = t => { for (let i = 0; i < 8; i++) { const n = (t + i) % 8; if (n !== duo.pal?.team) return n; } return t; };

  /* ---------- actions ---------- */
  const open = async code => { wish = ''; note = ''; g.keepMine(); duo.name = g.name(); duo.team = opt.team; say('กำลังเปิดห้อง'); await duo.connect(); const ok = await duo.start(cfg(), code); if (!ok) return say(why()); doing = key(cfg()); mem.put(duo.code); hash(duo.code); say(''); };
  const enter = async code => { wish = code; note = ''; g.keepMine(); duo.name = g.name(); duo.team = opt.team; doing = ''; say('กำลังเข้าห้อง ' + up(code)); await duo.connect(); if (wish !== code) return; if (!await duo.enter(code)) return say(why()); mem.put(''); hash(code); t0 = performance.now(); say(''); setTimeout(draw, 6500); };
  const leave = async () => { wish = ''; note = ''; doing = ''; mem.put(''); hash(''); await duo.leave(); await busy; await g.restore(); draw(); };
  const why = () => duo.state === 'none' ? duo.why === 'claude' ? 'ยังต่อกับผู้เล่นคนอื่นไม่ได้ ต้องเข้าด้วยบัญชี Claude และเจ้าของเกมต้องกดแชร์ชวนก่อน' : 'ต่อกับผู้เล่นคนอื่นไม่ได้ ลองเปิดหน้านี้ใหม่อีกครั้ง' : 'เข้าห้องไม่สำเร็จ ลองอีกครั้งนะครับ';
  const copy = async () => { const b = $('d-copy'), i = $('d-link'); let ok = false; if (g.touch && duo.why !== 'claude' && navigator.share) try { await navigator.share({ title: 'แข่งรถเมืองนครปฐม', text: 'มาแข่งรถกัน ห้อง ' + up(duo.code), url: duo.url }); return; } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(duo.url); ok = true; } catch { i.focus(); i.select(); try { ok = document.execCommand('copy'); } catch { /* the link stays selected */ } } b.textContent = ok ? 'คัดลอกแล้ว ส่งให้เพื่อนได้เลย' : 'กดค้างที่ลิงก์เพื่อคัดลอก'; setTimeout(() => { b.textContent = 'คัดลอกลิงก์ห้อง'; }, 2600); };

  /* ---------- drawing: only what changed is touched, so a tap or a half-typed name is never lost ---------- */
  const once = (e, k, f) => { if (e.dataset.k === k) return; e.dataset.k = k; e.replaceChildren(...f()); };
  const find = () => {
    const q = $('d-search').value.trim().toLowerCase(), L = duo.rooms.filter(r => !q || r.n.toLowerCase().includes(q) || r.c.startsWith(q)).sort((a, b) => a.f - b.f || a.n.localeCompare(b.n, 'th')).slice(0, 30), typed = CODE.test(q) && !duo.rooms.some(r => r.c === q);
    once($('d-list'), JSON.stringify([L, typed && q]), () => [...typed ? [line('ห้องรหัส ' + up(q), 'ห้องที่ไม่ได้แสดงในรายชื่อ', q, 0)] : [], ...L.map(r => line(r.n, [up(r.c), g.tracks[r.t]?.name, g.CLASS[r.k]?.name, r.l + ' รอบ', r.m ? 'ดริฟต์' : ''].filter(Boolean).join('  '), r.c, r.f))]);
    $('d-msg').textContent = note || (duo.state === 'wait' ? performance.now() - tw > 9000 ? 'ยังต่อไม่ติด ถ้าเปิดบน claude.ai ให้เช็กว่าเข้าบัญชี Claude แล้ว' : 'กำลังหาห้องที่เปิดอยู่' : duo.state === 'none' ? why() : L.length || typed ? '' : q ? 'ไม่เจอห้องของ “' + tidy(q) + '”' : 'ยังไม่มีห้องเปิดอยู่ เปิดห้องแล้วส่งลิงก์ให้เพื่อนได้เลย') || (duo.net?.kind === 'tabs' ? 'หน้านี้ยังไม่ได้ต่อเซิร์ฟเวอร์ ตอนนี้เล่นด้วยกันได้แค่สองหน้าต่างในเครื่องเดียวกัน' : '');
  };
  const line = (n, s, c, f) => { const b = el('button', { type: 'button', textContent: ['เข้าห้อง', 'เต็มแล้ว', 'กำลังแข่ง'][f], disabled: f > 0, ariaLabel: 'เข้าห้องของ ' + n }); b.onclick = () => enter(c); return el('div', { className: 'rm' }, el('div', {}, el('b', { textContent: n }), el('small', { textContent: s })), b); };
  const seat = (n, team, s, me) => { const t = g.TEAMS[team], i = el('i', { textContent: t ? t.no : '' }); if (t) { i.style.setProperty('--a', t.a); i.style.setProperty('--n', g.dark(t.a) ? '#fff' : '#111'); } return el('div', { className: 'seat' + (t ? '' : ' none') }, i, el('div', {}, el('b', { textContent: n + (me ? ' (คุณ)' : '') }), el('small', { textContent: s }))); };
  const room = () => {
    const P = duo.pal, H = duo.host, me = [duo.name, opt.team], set = !!duo.cfg && doing === key(duo.cfg) && duo.ready === doing, palOk = P && P.r === key(cfg()) && P.team !== opt.team, away = P && duo.lost; $('d-code').textContent = up(duo.code);
    const mine = H ? 'หัวห้อง' : duo.in ? set ? 'พร้อม' : 'กำลังโหลดสนาม' : 'รอเข้า', his = !P ? '' : away ? 'สลับหน้าจออยู่' : H ? palOk ? 'พร้อม' : 'กำลังโหลดสนาม' : 'หัวห้อง';
    once($('d-who'), JSON.stringify([me, mine, P && [P.n, P.team], his, duo.full]), () => [seat(...me, mine, true), P ? seat(P.n, P.team, his) : seat(H ? 'รอเพื่อน' : 'รอหัวห้อง', -1, H ? 'ส่งลิงก์หรือบอกรหัสห้อง' : 'กำลังตามหา')]);
    $('d-share').hidden = !H || !!P; $('d-link').value = duo.url; $('d-open').checked = duo.open; $('d-pub').hidden = !H; $('d-me').hidden = H; if (document.activeElement !== $('d-name2')) $('d-name2').value = duo.name;
    once($('d-teams'), JSON.stringify([opt.team, P?.team]), () => g.TEAMS.map((t, i) => { const b = g.swatch(i); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === opt.team); b.disabled = i === P?.team; b.onclick = () => { opt.team = i; duo.tell({ team: i }); g.teams(); }; return b; }));
    const c = H ? cfg() : duo.cfg && good(duo.cfg) ? duo.cfg : null; $('d-set').hidden = !c || !H && !duo.in; if (c) once($('d-set'), JSON.stringify([c, H]), () => SET.map(([h, k, V, f]) => { const b = el('button', { type: 'button', disabled: !H }, el('small', { textContent: h }), f(c[k])); if (H) { b.setAttribute('aria-label', h + ' ' + f(c[k]) + ' แตะเพื่อเปลี่ยน'); b.onclick = async () => { const n = { ...cfg(), [k]: V[(V.indexOf(c[k]) + 1) % V.length] }; Object.assign(opt, n); doing = key(n); duo.tell({ cfg: n }); busy = busy.then(() => doing === key(n) && g.apply(n)); await busy; draw(); }; } return b; }));
    $('d-msg2').textContent = note || (duo.full ? 'ห้องนี้เต็มแล้ว มีคนแข่งอยู่สองคน' : !H && !P && performance.now() - t0 > 6000 ? 'ยังไม่เจอหัวห้อง ถ้าเพื่อนสลับไปแอปอื่นอยู่ ให้เพื่อนกลับมาที่หน้าเกม เดี๋ยวต่อให้เอง' : P?.rtt > 350 ? 'เน็ตระหว่างสองเครื่องช้า รถเพื่อนอาจกระตุกบ้าง' : '');
    const b = $('d-go'); b.disabled = !(H && palOk && !away); b.textContent = H ? !P ? 'รอเพื่อนเข้าห้อง' : palOk && !away ? 'เริ่มแข่ง' : 'รอเพื่อนพร้อม' : duo.full ? 'ห้องเต็ม' : 'รอหัวห้องเริ่ม';
  };
  const draw = () => {
    /* a friend may be holding the same colours: the one who came second changes */
    if (!duo.host && duo.in && duo.pal && duo.pal.team === opt.team) { opt.team = free(opt.team); duo.team = opt.team; g.teams(); duo.tell({ team: opt.team }); return; }
    if (!duo.host && duo.in && duo.cfg && good(duo.cfg) && g.idle() && doing !== key(duo.cfg)) { load(duo.cfg); }
    const inside = !!duo.ch; $('d-find').hidden = inside; $('d-room').hidden = !inside; $('d-back').textContent = inside ? 'ออกจากห้อง' : 'กลับ'; if (inside) room(); else { find(); const b = $('d-go'); b.disabled = duo.state === 'none' || !!note && !/ไม่/.test(note); b.textContent = 'เปิดห้อง'; } g.drawn();
  };
  $('d-name').onchange = () => { duo.tell({ name: g.name($('d-name').value) }); $('d-name').value = duo.name; }; $('d-name2').onchange = () => duo.tell({ name: g.name($('d-name2').value) }); for (const i of ['d-name', 'd-name2']) $(i).onkeydown = e => { if (e.key === 'Enter') e.target.blur(); }; $('d-search').oninput = () => { note = ''; draw(); }; $('d-search').onkeydown = e => { if (e.key === 'Enter') $('d-list').querySelector('button:not(:disabled)')?.click(); };
  $('d-back').onclick = () => { if (duo.ch) leave(); else { wish = ''; g.pane('menu'); } }; $('d-go').onclick = () => { if (duo.ch) duo.launch(); else open(); }; $('d-copy').onclick = copy; $('d-link').onfocus = e => e.target.select(); $('d-open').onchange = e => { duo.open = e.target.checked; duo.post(); };
  const show = () => { $('d-name').value = duo.name = g.name(); note = ''; g.pane('duo'); tw ||= performance.now(); duo.connect(); draw(); setTimeout(draw, 9200); };
  addEventListener('hashchange', () => { if (hash.own === location.hash) { hash.own = null; return; } const c = hashCode(); if (c && c !== duo.code && g.idle()) { show(); enter(c); } });
  return { show, draw, leave, room: c => { show(); return mem.get() === c ? open(c) : enter(c); } };
}
