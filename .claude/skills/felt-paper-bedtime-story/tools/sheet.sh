#!/bin/bash
# bash tools/sheet.sh [video=out/picture.mp4] : 1-frame-per-second contact sheet for review -> out/contact.jpg
cd "$(dirname "$0")/.."; ffmpeg -v error -y -i "${1:-out/picture.mp4}" -vf "fps=1,scale=384:-1,tile=8x8" -frames:v 1 out/contact.jpg && echo out/contact.jpg
