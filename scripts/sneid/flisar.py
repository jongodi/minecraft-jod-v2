# The rooms' blocks, sixteen pixels to a block, drawn here from noise and a few rules. None of them is the game's own file.
import numpy as np
import os
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../')
from PIL import Image
OUT=R+'public/sneid/flisar/'; os.makedirs(OUT,exist_ok=True)
rng=np.random.default_rng(26)
hexc=lambda s:np.array([int(s[i:i+2],16) for i in (0,2,4)],float)
def save(n,a,alpha=None):
    a=np.clip(a,0,255).astype(np.uint8)
    im=Image.fromarray(np.dstack([a,alpha]) if alpha is not None else a,'RGBA' if alpha is not None else 'RGB')
    im.save(OUT+n+'.webp',lossless=True,method=6,exact=False)
def blobs(h,w,n,smin,smax):   # soft patches that wrap round
    m=np.zeros((h,w))
    for _ in range(n):
        y,x=rng.integers(h),rng.integers(w); a,b=rng.integers(smin,smax+1),rng.integers(1,max(2,smax//3)+1)
        for j in range(b):
            for i in range(a): m[(y+j)%h,(x+i+ (j%2))%w]+=1
    return m
def grain(h,w,pal,weights=None):
    k=rng.choice(len(pal),size=(h,w),p=weights); return np.array([hexc(p) for p in pal])[k]
def stone(h,w,pal):
    a=np.tile(hexc(pal[1]),(h,w,1)); n=h*w//40
    for c,k in ((pal[0],n),(pal[2],n),(pal[3],n//2)):
        m=blobs(h,w,k,2,5)>0; a[m]=hexc(c)
    return a
def ore(a,bx,by,cols):
    pts=[(4,3),(5,3),(5,4),(10,2),(11,3),(10,3),(2,8),(3,8),(3,9),(8,7),(9,7),(9,8),(8,8),(13,9),(13,10),(12,10),(5,12),(6,12),(6,13),(11,13),(12,13)]
    for i,(x,y) in enumerate(pts):
        x+=rng.integers(-1,2); y+=rng.integers(-1,2)
        a[(by*16+y)%a.shape[0],(bx*16+x)%a.shape[1]]=hexc(cols[i%len(cols)])
        a[(by*16+y+1)%a.shape[0],(bx*16+x)%a.shape[1]]*=.72
GULL=['fff3a0','f5c93f','fff3a0','e0a52a']; KOL=['26262a','3a3a40','1c1c20']; JARN=['e0b79a','c99676','f0d2bc']; KOPAR=['d97b52','6fb59a','b85f3c']; DEM=['a8f5ee','54dcd2','d9fffb','2fb8b0']; RAUD=['ff3b2b','c8170c','ff8272']
g=grain(16,64,['7b5a3c','8a6545','6a4c32','96714e'],[.4,.3,.2,.1]); gr=grain(16,64,['5d9c3c','6fb04a','4f8a32','7fbf58'],[.4,.3,.2,.1])
for x in range(64):
    d=3+rng.integers(0,3); g[:d,x]=gr[:d,x]
save('gras',g)
def planks(pal,h=32,w=32):
    a=np.zeros((h,w,3))
    for r in range(0,h,4):
        base=hexc(pal[rng.integers(0,2)])
        for y in range(4):
            row=np.tile(base,(w,1))*(1+.05*rng.standard_normal((w,1)))
            a[r+y]=row
        for _ in range(w//5):
            x=rng.integers(w); L=rng.integers(3,8); a[r+rng.integers(0,3),[(x+i)%w for i in range(L)]]=hexc(pal[2])
        a[r+3]=hexc(pal[3]); j=(r//4*13+5)%w; a[r:r+4,j]=hexc(pal[3])
    return a
save('eik',planks(['b8925a','ad8650','c9a46c','7d5d34'])); save('greni',planks(['74512f','6a4929','825d38','452e18'])); save('dokk',planks(['4a3018','42290f','573a20','2a1a0b']))
def bricks(h,w,bh,bw,pal,mortar,shift):
    a=np.tile(hexc(mortar),(h,w,1))
    for r in range(0,h,bh):
        o=shift if (r//bh)%2 else 0
        for c0 in range(0,w,bw):
            base=hexc(pal[rng.integers(len(pal))])
            for y in range(bh-1):
                for x in range(bw-1):
                    v=base*(1+.04*rng.standard_normal()); 
                    if y==0 or x==0: v=v*1.12
                    if y==bh-2 or x==bw-2: v=v*.86
                    a[(r+y)%h,(c0+o+x)%w]=v
    return a
save('steinn',bricks(32,32,8,16,['7c7c7e','747477','838386'],'4b4b4e',8)); save('mur',bricks(32,32,4,8,['96503c','8a4634','a35b45'],'6d5a50',4)); save('kalk',bricks(32,32,16,16,['d9d5cc','d2cec4','dfdbd3'],'b3aea3',0))
save('sandur',grain(16,64,['dccb98','e5d6a6','d0bd87'],[.5,.3,.2]))
lo=np.zeros((16,16,3))
for x in range(16): lo[:,x]=hexc(['3b2714','46301a','523a21','2f1e0e'][[1,2,0,1,3,1,2,2,0,1,3,1,2,0,1,3][x]])*(1+.05*rng.standard_normal((16,1)))
save('bjalki',lo)
cave=stone(160,160,['4d4d50','545457','5d5d61','434346']); save('hellir',cave)
# the portal, eight frames of a slow swirl
fr=[]
yy,xx=np.mgrid[0:32,0:32]
for t in range(8):
    p=t/8*2*np.pi; v=np.sin(xx/32*4*np.pi+2*np.sin(yy/32*2*np.pi+p))+np.sin((xx+yy)/32*2*np.pi-p)+.6*np.sin(yy/32*6*np.pi+p); v=(v+2.6)/5.2; q=np.floor(v*6)/5
    fr.append(np.stack([70+120*q,16+80*q**2,150+90*q],-1))
save('gatt',np.concatenate(fr,1))
# sprites, by letters
def sprite(n,rows,pal,w=16):
    a=np.zeros((len(rows),len(rows[0]),3)); al=np.zeros(a.shape[:2],np.uint8)
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch!='.': a[y,x]=hexc(pal[ch]); al[y,x]=255
    return a,al
F=[["................","................",".......r........","......rr........","......ror.......",".....rooro......",".....royoor.....","....rooyyor.....","....royyyyor....","....royWWyor....","....rooWWoor....","..bbbrooorrbbb..",".bddbbeeeebbddb.",".bbbbbbbbbbbbbb.","..bddb....bddb..","................"],
   ["................","........r.......","........rr......","........or......",".....r.ror......",".....rroor......","....rooyor......","....royyoor.....","....royyyyor....","....royWWyor....","....rooWWoor....","..bbbroooorbbb..",".bddbbeeeebbddb.",".bbbbbbbbbbbbbb.","..bddb....bddb..","................"],
   ["................","......r.........","................","......rr........",".....ror........",".....roor.r.....",".....royorr.....","....royyyor.....","....royyyyor....","....royWWyor....","....rooWWoor....","..bbbrooorrbbb..",".bddbbeeeebbddb.",".bbbbbbbbbbbbbb.","..bddb....bddb..","................"]]
pal=dict(r='d8401c',o='f28a24',y='ffc93c',W='fff6c0',b='5a3b20',d='8a6236',e='ff7a1c')
parts=[sprite('b',f,pal) for f in F]; save('bal',np.concatenate([p[0] for p in parts],1),np.concatenate([p[1] for p in parts],1))
yy,xx=np.mgrid[0:16,0:16]; r=np.hypot(xx-7.5,yy-7.5); m=np.maximum(abs(xx-7.5),abs(yy-7.5)); t=np.tile(hexc('efe6d8'),(16,16,1)); red=hexc('c23a28')
t[(m<6.6)&(r>=5.4)|(r<3.6)]=red; t[r<1.6]=hexc('f5c93f'); t*=1+.035*rng.standard_normal((16,16,1)); save('skotmark',t)
# an arrow that has struck, seen from behind: its feathers and its nock, and the hole it made
O=['..hfh..','.hhfhh.','hhdfdhh','fffnfff','hhdfdhh','.hhfhh.','..hfh..']
a,al=sprite('o',[r.replace('h','.') if y in(0,6) else r for y,r in enumerate(O)],dict(f='f2efe6',n='5a3b20',d='1a0f0a',h='1a0f0a')); al[a.sum(-1)==sum(hexc('1a0f0a'))]=150; save('or',a,al)
D=["................","dddddddddddddddd","hhhhhhhhhhhhhhhh"]
w=np.tile(hexc('5a3e22'),(16,48,1))
for y in range(16): w[y]*=.82+.3*np.sin((y+1)/17*np.pi)
w*=1+.06*rng.standard_normal((16,48,1)); 
for x in (0,1,46,47): w[:,x]=hexc('b08a55')
al=np.full((16,48),255,np.uint8); al[0,:1]=0; al[0,-1:]=0; al[-1,:1]=0; al[-1,-1:]=0; al[:5]=0; save('drumbur',w,al)
# the fire's light on the cave wall, a pixel to a block: one level less for every block away, as the game counts it
yy,xx=np.mgrid[0:16,0:31]; lv=np.clip(15-(abs(xx-15)+(15-yy)),0,15); save('birta',np.tile(hexc('ff9038'),(16,31,1)),(108*(lv/15)**1.7).astype(np.uint8))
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
