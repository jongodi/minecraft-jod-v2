#!/bin/bash
# Draws the front page's block again: the town as it is on the map, cut out of
# the world, with the rooms in its side, by day, at sunset and at night.
# Needs gcc, and python with numpy, scipy, opencv and pillow (with avif). About
# twenty five minutes on two cores. Works in scripts/sneid/.vinna, which git
# leaves alone.
#
# The town is read from heimur.npz (its top view) and public/map-flight (its
# walls), and each block is sorted into what it is made of (efni.py) and drawn
# with that material's own picture (aferd.py). The rooms' places in the rock are in plan-breid.txt and plan-mjo.txt:
#   room  face (0 west, 1 south)  along  width  floor (world height)  height  depth
# and so are the words built into it, the title first:
#   ord|letters  face  along  top of the capitals  blocks to a drawn pixel  how far they stand out  which word (stafir.py)
set -e
H=$(cd "$(dirname "$0")" && pwd); mkdir -p "$H/.vinna/sn"; cd "$H/.vinna"
C="gcc -O3 -march=native -ffast-math -fopenmp -w"; $C "$H/rista.c" -o rista_b -lm; $C "$H/sneid.c" -o sneid -lm
python3 "$H/jord.py" 476 430 396 286 town.bin
python3 "$H/myndir.py"
./rista_b 16 .24 .17
python3 "$H/fylla.py"
python3 "$H/aferd.py"
python3 "$H/efni.py"
python3 "$H/stafir.py"
draw() { # name, cut (x,z,w,d,strip of air west of it), plan, width, height in pixels, how far down the middle lies
  ./sneid town.bin kubbar.bin "$2" "$H/$3" "sn/$1" $4 $5 16 0 $6 3
}
draw breid 14,0,382,286,16   plan-breid.txt 7680 6144 -47
draw mjo   52,130,198,156,26 plan-mjo.txt   3840 3840 -50.5
for s in ut flisar sky taekn; do python3 "$H/$s.py"; done
rm -f sn/*.raw
