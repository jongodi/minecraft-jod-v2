# 7b. The way through the portal: the cave it stands in, drawn again from the same camera and twice as large, so it is sharp
# all the while the page closes in on it (src/effects/gegnum.ts). After fullt.py, while breid.bin and mjo.bin are there.
import json, math, os, sys
import cv2, numpy as np
from PIL import Image
import myndavel as M
from ut import CUTS, HERE, LIGHTS, NAER, OUT, UNIT, gattin, glod
from fullt import ljos
S=int(os.environ.get('S',3))
def naer(n):
    c=M.CAM[n]; u,v,w,h=gattin(n,CUTS[n])['naer']; q=NAER[n][2]; W,H=w*q,h*q; d=c['hh']/math.tan(math.radians(c['fov']/2))
    ljos(n+'.bin','sn/gatt',W,H,c['fov'],M.eye(n),c['t'],S,FOG=.00013,FOG0=d-230,PART=f"{u*q} {v*q} {c['pw']*q} {c['ph']*q}")
    # its edge gives way to the picture it lies over
    e=lambda k:np.clip(np.minimum(np.arange(k)+.5,k-.5-np.arange(k))/(1.2*q),0,1); soft=(e(H)[:,None]*e(W)[None]).astype(np.float32)
    for l,name in enumerate(LIGHTS):
        a=np.fromfile(f'sn/gatt-{l}.raw',np.uint8).reshape(H,W,4).astype(np.float32)/255; ph,pw=c['ph']*UNIT//4,c['pw']*UNIT//4
        g=glod(np.fromfile(f'sn/{n}-g{l}.raw',np.float32).reshape(ph,pw,3),l,ph*4,pw*4); t=UNIT/4/q; b=cv2.warpAffine(g,np.float32([[t,0,u*UNIT/4+t/2-.5],[0,t,v*UNIT/4+t/2-.5]]),(W,H),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)
        al=a[...,3:]; m=b.max(-1,keepdims=True); A=1-(1-al)*(1-m); C=(b+(1-b)*a[...,:3]*al)/np.maximum(A,1e-4); o=np.dstack([C,A[...,0]*soft])
        f=f'{OUT}gatt-{n}-{name}.avif'; Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8),'RGBA').save(f,quality=52,speed=4); print(f,os.path.getsize(f)//1024,'kB')
if __name__=='__main__':
    for n in sys.argv[1:] or CUTS: naer(n)
