# sandfilm

หนังสั้น 101 วินาที (1920×1080, 30 fps, 3,030 เฟรม) เรื่องทรายหนึ่งเม็ดที่กลายเป็นนาฬิกา ชิป เมือง ปราสาท และ Claude
ทุกเฟรมคำนวณจากโค้ดในโฟลเดอร์นี้บน CPU ไม่ใช้โมเดลสร้างวิดีโอ ไม่มีฟุตเทจ ไม่มีโมเดล 3 มิติสำเร็จรูป เพลงและเสียงประกอบก็สังเคราะห์จากโค้ดเช่นกัน

โครงเรื่องและบทพูดบนจอทำตามคลิปอ้างอิงที่เจ้าของโปรเจกต์ส่งมา ภาพ ตัวเรนเดอร์ และเพลงเขียนขึ้นใหม่ทั้งหมด

## รัน

```sh
./render.sh th            # คำบรรยายไทย -> sandfilm_th.mp4
./render.sh en            # คำบรรยายอังกฤษ -> sandfilm_en.mp4 (ใช้เฟรมที่เรนเดอร์แล้วซ้ำ)
```

ต้องมี `g++` (C++20), [`ispc`](https://ispc.github.io), `ffmpeg`, `npm` (โหลดฟอนต์อย่างเดียว) และ Python 3 พร้อม `numpy scipy pillow fonttools brotli` โดย Pillow ต้องมี Raqm สำหรับตัวอักษรไทย

เครื่องที่ไม่มี AVX‑512 ให้คอมไพล์ด้วย `make TARGET=avx2-i32x8` ก่อน เวลาเรนเดอร์ทั้งเรื่องประมาณชั่วโมงครึ่งบน 4 คอร์

ดูทีละเฟรม: `build/film -A build/assets -w 960 -k 2 -t 53.9,75.9 -o test` ได้ไฟล์ `test_053.90.ppm`, `test_075.90.ppm`

## ข้างในมีอะไร

| ไฟล์ | หน้าที่ |
| --- | --- |
| `src/desert.ispc` | เนินทรายหลายระดับความละเอียด แสง เงา AO หมอก การให้แสงเม็ดทราย |
| `src/engine.hpp` | วาดทรายได้ถึง 4,194,304 เม็ดต่อเฟรมลง visibility buffer แบบ atomic, shadow map, ฝุ่น, motion blur |
| `src/optics.ispc` | ช็อตระยะใกล้แบบ ray tracing: ผลึกที่กระจายแสงเป็นสีรุ้ง นาฬิกาทราย ทรายหลอม แผ่นเวเฟอร์ เมืองบนชิป โครงผลึก SiO₂ น้ำกระเซ็น |
| `src/shapes.hpp`, `src/sdf.hpp` | รูปทรงทุกชิ้นเป็นสมการระยะ (SDF) แล้วโปรยเป็นเม็ดทราย |
| `src/*_scenes*.hpp` | กล้อง แสง และการเคลื่อนไหวของแต่ละช็อต |
| `src/post.ispc` | depth of field, bloom, tone map |
| `tools/music.py` | เพลงและเสียงประกอบ จังหวะ 120 BPM ตรงกับจุดตัดภาพ |
| `tools/captions.py` | คำบรรยายไทย/อังกฤษ ป้ายชื่อ และหน้าต่างโค้ด (อ่านโค้ดจริงจาก `src/engine.hpp`) |
| `tools/assets.py` | ตัวอักษร ป้ายกราฟ และภาพจิ๊กซอว์ |

## ที่มาของตัวเลขในกราฟ

FrontierCode 2.0, BenchCAD 2.1, RoboDojo Sim และ Artificial Analysis Intelligence Index 5.1 คัดมาจาก
<https://www.anthropic.com/news/claude-opus-5-6> (21 ธันวาคม 2026) เลือกแสดงบางโมเดล แท่งกราฟเริ่มจากศูนย์ ส่วน RoboDojo Sim เป็นผลที่ Anthropic รันเอง

## ฟอนต์

[Archivo](https://fonts.google.com/specimen/Archivo) และ [Prompt](https://fonts.google.com/specimen/Prompt) สัญญาอนุญาต SIL OFL โหลดจาก npm ตอนรัน ไม่ได้เก็บไว้ใน repo
