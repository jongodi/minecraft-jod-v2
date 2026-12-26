# 11. What the board's page and the walls are hung with (src/app/umgjord.css), each a tile of the map's own blocks laid
# board by board and lit from above: the planks of five woods, the beam a sign hangs from and its chain, and the tufts
# on the edge of the ground.
import os
import numpy as np
from PIL import Image
from svid import *
from berg import hsh
from munir import skot, GR
import herbergi as H
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/../../public/sneid/efni/'
PX=64   # to a block
# what each wood comes to, so the inks on it (tokens.css) keep the contrast they were chosen for
MID={'oak':(190,157,104),'birch':(208,190,142),'cherry':(228,186,176),'spruce':(92,66,42),'mangrove':(102,46,42)}
WOODS={'oak':(255,246,232),'birch':(255,250,240),'cherry':(255,246,244),'spruce':(238,232,226),'mangrove':(232,224,222)}
W_,H_=8,6
def bord(wood,seed):
    """a wall of boards, a quarter of a block tall, each its own length and a hair in front of or behind the next"""
    r=np.random.default_rng(seed); t=wood+'_planks'
    def b_(b):
        for j in range(-1,H_*4+1):
            q=j%(H_*4); rr=np.random.default_rng(seed*100+q); x=float(rr.integers(-2,1)); cuts=[]
            while x<W_: l=float(rr.choice([2,2,3,4])); cuts.append((x,min(l,4)));x+=l
            for x,l in cuts:
                for o in (-W_,0,W_):
                    a,c=max(x+o,-1.),min(x+o+l,W_+1.)
                    if c<=a: continue
                    k=.02+.055*float(hsh(int(x*4)+50,q,0,seed)); v=.90+.16*float(hsh(int(x*4)+9,q,1,seed)); y=j/4
                    b.box((a+.008,y+.006,k),(c-.008,y+.244,.6),t,'fud',col=tuple(int(min(255,g*v)) for g in WOODS[wood]))
        b.box((-1,-1,.3),(W_+1,H_+1,.31),t,'f',col=(60,50,44))
    return b_
def biti(b):
    b.box((-1,0,0),(9,.375,.6),'stripped_dark_oak_log','fud',rot=1,uv={'f':(0,0,160,6)})
def kedja(b):
    for j in range(-1,3): b.box((.25,j,.05),(.4375,j+1,.051),'iron_chain','f',uv={'f':(0,0,3,16)}); b.box((.343,j,-.05),(.3445,j+1,.15),'iron_chain','lr',uv={'l':(3,0,6,16),'r':(3,0,6,16)})
def botn(b,n=16):
    """the bottom of the world, for the way about under the rooms: bedrock, with the deepslate it comes up into, each block a hair out or in; the same again at its end"""
    r=np.random.default_rng(23); K=[[(float(r.random()),float(r.random())) for _ in range(n)] for _ in range(2)]
    for j in range(2):
        for i in range(-1,n+1):
            a,c=K[j][i%n]; t='bedrock' if a<(.42,.92)[1-j] else 'deepslate'
            b.box((i+.004,j+.004,.02+.16*c),(i+.996,j+.996,1),t,'fulrd')
    b.box((-1,-1,.9),(n+1,3,.91),'bedrock','f',col=(60,60,64))
def toppar(b,n=32):
    """what grows on the edge: grass mostly, a flower here and there, and bare ground between"""
    r=np.random.default_rng(11)
    for i in range(n):
        v=r.random(); t='short_grass' if v<.40 else 'fern' if v<.47 else r.choice(['poppy','dandelion','oxeye_daisy','azure_bluet','cornflower']) if v<.62 else None
        if t: b.box((i,0,.5),(i+1,1,.501),t,'f',col=GR if t in('short_grass','fern') else (255,255,255))
def hraun():
    """lava to pour into letters on the page: eight looks at the same field, one above the other, a point to a pixel"""
    from idur import hraun as h
    return Image.fromarray(np.concatenate(h(40,16,90,seed=4,frames=8,step=2)))
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    hraun().save(OUT+'hraun.webp',lossless=True,method=6)
    for k,w in enumerate(WOODS):
        a=np.asarray(skot('w',bord(w,k+3),W_,H_,PX,ss=3,far=400,light=120000,lx=-3,ly=150,lz=-150).convert('RGB')).astype(np.float32); m=a.reshape(-1,3).mean(0); a=np.array(MID[w])+(a-m)*.62; Image.fromarray(a.clip(0,255).astype(np.uint8)).save(f'opin/fjol-{w}.png'); print(w,m.round(),a.std().round(1))
        Image.open(f'opin/fjol-{w}.png').save(OUT+f'fjol-{w}.webp',quality=72,method=6)
    skot('b',biti,8,.375,PX,ss=4,far=60,light=150,lx=0,ly=6,lz=-5).convert('RGB').save(OUT+'biti.webp',quality=82,method=6)
    skot('k',kedja,.6875,1,PX,ss=5,far=60,light=170,ly=5,lz=-6).save(OUT+'kedja.webp',lossless=True,method=6)
    # dark enough for names to be read on
    g=np.asarray(skot('g',botn,16,2,32,ss=4,far=300,light=120000,lx=-6,ly=130,lz=-150).convert('RGB')).astype(np.float32); g=(np.array((31,27,27))+(g-g.reshape(-1,3).mean(0))*.27).clip(0,255); Image.fromarray(g.astype(np.uint8)).save(OUT+'botn.webp',quality=80,method=6)
    skot('t',toppar,32,1,80,ss=3,far=300,light=150000,lx=-25,ly=160,lz=-170).save(OUT+'toppar.webp',quality=80,method=6)
    for f in sorted(os.listdir(OUT)): print(f,os.path.getsize(OUT+f),Image.open(OUT+f).size)
