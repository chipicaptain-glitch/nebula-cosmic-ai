#!/bin/bash
# The whole film:  SONG=song.m4a ./render.sh out.mp4 [W H K]      (1080 1080 5; wide 1920 1080 and tall 1080 1920 work too)
# The picture is cut to a 90 BPM song that drops at 18.667 s and ends at 33.13 s. The song is not in this repository; without SONG the film is silent.
# DRAFT=1 : every second frame, 3D shots at half size. Needs ispc, g++, ffmpeg and the packages in README.md.
set -e; cd "$(dirname "$0")"; OUT=$(realpath -m "$1"); W=${2:-1080}; H=${3:-1080}; K=${4:-5}; J=${J:-$(nproc)}; export CT_BUILD=${CT_BUILD:-$PWD/build}; B=$CT_BUILD; mkdir -p $B/scenes $B/thumbs $B/parts; export PYTHONWARNINGS=ignore
[ -f $B/claude.svg ] || python3 -m film.assets
[ -x $B/world ] || make -C world OUT=$B
SW=$W; SH=$H; SK=${SK:-3}; STEP=1; [ -n "$DRAFT" ] && { SW=$((W/2)); SH=$((H/2)); SK=2; STEP=2; }
T=$(mktemp -d -p $B/parts); trap 'rm -rf "$T"' EXIT
if [ ! -f $B/scenes/bay_${SW}x$SH.raw ]; then                                 # the two 3D shots
  { for i in $(seq 0 26); do echo mars $i 6; done; for i in $(seq 0 10); do echo bay $i 10; done; } | xargs -P $J -L 1 bash -c 'n=$(printf %02d $1); s=$(python3 -c "print($1*$2/60, ($1+1)*$2/60)"); OMP_NUM_THREADS=1 '$B'/world $0 -w '$SW' -h '$SH' -k '$SK' -r $s > '$T'/$0.$n.raw 2> '$T'/$0.$n.log'
  for s in mars bay; do cat $T/$s.*.raw > $B/scenes/${s}_${SW}x$SH.raw; cat $T/$s.*.log > $B/scenes/${s}_${SW}x$SH.log; done; rm $T/*.raw; fi
[ -f $B/thumbs/${W}x$H/095.png ] || seq 0 $((J-1)) | xargs -P $J -I{} python3 -m film.thumbs $W $H {} $J
N=1990; C=30                                                                  # frames, and frames per slice
seq 0 $(((N-1)/C)) | xargs -P $J -I{} bash -c 'n=$(printf %03d {}); r=$(python3 -c "print({}*'$C'/60, min(({}+1)*'$C', '$N')/60)"); python3 -m film.film -W '$W' -H '$H' -k '$K' -s '$STEP' -r $r | ffmpeg -v error -f rawvideo -pix_fmt rgb24 -s '$W'x'$H' -r 60 -i - -vf format=yuv420p -c:v libx264 -preset '${PRESET:-medium}' -crf '${CRF:-15}' -colorspace bt709 -color_primaries bt709 -color_trc bt709 -y '$T'/$n.mp4 && echo -n "$n "'; echo
for f in $T/*.mp4; do echo "file '$f'"; done > $T/list.txt
ffmpeg -v error -f concat -safe 0 -i $T/list.txt ${SONG:+-i "$SONG" -map 0:v -map 1:a -c:a ${ACODEC:-copy}} -c:v copy -movflags +faststart -y "$OUT"; ls -la "$OUT"
