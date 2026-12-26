# 5. The few things that move or are cut out: the target, a picture's frame, a head's shield, the ground the other pages stand in
import numpy as np, subprocess, os, sys
import svid, berg
from svid import *
from berg import Fr, vn, hsh, GO
import herbergi as H
H.WARM=np.array([1,.86,.70])
from herbergi import Smidur
from PIL import Image
def skot(name,build,w,h,px,ss=6,far=60.,light=30.,lx=-1.6,ly=2.4,lz=-4.):
    """something w by h blocks seen straight on from far off, on nothing"""
    berg.setex(16); s=Svid(70,int(h)+30,40,1); f=Fr(1,-GO-16+35,berg.YB+12,1); f.D=20; b=Smidur(s,f,False,3); b.reg=((-60,-40,-900),(90,h+60,30)); build(b); b.lamp(w/2+lx*w/2,h*.5+ly,lz,light,(1,.93,.84),.7); b.lamp(w/2-lx*w,h*.4,lz*1.6,light*.35,(.8,.88,1),1.)
    s.write('munir.bin'); e=f((w/2,h/2,-far)); t=f((w/2,h/2,0)); W=int(w*px); HH=int(h*px); fov=2*np.degrees(np.arctan(h/2/far)); subprocess.run(['./ljos','munir.bin','munir',str(W),str(HH),str(-fov),*[str(v) for v in (*e,*t)],str(ss)],check=True,stderr=subprocess.DEVNULL)
    return Image.fromarray(np.fromfile('munir-0.raw',np.uint8).reshape(HH,W,4),'RGBA')
def target(b):
    # the block itself in a frame of dark oak, hung from its corners
    m=.14; b.box((m,m,.1),(2-m,2-m,.5),'target_side','f',uv={'f':(0,0,16,16)})
    for a,c in (((0,0,-.02),(2,m,.5)),((0,2-m,-.02),(2,2,.5))): b.box(a,c,'stripped_spruce_log','fud',rot=1)
    for x in (0,2-m): b.box((x,m,-.02),(x+m,2-m,.5),'stripped_spruce_log','flr')
def rammi(b):
    w,h,m,l=8.,6.,.34,.09
    for a,c in (((0,0,-.1),(w,m,.2)),((0,h-m,-.1),(w,h,.2))): b.box(a,c,'dark_oak_log','fud',rot=1)
    for x in (0,w-m): b.box((x,m,-.1),(x+m,h-m,.2),'dark_oak_log','flr')
    for a,c in (((m,m,-.02),(w-m,m+l,.2)),((m,h-m-l,-.02),(w-m,h-m,.2)),((m,m,-.02),(m+l,h-m,.2)),((w-m-l,m,-.02),(w-m,h-m,.2))): b.box(a,c,'gold_block','fudlr',col=(205,186,150))
def jord(b,n=32,top=6):
    r=np.random.default_rng(5); hgt=[3+int(2.2*vn(np.array([np.cos(i/n*6.283)*2+9.]),0.,np.array([np.sin(i/n*6.283)*2+9.]),3)[0]) for i in range(n)]
    for i in range(-2,n+2):
        q=i%n; 
        for j in range(n+4):
            y=n-1-j-.0; d=j; c=(255,255,255); o=vn(np.array([np.cos(q/n*6.283)*3+20]),np.array([j*.45]),np.array([np.sin(q/n*6.283)*3+20]),6)[0]; g=vn(np.array([np.cos(q/n*6.283)*2+40]),np.array([j*.3]),np.array([np.sin(q/n*6.283)*2+40]),8)[0]
            t='dirt' if d<hgt[q] else 'coarse_dirt' if d==hgt[q] and q%3==0 else 'stone'
            if t=='stone': t='andesite' if g>.68 else 'gravel' if g<.17 else 'stone'
            if t=='stone' and o>.76: t=['coal_ore','iron_ore','copper_ore'][(q//7+j//9)%3]
            if d==0:
                b.box((i,y,0),(i+1,y+1,1),{'f':'dirt','u':'grass_block_top'},'fu'); b.box((i,y,-.004),(i+1,y+1,0),'grass_block_side_overlay','f',col=GR)
            else: e=.16*float(hsh(q,j,0,4)>.72)+.10*float(hsh(q,j,0,5)>.6); b.box((i,y,e),(i+1,y+1,1),t,'fudlr')
GR=(121,192,90)
def platti(b):
    """the shield a hard head hangs on (herbergi.py), by itself: the site puts the crew's own heads on it (src/lib/felagi.ts)"""
    H.platti(b,.1,.1,.3,1.)
if __name__=='__main__':
    os.makedirs('opin',exist_ok=True)
    skot('m',target,2,2,144).save('opin/skotmark.png'); skot('r',rammi,8,6,64,light=120,ly=5,lz=-7).save('opin/rammi.png'); skot('p',platti,1.7,1.95,240,light=85,lx=-1.2,ly=2.6,lz=-3.4).save('opin/platti.png'); skot('j',jord,32,32,48,ss=4,far=300,light=450000,lx=-25,ly=330,lz=-420).convert('RGB').save('opin/jord.png')
    r=np.random.default_rng(8)
    for n,c,a,k in (('bladid',(238,226,198),5,9),('skinn',(224,199,146),7,14)):   # paper, and the hide the posters are on
        z=np.zeros((128,128)); 
        for s,m in ((2,.35),(4,.5),(16,.8),(32,1.)): g=r.normal(0,1,(128//s,128//s)); g=np.tile(g,(3,3)); g=np.asarray(Image.fromarray(g.astype(np.float32)).resize((384,384),Image.BICUBIC if s>4 else Image.NEAREST))[128:256,128:256]; z+=g*m
        for _ in range(k*6): y,x=r.integers(128,size=2); l=r.integers(4,14); z[y,(x+np.arange(l))%128]-=r.uniform(.5,1.6)   # fibres
        Image.fromarray(np.clip(np.array(c)+z[...,None]*a*np.array([.8,.85,1.])*.7,0,255).astype(np.uint8)).save(f'opin/{n}.png')
