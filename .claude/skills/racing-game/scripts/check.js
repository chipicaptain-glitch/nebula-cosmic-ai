#!/usr/bin/env node
// Tests a racing game made from the starter.
//   node check.js <game folder>                 driving rules in Node, then the page in a browser, with pictures
//   node check.js <game folder> --dry           only the driving rules: needs nothing but Node 18 or newer
//   options: --out <folder> for the pictures (default <game folder>/shots), --only phone,upright,tablet,desk, --page <file> to test another page such as a packed one
// The browser part needs Playwright (npm i playwright && npx playwright install chromium) and, where the CDN is blocked, npm i three@0.180.0.
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const args = process.argv.slice(2), opt = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args[i + 1]; }, dir = path.resolve(args.find((a, i) => !a.startsWith('--') && !['--out', '--only', '--page'].includes(args[i - 1])) || '.'), out = path.resolve(opt('out') || path.join(dir, 'shots')); let bad = 0;
const ok = (good, what, more = '') => { if (!good) bad++; console.log(`${good ? 'ok  ' : 'FAIL'} ${what}${more ? '  ' + more : ''}`); };

async function dry() {
  const get = f => import(pathToFileURL(path.join(dir, f)).href), { CARS, TRACKS, TEAMS, THEMES, GAME } = await get('data.js'), { Lap } = await get('js/lap.js'), { Car, LEVELS, think, assist, contact, order } = await get('js/drive.js');
  ok(TEAMS.length > Math.min(7, GAME.rivals), 'a team for every car', `${TEAMS.length} teams, ${GAME.rivals} rivals`);
  for (const c of CARS) { const S = c.shape, w = []; for (const k of c.open ? [] : ['top', 'belt', 'wide', 'base']) { const L = S[k]; if (!L) { w.push(`shape.${k} is missing`); continue; } if (L.some((p, i) => i && p[0] <= L[i - 1][0])) w.push(`shape.${k} has to go from tail to nose with z growing`); if (Math.abs(L[0][0] - S.z0) > .02 || Math.abs(L.at(-1)[0] - S.z1) > .02) w.push(`shape.${k} has to start at z0 (${S.z0}) and end at z1 (${S.z1})`); } if (S.z1 - S.z0 > 5.35) w.push('longer than 5.35 m: the paint picture has no room, raise PIC in model.js'); if (S.arch[0] - S.R < S.z0 || S.arch.at(-1) + S.R > S.z1) w.push('a wheel sticks out of the end of the car'); for (const k of ['top', 'acc', 'brake', 'grip']) if (!(c.drive?.[k] > 0)) w.push(`drive.${k} is missing`); ok(!w.length, `car "${c.name}"`, `${(S.z1 - S.z0).toFixed(2)} m long${w.map(x => '\n       - ' + x).join('')}`); }
  for (const t of TRACKS) {
    const T = new Lap(t), wrong = T.problems(); ok(!wrong.length, `lap "${t.name}"`, `${Math.round(T.L)} m, ${T.corners.length} real corners${wrong.map(w => '\n       - ' + w).join('')}`); ok(!!THEMES[t.theme], `theme of "${t.name}"`, t.theme);
    for (const kind of CARS) {
      const L = Array.from({ length: 8 }, (_, i) => { const c = new Car(kind, T).grid(i); c.skill = i / 3; return c; }); let sec = 0, hits = 0, still = 0, off = 0; const dt = 1 / 120, was = L.map(() => 0);
      for (; sec < 400 && !L.every(c => c.prog >= 2 * T.L); sec += dt) { order(L); L.forEach((c, i) => { think(c, L, LEVELS.mid, null, dt); c.step(dt); if (c.hit > .3 && was[i] <= .3) hits++; was[i] = c.hit; if (sec > 5 && c.v < 1) still += dt; if (!Number.isFinite(c.x + c.z + c.v)) off++; const k = Math.floor(c.prog / T.L); if (k > c.laps.length) c.laps.push(sec); }); contact(L); if (off) break; }
      const first = L.map(c => c.laps[1] - c.laps[0]).filter(Number.isFinite), a = Math.min(...first), z = Math.max(...first);
      /* somebody who only holds the gas, on easy: the car has to get them round */
      const p = new Car(kind, T).grid(0); let u = 0; for (; u < 300 && p.prog < T.L; u += dt) { Object.assign(p.inp, { gas: 1, brake: 0, steer: 0, drift: false, boost: false }); assist(p, 1); p.step(dt); }
      ok(!off && first.length === 8 && still < 6 && hits < 60, `${kind.id} on ${t.id}`, off ? 'positions became NaN' : `rivals lap ${a.toFixed(1)} to ${z.toFixed(1)} s, ${hits} hard hits, ${still.toFixed(1)} s standing; beginner on easy ${p.prog >= T.L ? u.toFixed(1) + ' s' : 'DID NOT GET ROUND'}`); if (p.prog < T.L) bad++;
    }
  }
}

async function browser() {
  const B = await require('./lib.js').browser(dir), only = opt('only')?.split(','), url = (opt('page') || 'index.html') + '?test'; if (!B) { console.log('skip the page: Playwright is not installed (npm i playwright && npx playwright install chromium)'); return; } fs.mkdirSync(out, { recursive: true });
  const SCREENS = { phone: [844, 390, 1], upright: [390, 844, 1], tablet: [1180, 820, 1], desk: [1366, 768, 0] };
  await Promise.all(Object.entries(SCREENS).filter(([n]) => !only || only.includes(n)).map(async ([name, [w, h, touch]], k) => {
    let p, errs;
    const E = f => p.evaluate(f), shot = n => p.screenshot({ path: path.join(out, `${name}-${n}.jpg`), type: 'jpeg', quality: 86 });
    try {
      p = await B.page({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: 1 }, url); errs = p.errs; await E('api.frame(1 / 60)'); await shot('1menu');
      const lost = () => E(`(() => { const up = matchMedia('(pointer: coarse) and (orientation: portrait) and (max-width: 700px)').matches, side = r => up ? [r.top, r.bottom] : [r.left, r.right]; return [...document.querySelectorAll('.panel')].filter(p => p.offsetParent || p.offsetWidth).flatMap(p => { const [a, b] = side(p.getBoundingClientRect()); return [...p.querySelectorAll('button, h1, h2, li')].filter(e => e.offsetWidth).filter(e => { const [c, d] = side(e.getBoundingClientRect()); return c < a - 1 || d > b + 1; }).map(e => e.textContent.trim().slice(0, 20)); }); })()`), out1 = await lost(); ok(!out1.length, `${name}: everything in the menu is on the panel`, out1.join(', '));
      const nt = await E('api.TRACKS.length'), nc = await E('api.CARS.length'); await E(`api.pick.track = ${k % nt}; api.pick.car = ${k % nc}; api.menu(); api.auto = true; api.go(); api.run(1.6); api.frame(1 / 60)`); await shot('2grid'); await E('api.run(9); api.frame(1 / 60)'); await shot('3race'); const i = await E('({ t: api.R.info.render.triangles, c: api.R.info.render.calls, v: api.me.v, p: api.me.prog })'); ok(i.v > 5 && i.p > 20, `${name}: the race runs`, `${Math.round(i.v * 3.6)} km/h after 6 s, ${Math.round(i.t / 1000)} thousand triangles, ${i.c} draw calls`);
      if (touch) { await E('api.auto = false'); const r = await E(`(() => { const r = document.getElementById('steer').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`), up = name === 'upright', x = r[0] + r[2] / 2, y = r[1] + r[3] / 2, d = up ? r[3] * .3 : r[2] * .3; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(up ? x : x + d, up ? y + d : y, { steps: 3 }); const s = await E('api.hand.pad'); await p.mouse.up(); ok(s < -.8, `${name}: sliding a thumb to the right steers right`, String(+s.toFixed(2))); await E('api.auto = true'); }
      await E(`api.me.inp.drift = false; api.pick.laps = 1; api.run(20)`); const T = await E('api.lap.L'); for (let q = 0; q < 14 && await E(`api.stage`) !== 'result'; q++) await E('api.run(15)'); await E('api.run(1.5); api.frame(1 / 60)'); ok(await E(`api.stage`) === 'result', `${name}: the race ends`, `lap of ${Math.round(T)} m`); await shot('4result'); ok(!errs.length, `${name}: no errors on the page`, errs.slice(0, 3).join(' | '));
      const wide = await E(`[...document.querySelectorAll('button, h1, h2')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 2).map(e => e.textContent.slice(0, 20))`); ok(!wide.length, `${name}: no words cut off`, wide.join(', '));
    } catch (e) { ok(false, `${name}: ${e.message.split('\n')[0]}`); } })); await B.close(); console.log('pictures in ' + out);
}
(async () => { await dry(); if (!args.includes('--dry')) await browser(); console.log(bad ? `${bad} problem(s)` : 'all good'); process.exit(bad ? 1 : 0); })();
