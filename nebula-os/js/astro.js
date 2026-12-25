'use strict';
/* ดาราศาสตร์จริง — ตำแหน่งดวงอาทิตย์ ดวงจันทร์ ดาวเคราะห์ จาก Astronomy Engine */
N.astro = {
  obs() { const p = N.place(); return new Astronomy.Observer(p.lat, p.lon, 20); },
  bodies: [['Sun', 'ดวงอาทิตย์', '#ffe08a'], ['Moon', 'ดวงจันทร์', '#f2efe4'], ['Mercury', 'ดาวพุธ', '#c9b8a5'], ['Venus', 'ดาวศุกร์', '#fff3d1'], ['Mars', 'ดาวอังคาร', '#ff8d62'], ['Jupiter', 'ดาวพฤหัสบดี', '#ffd9a8'], ['Saturn', 'ดาวเสาร์', '#f0d58c'], ['Uranus', 'ดาวยูเรนัส', '#a8eef0'], ['Neptune', 'ดาวเนปจูน', '#8fb0ff']],
  where(b, d = new Date()) { const o = this.obs(), e = Astronomy.Equator(b, d, o, true, true), h = Astronomy.Horizon(d, o, e.ra, e.dec, 'normal'); return { az: h.azimuth, alt: h.altitude, ra: e.ra, dec: e.dec }; },
  mag(b, d = new Date()) { return Astronomy.Illumination(b, d).mag; },
  // ขึ้น/ตกครั้งแรกนับจาก from ภายใน 1.5 วัน
  rs(b, from, dir) { const r = Astronomy.SearchRiseSet(b, this.obs(), dir, from, 1.5); return r ? r.date : null; },
  sun(day = new Date()) { const k = N.ymd(day) + N.S.place; if (this._k === k) return this._s; const p = N.place(), off = this.off(p.tz, day); const a = new Date(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) - off); this._k = k; return this._s = { rise: this.rs('Sun', a, 1), set: this.rs('Sun', a, -1) }; },
  off(tz, d) { const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(d).reduce((o, x) => (o[x.type] = +x.value, o), {}); return Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute, f.second) - Math.floor(d / 1000) * 1000; },
  hm(d, tz = N.place().tz) { return d ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(d) : '—'; },
  phase(d = new Date()) { const a = Astronomy.MoonPhase(d), lit = (1 - Math.cos(a * Math.PI / 180)) / 2; const n = a < 6 || a > 354 ? 'จันทร์ดับ' : a < 84 ? 'ข้างขึ้น เสี้ยว' : a < 96 ? 'ครึ่งดวงแรก' : a < 174 ? 'ข้างขึ้น ค่อนดวง' : a <= 186 ? 'จันทร์เต็มดวง' : a < 264 ? 'ข้างแรม ค่อนดวง' : a < 276 ? 'ครึ่งดวงหลัง' : 'ข้างแรม เสี้ยว'; return { a, lit, name: n }; },
  // รูปดวงจันทร์ตามเฟสจริง (มองจากซีกโลกเหนือ)
  moonSvg(d = new Date(), s = 40) { const { a } = this.phase(d), k = Math.cos(a * Math.PI / 180), wax = a < 180, rx = Math.abs(k) * 20; const path = `M20 0A20 20 0 0 ${wax ? 1 : 0} 20 40A${rx} 20 0 0 ${(k > 0) === wax ? 0 : 1} 20 0z`; return `<svg viewBox="-1 -1 42 42" width="${s}" height="${s}" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#5d6a70"/><path d="${path}" fill="#fff6e2"/><g fill="#0a14181f"><circle cx="14" cy="13" r="4.5"/><circle cx="24" cy="11" r="3"/><circle cx="12" cy="24" r="3"/><circle cx="26" cy="27" r="3.5"/></g></svg>`; },
  // ดาวเคราะห์ที่เห็นด้วยตาเปล่าคืนนี้ — คืนข้อความจริง
  tonight() {
    const s = this.sun(), now = new Date(); let t = new Date(+s.set + 75 * 6e4); if (now > t) t = now;
    const up = ['Venus', 'Jupiter', 'Saturn', 'Mars'].map(b => ({ b, ...this.where(b, t), n: this.bodies.find(x => x[0] === b)[1] })).filter(x => x.alt > 8).sort((a, b) => b.alt - a.alt);
    if (up.length) { const x = up[0]; return { t: `คืนนี้เห็น${x.n}`, d: `อยู่ทางทิศ${this.dir(x.az)} สูง ${Math.round(x.alt)}° ราว ${this.hm(t)} น.` + (up[1] ? ` และ${up[1].n}ทางทิศ${this.dir(up[1].az)}` : ''), b: x.b }; }
    const m = this.phase(t); return { t: m.name, d: `ดวงจันทร์สว่าง ${Math.round(m.lit * 100)}%`, b: 'Moon' };
  },
  dir(az) { return ['เหนือ', 'ตะวันออกเฉียงเหนือ', 'ตะวันออก', 'ตะวันออกเฉียงใต้', 'ใต้', 'ตะวันตกเฉียงใต้', 'ตะวันตก', 'ตะวันตกเฉียงเหนือ'][Math.round(az / 45) % 8]; }
};
