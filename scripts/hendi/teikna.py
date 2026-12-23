"""The hand, both hands and everything held, for the front page (src/components/hendi).

Draws each with the game's own first person transforms and its 70 degree
view, from texture sized voxels, so an arm is exactly as thick beside the map
it holds as it is in the game. Writes public/hendi/*.webp and prints where
each lies in the view, in parts of its height: those numbers are GEOM, KORT
and OPID in src/components/hendi/hlutir.ts.

  gcc -O3 -march=native -ffast-math -fopenmp scripts/hendi/geisli.c -o /tmp/geisli -lm
  gcc -DAMB=.80f -O3 -march=native -ffast-math -fopenmp scripts/hendi/geisli.c -o /tmp/geisli-ljos -lm
  python3 scripts/hendi/teikna.py        (needs numpy and pillow)

The arm is ours, not one of the game's: a knitted sleeve on a bare hand."""
import json, math, os, struct, subprocess
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '../../public/hendi/')
IC = np.array(Image.open(OUT + 'hlutir.png').convert('RGBA'))
def T(x,y,z): m=np.eye(4); m[:3,3]=(x,y,z); return m
def S(k): m=np.eye(4); m[0,0]=m[1,1]=m[2,2]=k; return m
def R(ax,deg):
    t=math.radians(deg); c,s=math.cos(t),math.sin(t); m=np.eye(4)
    if ax=='x': m[1:3,1:3]=[[c,-s],[s,c]]
    if ax=='y': m[0,0],m[0,2],m[2,0],m[2,2]=c,s,-s,c
    if ax=='z': m[:2,:2]=[[c,-s],[s,c]]
    return m
def obj(M,vox):   # vox[z,y,x,4], M takes voxel units to view space
    inv=np.linalg.inv(M); nz,ny,nx=vox.shape[:3]
    return struct.pack('3i',nx,ny,nz)+inv[:3].astype('f4').tobytes()+np.linalg.inv(inv[:3,:3]).astype('f4').tobytes()+vox.astype(np.uint8).tobytes()
def render(objs,w,h,foc,cx,cy,ss=3,ray='/tmp/geisli'):
    open('/tmp/s.bin','wb').write(struct.pack('i',len(objs))+b''.join(objs)); subprocess.run([ray,'/tmp/s.bin','/tmp/s.raw',*map(str,(w,h,foc,cx,cy,ss))],check=True)
    return Image.fromarray(np.fromfile('/tmp/s.raw',np.uint8).reshape(h,w,4),'RGBA')
# ---- the arm: 4 x 12 x 4 of the game's pixels, hand first; a lopapeysa sleeve
SKIN=[(222,170,130),(214,160,120),(203,149,111),(228,178,138)]
W=(232,226,214); G=(96,104,112); D=(52,58,66); B=(120,154,176)
rows=['D','D','D','D','D','d','B','x','b','W','s','s','s']   # from the shoulder down
def arm(seed=1):
    r=np.random.RandomState(seed); v=np.zeros((4,12,4,4)); v[...,3]=255
    wool=(86,106,134); W=(240,234,220); D=(40,48,66); B=(152,186,208)
    for y in range(12):
        for z in range(4):
            for x in range(4):
                ring=(x if z in(0,3) else z+1)
                if y>=7: c=SKIN[r.randint(4)] if y<11 else SKIN[1+r.randint(2)]
                elif y==6: c=W
                elif y==5: c=D if ring%2 else W
                elif y==4: c=B if ring%2 else D
                elif y==3: c=W
                elif y==2: c=D if ring%2 else wool
                else: c=wool
                k=.965+.07*r.rand(); v[z,y,x,:3]=np.clip(np.array(c)*k,0,255)
    for x in range(4):
        if x%2: v[:,11,x,:3]*=.92
    return v
def armM(side): # the player model's arm, pivot and rest pose
    sg=1 if side=='r' else -1
    px=(-5,2,0) if side=='r' else (5,2,0); box=(-3,-2,-2) if side=='r' else (-1,-2,-2)
    return S(1/16)@T(*px)@R('z',math.degrees(.1)*(1 if side=='r' else -1))@T(*box)
def one_arm(): return T(.64,-.6,-.72)@R('y',45)@T(-1,3.6,3.5)@R('z',120)@R('x',200)@R('y',-135)@T(5.6,0,0)
def one_handed():
    base=T(.125,-.125,0)
    return base@R('z',10)@one_arm()@armM('r'), base@T(.51,-.08,-.75)
def two_handed(tilt=0):
    base=T(0,.04+tilt*-.5,-.72)@R('x',tilt*-85)
    hs=[]
    for side,f in (('r',1),('l',-1)): hs.append(base@R('y',90)@R('y',92)@R('x',45)@R('z',f*-41)@T(f*.3,-1.1,.45)@armM(side))
    return hs,base@S(2)
MAP=0.38*142/128   # the parchment's side in blocks
def mapgrid(M,img=None,n=71):
    # a sheet n x n x 1, y up
    v=np.zeros((1,n,n,4)); v[...,:3]=(214,190,150); v[...,3]=255
    if img is not None:
        a=np.array(img.convert('RGB').resize((n-7,n-7),0)); v[0,3:n-4,3:n-4,:3]=a[::-1]
    return M@T(-MAP/2,-MAP/2,-.002)@np.diag([MAP/n,MAP/n,.004,1]),v

# ---- what is not a map floats in the hand, as the game leaves the arm out
def sprite(i):   # 16x16x1 sprite standing in a 16 cube, y up
    a=IC[:,i*16:i*16+16]; v=np.zeros((1,16,16,4)); v[0]=a[::-1]; return v
def held(rot,tr,sc): return T(.56,-.52,-.72)@T(*[q/16 for q in tr])@R('x',rot[0])@R('y',rot[1])@R('z',rot[2])@S(sc)@T(-.5,-.5,-.5)
def flat(i): return obj(held((0,-90,25),(1.13,3.2,1.13),.68)@T(0,0,7.5/16)@S(1/16),sprite(i))

info={}
def save(name,objs,H=1000,pad=1.7,q=86,front=None):
    foc=H/2/math.tan(math.radians(35)); w=int(H*2.6); h=int(H*pad*1.3)
    im=render(objs,w,h,foc,w/2,H/2,4,'/tmp/geisli' if name in ('hond', 'hendur') else '/tmp/geisli-ljos'); bb=im.getbbox(); im=im.crop(bb)
    im.save(OUT+name+'.webp',quality=q,method=6,alpha_quality=95)
    info[name]=dict(x=round((bb[0]-w/2)/H,4),y=round((bb[1]-H/2)/H,4),w=round((bb[2]-bb[0])/H,4),h=round((bb[3]-bb[1])/H,4))
    print(name,im.size,os.path.getsize(OUT+name+'.webp'),info[name]); return im
A,M=one_handed(); hand=save('hond',[obj(A,arm())],1300)
hs,M2=two_handed(0); two=save('hendur',[obj(hs[0],arm()),obj(hs[1],arm(2))],1100)
# the map's own square, in the same frame
f=.5/math.tan(math.radians(35))
info['kort']=dict(x=round((.635-MAP/2)/.75*f,4),y=round((.205-MAP/2)/.75*f,4),w=round(MAP/.75*f,4))
info['opid']=dict(x=round(-MAP/.72*f,4),y=round((-.04-MAP)/.72*f,4),w=round(2*MAP/.72*f,4))
# a bow, drawn here
BOW='''
...........ww...
.........wwbbs..
.......wwbbb..s.
......wbbb...s..
.....wbb....s...
....wbb....s....
...wbb....s.....
...wb....s......
..wbb...s.......
..wb...s........
.wbb..s.........
.wb..s..........
.bb.s...........
.b.s............
.ss.............
................'''.strip('\n').split('\n')
C=dict(w=(168,120,62),b=(112,74,36),s=(226,222,210))
bow=np.zeros((1,16,16,4)); ic=np.zeros((16,16,4),np.uint8)
for y,r in enumerate(BOW):
    for x,c in enumerate(r):
        if c!='.': bow[0,15-y,x,:3]=C[c]; bow[0,15-y,x,3]=255; ic[y,x,:3]=C[c]; ic[y,x,3]=255
def flatv(v): return obj(held((0,-90,25),(1.13,3.2,1.13),.68)@T(0,0,7.5/16)@S(1/16),v)
save('bogi',[flatv(bow)])
for n,i in (('bok',5),('flug',32),('myndavel',7),('bal',31),('nafn',33)): save(n,[flat(i)])
# the chest: a 14 block box with a lid line and a latch
n=16; v=np.zeros((n,n,n,4)); r=np.random.RandomState(4)
P=[(160,104,48),(150,96,42),(170,112,54),(142,90,38)]; E=(74,44,20); K=(48,30,16)
for z in range(1,15):
    for y in range(0,14):
        for x in range(1,15):
            edge=sum((x in(1,14),y in(0,13),z in(1,14)))
            c=P[(y//3+ (x+z)//7)%4]
            if edge>=2 or y in(8,): c=E
            if y==9: c=K if edge>=1 else c
            v[z,y,x,:3]=np.array(c)*(.95+.09*r.rand()); v[z,y,x,3]=255
for y in range(6,11):
    for x in (7,8): v[15,y,x]=(*( (214,214,206) if y>7 else (160,160,154)),255); 
block=T(.56,-.52,-.72)@R('y',45)@S(.40)@T(-.5,-.5,-.5)@S(1/16)
save('kista',[obj(block,v)])
print(json.dumps(info, indent=1))
small = Image.open(OUT + 'hond.webp'); small.resize((480, round(small.height * 480 / small.width)), 1).save(OUT + 'hond-480.webp', quality=80, method=6, alpha_quality=90)
