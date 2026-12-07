#!/bin/bash
cd "$(dirname "$0")"
for k in 0 1 2; do node frames.js fr 30 all $k 3 & done; wait
ffmpeg -y -loglevel error -framerate 30 -i fr/%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart grand-route-video-1920x1080.mp4 && echo VIDEO_OK
