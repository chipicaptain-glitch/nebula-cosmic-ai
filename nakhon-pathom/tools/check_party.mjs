// Self-check of the feast's clockwork:  NPM=/path/to/node_modules node tools/check_party.mjs
import assert from 'node:assert'; import { registerHooks } from 'node:module'; import { pathToFileURL } from 'node:url';
const at = f => pathToFileURL(process.env.NPM + '/three/' + f).href; registerHooks({ resolve: (s, c, next) => s === 'three' ? { url: at('build/three.module.js'), shortCircuit: true } : s.startsWith('three/addons/') ? { url: at('examples/jsm/' + s.slice(13)), shortCircuit: true } : next(s, c) });
const { flight, DEEDS, LEAD, WISH } = await import('../web/js/party.js'), { calendar } = await import('../web/js/newyear.js'), T = s => Date.parse(s + '+07:00'), f = s => new Date(flight(T(s), calendar(T(s))) + 7 * 36e5).toISOString().slice(11, 19);
assert.equal(f('2026-12-31T16:02:00'), '16:15:00'); assert.equal(f('2026-12-31T16:16:00'), '16:15:00'); assert.equal(f('2026-12-31T16:17:00'), '16:45:00'); assert.equal(f('2026-12-31T23:46:00'), '23:45:00');
assert.equal(f('2026-12-31T23:50:00'), '00:04:22', 'the next one is right after the fireworks of midnight'); assert.equal(f('2027-01-01T00:05:00'), '00:04:22'); assert.equal(f('2027-01-01T00:07:00'), '00:15:00');
for (const c of Object.keys(DEEDS)) assert.match(c, /^[c-z]$/, 'letters 0-9, a and b belong to the hidden boxes'); assert(9 + 12 + Object.keys(DEEDS).length <= 60, 'fits the rule of ny'); assert.match(LEAD, /^[a-gC.]{64}$/); assert(WISH.every(w => w.length < 60));
console.log('ok');
