# King Tide

![A longtail boat in a flooded street at dusk](docs/flood.jpg)

เกมโลกเปิดแนวอาชญากรรมในเมืองริมแม่น้ำที่ฝนตกบ่อย พอน้ำหนุนสูง ถนนจะท่วมจนเรือแล่นแทนรถได้ ขโมยรถ ซิ่งหนีสายตรวจ รับงานเนื้อเรื่อง 10 งาน หรือขับเล่นรอบเมืองก็ได้ เล่นได้ทั้งมือถือ iPad และคอมพิวเตอร์ มีภาษาไทยและอังกฤษ

An open-world crime game in a rainy river city. At king tide the streets flood and boats go where cars did. Steal cars, outrun the Wardens, take on ten story jobs or just roam. It runs in the browser on phones, tablets and computers, in Thai and English.

บนโทรศัพท์ เกมเป็นแนวนอนเสมอ ถือเครื่องตะแคงให้ด้านบนของเครื่องอยู่ทางซ้าย ล็อกการหมุนจอไว้ก็เล่นได้

On a phone the game is always in landscape. Hold the phone sideways with its top to the left. It works with the rotation lock on.

The city, characters, story, vehicles, art, music and sound are original, and all of it is made in code. There are no image or sound files.

## เปิดเล่นในเครื่อง · Run it

```
cd king-tide
npm start
```

แล้วเปิด http://localhost:8080 · then open http://localhost:8080. It needs Node 20 or newer and nothing else: there is no build step and nothing to install.

## วิธีเล่น · Controls

| | สัมผัส · Touch | คีย์บอร์ดและเมาส์ · Keyboard and mouse | จอยเกม · Gamepad |
|---|---|---|---|
| เดิน · Move | นิ้วซ้าย · Left thumb | W A S D | Left stick |
| มองรอบ ๆ · Look | ลากฝั่งขวา · Drag on the right | Mouse | Right stick |
| วิ่ง · Sprint | ปุ่ม · Button | Shift | A |
| กระโดด ปีน · Jump, climb | ปุ่ม · Button | Space | X |
| ต่อย ยิง · Hit or fire | ปุ่ม · Button | Left click | RT |
| เล็ง · Aim | ปุ่ม · Button | Right click | LT |
| เปลี่ยนอาวุธ · Change weapon | ปุ่ม · Button | Q or 1–4 | LB / RB |
| ขึ้นรถ คุย ใช้ของ · Get in, talk, use | แตะข้อความ · Tap the message | E | Y |
| เร่ง เบรก ถอย · Go, brake, reverse | Gas / Brake | W / S | RT / LT |
| เลี้ยว · Steer | นิ้วซ้าย · Left thumb | A / D | Left stick |
| ปัดท้าย · Slide | ปุ่ม P · P button | Space | A |
| วิทยุ · Radio | ปุ่ม · Button | R | Left / Right |
| แผนที่ · Map | แตะแผนที่กลม · Tap the round map | M | View |
| หยุดเกม · Pause | ปุ่มด้านบน · Button at the top | Esc or P | Menu |

ดูปุ่มทั้งหมดได้ในเกมที่เมนู "วิธีเล่น" · Every button is listed in the game under Controls.

![A scooter on a wet street in the old town](docs/street.jpg)

## บันทึกเกม · Saved progress

เกมบันทึกเองในเบราว์เซอร์ ถ้าเปิดจากลิงก์บน claude.ai จะบันทึกไว้ในบัญชีของผู้เล่นด้วย จึงเล่นต่อจากเครื่องอื่นได้

The game saves by itself in the browser. Opened from its claude.ai link, it also saves to the player's own account, so they can carry on from another device.

## For whoever changes it next

| Part | Files in `js/` |
|---|---|
| City plan, ground heights, walls | `plan.js` |
| Buildings, water, trees, boats at the quay | `world.js`, `props.js`, `gfx.js`, `textures.js`, `view.js` |
| Vehicles and people | `models.js`, `vehicle.js`, `fleet.js`, `body.js`, `people.js`, `peds.js`, `player.js` |
| Traffic, police, fights | `traffic.js`, `driver.js`, `police.js`, `combat.js` |
| Story, side jobs, shops | `missions.js`, `story.js`, `jobs.js`, `shops.js` |
| Screen, menus, map, touch | `ui.js`, `menu.js`, `map.js`, `touch.js`, `input.js`, `title.js`, `stage.js` |
| Music and sound | `audio.js`, `synth.js`, `songs.js` |
| Saves | `save.js` (browser), `cloud.js` (the player's account) |
| Thai text | `th.js` |

On a phone held upright the whole page is turned a quarter, so the picture has its own size. The script at the top of `index.html` works it out. In `style.css`, use `--w` and `--h` and the classes that script sets (`.low`, `.tall`, `.slim`), not `vw`, `vh` or media queries for size. In code, ask `stage.at()` where a finger is and `stage.box()` where an element is.

`npm test` checks the city plan, the saves and the shape of the picture on phones, tablets and computers, and plays every story job, side job and chase with a robot player. It takes about a minute.

## Credits

[three.js](https://threejs.org) (MIT), Dela Gothic One and Kanit (SIL Open Font License). Their licences are in `lib/` and `fonts/`.
