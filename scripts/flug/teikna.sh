#!/bin/bash
# Makes the film of the flight down into the 3D map: public/flug/wide.mp4 and tall.mp4, sixty frames
# a second, drawn from the forty stills of the real map in public/map-flight. Run it after a new
# map:flight or map:poster, and after scripts/sneid/teikna.sh, whose carved town it measures by.
# Needs gcc, ffmpeg with x264, and python with numpy, opencv and pillow. About half an hour.
# Works in scripts/flug/.vinna, which git leaves alone.
set -e
H=$(cd "$(dirname "$0")" && pwd); mkdir -p "$H/.vinna" "$H/../../public/flug"; cd "$H/.vinna"
[ -f "$H/../sneid/.vinna/carve.bin" ] || { echo "run scripts/sneid/teikna.sh first"; exit 1; }
gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC -w "$H/geisli.c" -o geisli.so -lm
for l in wide tall; do python3 "$H/ut.py" $l; python3 "$H/lenda.py" $l "$H/../../public/flug/$l.mp4"; done
# which films these are, so a browser may keep them for good
python3 - "$H/../../" <<'P'
import hashlib, json, sys
R=sys.argv[1]; json.dump({l:hashlib.sha256(open(f'{R}public/flug/{l}.mp4','rb').read()).hexdigest()[:10] for l in ('wide','tall')},open(R+'src/components/sneid/film.json','w'))
P
