// Who can be hurt in the fight mode, and what a gang's word may hold:   NPM=/path/to/node_modules node tools/check_gang.mjs
import assert from 'node:assert'; import { registerHooks } from 'node:module'; import { pathToFileURL } from 'node:url';
const three = pathToFileURL(process.env.NPM + '/three/build/three.module.js').href; registerHooks({ resolve: (s, c, next) => s === 'three' ? { url: three, shortCircuit: true } : next(s, c) });
const { harm, gang, crew, BLOW, SLACK } = await import('../web/js/gang.js'), me = { on: true, down: 0, safe: 0, away: false, g: '' }, foe = { hp: 50, k: '', g: '4มังกร' };
assert.equal(harm(me, foe, 'p', 1.5), BLOW.p.harm); assert.equal(harm(me, foe, 'k', 1.5), BLOW.k.harm);
for (const [why, m, f, d] of [['mode off', { on: false }], ['they are not in it', {}, { hp: 0 }], ['they are down', {}, { hp: -1 }], ['they sit in a car', {}, { k: 'sedan' }], ['I am down', { down: 2 }], ['just got up', { safe: 1 }], ['in a car or a room', { away: true }], ['same gang', { g: '4มังกร' }], ['too far', {}, {}, BLOW.p.reach + SLACK + .1]]) assert.equal(harm({ ...me, ...m }, { ...foe, ...f }, 'p', d || 1.5), 0, why);
assert.equal(gang('4มังกร').n, 'มังกร'); for (const bad of ['', '4', '0ก', 'zกก', undefined, '4 ']) assert.equal(gang(bad), null, String(bad)); assert(!/fuck/i.test(gang('4fuck gang').n)); assert.equal(crew({ r: '', hp: 40, g: '4มังกร' }), 'g~4มังกร'); assert.equal(crew({ r: 'pol', hp: 40, g: '4มังกร' }), 'pol'); assert.equal(crew({ r: '', hp: 0, g: '4มังกร' }), '');
console.log('gang ok');
