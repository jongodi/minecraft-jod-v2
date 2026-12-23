#!/bin/bash
# Makes the film of the flight down into the 3D map: public/flug/wide.mp4 and tall.mp4, sixty frames
# a second, drawn from the forty stills of the real map in public/map-flight. Run it after a new
# map:flight or map:poster. The town is first carved out of the same stills (rista.c), for the
# camera to measure by.
# Needs gcc, ffmpeg with x264, and python with numpy, scipy, opencv and pillow. About forty minutes.
# Works in scripts/flug/.vinna, which git leaves alone.
set -e
H=$(cd "$(dirname "$0")" && pwd); mkdir -p "$H/.vinna" "$H/../../public/flug"; cd "$H/.vinna"
gcc -O3 -march=native -ffast-math -fopenmp -w "$H/rista.c" -o rista_b -lm
python3 "$H/../sneid/jord.py" 476 430 396 286 town.bin; python3 "$H/myndir.py"; ./rista_b 16 .24 .17; python3 "$H/fylla.py"
gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC -w "$H/geisli.c" -o geisli.so -lm
for l in wide tall; do python3 "$H/ut.py" $l; python3 "$H/lenda.py" $l "$H/../../public/flug/$l.mp4"; done
# which films these are, so a browser may keep them for good
python3 - "$H/../../" <<'P'
import hashlib, json, sys
R=sys.argv[1]; json.dump({l:hashlib.sha256(open(f'{R}public/flug/{l}.mp4','rb').read()).hexdigest()[:10] for l in ('wide','tall')},open(R+'src/components/sneid/film.json','w'))
P
