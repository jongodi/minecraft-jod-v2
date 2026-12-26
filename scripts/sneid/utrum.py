# 6. The rooms' pictures -> what the site serves (public/sneid/rum)
import os, shutil
import numpy as np, cv2
from PIL import Image, ImageFilter
OUT=os.path.dirname(os.path.abspath(__file__))+'/../../public/sneid/rum/'; shutil.rmtree(OUT,ignore_errors=True); os.makedirs(OUT)
S={'breitt':('b',(840,1280)),'hatt':('h',(1280,1800))}
def small(m,h):
    w=round(m.width*h/m.height); return m if h==m.height else m.resize((w,h),Image.LANCZOS).filter(ImageFilter.UnsharpMask(.7,50,0))
def logar(im):
    """the four looks at the fire without the wall behind it: clear wherever none of them has a flame, so that what hangs behind the fire is seen"""
    a=np.asarray(im.convert('RGB')); w=a.shape[1]//4; F=np.stack([a[:,i*w:(i+1)*w] for i in range(4)]).astype(int); near=np.ones((9,9)); moved=((F.max(0)-F.min(0)).max(-1)>26).astype(np.uint8)
    hot=((F[...,0]-F[...,2]>120)&(F[...,0]>200)).any(0).astype(np.uint8)&cv2.dilate(moved,near); u=cv2.morphologyEx(cv2.morphologyEx(hot|moved,cv2.MORPH_OPEN,np.ones((3,3))),cv2.MORPH_CLOSE,np.ones((5,5)))
    _,l,s,_=cv2.connectedComponentsWithStats(u); u=(l==1+np.argmax(s[1:,4])).astype(np.uint8)*255; return Image.fromarray(np.dstack([a,np.tile(cv2.GaussianBlur(cv2.dilate(u,np.ones((3,3))),(3,3),0),(1,4))]),'RGBA')
def heil(m):
    """a mask without the small holes in it: what is seen through a lantern's glass is the room behind it, and never what hangs there"""
    a=np.asarray(m).copy(); n,l,s,_=cv2.connectedComponentsWithStats((a<=100).astype(np.uint8)); g=np.isin(l,[i for i in range(1,n) if s[i,4]<a.size*.004]); a[cv2.dilate(g.astype(np.uint8),np.ones((3,3)))>0]=255; return Image.fromarray(a)
# the board is a page of its own, and its room is only behind the words on a link's card and in a letter
small(Image.open('opin/taflan-breitt.png').convert('RGB'),S['breitt'][1][1]).save(OUT+'taflan-b2.avif',quality=50,speed=4)
for k in ('eftirlyst','hillan','myndir','einvigi','kvold'):
    for s,(n,H) in S.items():
        a=Image.open(f'opin/{k}-{s}.png').convert('RGB'); m=Image.open(f'opin/{k}-{s}-m.png').convert('L')
        for i,h in enumerate(H): small(a,h).save(f'{OUT}{k}-{n}{i+1}.avif',quality=[58,50][i],speed=4)
        h=900; w=round(m.width*h/m.height); m=heil(m.resize((w,h),Image.LANCZOS)); z=Image.new('L',m.size,0); Image.merge('RGBA',(z,z,z,m)).save(f'{OUT}{k}-{n}m.webp',quality=1,alpha_quality=100,method=6)
# the cave with its fire out: the room as it is with no play night ahead. What stands before its wall is the same, so it has no mask of its own
for s,(n,H) in S.items():
    for i,h in enumerate(H): small(Image.open(f'opin/slokkt-{s}.png').convert('RGB'),h).save(f'{OUT}slokkt-{n}{i+1}.avif',quality=[58,50][i],speed=4)
# the panel's rooms (src/components/admin/Klefi.tsx): two of its own, and the board's, whose writing desk it uses. What is worked on lies over them, so they have no masks
for k in ('velar','kort','taflan'):
    for s,(n,H) in S.items():
        for i,h in enumerate(H):
            if (k,n,i)!=('taflan','b',1): small(Image.open(f'opin/{k}-{s}.png').convert('RGB'),h).save(f'{OUT}{k}-{n}{i+1}.avif',quality=[56,48][i],speed=4)
for s,(n,H) in S.items():
    if os.path.exists(f'opin/bal-{s}.png'): logar(Image.open(f'opin/bal-{s}.png')).save(f'{OUT}bal-{n}.avif',quality=60,speed=4)
Image.open('opin/skotmark.png').save(OUT+'skotmark.webp',quality=88,method=6)
r=Image.open('opin/rammi.png'); r.save(OUT+'rammi.webp',quality=86,method=6)
Image.open('opin/platti.png').save(OUT+'platti.webp',quality=90,method=6)
for n in ('bladid','skinn'): Image.open(f'opin/{n}.png').save(OUT+n+'.webp',quality=96,method=6)
# the ground under the board and the walls, 1280 of the page across, and the 440 in the middle of it for a phone, which sees no more
j=Image.open('opin/jord.png').convert('RGB'); q=j.width//32
for f,y0,y1 in (('gras',0,8),('berg',8,32)):
    i=j.crop((0,y0*q,j.width,y1*q)); m=round(j.width*440/1280/2); i.save(OUT+f+'.avif',quality=46,speed=4); i.crop((j.width//2-m,0,j.width//2+m,i.height)).save(OUT+f+'-h.avif',quality=46,speed=4)
for f in sorted(os.listdir(OUT)): print(f,os.path.getsize(OUT+f)//1024,end='  ')
