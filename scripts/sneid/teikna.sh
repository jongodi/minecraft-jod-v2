#!/bin/bash
# Draws the front page's block again, and the rooms in it: the town as it is
# on the 3D map, every block with its own shape and picture, cut out of the
# world and lit by a path tracer (ljos.c) by day, at sunset and at night. Needs
# gcc, node, and python with numpy, scipy, opencv and pillow (with avif). About
# an hour on two cores. Works in scripts/sneid/.vinna, which git leaves alone.
#
# The town comes off the site's own map (saekja.mjs) the first time; delete
# .vinna/town to fetch it again after a new copy of the world. The rooms'
# places in the rock are in plan-breid.txt and plan-mjo.txt:
#   room  face (0 west, 1 south)  along  width  floor (world height)  height  depth
# and so are the words built into it, the title first:
#   ord|letters  face  along  top of the capitals  blocks to a drawn pixel  how far they stand out  which word (stafir.py)
#
# For a quick look, set P (pixels to a block, 16) and S (samples along each side of a pixel, 4) lower;
# what the site serves is cut from 16.
set -e
H=$(cd "$(dirname "$0")" && pwd); P=${P:-16}; S=${S:-4}; mkdir -p "$H/.vinna/sn" "$H/.vinna/opin"; cd "$H/.vinna"
C="gcc -O3 -march=native -ffast-math -fopenmp -w"; $C "$H/ljos.c" -o ljos -lm; $C -shared -fPIC "$H/net.c" -o net.so -lm
[ -d town ] || node "$H/saekja.mjs" town
python3 "$H/jord.py" 476 430 396 286 town.bin
python3 "$H/stafir.py"
python3 "$H/bua.py"
python3 "$H/likon.py"
draw() { # name, width and height in blocks, how far down the middle lies, the block's own middle
  python3 "$H/kubbur.py" "$1"; ./ljos "$1.bin" "sn/$1" $(($2 * P)) $(($3 * P)) "$P" 0 "$4" "$S" $5; rm "$1.bin"
}
draw breid 480 384 -47   "239 126 143"
draw mjo   240 240 -50.5 "152 126 78"
python3 "$H/opin.py" allt 1 5
for s in munir utrum; do python3 "$H/$s.py"; done
[ "$P" = 16 ] || exit 0
for s in ut flisar sky taekn; do python3 "$H/$s.py"; done
rm -f sn/*.raw opin/*.raw
