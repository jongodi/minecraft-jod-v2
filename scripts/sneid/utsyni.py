# 10. The town seen from the south, low over the ground, with the same clouds behind it as under the block (himinn.py):
# what stands over the grass on the board's page and the walls' (src/components/sneid/Umgjord.tsx), in the three lights,
# and once more with room in the sky for a letter's heading (src/lib/mail-scene.tsx). Needs breid.bin (kubbur.py).
# `utsyni.py bref` draws only the letters'. SKY=1 draws the clouds again and lays the town that was last drawn over them.
import math, os, sys
import cv2, numpy as np
from PIL import Image
import myndavel as M, himinn
from ljomi import ljomi, yfir
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/../../public/sneid/'; LIGHTS=('dagur','solsetur','nott')
M.CAM['sudur']=dict(fov=12,yaw=2,pit=5.,hh=66,t=(244,M.Y0+97,150),pw=440,ph=132,a=(60,M.Y0-60,4),b=(420,M.Y0+58,282),sky=0,hula=.575,mest=10,bratt=1.35,mistur=.62,lava=[])
M.CAM['bref']=dict(M.CAM['sudur'],fov=15.96,pit=3.2,hh=88,t=(236,M.Y0+110,150),ph=176)
PER=dict(sudur=float(os.environ.get('UP',12)),bref=4.)   # how many pixels to a block; the page's is shown as wide as the widest screens
def teikna(n):
    from fullt import ljos
    c=M.CAM[n]; P=PER[n]; w,h=round(c['pw']*P),round(c['ph']*P); d=c['hh']/math.tan(math.radians(c['fov']/2))
    if 'SKY' not in os.environ: ljos('breid.bin','sn/'+n,w,h,c['fov'],M.eye(n),c['t'],int(os.environ.get('S',3)),FOG=.00042,FOG0=d-150)
    himinn.teikna(n,'sn/himinn-'+n,(-c['pw']/2,-c['ph']/2,c['pw'],c['ph']),w,h,3,(.5,.97))
    for l,ljos_ in enumerate(LIGHTS):
        b=np.fromfile(f'sn/himinn-{n}-{l}.raw',np.uint8).reshape(h,w,3).astype(np.float32); a=np.fromfile(f'sn/{n}-{l}.raw',np.uint8).reshape(h,w,4).astype(np.float32); al=a[...,3:]/255; o=(a[...,:3]*al+b*(1-al)+.5).astype(np.uint8)
        g=np.fromfile(f'sn/{n}-g{l}.raw',np.float32).reshape((h+3)//4,(w+3)//4,3); Image.fromarray(yfir(o,ljomi(g,P/4,(.3,.7,.9)[l]))).save(f'sn/{n}-{ljos_}.png')
def utsyni():
    """what the page asks for (umgjord.css): the whole of it in four widths, and for a phone the middle of the town on its own in two"""
    teikna('sudur'); os.makedirs(OUT+'utsyni',exist_ok=True)
    for n in LIGHTS:
        a=Image.open(f'sn/sudur-{n}.png'); a=a.crop((0,0,a.width,round(a.height*.918))); m=a.crop((round(a.width*.40),0,round(a.width*.78),a.height))
        for k,i,w,q in (('b1',a,1440,52),('b2',a,2560,48),('b3',a,3840,44),('b4',a,5120,40),('h',m,960,52),('h2',m,1400,48)): i.resize((w,round(w*i.height/i.width)),Image.LANCZOS).save(OUT+f'utsyni/{n}-{k}.avif',quality=q,speed=4)
def bref():
    teikna('bref'); os.makedirs(OUT+'bref',exist_ok=True)
    for n in LIGHTS: Image.open(f'sn/bref-{n}.png').resize((1760,704),Image.LANCZOS).save(OUT+f'bref/baer-{n}.avif',quality=62,speed=4)
if __name__=='__main__':
    if sys.argv[1:]!=['bref']: utsyni()
    if sys.argv[1:]!=['sida']: bref()
