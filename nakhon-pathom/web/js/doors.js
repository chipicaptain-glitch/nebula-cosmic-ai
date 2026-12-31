// Where the doors are. Every mapped building gets at least one, worked out from its outline, the street it faces and the shop signs on its wall,
// so every player finds the same door in the same place and nothing has to be sent or stored.
const HOUSE = 0, TEMPLE = 1, ROW = 2, BLOCK = 3, SHED = 4, MALL = 5;

/* ---------- what a sign says about the shop behind it ---------- */
// order matters: the first line that fits wins. The names are the real ones on the map; what is sold inside is made up for the game.
const KINDS = [
  ['', /^(ถนน|ซอย|ซ\.|สะพาน|ชุมชน|หมู่บ้าน|ราชวิถี|สวนสาธารณะ|ลานจอด|สนาม|สระว่าย|เมืองทองธานี)/],
  ['church', /คริสตจักร|คริสตกษัตริย์|Church/i], ['shrine', /ศาลเจ้า|โรงเจ/], ['hall', /^วัด|^ศาลา|กุฏิ|เมรุ|เนินเจดีย์|เขาวัด|อุโบสถ|วิหาร/], ['class', /^(โรงเรียน|รร\.|ร\.ร\.)/],
  ['office', /ตำรวจ|โรงพัก|Police|Fire\b|เรือนจ|^ภ\.|กองกำกับ|บขส|^ท่ารถ|สถานี(?!ยา)|ที่ว่าการ|ประชุม|ห้องสมุด|กศน|องค์การ|ไปรษณีย์|ร้านปืน/],
  ['pets', /สัตว์|สุนัข|หมาแมว|Pet\b|Kennel|Dog|เพ็ท/i], ['garage', /^อู่|ร้าน(ขาย)?ยาง|กลึง|เรซซิ่ง|Garage/i],
  ['clinic', /คลิ?ี?นิ|Clinic|ทันต|Dent|เด็น|ทำฟัน|หมอ(?!น)|แพทย์|พยาบาล|โรงบาล|Hospital|^รพ|\sรพ|Rehab|แล็บ|\bLab\b|อนามัย|ผู้สูงอายุ|เอ็กซเรย์|ต้อกระจก|จมูก/i], ['pharm', /ร้าน ?(ขาย)?ยา|เภสัช|Pharm|ฟาร์มา|ฟาร์ม่า|โอสถ|ขายยา|Drug|สมุนไพร|Cannabis|Fascino/i],
  ['bank', /ธนาคาร|KBank|\bKTB|\bSCB|\bBAAC|\bTMB|ทีเอ็มบี|ออมสิน|กสิกร|กรุงไทย|ไทยพาณิชย์|กรุงเทพ จำกัด|Bank\b|เงินติดล้อ|เงินสั่งได้|EasyMoney|ลิสซิ่ง|ศรีสวัสดิ์|เมืองไทยแคปปิตอล|ธนานุ|จำนำ|ประกัน/i], ['gold', /ห้าง ?ทอง|ร้าน ?ทอง(?!พรรณี)|เยาวราชน|ทองคำ|\bGold\b|เพชรทอง|ทองไมครอน/i],
  ['mart', /7-?(Eleven|11)|เซเว่น|แฟมิลี่|Family ?Mart|Fresh ?mart|\bCJ|ซี\.?เจ|มินิ|Mini\b|มาร์ท|\bMart\b|Lotus|โลตัส|Big ?C|บิ๊กซี|Makro|แม็คโคร|ของชำ|พานิช|สะดวกซื้อ|ซุปเปอร์|Super|Shop ?Easy|ท็อปส์|Tops|เบทาโกร/i],
  ['cafe', /Caf[eé]|คาเฟ่|กาแฟ|Coff|คอฟฟ|Chaf|อเมซอน|Amazon|Brew|Tea\b|\bชา\b|ชานม|ชาไทย|ชาหอม|ชาใต้|ชาราณี|ชาวังส้มซ่า|มาราชา|Matcha|Bake|เบเกอรี่|เค้ก|Cake|Croissant|Waffle|ขนม|วุ้น|โรตี|Bread|Toast|ปัง|ไอศ|ไอติม|Ice ?cream|Gelato|Iceberg|น้ำแข็ง|Butter|Crepe|เครป|ปั่น|นมซอย|นมสด|เพลินนม|Pan-?Ya|Dessert|หวาน|Donut|โดนัท|ลอดช่อง|บ้าบิ่น|Inthanin|อินทนิล|Juic|ไดฟูกุ|น้ำเต้าหู้|ซาลาเปา|หมั่นโถว|สเลอร์ปี้/i],
  ['eat', /ข้าว|ก๋วย|เตี๋ยว|บะหมี่|ราเมน|เกี๊ยว|หมู(?!่)|ไก่|เป็ด|เนื้อ|ส้มตำ|ตำ|ลาบ|LAR?B|สุกี้|Suki|ชาบู|Shabu|ปิ้ง|ย่าง|อาหาร|ครัว|Kitchen|Food|ฟู้ด|ฟู๊ด|Curry|Rice|\bBun\b|Jeen|โจ๊ก|ก๋วยจั๊บ|เกาเหลา|ราดหน้า|ผัด|แกง|ยำ|สเต็ก|เสต็ก|Steak|พิซซ่า|Pizza|Napoli|KFC|Sushi|ซูชิ|Grill|BBQ|Bar-?B-?Q|บาร์บีคิว|หม่าล่า|ปากหม้อ|แหนม|ปอเปี๊ยะ|กุยช่าย|หอย|ภัตตาคาร|โภชนา|โต๊ะจีน|รังนก|มังสวิรัติ|จิ้มจุ่ม|กระทะ|ปลา|กุ้ง|เสวย|เสบียง|เห็ด|Restaurant|Eatery|Brunch|Keto|Bistro|Buffet|บุฟเฟ่|เย็นตาโฟ|ขาหมู|ทอด|ตามสั่ง|ต้ม|ชวนชิม|เคยชิม|อร่อย|เวียดนามเฮ้าส์|อิชิบัง|ร้านเขียง|จั๊บ/i],
  ['salon', /เสริมสวย|Salon|ซาลอน|ตัดผม|Hair|แฮร์|Barber|บาร์เบอร์|Nail|เล็บ|บิวตี้|Beauty|Cosmetic|คัลเลอร์|สปา|\bSpa\b|(^|[^ห])นวด|Massage|คิ้ว|สิว(?!ลี)|Tattoo|สัก|Skin|ความงาม/i],
  ['bar', /\bBar\b|sbar|บาร์|Pub\b|ผับ|คาราโอเกะ|Karaoke|เบียร์|Beer|Rooftop|ร้านเหล้า|โก๋|สนุ๊ก|Snooker/i],
  ['garage', /ยาง|การช่าง|ยนต์|ซ่อม|อะไหล่|มอเตอร์|Motor|Car ?care|Carcare|Car Wash|คาร์แคร์|ล้าง ?รถ|ล้างอัด|เคลือบแก้ว|ฮอนด้|Honda|CUB House|Yamaha|ยามาฮ่า|อีซูซุ|Isuzu|Toyota|โตโยต้า|จักรยาน|Bike|ไบค์|Mocyc|เบาะ|ทะเบียน|แบต|ไดนาโม|\bAuto|ออโต้|บริการ.*รถ|เครื่องมือ|ฮาร์ดแวร์|Engineering|ก่อสร้าง|วัสดุ|แก๊ส|แก็ส|โลหะ|เหล็ก|Steel|กุญแจ|\bรถ\b/i],
  ['tech', /Phone|Mobile|มือถือ|โมบาย|โทรศัพท์|โทรทัศน์|วิทยุ|โฟน|\bAIS\b|\bTrue\b|dtac|OPPO|ดีแทค|เอไอเอส|คอม|\bCom\b|Computer|\bIT\b|ไอที|กล้อง|Photo|โฟโต้|ห้องภาพ|สตูดิโอ|Studio|ถ่ายภาพ|ถ่ายเอกสาร|ก็อปปี้|ดิจิ|กราฟิก|Print|พิมพ์|\d+ink|ไฟฟ้า|Electr|แอร์|เครื่องเสียง|\baudio|อิเล็|อีเล็|ซิงเกอร์|ป้าย/i],
  ['shop', /ผลไม้|ต้นไม้|ดอกไม้|Flower/i],
  ['wear', /เสื้อ|ผ้า|แว่น|ออพติ|ออฟติ|Optic|Vision|วิชชั่น|Top Charoen|รองเท้า|Shoe|\bBata\b|Fashion|แฟชั่น|บูติก|Boutique|Brand|Textile|shirt|ปักจักร|ภูษา|เวดดิ้ง|Wedding|ชุด|กระเป๋า|Bag\b|นาฬิกา|Jean|ยีนส์|Toy|ของเล่น|ลูกโป่ง|กิฟ|Gift|ของฝาก|สังฆภั|เครื่องเขียน|ศึกษาภัณฑ์|หนังสือ|Book|Vintage/i],
  ['home', /เฟอร์นิ|Furniture|ที่นอน|ตกแต่งบ้าน|กระเบื้อง|กระจก|กรอบรูป|HomePro|โฮมโปร|ม่าน|สุขภัณฑ์|พลาสติก|บ้านไม้|ไม้/i], ['wash', /ซัก|Laundry|\bWash/i],
  ['inn', /โรงแรม|Hotel|โฮเทล|โซเทล|My ?ROOM|หอพัก|แมนชั่น|Mansion|อพาร์|Apart|รีสอร์|Resort|ที่พัก|Hostel|ห้องพัก|เกสต์|คอนโด|Condo|Place\b|เพลส|เพลซ/i],
  ['class', /โรงเรียน|รร\.|กวดวิชา|วิทยาลัย|คณะ|ภาควิชา|Faculty|Rajabhat|Tessaban|คุมอง|Art and|สถาบัน|School|Academy|English|ศูนย์พัฒนาเด็ก|เลี้ยงเด็ก|เรียนรู้|ติว|Tutor|เนอสเซอรี่|อนุบาล|ดนตรี|Music|Dance/i], ['gym', /\bGym|muaythai|ฟิตเนส|Fitness|ค่ายมวย|มวยไทย|Muay|Sport|กีฬา|โยคะ|Yoga|สุขภาพ|ยูยิตสู/i],
  ['market', /^»?ตลาด/],
  ['office', /บริษ|บจก|หจก|ห้างหุ้นส่วน|จำกัด|สำนักงาน|Office|บัญชี|ทนาย|กฎหมาย|ทราเวล|แทรเวล|Travel|ทัวร์|\bTour|Express|ขนส่ง|\bPost\b|Kerry|Flash|J&T|SPX|Shipsmile|เทศบาล|ศูนย์|สมาคม|มูลนิธิ|การไฟฟ้า|ประปา|บ้านทหาร/i],
];
/* "noodles, in front of the bank" sells noodles: what follows a word for a place says where, not what */
const WHERE = /\s*(หน้า|ข้าง|หลัง|ใกล้|ตรงข้าม|ตลาด|ซอย|ถนน|ใน|@).*$/;
export const kindOf = n => { const cut = n.replace(WHERE, ''); for (const t of cut.length > 5 && cut !== n ? [cut, n] : [n]) for (const [k, r] of KINDS) if (r.test(t)) return k; return 'shop'; };
export const NAMED = { eat: 'ร้านอาหาร', cafe: 'กาแฟและขนม', mart: 'ร้านสะดวกซื้อ', pharm: 'ร้านยา', wear: 'เสื้อผ้าและของใช้', gold: 'ร้านทอง', shop: 'ร้านอื่นๆ', bar: 'ร้านนั่งเล่น', salon: 'เสริมสวย', clinic: 'คลินิก', pets: 'สัตว์เลี้ยง', bank: 'ธนาคาร', tech: 'มือถือและไอที', garage: 'อู่และช่าง', home: 'ของแต่งบ้าน', wash: 'ร้านซักผ้า', inn: 'ที่พัก', class: 'ที่เรียน', gym: 'ฟิตเนส', office: 'สำนักงาน', market: 'ตลาด' };
/** Which of them sell something over the counter. */
export const SELLS = new Set(['eat', 'cafe', 'mart', 'pharm', 'wear', 'gold', 'market', 'shop', 'bar']);

/** Buildings modelled by hand: what they are, by the first corner on the map. */
export const KNOWN = { '-12203,-14981': ['plaza', 'เซ็นทรัล นครปฐม'], '-2233,5238': ['lobby', 'โถงสถานีรถไฟนครปฐม'], '16479,-448': ['ward', 'โรงพยาบาลนครปฐม'], '17060,-327': ['ward', 'โรงพยาบาลนครปฐม'], '2924,-2251': ['class', 'โรงเรียนราชินีบูรณะ'], '-1747,-3163': ['class', 'โรงเรียนวัดพระปฐมเจดีย์'], '-6653,1536': ['church', 'วัดพระคริสตกษัตริย์'], '-5100,4650': ['hall', 'วัดพระงาม'], '-5132,4172': ['hall', 'วัดพระงาม'], '8716,-1676': ['hall', 'วัดไผ่ล้อม'], '8788,-1048': ['hall', 'วัดไผ่ล้อม'], '-15200,-2308': ['lobby', 'ศูนย์ศิลปวัฒนธรรมเฉลิมพระเกียรติ'], '-24855,3029': ['lobby', 'อาคารศิลป์ พีระศรี ๓'] };

export const hash = (x, y, k = 0) => { let h = Math.imul(Math.round(x * 10) | 0, 374761393) ^ Math.imul(Math.round(y * 10) | 0, 668265263) ^ Math.imul(k + 7, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const inside = (p, x, z) => { let c = false; for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };

/** How big a room may be: half width to either side, depth, and the opening [half width, height]. */
const ROOM = { [HOUSE]: [4.6, 9, .5, 2.12], [TEMPLE]: [6, 14, .8, 2.6], [ROW]: [1.86, 11, 1.72, 2.68], [BLOCK]: [5.4, 10, 1.1, 2.4], [SHED]: [9, 20, 1.9, 3.2], [MALL]: [11, 20, 1.9, 2.7] };

/**
 * Two doors of one building must not lead into the same space, or the furniture of one room stands in the other.
 * Of every way to move one wall (or, side by side, the wall between them) take the one that costs the least floor.
 */
function apart(L) {
  const seen = (o, d) => { const ax = -d.nz, az = d.nx, P = [[o.x0, 0], [o.x1, 0], [o.x0, o.d], [o.x1, o.d]].map(([x, z]) => { const X = o.x - o.nz * x - o.nx * z - d.x, Z = o.z + o.nx * x - o.nz * z - d.z; return [X * ax + Z * az, -X * d.nx - Z * d.nz]; }), xs = P.map(p => p[0]), zs = P.map(p => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; };
  const hit = (d, q) => q[0] < d.x1 - .05 && q[1] > d.x0 + .05 && q[2] < d.d - .05 && q[3] > .05, G = .14;
  for (let j = 1; j < L.length; j++) for (let i = 0; i < j; i++) {
    const a = L[i], b = L[j]; if (Math.hypot(a.x - b.x, a.z - b.z) > 40) continue; const qa = seen(b, a), qb = seen(a, b); if (!hit(a, qa) || !hit(b, qb)) continue; const W = [];
    for (const [d, q] of [[a, qa], [b, qb]]) { const w = d.hw + .1, k = d.x1 - d.x0; if (q[0] - G > w) W.push([(d.x1 - q[0] + G) * d.d, () => { d.x1 = q[0] - G; }]); if (q[1] + G < -w) W.push([(q[1] + G - d.x0) * d.d, () => { d.x0 = q[1] + G; }]); if (q[2] - G > 1.9) W.push([(d.d - q[2] + G) * k, () => { d.d = q[2] - G; }]); }
    if (a.nx * b.nx + a.nz * b.nz > .999) { const t = (b.x - a.x) * -a.nz + (b.z - a.z) * a.nx, s = Math.sign(t), l = Math.abs(t); if (l > a.hw + b.hw + .4) { const m = (l + a.hw - b.hw) / 2 - G / 2, n = l - m - G; W.push([(a.x1 - a.x0) * a.d + (b.x1 - b.x0) * b.d - (m + (s > 0 ? -a.x0 : a.x1)) * a.d - (n + (s > 0 ? b.x1 : -b.x0)) * b.d, () => { if (s > 0) { a.x1 = Math.min(a.x1, m); b.x0 = Math.max(b.x0, -n); } else { a.x0 = Math.max(a.x0, -m); b.x1 = Math.min(b.x1, n); } }]); } }
    if (W.length) W.sort((p, q) => p[0] - q[0])[0][1](); else { const d = a.name && !b.name || !!a.name === !!b.name ? b : a; Object.assign(d, { poor: true, x0: -1.7, x1: 1.7, d: 4.5 }); L.splice(L.indexOf(d), 1); j--; i = -1; }
  }
}

export class Doors {
  /** walls: what World made of the buildings, each with b (the map record) where it came from the map. signs: town.json. shut: keys of buildings modelled by hand. */
  constructor(world, signs, hand) {
    this.w = world; this.hand = hand; this.done = new Map(); this.shops = []; const seen = new Set();
    for (const s of signs) {                                                        // a sign belongs to the wall right behind it
      const [x, y, z, a, , , t] = s; if (!t || z > 45) continue; const r = a * Math.PI / 180, X = x / 10, Z = -y / 10, b = world.inside(X - Math.cos(r) * .8, Z + Math.sin(r) * .8); if (!b || !b.b) continue; const kind = kindOf(t); if (!kind) continue;
      (b.signs ||= []).push({ x: X, z: Z, name: t.trim(), kind }); const k = t + Math.round(X / 9) + '|' + Math.round(Z / 9); if (seen.has(k)) continue; seen.add(k); this.shops.push({ b, x: X, z: Z, name: t.trim(), kind });
    }
  }
  /** All doors of one building. */
  of(b) { let L = this.done.get(b); if (!L) this.done.set(b, L = this.make(b)); return L; }
  /** The shop's own door. */
  shop(s) { return s.door ||= this.of(s.b).reduce((m, d) => d.name === s.name && (!m || Math.hypot(d.x - s.x, d.z - s.z) < Math.hypot(m.x - s.x, m.z - s.z)) ? d : m, null) || this.of(s.b)[0]; }
  /** Doors within reach of a point, nearest first. */
  near(x, z, far) { const w = this.w, S = new Set(), out = []; for (let i = x - far; i <= x + far + 15.9; i += 16) for (let j = z - far; j <= z + far + 15.9; j += 16) for (const b of w.near(w.walls, i, j)) if (b.b) S.add(b); for (const b of S) { if (x < b.x0 - far || x > b.x1 + far || z < b.z0 - far || z > b.z1 + far) continue; for (const d of this.of(b)) { const l = Math.hypot(d.x - x, d.z - z); if (l < far) out.push([l, d]); } } return out.sort((a, b) => a[0] - b[0]); }

  make(b) {
    const w = this.w, p = b.p, n = p.length / 2, use = b.use, E = []; let u = 0; const hand = this.hand(b), look = b.b.k;
    for (let i = 0; i < n; i++) {                                                  // walls of the outline, with the metre count the painted fronts use
      const j = (i + 1) % n, x0 = p[i * 2], z0 = p[i * 2 + 1], dx = p[j * 2] - x0, dz = p[j * 2 + 1] - z0, l = Math.hypot(dx, dz); if (l < .05) continue; u = Math.ceil(u / 4) * 4 + (use === ROW && l > 4 ? -((l % 4) / 2) + 4 : 0); const e = { i, x0, z0, dx: dx / l, dz: dz / l, l, u }; u += l;
      e.nx = e.dz * b.s; e.nz = -e.dx * b.s; if (inside(p, x0 + dx / 2 + e.nx * .06, z0 + dz / 2 + e.nz * .06)) { e.nx = -e.nx; e.nz = -e.nz; } E.push(e);
    }
    const blank = use === ROW && n === 4 && E.length === 4 && Math.max(E[0].l, E[1].l) > 9 ? (E[0].l < E[1].l ? 0 : 1) : -1, [half, deep, ho, hh] = ROOM[use] || ROOM[HOUSE];
    const free = (e, s) => { const x = e.x0 + e.dx * s, z = e.z0 + e.dz * s; for (const [o, m] of [[.55, 0], [1.1, 1]]) { const X = x + e.nx * o, Z = z + e.nz * o; if (w.inside(X, Z)) return m ? .5 : 0; if (w.water(X, Z) && !w.street(X, Z, 1.4)) return .1; } return 1; };
    const room = (e, s, hw) => this.fit(b, e, s, hw, use === ROW ? 1.86 : half, deep), out = [];
    const add = (e, s, o = {}) => { const hw = Math.min(o.hw || ho, e.l / 2 - .12, use === ROW ? 1.72 : 9), r = room(e, s, hw); if (!r) return null; const d = { b, x: e.x0 + e.dx * s, z: e.z0 + e.dz * s, nx: e.nx, nz: e.nz, yaw: Math.atan2(-e.nx, -e.nz), hw, hh: Math.min(o.hh || hh, b.b[1] / 10 - .5), ...r, use, look, hand, u: e.u + s, seed: hash(e.x0 + e.dx * s, e.z0 + e.dz * s), name: '', kind: '', ...o.tag }; d.id = d.x.toFixed(1) + ',' + d.z.toFixed(1); out.push(d); return d; };
    /* shops first: each under its own sign */
    const taken = new Set(), unit = (e, s) => { const k0 = e.l > 4 ? (e.l % 4) / 2 : 0, m = Math.max(1, Math.floor(e.l / 4)), k = Math.min(m - 1, Math.max(0, Math.round((s - k0 - 2) / 4))); return [e.l > 4 ? k0 + 2 + 4 * k : e.l / 2, e.i + ':' + k]; };
    for (const q of b.signs || []) { let best = null, bd = 1.6; for (const e of E) { const s = (q.x - e.x0) * e.dx + (q.z - e.z0) * e.dz, d = Math.abs((q.x - e.x0) * e.nx + (q.z - e.z0) * e.nz); if (s > 0 && s < e.l && d < bd && e.l > 1.6) { bd = d; best = [e, s]; } } if (!best) continue; let [e, s] = best, k; if (use === ROW) { [s, k] = unit(e, s); if (taken.has(k)) continue; } else { s = Math.min(e.l - 1.2, Math.max(1.2, s)); k = e.i + '|' + Math.round(s / 5); if (taken.has(k)) continue; } if (add(e, s, { tag: { name: q.name, kind: q.kind }, ...use === ROW ? {} : { hw: use === SHED || use === MALL ? 1.6 : 1.1, hh: 2.5 } })) taken.add(k); }
    /* then the building's own: the side that faces the nearest street and can be walked up to */
    const rank = E.filter(e => e.l > 1.3).map(e => { const mx = e.x0 + e.dx * e.l / 2 + e.nx, mz = e.z0 + e.dz * e.l / 2 + e.nz, f = w.find(mx, mz, 0, 60); let v = f ? f.d : 60; if (f && f.d > .5) { const c = ((f.x - mx) * e.nx + (f.z - mz) * e.nz) / f.d; v += c < .3 ? 18 : 0; } if (blank >= 0 && E.indexOf(e) % 2 === blank) v += 25; if (e.l < 2.6) v += 14; return [v - Math.min(e.l, 12) * .3, e]; }).sort((a, c) => a[0] - c[0]);
    if (use === ROW) { for (const [, e] of rank) { const m = Math.max(1, Math.floor(e.l / 4)); let any = false; for (let k = 0; k < m; k++) { const key = e.i + ':' + k; if (taken.has(key)) { any = true; continue; } const s = e.l > 4 ? (e.l % 4) / 2 + 2 + 4 * k : e.l / 2; if (free(e, s) < 1) continue; if (add(e, s)) { taken.add(key); any = true; } } if (any) break; } }
    if (!out.length || use !== ROW && !out.some(d => !d.name) && (use === BLOCK || use === MALL || use === HOUSE)) for (const lim of [1, .5, .1, 0]) {
      for (const [, e] of rank) { const L = [], step = use === HOUSE ? 3.4 : use === BLOCK && look == null ? 3.6 : 1.2; const m = use === HOUSE && look == null ? 0 : look != null ? ([0, 1, 2, 8].includes(look) ? 1 : 1.8) : use === BLOCK ? 1.8 : use === SHED ? 4.3 : null, per = look != null ? ([0, 1, 2, 8].includes(look) ? 4.2 : 3.6) : use === SHED ? 9 : step; if (m !== null) for (let s = ((m - e.u) % per + per) % per; s < e.l; s += per) if (s > .9 && s < e.l - .9) L.push(s); L.sort((a, c) => Math.abs(a - e.l / 2) - Math.abs(c - e.l / 2)); L.push(e.l / 2); if (e.l > 3) L.push(e.l * .3, e.l * .7); if (e.l > 6) L.push(1.6, e.l - 1.6);
        let ok = null; for (const s of L) { if (free(e, s) < lim || out.some(d => Math.hypot(d.x - e.x0 - e.dx * s, d.z - e.z0 - e.dz * s) < 3)) continue; ok = add(e, s, { hw: use === HOUSE ? .5 : 0 }); if (ok) break; } if (ok) { ok.poor = lim < 1; break; } }
      if (out.length) break;
    }
    if (!out.length) { const e = E.reduce((m, q) => q.l > m.l ? q : m), x = e.x0 + e.dx * e.l / 2, z = e.z0 + e.dz * e.l / 2; out.push({ b, x, z, nx: e.nx, nz: e.nz, yaw: Math.atan2(-e.nx, -e.nz), hw: .5, hh: 2.1, x0: -1.7, x1: 1.7, d: 4.5, use, look, hand, u: e.u, seed: hash(x, z), name: '', kind: '', poor: true, id: x.toFixed(1) + ',' + z.toFixed(1) }); }          // too narrow or closed in for a real room: the button leads into a small one
    for (const d of out) if (d.d < 1.9) Object.assign(d, { poor: true, x0: -1.7, x1: 1.7, d: 4.5 });      // no depth to stand in: a closed room as well
    apart(out.filter(d => !(d.hand || d.poor || use === TEMPLE)));
    const own = KNOWN[b.b[4] + ',' + b.b[5]]; if (own) for (const d of out) [d.kind, d.name] = own;
    return out;
  }
  /** The largest right-angled room behind a door that stays inside the outline. Local axes: z goes in, x to the side. */
  fit(b, e, s, hw, half, deep) {
    const ox = e.x0 + e.dx * s, oz = e.z0 + e.dz * s, zx = -e.nx, zz = -e.nz, ax = zz, az = -zx, L = [], S = new Set([b]); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of this.w.near(this.w.walls, ox + zx * deep / 2 + i * 12, oz + zz * deep / 2 + j * 12)) S.add(o);       // neighbours whose walls run through this one count as well
    for (const o of S) { const p = o.p, n = p.length; for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const a = [(p[j] - ox) * ax + (p[j + 1] - oz) * az, (p[j] - ox) * zx + (p[j + 1] - oz) * zz], c = [(p[i] - ox) * ax + (p[i + 1] - oz) * az, (p[i] - ox) * zx + (p[i + 1] - oz) * zz]; if (Math.max(a[1], c[1]) < .3 && Math.max(Math.abs(a[1]), Math.abs(c[1])) < .3 || Math.min(a[1], c[1]) > deep + .2 || Math.max(a[1], c[1]) < .05) continue; L.push([a, c]); } }
    const D = .2, N = Math.ceil(half / D), lim = Array(2 * N + 1).fill(0), clip = x => { let z = deep; for (const [a, c] of L) { const lo = Math.min(a[0], c[0]) - .14, hi = Math.max(a[0], c[0]) + .14; if (x < lo || x > hi) continue; const t = Math.abs(c[0] - a[0]) < .02 ? 0 : Math.min(1, Math.max(0, (x - a[0]) / (c[0] - a[0]))), v = Math.abs(c[0] - a[0]) < .3 ? Math.min(a[1], c[1]) : a[1] + (c[1] - a[1]) * t; z = Math.min(z, Math.max(0, v - .16)); } return z; };
    for (let i = -N; i <= N; i++) { const x = i * D; lim[i + N] = Math.abs(x) <= half ? clip(x) : 0; } let need = Math.max(1, Math.ceil(Math.min(hw, .5) / D)), z = Math.min(...lim.slice(N - need, N + need + 1)); if (z < 1.1) return null;
    let best = null; for (const d of [...new Set(lim.filter(v => v > 1.1))].sort((p, q) => q - p).slice(0, 40)) { if (d > z + 1e-6) continue; let i = N, j = N; while (i > 0 && lim[i - 1] >= d) i--; while (j < 2 * N && lim[j + 1] >= d) j++; const W = (j - i) * D, long = Math.min(d, W * 2.6 + 3), a = W * long; if (!best || a > best.a) best = { a, x0: (i - N) * D, x1: (j - N) * D, d }; }
    if (!best || best.x1 - best.x0 < 1) return null; const x0 = Math.max(best.x0, -half), x1 = Math.min(best.x1, half); return { x0, x1, d: best.d };
  }
}
