// The words, each drawn by the browser (so Thai marks sit right) and saved with a clear background:  node text.js <fonts folder> <out folder>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), [, , fonts, out] = process.argv;
const face = (n, w, f) => `@font-face{font-family:${n};font-weight:${w};src:url(data:font/ttf;base64,${fs.readFileSync(path.join(fonts, f)).toString('base64')})}`;
const W = {
  know: ['เมืองที่เรา<br>คุ้นเคย', 'k side'], walk: ['กำลังจะเข้าไป<br>เดินเล่นได้', 'k side'], turn: ['หมุนจอสิ', 'k side'],
  drive: ['ขับรถเที่ยวก็ได้', 'k big'], check: ['48 ที่ให้ไปเช็กอิน', 'k small'],
  rajini: ['โรงเรียนราชินีบูรณะ', 'k place'], station: ['สถานีรถไฟนครปฐม', 'k place'], palace: ['พระราชวังสนามจันทร์', 'k place'], central: ['เซ็นทรัล นครปฐม', 'k place'],
  phrapathom: ['โรงเรียนพระปฐมวิทยาลัย', 'k place'], hospital: ['โรงพยาบาลนครปฐม', 'k place'], church: ['วัดพระคริสตกษัตริย์', 'k place'], vihara: ['วัดไผ่ล้อม', 'k place'],
  cast: ['เลือกเป็นใครก็ได้<br>10 ตัวละคร', 'k place'],
  title: ['นครปฐม', 'title'], date: ['28 ธันวาคมนี้', 'k date'], web: ['เกมเปิดเมือง เล่นบนเว็บ มือถือก็ได้ คอมก็ได้', 'k web'],
  credit: ['ภาพจากในเกม จัดมุมกล้องใหม่ · แผนที่ © OpenStreetMap contributors, Overture Maps · ตัวละคร Microsoft Rocketbox', 'k credit'],
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 700 } }); fs.mkdirSync(out, { recursive: true });
  await p.setContent(`<style>${face('Kanit', 500, 'kanit500.ttf')}${face('Kanit', 600, 'kanit600.ttf')}${face('Srisakdi', 700, 'srisakdi700.ttf')}
    body{margin:0;background:transparent} span{display:inline-block;padding:40px 48px;color:#fff;font:600 90px/1.32 Kanit;white-space:nowrap}
    .side{font-size:88px;text-align:center} .big{font-size:128px;line-height:1.25;text-shadow:0 4px 26px #04120cb0,0 2px 5px #04120c90} .small{font-weight:500;font-size:56px;text-shadow:0 2px 16px #04120cc0,0 1px 4px #04120ca0}
    .place{font-size:96px;text-shadow:0 4px 24px #04120cb8,0 2px 5px #04120c90} .title{font:700 330px/1.25 Srisakdi;color:#ffdf9a;padding:20px 60px 110px;text-shadow:0 0 70px #ff9d2e55} .date{font-size:136px;line-height:1.25;text-shadow:0 3px 26px #020814c0} .web{font-weight:500;font-size:50px;color:#f8ecd4;text-shadow:0 2px 18px #020814e0,0 1px 4px #020814c0} .credit{font-weight:500;font-size:24px;color:#e9dfcd;padding:20px 30px}</style><div></div>`);
  await p.evaluate(() => document.fonts.ready);
  for (const [k, [t, c]] of Object.entries(W)) { await p.evaluate(([t, c]) => { document.querySelector('div').innerHTML = `<span class="${c}">${t}</span>`; }, [t, c]); await p.evaluate(() => Promise.all([...document.fonts].map(f => f.load()))); await (await p.$('span')).screenshot({ path: `${out}/${k}.png`, omitBackground: true }); }
  await b.close();
})();
