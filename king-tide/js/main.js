// Starts the game: loads the city, owns the frame loop, and passes each frame from the rules to the picture.
import * as P from './plan.js';
import { G } from './state.js';
import { View, QUALITY } from './view.js';
import { U, initTextures, initMaterials } from './gfx.js';
import { World } from './world.js';
import { Props } from './props.js';
import { Fleet } from './fleet.js';
import { People, animate } from './people.js';
import { Marks } from './marks.js';
import { FX } from './fx.js';
import { Extras } from './extras.js';
import { Sim } from './sim.js';
import { Ped } from './peds.js';
import { Input, blank } from './input.js';
import { UI } from './ui.js';
import { Touch } from './touch.js';
import { Sound } from './audio.js';
import { Title, Intro } from './title.js';
import { load, loadSet, hasSet, storeSet, store, autosave, snapshot, fresh, wipe } from './save.js';
import { cloud } from './cloud.js';
import { MISSIONS } from './missions.js';
import { setLang, tr } from './lang.js';
import { PI, clamp, damp, smooth, money } from './util.js';

const KT = window.KT, media = q => { try { return matchMedia(q).matches; } catch { return false; } }, breathe = () => new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(() => setTimeout(f)); setTimeout(f, 90); });
/** Total pixels drawn at each quality, whatever the screen. */
const PIXELS = { low: .8e6, medium: 1.6e6, high: 3.2e6 }, REACH = { low: 85, medium: 125, high: 170 }, _v = {};

class Game {
  constructor() { this.settings = loadSet(); this.small = media('(pointer: coarse)'); this.last = 0; this.redraw = true; this.acc = 0; this.n = 0; this.lx = 1e9; this.lz = 1e9; this.stops = this.look = 0; }

  /* ---------- loading ---------- */
  async boot(hot) {
    const say = async (m, p) => { KT.say(m ? tr(m) : '', p); await breathe(); }; cloud.link({ changed: () => this.linked(), prefs: () => ({ ...this.settings, quality: undefined }), usePrefs: hasSet() ? null : p => this.adoptSet(p) }, hot?.link); await setLang(this.settings.lang); await say('Loading the city', .36);
    await Promise.all([['400 40px "Dela Gothic One"', 'K'], ['500 20px Kanit', 'K'], ['700 20px Kanit', 'K'], ['700 20px Kanit', 'ก'], ['500 20px Kanit', 'ก']].map(([f, t]) => document.fonts.load(f, t).catch(() => { }))); KT.size();
    const cv = this.cv = document.getElementById('view'); this.veil = document.getElementById('veil'); this.pain = document.getElementById('pain'); this.auto = this.guess(cv); const name = this.settings.quality === 'auto' ? this.auto : this.settings.quality; const q = this.q = this.make(name);
    const v = this.view = G.view = new View(cv, q); G.aspect = v.w / v.h; await say('Mixing the paint', .4); initTextures(q); initMaterials(); await say('', .46);
    const w = this.world = new World(v.scene, q); for (const [m, p] of w.build()) await say(m, .46 + p * .42); await say('Planting the trees', .8); this.props = G.props = new Props(v.scene); this.props.far = q.far; await say('Fuelling the scooters', .85); this.fleet = new Fleet(v.scene); await say('Waking everybody up', .89); this.people = new People(v.scene); this.marks = G.marks = new Marks(v.scene); this.fx = G.fx = new FX(v.scene); G.fx.vents = w.smoke; this.extras = new Extras(v.scene, w, this.fleet);
    this.input = G.input = new Input(cv); this.snd = G.snd = new Sound(); const s = this.sim = new Sim(v.scene, q); v.hideInMirror = [w.sea, w.pools, G.env.rainMesh]; this.ui = G.ui = new UI(this); this.touch = new Touch(document.getElementById('touch'), this.input); if (this.small) this.input.setTouch(true); G.env.onThunder = () => this.snd.thunder(); G.env.onTide = on => this.tide(on);
    for (const k in this.settings) this.apply(k, true); this.title = new Title(this); s.start(hot?.save || fresh()); await say('Checking the tide', .93); this.title.next(); G.title = true; this.sim.step(1 / 60, blank()); await this.warm(); KT.say('', 1); this.events(); document.body.classList.remove('booting');
    if (hot?.save && hot.playing) { this.ready = true; this.title.stop(); document.getElementById('title').hidden = true; KT.done = true; this.begin(hot.save, true); } else { await new Promise(r => setTimeout(r, 420)); if (!load()) await cloud.settled(1800); if (this.late) for (const k in this.settings) if (k !== 'quality') await this.apply(k); this.ready = true; this.title.show(true); }
    this.last = performance.now(); this.loop = t => this.frame(t); requestAnimationFrame(this.loop);
  }
  /** Draw once with everything in view so nothing stutters later. */
  async warm() { const v = this.view; this.place(0); try { await Promise.race([v.r.compileAsync(v.scene, v.cam), new Promise(r => setTimeout(r, 6000))]); } catch { } KT.say('', .97); await breathe(); this.draw(1 / 60); await breathe(); }
  make(name) { const q = { ...QUALITY[name] }; q.id = name; q.px = PIXELS[name]; q.dpr = 2.2; q.reach = REACH[name]; return q; }
  guess(cv) { let r = ''; try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'); r = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); } catch { } this.gpu = r; if (/swiftshader|llvmpipe|software|basic render/i.test(r)) return 'low'; if (this.small) return 'medium'; return (navigator.hardwareConcurrency || 4) >= 8 ? 'high' : 'medium'; }
  setQuality(name) { const q = this.q = this.make(name), v = this.view; v.setQuality(q); G.env.setShadow(q); this.sim.setQuality(q); this.props.far = q.far; this.lx = 1e9; this.redraw = true; this.n = this.acc = this.slow = this.cap = 0; this.tried = null; }

  /* ---------- settings ---------- */
  async set(k, v) { this.settings[k] = v; storeSet(this.settings); cloud.push(); await this.apply(k); }
  /** Settings from the player's other device, for a browser that has none of its own. */
  adoptSet(p) { for (const k of ['lang', 'easy', 'music', 'sfx', 'sens', 'invert', 'calm', 'steer']) { const v = p[k]; if (typeof v !== (k === 'calm' ? 'boolean' : typeof this.settings[k])) continue; this.settings[k] = v; if (this.ready) this.apply(k); else this.late = true; } storeSet(this.settings); }
  apply(k, first) {
    const s = this.settings, v = s[k]; if (k === 'quality' && !first) this.setQuality(v === 'auto' ? this.auto : v); if (k === 'music' || k === 'sfx') this.snd.volume(s.music, s.sfx); if (k === 'sens') this.input.sens = v; if (k === 'invert') this.input.inv = v; if (k === 'calm') G.calm = v ?? media('(prefers-reduced-motion: reduce)'); if (k === 'steer') this.touch.scheme = v;
    if (k === 'easy' && G.save) { G.save.easy = v; G.easy = v; } if (k === 'lang' && !first) return setLang(v).then(() => { this.touch.relabel(); this.ui.relabel(); if (G.title && !this.ui.menus.open) this.title.menu(); });
  }

  /* ---------- starting and stopping ---------- */
  wake() { this.snd.unlock(); }
  begin(save, quick) {
    const s = save || fresh(), virgin = !s.done.includes('soup'); if (!save) wipe(); if (virgin) s.x = s.z = null; s.easy = this.settings.easy; this.sim.start(s); G.easy = s.easy; this.ui.reset(); this.input.clear(); document.getElementById('hud').hidden = false; G.playing = true; this.lx = 1e9; this.intro = null; this.snd.start(); if (virgin) { if (quick || save) { G.cam.snap(G.player.yaw); G.story.start('soup'); } else this.intro = new Intro(this); } else { G.cam.snap(G.player.yaw); if (!quick) this.ui.toast('Welcome back'); } store(snapshot());
  }
  toTitle() { autosave(); if (G.story.active) { G.story.stop(); G.story.hush(); } this.intro = null; this.input.unlock(); this.title.show(); }
  /** News about the player's saves on other devices. */
  linked() { if (this.ready && G.title && !this.title.busy && !this.title.nav.hidden) this.title.menu(); }
  askOther() { const o = cloud.other, M = this.ui.menus; M.ask('A game from your other device', `${o.done.length} of ${MISSIONS.length} jobs done, ${money(o.money)}. Pick one to play. The other one is replaced.`, 'Play that one', 'Keep playing this one', () => { M.close(); this.toTitle(); this.title.leave(cloud.take()); }, () => { cloud.mine(); M.close(); }); }
  menuOpened() { G.paused = !G.title; this.input.unlock(); this.input.clear(); this.redraw = true; this.snd.pause(true); }
  menuClosed() { G.paused = false; const I = this.input; I.clear(); setTimeout(() => I.clear(), 0); if (G.playing) I.lock(); this.snd.pause(false); this.last = performance.now(); }
  tide(on) { if (!G.playing || G.title) return; this.snd.play('tide'); if (!G.story.active) this.ui.toast(on ? 'King tide. The water is coming up.' : 'The tide has turned. The water is going down.', 4.5); if (on && !G.save.seen.tide) { G.save.seen.tide = 1; this.ui.teach('tide'); } }
  events() {
    const v = this.view, rs = this.fit = () => { KT.size(); if (this.turned !== KT.turn) { this.turned = KT.turn; this.touch.drop(); } v.scale = v.scale || 1; v.resize(); G.aspect = v.w / v.h; this.ui.size(); this.redraw = true; }; let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(rs, 60); }); addEventListener('orientationchange', () => setTimeout(rs, 250)); rs();
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.playing) autosave(); cloud.flush(); this.snd.pause(true); if (G.playing && !this.ui.menus.open && !this.intro) this.ui.menus.pause(); } else { this.last = performance.now(); this.redraw = true; if (!this.ui.menus.open) this.snd.pause(false); } }); addEventListener('pagehide', () => { if (G.playing) autosave(); cloud.flush(); });
    this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); v.lost = true; setTimeout(() => { if (v.lost) this.ui.menus.ask('The picture stopped', 'The graphics chip was reset. Your progress is saved. Reload the page to carry on.', 'Reload', 'Wait', () => location.reload(), () => this.ui.menus.close()); }, 2500); }); this.cv.addEventListener('webglcontextrestored', () => { v.lost = false; if (this.ui.menus.kind === 'ask') this.ui.menus.close(); rs(); }); for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, () => this.wake(), { passive: true }); addEventListener('pointerdown', () => { const I = this.input; if (!G.playing || !(G.story.block || this.intro) || this.ui.menus.open) return; I.press('skip'); setTimeout(() => I.release('skip'), 60); }, { passive: true }); addEventListener('gesturestart', e => e.preventDefault()); addEventListener('dblclick', e => e.preventDefault());
  }

  /* ---------- every frame ---------- */
  frame(now) {
    requestAnimationFrame(this.loop); if (this.hold) return; const raw = (now - this.last) / 1000; if (raw < .0104) return; this.last = now; if (++this.look % 40 === 0 && (innerWidth !== KT.vw || innerHeight !== KT.vh)) this.fit(); if (document.hidden || this.view.lost) return; const dt = Math.min(.1, raw), I = this.input, M = this.ui.menus; I.poll(dt);
    if (M.open && !G.title) { this.ui.frame(dt); this.snd.frame(dt); if (this.redraw) { this.redraw = false; this.draw(0); } return; }
    if (G.playing && !this.intro) { if (I.pauseHit) { M.pause(); return; } if (I.mapHit && !G.story.block && !G.locked) { M.pause('map'); return; } if (cloud.other && !G.story.block && !G.locked) { this.askOther(); return; } }
    if (I.radioHit && !G.title && G.player.state === 'drive') this.snd.next(); this.tune(raw); const n = clamp(Math.ceil(dt * 60 - .15), 1, 4), h = dt / n * G.slow; for (let k = 0; k < n; k++) { this.sim.step(h, G.title ? BLANK : I); this.extras.step(h); if (k === 0) I.used(); }
    if (G.title) this.title.frame(dt); else if (this.intro) { if (I.skipHit || I.pauseHit) this.intro.cut = this.intro.t > .6; if (this.intro.step(dt)) this.intro = null; }
    this.touch.frame(dt); this.ui.frame(dt); this.snd.frame(dt); this.draw(dt);
  }
  /** Keep the picture smooth: sharpness first, then a lower quality level. Only ever steps down. */
  /** Slow frames: draw fewer pixels first. If that does not help, the picture is not the problem. A steady 30 a second is a battery saver and is left alone; anything slower gets a lighter city. */
  tune(raw) {
    if (raw > .25) { this.n = this.acc = 0; return; } this.acc += raw; this.n++; if (this.acc < 1.6 || this.n < 8) return; const ms = this.acc / this.n * 1000, v = this.view; this.n = this.acc = 0; this.ms = ms; if (ms < 21.5) { this.slow = this.cap = 0; this.tried = null; return; } if (this.cap && ms < this.cap * 1.12) return;
    const lower = () => { if (this.settings.quality !== 'auto' || this.q.id === 'low') return false; this.auto = this.q.id === 'high' ? 'medium' : 'low'; this.setQuality(this.auto); return true; }, t = this.tried;
    if (t) { if (ms < t.ms * .94) this.tried = null; else if (t.n > 1) { v.scale = t.scale; v.resize(); this.tried = null; if (t.ms < 37 || !lower()) this.cap = t.ms; return; } }
    this.slow = (this.slow || 0) + 1; if (this.slow < 2) return; this.slow = 0; if (v.scale > .58) { (this.tried ||= { ms, scale: v.scale, n: 0 }).n++; v.scale = Math.max(.55, v.scale * .84); v.resize(); } else if (!lower()) this.cap = ms;
  }
  place(dt) {
    const v = this.view, c = G.cam, m = v.cam; m.position.set(c.x, c.y, c.z); if (Math.abs(m.fov - c.fov) > .01) { m.fov = c.fov; m.updateProjectionMatrix(); } m.lookAt(c.tx, c.ty, c.tz);
  }
  draw(dt) {
    const v = this.view, w = this.world, fl = this.fleet, pe = this.people, c = G.cam, p = G.player, e = G.env, q = this.q, night = U.uNight.value, x = c.x, z = c.z, X = this.extras; this.place(dt);
    w.sea.position.y = e.level; w.sea.updateMatrixWorld(); this.props.refresh(x, z); if (Math.hypot(x - this.lx, z - this.lz) > 8) { this.lx = x; this.lz = z; for (const k of w.chunks.values()) { const d = Math.hypot(k.x - x, k.z - z) - 118, on = d < q.det; if (k.m.det) k.m.det.visible = on; if (k.m.sgn) k.m.sgn.visible = on; } }
    const l = Math.hypot(c.tx - x, c.tz - z) || 1, f = e.R * .6, fx = x + (c.tx - x) / l * f, fz = z + (c.tz - z) / l * f; e.follow(fx, G.title ? 0 : p.pos().y, fz); v.plane = Math.max(P.ground(x, z, c.y + .5).h, e.level); if (v.plane > c.y - .3) v.plane = e.level;
    const px = v.H / (2 * Math.tan(v.cam.fov * PI / 360)); w.haloMat.uniforms.uPx.value = w.sigMat.uniforms.uPx.value = fl.gm.uniforms.uPx.value = px; this.fx.px?.(px);
    // vehicles
    fl.begin(); pe.begin(); const T = G.t, me = p.car, far = 160 + 260 * q.far; p.mount = me; if (!G.title && !(c.mode === 'play' && c.d < .75) && (!me || me.s.open)) pe.add(p);
    for (const k of G.cars) { if (k.gone) continue; const d = Math.hypot(k.x - x, k.z - z); if (d > far) continue; _v.id = k.id; _v.type = k.type; _v.x = k.x; _v.y = k.vy0; _v.z = k.z; _v.yaw = k.yaw; _v.pitch = k.pitch + k.dive; _v.roll = k.roll + k.lean; _v.c1 = k.c1; _v.c2 = k.c2; _v.lights = k.lights; _v.brake = k.brake; _v.siren = k.siren; _v.dmg = k.dmg; _v.steer = k.steer; _v.spin = k.spin; _v.lift = k.lift; fl.add(_v, night); const b = k.driver; if (b && b !== 'player' && k.s.open && !(b instanceof Ped) && b.look && d < q.reach) this.rider(k, b, dt, T, pe); }
    X.draw(x, z); fl.end();
    for (const b of G.peds) { if (b.gone || b.inCar && !b.inCar.s.open) continue; if (Math.hypot(b.x - x, b.z - z) < q.reach) { b.mount = b.inCar; pe.add(b); } } pe.end(); if (c.mode === 'play') this.marks.draw(x, z); else this.marks.draw(1e9, 1e9); this.fx.draw(); X.sky(U.uTime.value, x, z);
    // the player's own headlights
    const L = e.head; if (me && me.lights && !me.dead && !G.title) { const S = Math.sin(me.yaw), C = Math.cos(me.yaw), o = me.s.L * .46; L.position.set(me.x + S * o, me.y + .95, me.z + C * o); L.target.position.set(me.x + S * (o + 20), me.y - .5 - Math.sin(me.pitch) * 20, me.z + C * (o + 20)); L.intensity = 46 * night; } else L.intensity = 0;
    v.kick = damp(v.kick, 0, 3.2, dt); v.hurt = clamp(v.kick * .75 + (p.hp < 28 && p.alive && !G.title ? .2 + .1 * Math.sin(U.uTime.value * 5) : 0), 0, 1); v.fade = G.fade; const flat = !q.post; if (flat || this.flat) { this.flat = flat; this.veil.style.opacity = flat ? G.fade.toFixed(3) : 0; this.pain.style.opacity = flat ? v.hurt.toFixed(3) : 0; } v.sat = G.title ? 1 : G.locked === 'pinched' || G.locked === 'out' ? .45 : 1; v.render(e.exposure);
  }
  rider(c, b, dt, T, pe) { const s = c.s, i = s.id, a = i === 'gnat' ? c.at(0, 0, -.32) : i === 'putter' ? c.at(0, .22, -.02) : i === 'heron' ? c.at(.32, .02, -2.75) : c.at(-.42, .1, -.5); b.x = a[0]; b.y = a[1]; b.z = a[2]; b.yaw = c.yaw; b.pv = .3; b.anim = i === 'gnat' || i === 'putter' ? 'scooter' : i === 'heron' ? 'tiller' : 'boat'; b.steer = c.st || 0; b.sp = 0; animate(b, b.on ? dt : 1, T); b.on = 1; b.mount = c; pe.add(b); }
}
const BLANK = blank();
const game = window.game = new Game(), start = data => game.boot(data || {}).catch(e => { console.error(e); KT.fail(tr('Something went wrong while building the city. Reload the page to try again.')); }), hot = window.claude?.hot;
try { hot?.snapshot?.(() => ({ save: G.save && G.playing ? snapshot() : null, playing: !!G.playing, link: cloud.memo() })); } catch { }
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
