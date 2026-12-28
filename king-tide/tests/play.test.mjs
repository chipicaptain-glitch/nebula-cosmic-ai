// Plays the whole game with the computer player: every mission and every side activity, several at a time.
import { spawn } from 'child_process';
import { availableParallelism } from 'os';
import { fileURLToPath } from 'url';
const here = fileURLToPath(new URL('.', import.meta.url)), only = process.argv.slice(2);
let jobs = [...'king float long paper gate shake soup borrow race wash'.split(' ').map(m => ['mission.mjs', m]), ...'police races taxi courier shops boats jumps tide save'.split(' ').map(m => ['side.mjs', m]), ...[1, 2, 3, 4].map(n => ['side.mjs', 'chaos', n])]; if (only.length) jobs = jobs.filter(j => only.includes(j[1]));
let bad = 0, n = 0; const t0 = Date.now(), next = () => { const j = jobs.shift(); if (!j) return Promise.resolve(); n++; return new Promise(done => { const c = spawn(process.execPath, [here + j[0], ...j.slice(1).map(String)], { stdio: ['ignore', 'pipe', 'pipe'] }); let o = ''; c.stdout.on('data', d => (o += d)); c.stderr.on('data', d => (o += d)); const kill = setTimeout(() => { o += '\n  took too long'; c.kill('SIGKILL'); }, 280000); c.on('close', code => { clearTimeout(kill); if (code) bad++; const L = o.trim().split('\n'); console.log(code ? L.slice(-24).join('\n') + (/^FAIL/m.test(o) ? '' : `\nFAIL ${j.join(' ')}`) : L.at(-1)); done(); }); }).then(next); };
await Promise.all(Array.from({ length: Math.max(1, Math.min(4, availableParallelism())) }, next)); console.log(`${n - bad} of ${n} passed in ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad ? 1 : 0);
