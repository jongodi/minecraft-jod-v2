#!/bin/bash
# Draws the front page's block again: the town as it is on the map, cut out of
# the world, with the rooms in its side, by day, at sunset and at night.
# Needs gcc, and python with numpy, scipy, opencv and pillow. About fifteen
# minutes. Works in scripts/sneid/.vinna, which git leaves alone.
#
# The town is read from heimur.npz (its top view) and public/map-flight (its
# walls). The rooms' places in the rock are in plan-breid.txt and plan-mjo.txt:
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
python3 "$H/stafir.py"
draw() { # name, cut (x,z,w,d,strip of air west of it), plan, width, height in pixels, how far down the middle lies
  for l in 0 1 2; do
    ./sneid town.bin carve.bin "$2" "$H/$3" mynd.raw $4 $5 10 0 $6 2 $l
    python3 -c "import numpy as np; from PIL import Image; Image.fromarray(np.fromfile('mynd.raw', np.uint8).reshape($5, $4, 4), 'RGBA').save('sn/$1-$l.png', compress_level=1)"
  done
}
draw breid 14,0,382,286,16   plan-breid.txt 4800 3840 -47
draw mjo   52,130,198,156,26 plan-mjo.txt   2400 2400 -50.5
for s in ut flisar sky taekn; do python3 "$H/$s.py"; done
rm -f mynd.raw
