#!/bin/sh
# The seven music tracks the author picked on the audition page (2026-12-13), all CC0 from OpenGameArt.
# Brings each one to about -20 LUFS with a fixed gain (no compression) and encodes it small.
# usage: sh tools/music/encode.sh <folder with the downloaded packs (audition/files)> <out folder (assets/music)>
# name | source file | gain in dB (target -20 LUFS minus the measured loudness)
set -e
SRC="$1"; OUT="$2"
enc() {
  ffmpeg -v error -y -i "$SRC/$2" -vn -af "volume=$3dB,alimiter=limit=0.9:attack=5:release=80:level=disabled" \
    -ac 2 -ar 44100 -c:a libmp3lame -b:a 96k -map_metadata -1 "$OUT/$1.mp3"
  echo "$1.mp3 $(ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$OUT/$1.mp3")"
}
enc story   "oga_space-music-out-there/OutThere_0.ogg"                      6.5
enc title   "oga_exploration-theme/Exploration Theme.ogg"                   5.0
enc crisis  "oga_gravity-turn/gravity_turn_action_2.mp3"                   -7.1
enc calm    "oga_gravity-turn/gravity_turn_calm_6.mp3"                     -2.5
enc credits "oga_morning-sky/morning_2d.2_0.ogg"                           -1.6
enc lose    "oga_calm-ambient-3-lifewave-2k/006_lifeWave2k_0.mp3"          -2.3
enc win     "oga_calm-ambient-1-synthwave-4k/001_Synthwave_4k_0.mp3"       -2.0
