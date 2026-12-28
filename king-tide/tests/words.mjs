// Collects everything the game says during a test and checks that all of it exists in Thai.
import { WORDS, PATTERNS } from '../js/th.js';
const all = new Set();
export const said = (...a) => { for (const s of a) if (typeof s === 'string' && s) all.add(s); };
/** True when a line, and every name inside it, has a translation. */
export function covered(s) {
  if (!/[A-Za-z]{2}/.test(s) || WORDS[s] !== undefined) return true; for (const [re] of PATTERNS) { const m = re.exec(s); if (m) return m.slice(1).every(g => g === undefined || covered(g)); } return false;
}
export const missing = () => [...all].filter(s => !covered(s));
export const heard = () => all.size;
