# AUTO_SETUP — Code-Lyric 3D Music Video Skill V2 (60fps Silky-Smooth OLED)

> ให้ AI Agent (Antigravity / Claude Code / Codex / Cursor) อ่านไฟล์นี้แล้วติดตั้งเครื่องมือที่จำเป็นให้ครบอัตโนมัติในครั้งเดียวครับ

## เป้าหมายการติดตั้ง (Prerequisites)
ตรวจสอบและติดตั้งเครื่องมือ 3 ตัวนี้บนเครื่องของผู้ใช้ (รองรับทั้ง **Windows** และ **macOS**):

### 1. Node.js (v18+) & npm
- **เช็กก่อน:** รัน `node -v` และ `npm -v`
- **ถ้ายังไม่มี:**
  - Windows: `winget install OpenJS.NodeJS.LTS`
  - macOS: `brew install node`

### 2. FFmpeg & FFprobe
- **เช็กก่อน:** รัน `ffmpeg -version` และ `ffprobe -version`
- **ถ้ายังไม่มี:**
  - Windows: `winget install Gyan.FFmpeg` (จากนั้นรีเฟรช PATH หรือแจ้งผู้ใช้ให้เปิด Terminal ใหม่)
  - macOS: `brew install ffmpeg`

### 3. Python (3.10 – 3.12) + ไลบรารีวิเคราะห์เพลง (`numpy`, `faster-whisper`)
- **เช็กก่อน:**
  - Windows: ลอง `py -3.12 --version` (หรือ `py -3.11 --version` / `python --version`)
  - macOS / Linux: ลอง `python3 --version`
  - *(หมายเหตุ: แนะนำ Python 3.10–3.12 เพราะ `faster-whisper` / `onnxruntime` มี prebuilt wheel พร้อมใช้ทันที)*
- **ติดตั้ง Python packages:**
  - Windows: `py -3.12 -m pip install -r skill_code_lyric_mv_v2/requirements.txt` (หรือใช้ Python ตัวที่ตรวจเจอ)
  - macOS / Linux: `python3 -m pip install -r skill_code_lyric_mv_v2/requirements.txt`

### 4. ตรวจสอบความพร้อม (Verification)
รันคำสั่งเช็กครบทุกตัวก่อนรายงานผลให้ผู้ใช้:
```bash
node -v
ffmpeg -version | head -n 1
node skill_code_lyric_mv_v2/scripts/code_lyric_mv_v2.mjs --help
```
และเช็ก import Python:
```bash
python -c "import numpy, faster_whisper; print('OK')"
```
*(บน Windows ใช้ `py -3.12 -c "import numpy, faster_whisper; print('OK')"`)*

### 5. รายงานผล
เมื่อทุกตัวพร้อมแล้ว ให้แจ้งผู้ใช้สั้นๆ เป็นภาษาไทยว่า:
> *"ติดตั้งเครื่องมือครบแล้ว! โยนไฟล์เพลง `.mp3` / `.wav` ใส่โฟลเดอร์นี้ แล้วใช้คำสั่ง STEP 02 เพื่อสร้างคลิป 9:16 60fps แบบ Smooth OLED ได้เลยครับ"*
