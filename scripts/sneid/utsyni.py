# 10. The town seen from the south, low over the ground, with the sea of clouds behind it: what stands over the grass on
# the board's page and the walls' (src/components/sneid/Umgjord.tsx), in the three lights, and once more with room in the
# sky for a letter's heading (src/lib/mail-scene.tsx). Needs breid.bin (kubbur.py). `utsyni.py bref` draws only the letters'.
import math, os, sys
import cv2, numpy as np
from PIL import Image
import myndavel as M, skyjahaf
from fullt import ljos
from ljomi import ljomi, yfir
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/../../public/sneid/'
P=float(os.environ.get('P',6)); S=int(os.environ.get('S',4))
M.CAM['sudur']=dict(fov=12,yaw=2,pit=5.,hh=66,t=(244,M.Y0+97,150),pw=440,ph=132,a=(60,M.Y0-60,4),b=(420,M.Y0+58,282),sky=-52,lava=[])
M.CAM['bref']=dict(M.CAM['sudur'],fov=15.96,pit=3.2,hh=88,t=(236,M.Y0+110,150),ph=176)
def teikna(n='sudur'):
    c=M.CAM[n]; w,h=round(c['pw']*P),round(c['ph']*P); d=c['hh']/math.tan(math.radians(c['fov']/2)); e=M.eye(n)
    ljos('breid.bin','sn/'+n,w,h,c['fov'],e,c['t'],S,FOG=.00042,FOG0=d-150)
    ee,t=skyjahaf.build(n,(.5,.97)); ljos(f'haf-{n}.bin','sn/haf-'+n,w//2,h//2,c['fov'],ee,t,3,BOTN=1,FOG=.0062,FOG0=30); os.remove(f'haf-{n}.bin'); return w,h
def setja(w,h,s='sudur',o_='utsyni'):
    for l,n in enumerate(('dagur','solsetur','nott')):
        b=cv2.GaussianBlur(np.fromfile(f'sn/haf-{s}-{l}.raw',np.uint8).reshape(h//2,w//2,4)[...,:3],(0,0),.35*P); b=cv2.resize(b,(w,h),interpolation=cv2.INTER_CUBIC).astype(np.float32)
        a=np.fromfile(f'sn/{s}-{l}.raw',np.uint8).reshape(h,w,4).astype(np.float32); al=a[...,3:]/255; o=(a[...,:3]*al+b*(1-al)).astype(np.uint8); g=np.fromfile(f'sn/{s}-g{l}.raw',np.float32).reshape((h+3)//4,(w+3)//4,3); Image.fromarray(yfir(o,ljomi(g,P/4,(.3,.7,.9)[l]))).save(f'sn/{o_}-{n}.png')
def skera():
    """what the page asks for: the whole of it in two widths, and for a phone the middle of the town on its own"""
    for n in ('dagur','solsetur','nott'):
        a=Image.open(f'sn/utsyni-{n}.png'); a=a.crop((0,0,a.width,round(a.height*.918))); m=a.crop((round(a.width*.40),0,round(a.width*.78),a.height))
        for k,i,w,q in (('b1',a,1440,50),('b2',a,2560,46),('h',m,960,50)): i.resize((w,round(w*i.height/i.width)),Image.LANCZOS).save(OUT+f'utsyni/{n}-{k}.avif',quality=q,speed=4)
def bref():
    teikna('bref'); setja(round(440*P),round(176*P),'bref','bref'); os.makedirs(OUT+'bref',exist_ok=True)
    for n in ('dagur','solsetur','nott'): Image.open(f'sn/bref-{n}.png').resize((1760,704),Image.LANCZOS).save(OUT+f'bref/baer-{n}.avif',quality=62,speed=4)
if __name__=='__main__':
    os.makedirs(OUT+'utsyni',exist_ok=True)
    if sys.argv[1:]!=['bref']: teikna(); setja(round(440*P),round(132*P)); skera()
    bref()
