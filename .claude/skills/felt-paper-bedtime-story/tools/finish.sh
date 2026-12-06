#!/bin/bash
# bash tools/finish.sh "ชื่อคลิป" [vo.mp3] : mix VO + SFX (+ music), master to -14 LUFS, write final/<ชื่อ> มีเพลง.mp4 + ไม่มีเพลง.mp4 (each < 25 MB)
set -e; cd "$(dirname "$0")/.."; T="${1:-clip}"; VO="${2:-vo.mp3}"; mkdir -p final out
E=$(python3 -c "import json;print(json.load(open('src/timing.json'))['end'])"); FO=$(python3 -c "print($E-0.8)")
[ -f out/music.wav ] || python3 tools/audio.py
ffmpeg -v error -y -i "$VO" -af "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11,apad=whole_dur=$E" -ar 44100 -ac 1 out/vo.wav
ffmpeg -v error -y -i out/vo.wav -i out/sfx.wav -i out/music.wav -filter_complex "[1]volume=-4dB[s];[2]volume=-7dB[m];[0][s][m]amix=3:normalize=0,loudnorm=I=-14:TP=-1.2:LRA=11,afade=t=out:st=$FO:d=0.8" -ar 48000 -ac 2 out/mixM.wav
ffmpeg -v error -y -i out/vo.wav -i out/sfx.wav -filter_complex "[1]volume=-4dB[s];[0][s]amix=2:normalize=0,loudnorm=I=-14:TP=-1.2:LRA=11,afade=t=out:st=$FO:d=0.8" -ar 48000 -ac 2 out/mixN.wav
ffmpeg -v error -y -i out/picture.mp4 -i out/mixM.wav -c:v libx264 -crf 22 -maxrate 2900k -bufsize 6M -preset medium -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "final/$T มีเพลง.mp4"
ffmpeg -v error -y -i "final/$T มีเพลง.mp4" -i out/mixN.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -movflags +faststart "final/$T ไม่มีเพลง.mp4"
ls -la final
