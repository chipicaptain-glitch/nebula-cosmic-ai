// Words on screen. English is built in; Thai lives in its own file as {english: translation} plus patterns for lines with numbers and names in them.
let dict = null, pats = [];
export const lang = { id: 'en' };
export async function setLang(id) {
  if (id === 'auto') { const l = globalThis.navigator?.languages?.[0] || globalThis.navigator?.language || 'en'; id = /^th/i.test(l) ? 'th' : 'en'; }
  let m = null; if (id === 'th') try { m = await import('./th.js'); } catch { id = 'en'; } else id = 'en'; dict = m?.WORDS || null; pats = m?.PATTERNS || [];
  lang.id = id; if (globalThis.document) document.documentElement.lang = id;
}
export function tr(s) {
  if (!dict || typeof s !== 'string' || !s) return s; const hit = dict[s]; if (hit !== undefined) return hit;
  for (const [re, out] of pats) { const m = re.exec(s); if (m) return out.replace(/\$(\d)/g, (_, k) => tr(m[k] ?? '')); } return s;
}
