// The words, each drawn by the browser (so Thai marks sit right) and saved with a clear background:  node text.js <fonts folder> <out folder>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), [, , fonts, out] = process.argv;
const face = (n, w, f) => `@font-face{font-family:${n};font-weight:${w};src:url(data:font/ttf;base64,${fs.readFileSync(path.join(fonts, f)).toString('base64')})}`;
const W = {
  know: ['เมืองที่เรา<br>คุ้นเคย', 'k side'], walk: ['กำลังจะเข้าไป<br>เดินเล่นได้', 'k side'], turn: ['หมุนจอสิ', 'k side'],
  drive: ['ขับรถเที่ยวก็ได้', 'k big'], check: ['57 ที่ให้ไปเช็กอิน', 'k small'],
  rajini: ['โรงเรียนราชินีบูรณะ', 'k place'], station: ['สถานีรถไฟนครปฐม', 'k place'], palace: ['พระราชวังสนามจันทร์', 'k place'], central: ['เซ็นทรัล นครปฐม', 'k place'],
  phrapathom: ['โรงเรียนพระปฐมวิทยาลัย', 'k place'], hospital: ['โรงพยาบาลนครปฐม', 'k place'], church: ['วัดพระคริสตกษัตริย์', 'k place'], vihara: ['วัดไผ่ล้อม', 'k place'],
  cast: ['เลือกเป็นใครก็ได้<br>10 ตัวละคร', 'k place'],
  title: ['นครปฐม ซิตี้', 'name less'], date: ['27 ธันวาคม <b>4 โมงเย็น</b>', 'k open'], web: ['เกมเปิดเมือง เล่นบนเว็บ มือถือก็ได้ คอมก็ได้', 'k web'],
  credit: ['ภาพจากในเกม จัดมุมกล้องใหม่ · แผนที่ © OpenStreetMap contributors, Overture Maps · ตัวละคร Microsoft Rocketbox', 'k credit'],
  // the second trailer, where the game is being played
  p_play: ['คราวนี้ มาดูตอนเล่นกัน', 'k cap'], p_walk: ['เดินเที่ยวองค์พระปฐมเจดีย์', 'k cap'], p_in: ['เข้าไปข้างในได้ด้วย', 'k cap'], p_jobs: ['เลือกงานได้ 8 อาชีพ', 'k cap'], p_win: ['ส่งผู้โดยสาร', 'k cap'], p_fire: ['ดับเพลิง', 'k cap'], p_cop: ['ไล่จับรถหนีด่าน', 'k cap'],
  p_buy: ['เก็บเงินซื้อรถ', 'k cap'], p_race: ['แล้วไปลงแข่ง', 'k cap'], p_drift: ['อยากดริฟต์ก็มีสนามให้', 'k cap'], p_server: ['เปิดเซิร์ฟส่วนตัว', 'k cap'], p_pals: ['แล้วชวนเพื่อนเข้ามาเล่น', 'k cap'],
  // the update film
  u_new: ['นครปฐม ซิตี้ อัปเดตใหม่', 'k cap'], u_all: ['เข้าได้ทุกตึก', 'k cap'], u_shops: ['ร้านค้า 1,033 ร้าน', 'k cap'], u_buy: ['ซื้อแล้ว ถืออยู่ในมือ', 'k cap'], u_eat: ['นั่งกินที่ร้านก็ได้', 'k cap'], u_walk: ['เดินกินก็ได้', 'k cap'],
  u_rain: ['เหรียญตกหน้าองค์พระ', 'k cap'], u_gold: ['ไล่ตามรถทอง', 'k cap'], u_chest: ['ล่าหีบสมบัติ', 'k cap'], u_jump: ['กระโดดเนิน', 'k cap'], u_pages: ['เมนูใหม่ทั้งเกม', 'k cap'], u_pals: ['กดไปหาเพื่อนได้เลย', 'k cap'],
  u_title: ['นครปฐม ซิตี้', 'name'], u_open: ['เปิดเมืองแล้ว <b>เข้าเล่นได้เลย</b>', 'k open'], u_web: ['เล่นบนเว็บ ทั้งไอแพด มือถือ และคอม', 'k web'],
  u_credit: ['ภาพจากในเกม จัดฉากเพื่อคลิปนี้ · แผนที่ © OpenStreetMap contributors, Overture Maps · ตัวละคร Microsoft Rocketbox', 'k credit'],
  // both update films in one
  u_hello: ['นครปฐม ซิตี้ อัปเดตใหม่', 'k cap up'], u_year: ['เคานต์ดาวน์ปีใหม่ หน้าองค์พระ', 'k cap up'], u_gift: ['ของขวัญ วันละกล่อง', 'k cap up'], u_box: ['ซ่อนไว้ทั่วเมือง', 'k cap up'], u_srv: ['เลือก<br>เซิร์ฟเวอร์', 'k cap up mid'], u_own: ['สร้างเอง<br>จำกัดคนได้', 'k cap up mid'],
  u_add: ['แอดเพื่อน', 'k cap up'], u_go: ['กดไปหากันได้เลย', 'k cap up'], u_mic: ['เปิดไมค์คุยกัน', 'k cap up'], u_name: ['แค่ชื่อกับรหัสผ่าน', 'k cap up'], u_prev: ['จากอัปเดตรอบก่อน', 'k cap up'],
  // the end of the second trailer
  p_title: ['นครปฐม ซิตี้', 'name'], p_date: ['27 ธันวาคม <b>4 โมงเย็น</b>', 'k open'], p_web: ['เล่นบนเว็บ ทั้งไอแพด มือถือ และคอม', 'k web'],
  p_credit: ['ภาพจากในเกม จัดฉากเพื่อคลิปนี้ · แผนที่ © OpenStreetMap contributors, Overture Maps · ตัวละคร Microsoft Rocketbox', 'k credit'],
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 700 } }); fs.mkdirSync(out, { recursive: true });
  await p.setContent(`<style>${face('Kanit', 500, 'kanit500.ttf')}${face('Kanit', 600, 'kanit600.ttf')}${face('Srisakdi', 700, 'srisakdi700.ttf')}
    body{margin:0;background:transparent} span{display:inline-block;padding:40px 48px;color:#fff;font:600 90px/1.32 Kanit;white-space:nowrap}
    .side{font-size:88px;text-align:center} .big{font-size:128px;line-height:1.25;text-shadow:0 4px 26px #04120cb0,0 2px 5px #04120c90} .small{font-weight:500;font-size:56px;text-shadow:0 2px 16px #04120cc0,0 1px 4px #04120ca0}
    .cap{font-size:70px;line-height:1.3;text-shadow:0 3px 20px #04120cd0,0 2px 5px #04120cb0,0 0 2px #04120c} .up{font-size:88px} .mid{text-align:center;line-height:1.22} .name{font:700 226px/1.3 Srisakdi;color:#ffdf9a;padding:130px 130px 120px;text-shadow:0 0 60px #ff9d2e50,0 4px 26px #02081490} .less{font-size:192px} .open{font-size:92px;line-height:1.25;text-shadow:0 3px 22px #020814c0} .open b{font-weight:600;background:#c9540f;border-radius:20px;padding:4px 30px 8px;margin-left:16px;text-shadow:none}
    .place{font-size:96px;text-shadow:0 4px 24px #04120cb8,0 2px 5px #04120c90} .web{font-weight:500;font-size:50px;color:#f8ecd4;text-shadow:0 2px 18px #020814e0,0 1px 4px #020814c0} .credit{font-weight:500;font-size:24px;color:#e9dfcd;padding:20px 30px}</style><div></div>`);
  await p.evaluate(() => document.fonts.ready);
  for (const [k, [t, c]] of Object.entries(W)) { await p.evaluate(([t, c]) => { document.querySelector('div').innerHTML = `<span class="${c}">${t}</span>`; }, [t, c]); await p.evaluate(() => Promise.all([...document.fonts].map(f => f.load()))); await (await p.$('span')).screenshot({ path: `${out}/${k}.png`, omitBackground: true }); }
  await b.close();
})();
