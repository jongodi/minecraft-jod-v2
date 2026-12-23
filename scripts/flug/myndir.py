# 1. The stills of the real 3D map with the camera each was taken with (public/map-flight, npm run map:flight)
# -> rista/: what rista.c carves and colours the town by.
import os
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../')
os.makedirs('rista',exist_ok=True)
import json,numpy as np
from PIL import Image
F=json.load(open(R+'src/lib/map-flight.json'))
with open('rista/myndir.bin','wb') as f:
    L=[]
    for sh in ('wide','tall'):
        S=F[sh]
        for i,s in enumerate(S['shots']):
            im=np.array(Image.open(f'{R}public/map-flight/{sh}-{i}.webp').convert('RGBA'))
            M=np.array(s['m'],np.float64).reshape(4,4).T
            L.append((im,M,np.array(s['eye'],np.float64)))
    f.write(np.array([len(L)],np.int32).tobytes())
    for im,M,e in L:
        f.write(np.array([im.shape[1],im.shape[0]],np.int32).tobytes()); f.write(M.tobytes()); f.write(np.linalg.inv(M).tobytes()); f.write(e.tobytes()); f.write(im.tobytes())
z=np.load(os.path.join(HERE,'../sneid/heimur.npz'))
with open('rista/heimur.bin','wb') as f:
    f.write(z['h'].astype(np.int32).tobytes()); f.write(z['l'].tobytes()); f.write(z['col'].tobytes())
