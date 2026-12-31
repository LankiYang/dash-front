#!/bin/sh
# Optional re-extraction of small HUD details and isolated transients from the supplied clip.
set -eu
FF="${FFMPEG:-ffmpeg}"
frame(){
 "$FF" -loglevel error -y -ss "$1" -i "$VIDEO" -frames:v 1 -vf "crop=$2:exact=1" "art/$3.png"
}
clip(){
 "$FF" -loglevel error -y -ss "$1" -i "$VIDEO" -vn -af "atrim=0:$2,asetpts=PTS-STARTPTS,afade=t=in:d=0.002,afade=t=out:st=$3:d=$4" -ar 24000 -ac 1 "art/$5.wav"
}
frame 1.5 74:79:11:558 face
frame 0 60:21:1063:582 launcher
frame 11.4 60:20:1065:583 spas
frame 12.5 58:20:1066:579 axe
frame 2.27 24:24:549:441 bomb
frame 0 30:25:1024:597 crate
frame 0 42:105:5:264 slots
clip 1.425 0.39 0.19 0.2 shot
clip 3.304 0.20 0.09 0.11 latch
clip 0.493 0.149 0.07 0.079 step
