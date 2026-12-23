# 8. The four small things on the front page that are not blocks of the map: the portal's swirl in the flight, the
# arrow that has struck, the ladder in the strip at the foot, and the stars.
import numpy as np
import os, shutil
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../')
from PIL import Image
OUT=R+'public/sneid/flisar/'; shutil.rmtree(OUT,ignore_errors=True); os.makedirs(OUT)
hexc=lambda s:np.array([int(s[i:i+2],16) for i in (0,2,4)],float)
def save(n,a,alpha=None):
    a=np.clip(a,0,255).astype(np.uint8)
    im=Image.fromarray(np.dstack([a,alpha]) if alpha is not None else a,'RGBA' if alpha is not None else 'RGB')
    im.save(OUT+n+'.webp',lossless=True,method=6,exact=False)
# the portal, eight frames of a slow swirl
fr=[]
yy,xx=np.mgrid[0:32,0:32]
for t in range(8):
    p=t/8*2*np.pi; v=np.sin(xx/32*4*np.pi+2*np.sin(yy/32*2*np.pi+p))+np.sin((xx+yy)/32*2*np.pi-p)+.6*np.sin(yy/32*6*np.pi+p); v=(v+2.6)/5.2; q=np.floor(v*6)/5
    fr.append(np.stack([70+120*q,16+80*q**2,150+90*q],-1))
save('gatt',np.concatenate(fr,1))
def sprite(n,rows,pal,w=16):
    a=np.zeros((len(rows),len(rows[0]),3)); al=np.zeros(a.shape[:2],np.uint8)
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch!='.': a[y,x]=hexc(pal[ch]); al[y,x]=255
    return a,al
# an arrow that has struck, seen from behind: its feathers and its nock, and the hole it made
O=['..hfh..','.hhfhh.','hhdfdhh','fffnfff','hhdfdhh','.hhfhh.','..hfh..']
a,al=sprite('o',[r.replace('h','.') if y in(0,6) else r for y,r in enumerate(O)],dict(f='f2efe6',n='5a3b20',d='1a0f0a',h='1a0f0a')); al[a.sum(-1)==sum(hexc('1a0f0a'))]=150; save('or',a,al)
st=np.zeros((16,16,3)); al=np.zeros((16,16),np.uint8)
for x in (2,3,12,13): st[:,x]=hexc('8a6236' if x in(2,12) else '5a3b20'); al[:,x]=255
for y in (2,3,7,8,12,13): st[y,1:15]=hexc('a87a45' if y in(2,7,12) else '6d4a28'); al[y,1:15]=255
save('stigi',st,al)
# the night sky
a=np.zeros((256,256,3)); al=np.zeros((256,256),np.uint8)
r2=np.random.default_rng(7)
for _ in range(150):
    y,x=r2.integers(256,size=2); a[y,x]=(255,255,255) if r2.random()<.7 else (190,210,255); al[y,x]=int(r2.choice([90,140,200,255]))
save('stjornur',a,al)
