// The districts without a screen: node tools/check_zone.mjs. Do metres convert both ways, does every trip end inside a map, and does every map have its files?
import assert from 'assert'; import fs from 'fs'; const web = new URL('../web/', import.meta.url);
for (const id of ['town', 'lp', 'ku']) {
  globalThis.location = { search: '?area=' + id }; const A = await import(`../web/js/areas.js?${id}`), { AREAS, here } = A; assert.equal(A.area, id); assert.equal(A.town, id === 'town');
  const p = { x: 12, z: -34, n: 'ก' }; assert.deepEqual(A.home(A.abroad(p)), p); assert.deepEqual(A.clamp(1e6, -1e6), [here.box[2], here.box[1]]); assert.equal(A.whose(0, 0), id, 'my own middle is mine');
  for (const [k, a] of Object.entries(AREAS)) { assert.equal(A.whose(a.at[0] - here.at[0], a.at[1] - here.at[1]), k); if (k !== id) assert(A.apart(k) > 9000 && here.at.concat(a.at).every(v => Math.abs(v) < 6e4 - 5e3), 'inside what the rules allow'); }
  for (const [x, z, to] of here.exits) assert(AREAS[to] && to !== id && A.inside(x, z), id + ' way out ' + to); assert(new Set(here.exits.map(e => e[2])).size >= 1);
  if (id === 'town') continue; const dir = new URL(`data/${id}/`, web), J = f => JSON.parse(fs.readFileSync(new URL(f, dir))); assert(A.inside(here.start[0], here.start[1])); for (const f of ['buildings.json', 'trees.csv', 'roads.json', 'town.json', 'play.json']) assert(fs.existsSync(new URL(f, dir)), id + ' ' + f);
  const S = J('play.json').spots; assert(S.length > 8); for (const s of S) assert(A.inside(s[4], -s[5]), id + ' ' + s[0]); console.log(id, S.length, 'places', here.exits.length, 'ways out');
}
console.log('ALL PASS');
