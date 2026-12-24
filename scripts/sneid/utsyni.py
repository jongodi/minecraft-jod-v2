# 10. The town seen from the south, low over the ground, with the sea of clouds behind it: what stands over the grass on
# the board's page and the walls' (src/components/sneid/Umgjord.tsx), in the three lights. Needs breid.bin (kubbur.py).
import math, os, sys
import cv2, numpy as np
from PIL import Image
import myndavel as M, skyjahaf
from fullt import ljos
from ljomi import ljomi, yfir
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/../../public/sneid/'
P=float(os.environ.get('P',6)); S=int(os.environ.get('S',4))
M.CAM['sudur']=dict(fov=12,yaw=2,pit=5.,hh=66,t=(244,M.Y0+97,150),pw=440,ph=132,a=(60,M.Y0-60,4),b=(420,M.Y0+58,282),sky=-52,lava=[])
def teikna():
    c=M.CAM['sudur']; w,h=round(c['pw']*P),round(c['ph']*P); d=c['hh']/math.tan(math.radians(c['fov']/2)); e=M.eye('sudur')
    ljos('breid.bin','sn/sudur',w,h,c['fov'],e,c['t'],S,FOG=.00042,FOG0=d-150)
    ee,t=skyjahaf.build('sudur',(.5,.97)); ljos('haf-sudur.bin','sn/haf-sudur',w//2,h//2,c['fov'],ee,t,3,BOTN=1,FOG=.0062,FOG0=30); os.remove('haf-sudur.bin'); return w,h
def setja(w,h):
    for l,n in enumerate(('dagur','solsetur','nott')):
        b=cv2.GaussianBlur(np.fromfile(f'sn/haf-sudur-{l}.raw',np.uint8).reshape(h//2,w//2,4)[...,:3],(0,0),.35*P); b=cv2.resize(b,(w,h),interpolation=cv2.INTER_CUBIC).astype(np.float32)
        a=np.fromfile(f'sn/sudur-{l}.raw',np.uint8).reshape(h,w,4).astype(np.float32); al=a[...,3:]/255; o=(a[...,:3]*al+b*(1-al)).astype(np.uint8); g=np.fromfile(f'sn/sudur-g{l}.raw',np.float32).reshape((h+3)//4,(w+3)//4,3); Image.fromarray(yfir(o,ljomi(g,P/4,(.3,.7,.9)[l]))).save(f'sn/utsyni-{n}.png')
def skera():
    """what the page asks for: the whole of it in two widths, and for a phone the middle of the town on its own"""
    for n in ('dagur','solsetur','nott'):
        a=Image.open(f'sn/utsyni-{n}.png'); a=a.crop((0,0,a.width,round(a.height*.918))); m=a.crop((round(a.width*.40),0,round(a.width*.78),a.height))
        for k,i,w,q in (('b1',a,1440,50),('b2',a,2560,46),('h',m,960,50)): i.resize((w,round(w*i.height/i.width)),Image.LANCZOS).save(OUT+f'utsyni/{n}-{k}.avif',quality=q,speed=4)
if __name__=='__main__': os.makedirs(OUT+'utsyni',exist_ok=True); teikna(); setja(round(440*P),round(132*P)); skera()
