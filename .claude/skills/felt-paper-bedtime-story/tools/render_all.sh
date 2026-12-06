#!/bin/bash
# bash tools/render_all.sh [workers=4] : render the whole timeline to out/part*.mp4 (1920x1080, 30 fps). ~3 s/frame/worker on a 4-CPU box (about 25 min per minute of video).
set -e; cd "$(dirname "$0")/.."; N=${1:-4}; mkdir -p out; rm -f out/part*.mp4
F=$(python3 -c "import json;print(int(round(json.load(open('src/timing.json'))['end']*30)))"); per=$(( (F + N - 1) / N ))
for i in $(seq 0 $((N-1))); do a=$((i*per)); z=$(( (i+1)*per )); [ $z -gt $F ] && z=$F; node src/render.js video out/part$i.mp4 $a $z > out/r$i.log 2>&1 & done
wait; grep -l "PAGEERR" out/r*.log && { echo "page errors, see out/r*.log"; exit 1; } || true
tot=0; : > out/list.txt; for i in $(seq 0 $((N-1))); do n=$(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 out/part$i.mp4); tot=$((tot+n)); echo "file part$i.mp4" >> out/list.txt; done
echo "frames $tot / $F"; [ $tot -eq $F ] || { echo "FRAME COUNT MISMATCH"; exit 1; }
ffmpeg -v error -y -f concat -i out/list.txt -c copy out/picture.mp4; echo out/picture.mp4
