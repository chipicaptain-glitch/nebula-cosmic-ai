#!/bin/bash
# Build and render the whole film:  ./render.sh [en|th] [out.mp4]
# needs: g++ (C++20), ispc, ffmpeg, python3 with numpy scipy pillow fonttools brotli, npm (fonts only)
set -euo pipefail
cd "$(dirname "$0")"; L=${1:-th}; OUT=${2:-sandfilm_$L.mp4}; B=${BUILD:-build}; K=${K:-4}; J=${J:-2}; mkdir -p $B/fonts $B/assets $B/parts
make BUILD=$B
if [ ! -f $B/fonts/prompt-thai-600-normal.woff2 ]; then   # Archivo + Prompt, both SIL OFL
  (cd $B/fonts && for p in @fontsource-variable/archivo@5.3.1 @fontsource/prompt@5.3.1; do tar xzf "$(npm pack --silent $p)" --wildcards '*.woff2'; done
   cp package/files/archivo-latin-standard-normal.woff2 package/files/prompt-{thai,latin}-{500,600,700}-normal.woff2 .; rm -rf package *.tgz)
fi
[ -f $B/assets/picture.rgb ] || python3 tools/assets.py $B/fonts $B/assets
[ -f $B/score.wav ] || python3 tools/music.py $B/score.wav
# chunks start on shots that build their own ground, so they can run in any order
part(){ local n=$B/parts/$(printf %06.2f $1).mkv; [ -f $n ] || { OMP_NUM_THREADS=$(( ($(nproc)+J-1)/J )) $B/film -A $B/assets -w 1920 -k $K -r $1 $2 2>/dev/null | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 30 -i - -c:v libx264rgb -preset ultrafast -crf 5 $n.tmp.mkv && mv $n.tmp.mkv $n; }; }
export -f part; export B K J
printf '%s\n' "0 6" "6 14" "14 17.5" "17.5 21" "21 24" "24 30" "30 34" "34 38.5" "38.5 41" "41 44" "44 47" "47 52.5" "52.5 58.5" "58.5 60" "60 61.5" "61.5 64.5" "64.5 66" "66 68.5" "68.5 70" "70 75" "75 78.5" "78.5 82" "82 86.5" "86.5 89" "89 90.5" "90.5 93.5" "93.5 96" "96 98.5" "98.5 101" | xargs -P $J -L 1 bash -c 'part $0 $1'
ls $B/parts/*.mkv | sort | sed "s#.*/#file '#; s#\$#'#" > $B/parts/list.txt
ffmpeg -v error -f concat -safe 0 -i $B/parts/list.txt -f rawvideo -pix_fmt rgb24 - | python3 tools/captions.py $L 0 $B/fonts | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 30 -i - -i $B/score.wav \
  -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -preset slow -crf 17 -maxrate 40M -bufsize 60M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -af volume=-0.6dB -c:a aac -b:a 256k -shortest -movflags +faststart "$OUT"
echo "$OUT"
