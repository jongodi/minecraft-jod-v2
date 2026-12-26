#!/bin/bash
# Draws the front page's block again, and the rooms in it: the town as it is
# on the 3D map, every block with its own shape and picture, cut out of the
# world and lit by a path tracer (ljos.c) by day, at sunset and at night, and
# the sky behind it (himinn.py). Needs gcc, node, and python with numpy, scipy,
# opencv, cairosvg and pillow (with avif). About two hours on two cores.
# Works in scripts/sneid/.vinna, which git leaves alone.
#
# The town comes off the site's own map (saekja.mjs) the first time; delete
# .vinna/town to fetch it again after a new copy of the world. What is in the
# rock is in plan-breid.txt and plan-mjo.txt, a line to each thing. A face is
# 0 (west) or 1 (south), heights are the world's:
#   room     face  along  width  floor  height  depth
#   letters  face  along  top of the capitals  blocks to a drawn pixel         the lava
#   ord      face  along  top  blocks to a pixel  how far out  which word (stafir.py)
#   skilti   face  middle  top  blocks to a pixel  how long its chains  which word   a board
#   foss     face  along  width  from  to                                      lava that runs down
#   sjor     face  height  from  to   then, over the edge: along width length
#   hellir   face  along  floor  width  height  depth  kind (idur.py)  seed
# Where the camera stands is in myndavel.py, for the pictures and the page both.
#
# For a quick look, set P (pixels to a block, 16) and S (samples along each side of a pixel, 3) lower;
# what the site serves is cut from 16.
set -e
H=$(cd "$(dirname "$0")" && pwd); export P=${P:-16} S=${S:-3}; mkdir -p "$H/.vinna/sn" "$H/.vinna/opin"; cd "$H/.vinna"
C="gcc -O3 -march=native -ffast-math -fopenmp -w"; $C "$H/ljos.c" -o ljos -lm; $C "$H/himinn.c" -o himinn -lm; $C -shared -fPIC "$H/net.c" -o net.so -lm
[ -d town ] || node "$H/saekja.mjs" town
python3 "$H/jord.py" 476 430 396 286 town.bin
python3 "$H/stafir.py"
python3 "$H/bua.py"
python3 "$H/likon.py"
for k in breid mjo; do
  python3 "$H/kubbur.py" $k; python3 "$H/fullt.py" $k
  # the same town from the south, over the board and the walls
  if [ "$P$k" = 16breid ]; then python3 "$H/utsyni.py"; fi

done
[ "$P" = 16 ] || { python3 "$H/ut.py"; exit 0; }
python3 "$H/himinn.py"
python3 "$H/opin.py" allt 1 4
python3 "$H/opin.py" slokkt,velar,kort 1 4
for s in munir utrum jolasveinn ut gatt flisar taekn efnid bref; do python3 "$H/$s.py"; done
rm -f sn/*.raw opin/*.raw breid.bin mjo.bin
