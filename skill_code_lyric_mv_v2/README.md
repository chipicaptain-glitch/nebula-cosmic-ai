# 🌌 Code-Lyric 3D Music Video Skill V2 — Silky-Smooth 60fps Clean OLED (`code-lyric-mv-v2`)

> **แค่โยนไฟล์เพลง `.mp3` / `.wav` ให้ AI → ได้คลิปแอนิเมชันเนื้อเพลงแนว Coding 3D แนวตั้ง 9:16 ระดับ 60fps สุดนุ่มละมุน ไร้ Grid หน้าชัดหลังเบลอแบบเลนส์มาโคร พร้อมลง TikTok / Reels / Shorts ทันที!**  
> ฟรี 100% เรนเดอร์บนเครื่องด้วย **Remotion 60fps + Python DSP + faster-whisper** (ไม่ต้องใช้ API Key เสียเงิน, รองรับ **Windows / macOS / Linux** และ **ภาษาไทย & อังกฤษ** ครบถ้วน)

---

## ✨ ไฮไลต์เด็ดของเวอร์ชัน V2
- **60fps Gimbal-Banking 3D Macro Camera:** กล้องเอียงสลับองศาและแพนตามเคอร์เซอร์แบบนุ่มเนียนไร้กระตุก พร้อมมิติ 3D Parallax (`perspective: 780px` + `translateZ`)
- **Shallow Macro Depth-of-Field:** โฟกัสคมกริบเฉพาะบรรทัดที่กำลังพิมพ์ ส่วนบรรทัดอื่นเบลอละมุนเป็นโบเก้ แล้วคลายโฟกัสกลับมาชัดตอนกล้องซูมถอย (**Breathing Pull-Back Reveal**) โชว์ทั้งหน้าต่าง IDE!
- **One Dark / Tokyo Night Clean OLED:** ตัวอักษรเนียนใสไร้เส้น Grid เรืองแสง Phosphor ละมุนตา (ม่วงออร์คิด, ฟ้า, ชมพูคอรัล, เขียวเสจ, ทองอ่อน, คอมเมนต์ตัวเอียงสีชมพู)
- **Per-Character Floating Spark Particles:** ทุกตัวอักษรที่เพิ่งพิมพ์จะปล่อยเม็ดฝุ่นไฟเล็กๆ ลอยขึ้นด้านบนอย่างนุ่มนวล
- **VS Code Micro-Details ครบชุด:** Auto-Closing Quotes/Brackets นำหน้าเคอร์เซอร์, เคอร์เซอร์เรียวเปลี่ยนสีตาม Token, เงาสะท้อนพื้นกระจกคมชัด, เส้นหยักแดง Zigzag แบบ VS Code แท้, ป้าย `! memory still retained`, Intellisense มีเมตาขวา, แถบ Git Diff เขียว/เหลือง, และฉากจบ **Bun Terminal + Status Bar**
- **Thai-Safe Shaping & Bundled Kanit Fonts:** แก้สระอำ/วรรณยุกต์ซ้อน (`ย้ำ`, `ร่ำ`, `จำ`) ไม่จมหาย 100% พร้อมแถมฟอนต์ Kanit (OFL) ในตัว
- **Silky Low-Profile Typing SFX:** สังเคราะห์เสียงพิมพ์คีย์บอร์ดนุ่มเบา (ปุ่มปกติ / `[Tab]` / `Enter`) ซิงก์ตรงทุกตัวอักษรอัตโนมัติ

---

## 🚀 วิธีใช้งาน (3 ขั้นตอนง่ายๆ)

1. แตกไฟล์ `Code_Lyric_MV_V2_Starter_Pack.zip` แล้วเปิดโฟลเดอร์ด้วย **Antigravity / Claude Code / Codex / Cursor**
2. **STEP 01 (ติดตั้งเครื่องมืออัตโนมัติครั้งแรก):** พิมพ์บอก AI ว่า:
   > `ติดตั้งเครื่องมือตามไฟล์ AUTO_SETUP.md ให้หน่อย`
3. **STEP 02 (สร้างคลิปจากเพลงของคุณ):** โยนไฟล์เพลง `.mp3` หรือ `.wav` ใส่โฟลเดอร์ แล้วพิมพ์บอก AI ว่า:
   > `อ่านไฟล์ skill_code_lyric_mv_v2/SKILL.md แล้วสร้างคลิป 9:16 60fps จากไฟล์เพลง song.mp3 ช่วง 30 วิแรกให้หน่อย`

---

## 📄 License
- Source code & templates: **MIT License** (นำไปใช้ ปรับแต่ง และแชร์ต่อได้ฟรี)
- Bundled Kanit font: **SIL Open Font License 1.1** (`assets/fonts/OFL.txt`)
