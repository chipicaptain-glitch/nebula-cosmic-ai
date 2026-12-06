#!/bin/bash
# bash tools/silences.sh vo.mp3 : list silence gaps (start-end) so you can fill P in tools/timing.py
ffmpeg -hide_banner -i "${1:-vo.mp3}" -af "silencedetect=n=-35dB:d=0.25" -f null - 2>&1 | grep -oE "silence_(start|end): [0-9.]+" | paste - - | awk '{printf "%.2f-%.2f\n",$2,$4}'
ffprobe -v error -show_entries format=duration -of csv=p=0 "${1:-vo.mp3}"
