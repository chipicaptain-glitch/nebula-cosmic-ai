// What an admin can let loose on the town. The name in `t` is what goes through the database, so both ends know each one by its name; anything not in this list is ignored.
// len: seconds, after a warning of WARN seconds. bad: a disaster, with a reward for whoever stays through it. sky: the weather that comes with it.
export const WARN = 5, STOP = 'จบเหตุการณ์';
export const CALLS = {
  quake: { t: 'แผ่นดินไหว', len: 38, bad: 1, icon: 'quake', say: 'แผ่นดินจะไหว ออกห่างจากตึก', note: 'ตึกโยก ฝุ่นร่วง เดินเซ' },
  flood: { t: 'น้ำท่วม', len: 110, bad: 1, icon: 'flood', sky: 'rain', say: 'น้ำกำลังมา ขึ้นที่สูงหรือเข้าตึก', note: 'น้ำสูงถึงเอว รถวิ่งช้า' },
  twister: { t: 'พายุหมุน', len: 75, bad: 1, icon: 'twister', sky: 'storm', say: 'พายุหมุนกำลังมา วิ่งหนีหรือเข้าตึก', note: 'ดูดคนและรถขึ้นฟ้า' },
  meteor: { t: 'อุกกาบาตตก', len: 45, bad: 1, icon: 'meteor', hour: 18.5, say: 'อุกกาบาตกำลังตก เข้าตึกด่วน', note: 'ตกทั่วเมือง โดนแล้วกระเด็น' },
  bolts: { t: 'ฟ้าผ่ารัว', len: 40, bad: 1, icon: 'storm', sky: 'storm', say: 'ฟ้าจะผ่า อย่าอยู่กลางแจ้ง', note: 'ผ่าลงถนนและหลังคา' },
  dark: { t: 'ไฟดับทั้งเมือง', len: 80, bad: 1, icon: 'moon', hour: 20.4, say: 'ไฟกำลังจะดับทั้งเมือง', note: 'มืดสนิท เหลือแค่ไฟหน้ารถ' },
  twice: { t: 'เหรียญคูณสอง', len: 180, icon: 'star', say: 'เหรียญจากงานและกิจกรรมคูณสอง 3 นาที', note: 'งานและกิจกรรมได้สองเท่า 3 นาที' },
  float: { t: 'แรงโน้มถ่วงต่ำ', len: 90, icon: 'jump', say: 'ตัวเบาทั้งเมือง ลองกดโดดดู', note: 'โดดได้สูงและลอยช้าลง' },
  giant: { t: 'ทุกคนตัวยักษ์', len: 60, icon: 'grow', say: 'ทุกคนกำลังจะตัวยักษ์', note: 'ผู้เล่นสูงเท่าตึก 1 นาที' },
  tiny: { t: 'ทุกคนตัวจิ๋ว', len: 60, icon: 'shrink', say: 'ทุกคนกำลังจะตัวจิ๋ว', note: 'ผู้เล่นสูงแค่ครึ่งเมตร 1 นาที' },
  freeze: { t: 'แช่แข็งทุกคน', len: 12, icon: 'snow', say: 'เตรียมตัว ห้ามขยับ 12 วินาที', note: 'หยุดทั้งเมือง 12 วินาที' },
  gather: { t: 'เรียกทุกคนมาหา', len: 2, icon: 'pals', near: 1, say: 'เรียกทุกคนมารวมกัน', note: 'พาทุกคนในเซิร์ฟนี้มาหาเรา' },
};
const BY = new Map(Object.entries(CALLS).map(([k, o]) => [o.t, k]));
export const called = t => t === STOP ? 'stop' : BY.get(t) || '';
export const lasts = k => k === 'stop' ? 6 : WARN + CALLS[k].len;
