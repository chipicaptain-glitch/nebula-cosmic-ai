// Where a browser remembers who is signed in. Firebase uses IndexedDB. On an iPad another tab of the game, asleep, can hold that store so nothing more can be
// written to it, and every sign-in then ends in auth/internal-error. localStorage cannot be held, so it is used instead; whoever was signed in is brought over once.
const DONE = 'npt-in', nap = (ms, v) => new Promise(r => setTimeout(r, ms, v));
const old = key => new Promise(done => {
  const q = indexedDB.open('firebaseLocalStorageDb'); q.onupgradeneeded = () => q.transaction.abort(); q.onerror = () => done(null);      // no such store: do not leave an empty one behind
  q.onsuccess = () => { const d = q.result, end = v => { d.close(); done(v); }; if (!d.objectStoreNames.contains('firebaseLocalStorage')) return end(null); const g = d.transaction('firebaseLocalStorage', 'readonly').objectStore('firebaseLocalStorage').get(key); g.onsuccess = () => end(g.result?.value || null); g.onerror = () => end(null); };
});
/** The page's sign-in. Every page of the site must use this one, or they take the memory from each other. */
export async function signIn(au, app, conf) {
  const key = `firebase:authUser:${conf.apiKey}:[DEFAULT]`;
  try { if (!localStorage.getItem(DONE) && !localStorage.getItem(key)) { const v = await Promise.race([old(key), nap(3000)]); if (v) localStorage.setItem(key, JSON.stringify(v)); } localStorage.setItem(DONE, '1'); } catch { }
  return au.initializeAuth(app, { persistence: [au.browserLocalPersistence, au.browserSessionPersistence, au.inMemoryPersistence], popupRedirectResolver: au.browserPopupRedirectResolver });
}
/** Try once more, remembering nothing, when the browser refuses to write even there. */
export const atLeast = (au, auth, f) => f().catch(async e => { if (e?.code !== 'auth/internal-error') throw e; await au.setPersistence(auth, au.inMemoryPersistence).catch(() => 0); return f(); });
