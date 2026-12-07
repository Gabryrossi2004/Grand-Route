#!/bin/bash
# uso: run2.sh pagina.html larghezza altezza uscita.mp4
cd "$(dirname "$0")"; P=$1; OUT=$4; D=fr-${P%.html}; rm -rf $D
for k in 0 1 2; do PAGE=$P W=$2 H=$3 node frames.js $D 30 all $k 3 & done; wait
ffmpeg -y -loglevel error -framerate 30 -i $D/%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 19 -movflags +faststart $OUT && echo VIDEO_OK $OUT && rm -rf $D
