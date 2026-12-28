// Where things are on the picture. index.html works out its shape (KT.fit): on a phone held upright the whole page is turned a quarter clockwise, and on a very small screen it is shown a little smaller. The browser still counts in its own pixels, so positions go through here.
const K = () => (globalThis.KT?.w ? globalThis.KT : { w: innerWidth, h: innerHeight, vw: innerWidth, s: 1, turn: false });

export const stage = {
  /** Width and height of the picture, in its own pixels. */
  get w() { return K().w; },
  get h() { return K().h; },
  /** How many screen dots make one of them. */
  get dpr() { return (devicePixelRatio || 1) * K().s; },
  /** A phone held sideways: little height for everything on screen. */
  get low() { return this.h <= 520 && this.w / this.h > .8; },
  /** Where a finger or the mouse is. */
  at(e) { const k = K(); return k.turn ? [e.clientY / k.s, (k.vw - e.clientX) / k.s] : [e.clientX / k.s, e.clientY / k.s]; },
  /** Where an element is. */
  box(el) { const k = K(), r = el.getBoundingClientRect(), [l, t, w, h] = (k.turn ? [r.top, k.vw - r.right, r.height, r.width] : [r.left, r.top, r.width, r.height]).map(v => v / k.s); return { left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }; },
  /** Fill the whole screen, or stop. A phone that can do it also keeps the picture on its side. */
  full(on = !document.fullscreenElement) { try { (on ? document.documentElement.requestFullscreen()?.then(() => K().phone && screen.orientation?.lock?.('landscape')) : document.exitFullscreen())?.catch(() => { }); } catch { } },
  /** The bars of an Android browser leave little of a phone on its side, so there the game starts in full screen. Needs a press of the player's. */
  start() { try { if (K().phone && /Android/i.test(navigator.userAgent) && document.fullscreenEnabled && !document.fullscreenElement) this.full(true); } catch { } },
};
