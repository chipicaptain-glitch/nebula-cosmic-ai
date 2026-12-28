// Plays one story mission from start to finish with the computer player:  node tests/mission.mjs <id> [-v] [k=checkpoint]
import { play, G, P, Bot, MISSIONS } from './bot.mjs';
import { missing } from './words.mjs';
const id = process.argv[2], num = (n, d) => +(process.argv.find(a => a.startsWith(n + '='))?.slice(n.length + 1) ?? d); if (!MISSIONS.some(m => m.id === id)) { console.log('missions: ' + MISSIONS.map(m => m.id).join(' ')); process.exit(1); }
// give up early when the objective has not changed for a long time
const run = Bot.prototype.run, stall = num('stall', 170); Bot.prototype.run = function (sec, until) { let last = '', since = 0; return run.call(this, sec, () => { const key = (G.story.ctx?.text || '') + this.fails; if (key !== last) { last = key; since = this.t; } return until() || this.t - since > stall; }); };
const r = play(id, { verbose: process.argv.includes('-v'), k: num('k', 0), max: num('max', 800) }), lost = missing(), ok = r.ok && !lost.length;
if (!r.ok) { const p = G.player.pos(); console.log(r.log.slice(-14).join('\n')); console.log(`  stopped at: ${r.text || 'no objective'}, ${P.toLogic(p.x, p.z).map(n => n.toFixed(0))}, ${G.player.state}, prompt ${G.prompt?.text || 'none'}`); } for (const w of lost) console.log('  no Thai for: ' + w);
console.log(`${ok ? 'PASS' : 'FAIL'} ${id}: ${r.t.toFixed(0)} s of play, ${r.fails} retries${r.fails ? ' (' + r.failText + ')' : ''} (${(r.ms / 1000).toFixed(1)} s)`); process.exit(ok ? 0 : 1);
