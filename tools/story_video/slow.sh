#!/bin/sh
# Opening-story clips: stretch a 6 s / 24 fps Seedance clip with motion interpolation (GDD 11.14).
#
# Why: the narration of a scene is longer than its 6 s clip. Slowing the clip in the browser
# (playbackRate 0.5) left 12 pictures per second, and the slow camera moves visibly juddered
# (the author reported it on 2026-12-13). So each clip is stretched beforehand to about the length
# of its narration, with real in-between frames at 30 fps, and the game only trims the speed a little.
#
#   sh slow.sh <original.mp4> <factor> <out.mp4>
#
# Factors used for the clips in assets/story/: s1 1.159, s2 1.423, s3 2.516, s4 2.549, s5 1.622.
# After regenerating, measure the new lengths (ffprobe) and update CLIP_SECONDS in src/ui/story.js.
# Takes two to three minutes per clip. Look at the in-between frames afterwards: fast movement can smear.
set -e
ffmpeg -v error -y -i "$1" \
  -vf "setpts=$2*PTS,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none" \
  -an -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart "$3"
ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$3"
