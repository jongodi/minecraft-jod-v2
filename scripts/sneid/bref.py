# 12. What the site's letters are made of (src/lib/email-design.ts): the pictures their scenes are drawn over, in
# public/sneid/bref, and the few plain ones a mail app fetches itself, in public/email. A mail app knows no AVIF
# and some no WebP, so those are JPEG and PNG, at the size they are shown.
import os
import numpy as np
from PIL import Image
from munir import skot, GR
HERE=os.path.dirname(os.path.abspath(__file__)); P=HERE+'/../../public/'; S=P+'sneid/'; B=S+'bref/'; E=P+'email/'
def brun(b,n=18):
    """the edge of the ground the crew stand on before the town: turf over soil, and what grows on it"""
    r=np.random.default_rng(23)
    for i in range(n):
        b.box((i,0,0),(i+1,1,1),{'f':'dirt','u':'grass_block_top'},'fu'); b.box((i,0,-.004),(i+1,1,0),'grass_block_side_overlay','f',col=GR)
        v=r.random(); t='short_grass' if v<.42 else 'fern' if v<.50 else r.choice(['poppy','dandelion','oxeye_daisy','azure_bluet','cornflower']) if v<.60 else None
        if t: b.box((i,1,.3),(i+1,2,.301),t,'f',col=GR if t in('short_grass','fern') else (255,255,255))
def hlutur(n,k=4):
    h=Image.open(S+'hlutir.png').convert('RGBA'); return h.crop((n*16,0,n*16+16,16)).resize((16*k,16*k),Image.NEAREST)
if __name__=='__main__':
    for d in (B,E): os.makedirs(d,exist_ok=True)
    Image.open('opin/slokkt-breitt.png').convert('RGB').resize((1760,704),Image.LANCZOS).save(B+'slokkt.avif',quality=60,speed=4)
    skot('g',brun,18,2,80,ss=4,far=300,light=150000,lx=-25,ly=160,lz=-170).save(B+'brun.webp',quality=86,method=6)
    # the rock the words are pinned to, 680 across as a letter is, and as dark as it is a screen down on the site
    j=Image.open('opin/jord.png').convert('RGB'); q=j.width//32; r=j.crop((q*7,8*q,q*24,32*q)).resize((680,960),Image.LANCZOS); a=np.asarray(r).astype(np.float32); Image.fromarray((a*.60).clip(0,255).astype(np.uint8)).save(E+'berg.jpg',quality=58,optimize=True,progressive=True)
    Image.open(S+'rum/bladid.webp').convert('RGB').resize((512,512),Image.BICUBIC).save(E+'bladid.jpg',quality=70,optimize=True)
    for n in ('oak','spruce'): Image.open(S+f'efni/fjol-{n}.webp').convert('RGB').resize((1024,768),Image.BICUBIC).save(E+f'fjol-{n}.jpg',quality=62,optimize=True)
    # the pin the paper hangs on
    p=np.zeros((12,12,4),np.uint8); p[1:9,2:10]=(184,48,28,255); p[1:3,2:10]=p[1:9,2:4]=(239,122,90,255); p[7:9,2:10]=p[1:9,8:10]=(122,26,14,255); p[9:11,4:12]=(60,40,16,90); Image.fromarray(p).resize((24,24),Image.NEAREST).save(E+'naglinn.png')
    for n,k in dict(taflan=5,eftirlyst=51,kvold=31,veggur=24,heimur=22).items(): hlutur(k).save(E+n+'.png',optimize=True)
    for d in (B,E):
        for f in sorted(os.listdir(d)): print(os.path.basename(d[:-1]),f,os.path.getsize(d+f),Image.open(d+f).size)
