// The train's pedals and timetable sums:   NPM=/path/to/node_modules node tools/check_rail.mjs
import assert from 'node:assert'; import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`const N='file://${process.env.NPM}/three/';export const resolve=(s,c,n)=>s==='three'?{url:N+'build/three.module.js',shortCircuit:true}:s.startsWith('three/addons/')?{url:N+'examples/jsm/'+s.slice(13),shortCircuit:true}:n(s,c);`));
const { pull, TOP, BRAKE } = await import('../web/js/rail.js');
let v = 0, s = 0, t = 0; while (v < 25 && t < 200) { v = pull(v, 1, 0, .04); t += .04; } assert(t > 20 && t < 90, 'reaches 90 km/h in ' + t.toFixed(0) + ' s');
for (let i = 0; i < 9000; i++) v = pull(v, 1, 0, .04); assert(v <= TOP && v > TOP * .97, 'tops out at ' + v);
while (v > 0) { v = pull(v, 0, 1, .04); s += v * .04; } assert(Math.abs(s - TOP * TOP / 2 / BRAKE) < 12, 'stops in ' + s.toFixed(0) + ' m, as the warning reckons');
for (let i = 0; i < 400; i++) v = pull(v, 0, 1, .04); assert(v === -3, 'backs up slowly'); for (let i = 0; i < 9000; i++) v = pull(v, 0, 0, .04); assert(Math.abs(v) < 1e-6, 'rolls to a stop'); assert.equal(pull(0, 0, 0, .04), 0);
console.log('rail ok');
