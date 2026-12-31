// Self-check of the words for looks and car tunings:  NPM=/path/to/node_modules node tools/check_look.mjs
import assert from 'node:assert'; import { registerHooks } from 'node:module'; import { pathToFileURL } from 'node:url';
const three = pathToFileURL(process.env.NPM + '/three/build/three.module.js').href; registerHooks({ resolve: (s, c, next) => s === 'three' ? { url: three, shortCircuit: true } : next(s, c) });
const look = await import('../web/js/look.js'), tune = await import('../web/js/tune.js');
for (const [m, max] of [[look, 40], [tune, 24]]) {
  assert(m.PARTS.length <= max, 'fits the database rule'); for (const p of m.PARTS) assert((p.c ? look.HUES : p.of).length <= 36 && p.t && p.g && (Array.isArray(p.p) ? p.p.length === p.of.length : p.p >= 0));
  const a = m.PARTS.map((p, i) => (i * 7 + 3) % (p.c ? look.HUES : p.of).length); assert.deepEqual(m.read(m.write(a)), a); assert.match(m.write(a), /^[0-9a-z]*$/); assert.equal(m.write(m.read('')), '');
  for (const bad of [undefined, null, 'zzzzzzzzzzzzzzzzzzzzzzzz', '<b>', 5]) assert(m.read(bad).every((v, i) => v >= 0 && v < (m.PARTS[i].c ? look.HUES : m.PARTS[i].of).length), 'nonsense reads as nothing');
}
assert.equal(look.NAMES.length, look.HUES.length); assert.deepEqual(tune.drives(null), tune.DRIVE); assert(tune.drives(tune.read('00000000000' + '3')).top > 1.1);
console.log('ok');
