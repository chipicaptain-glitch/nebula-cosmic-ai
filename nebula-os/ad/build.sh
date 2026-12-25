#!/bin/sh
# สร้างโฆษณาใหม่ทั้งหมด ต้องมี node + playwright, python3 + numpy + scipy, ffmpeg และ `npm i three@0.180.0` ในโฟลเดอร์นี้
# แก้ข้อความ/มุมกล้องใน ad.js, หน้าจอที่อัดใน cap.cjs, เพลงใน music.py, จังหวะเสียงพากย์ใน voice.py แล้วลบเฟรมช่วงที่แก้ใน out/ ก่อนรันซ้ำ
set -e
cd "$(dirname "$0")"
[ -d ui/p_dawn ] || printf '%s\n' wake ask sky dim home weather music calendar photos p_carina p_eagle p_orion p_helix p_dawn | xargs -P4 -I{} node cap.cjs {}
python3 music.py
python3 voice.py voice music.wav mix.wav
for k in 0 1 2 3; do node render.cjs seq 0 1920 60 $k 4 & done; wait
ffmpeg -y -v error -framerate 60 -i out/%05d.jpg -i mix.wav -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,noise=alls=2:allf=t,format=yuv420p" -af volume=0.4dB,aresample=192000,alimiter=limit=0.8:attack=3:release=80:level=false,aresample=48000 -c:v libx264 -preset fast -crf 18 -maxrate 14M -bufsize 20M -profile:v high -level 4.2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 256k -ar 48000 -movflags +faststart -t 32 nebula-os-ad.mp4
