# 7. The pictures of sneid.c -> what the site serves: the whole block in several widths, tiles for close up,
# and the numbers the page places things by (src/components/sneid/sneid.json, src/lib/sneid-haed.json).
import os
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../')
import hashlib, json, math, os, shutil
import numpy as np
from multiprocessing import Pool
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS=None
OUT=R+'public/sneid/'
os.makedirs(OUT,exist_ok=True)
for f in os.listdir(OUT):
    if f.startswith(('breid','mjo')): (shutil.rmtree if os.path.isdir(OUT+f) else os.remove)(OUT+f)
Y=math.pi/4; T=math.radians(33)
RT=(math.cos(Y),0,math.sin(Y)); UP=(math.sin(Y)*math.sin(T),math.cos(T),-math.cos(Y)*math.sin(T))
LIGHTS=['dagur','solsetur','nott']; UNIT=16; TILE=48
CUTS={'breid':dict(x=-7500+476+14,z=-9500+430,w=382,d=286,ex=16,oy=47,pw=480,ph=384,plan='plan-breid.txt',widths=(1000,1200,1400,1680,2000,2400,3000),fall=1200),
      'mjo':dict(x=-7500+476+52,z=-9500+430+130,w=198,d=156,ex=26,oy=50.5,pw=240,ph=240,plan='plan-mjo.txt',widths=(560,760,960,1160,1440),fall=760)}
# a picture made smaller loses its edge; this gives it back, so a block is a block on a plain screen too
def minni(m,w,h):
    s=m.resize((w,h),Image.LANCZOS); a=s.getchannel('A'); s=s.convert('RGB').filter(ImageFilter.UnsharpMask(.7,55,0)); s.putalpha(a); return s
def vista(j):
    im,f,q=j; im.save(f,quality=q,**(dict(speed=5,max_threads=1) if f.endswith('.avif') else dict(method=6,alpha_quality=80)))
geo={}; pool=Pool(2); jobs=[]
for n,c in CUTS.items():
    def P(x,y,z,c=c):
        p=(x-(c['w']+c['ex'])/2,y-126,z-c['d']/2)
        return (round(c['pw']/2+sum(a*b for a,b in zip(RT,p)),2),round(c['ph']/2-(sum(a*b for a,b in zip(UP,p))+c['oy']),2))
    rooms={}
    for l in open(os.path.join(HERE,c['plan'])):
        k,f,u,w,y,h,_=l.split(); f,u,w,y,h=map(int,(f,u,w,y,h))
        if k in('letters','ord'): continue
        y+=64
        if f==1: a=P(u+c['ex'],y,c['d']); b=P(u+w+c['ex'],y,c['d'])
        else: a=P(c['ex'],y,u); b=P(c['ex'],y,u+w)
        # the lower left corner, how far it runs across, how tall it stands
        rooms[k]=[a[0],a[1],round(b[0]-a[0],2),round(h*math.cos(T),2),1 if f else 0]
    tiles=set()
    for li,l in enumerate(LIGHTS):
        a=np.fromfile(f'sn/{n}-{li}.raw',np.uint8).reshape(c['ph']*UNIT,c['pw']*UNIT,4); m=Image.fromarray(a,'RGBA'); a=a[...,3]
        if n=='breid' and li==0: m.resize((1800,1440),Image.LANCZOS).save('sn/heild.png')
        for w in c['widths']:
            s=minni(m,w,round(w*c['ph']/c['pw'])); jobs.append(pool.apply_async(vista,((s,f'{OUT}{n}-{l}-{w}.avif',62 if w<2000 else 56),)))
            if w==c['fall']: jobs.append(pool.apply_async(vista,((s,f'{OUT}{n}-{l}-{w}.webp',72),)))   # for a browser without avif
        os.makedirs(f'{OUT}{n}/{l}')
        s=TILE*UNIT
        for r in range(math.ceil(c['ph']/TILE)):
            for q in range(math.ceil(c['pw']/TILE)):
                if a[r*s:(r+1)*s,q*s:(q+1)*s].max()<8: continue
                tiles.add(r*100+q)
                jobs.append(pool.apply_async(vista,((m.crop((q*s,r*s,(q+1)*s,(r+1)*s)),f'{OUT}{n}/{l}/{r}-{q}.avif',52),)))
    geo[n]={k:c[k] for k in('x','z','w','d','ex','oy','pw','ph')}; geo[n]['widths']=list(c['widths']); geo[n]['fall']=c['fall']; geo[n]['rooms']=rooms; geo[n]['tiles']=sorted(tiles)
geo['tile']=TILE
for j in jobs: j.get()
# which drawing this is: in every address, so the browser may keep a picture for good (next.config.mjs)
v=hashlib.sha256()
for r,ds,fs in sorted(os.walk(OUT)):
    ds.sort()
    if 'flisar' in r: continue
    for f in sorted(fs):
        if r!=OUT or f.startswith(('breid','mjo')): v.update(open(os.path.join(r,f),'rb').read())
geo['v']=v.hexdigest()[:10]
os.makedirs(R+'src/components/sneid',exist_ok=True)
json.dump(geo,open(R+'src/components/sneid/sneid.json','w'),separators=(',',':'))
# how high the town stands, a square of eight blocks at a time, so a place's name can stand over its roof
W,D=396,286
f=open('town.bin','rb'); np.fromfile(f,np.int32,2); H,G,B=[np.fromfile(f,np.int32,W*D).reshape(D,W) for _ in range(3)]; K=np.fromfile(f,np.uint8,W*D).reshape(D,W)
H=np.where((K==4)|(K==5),62,H); g=[]
for z in range(0,D,8):
    g.append([int(H[z:z+8,x:x+8].max()) for x in range(0,W,8)])
json.dump({'x':-7500+476,'z':-9500+430,'step':8,'rows':g},open(R+'src/lib/sneid-haed.json','w'),separators=(',',':'))
for r,_,fs in os.walk(OUT):
    if fs: print(r[len(OUT):] or '.',len(fs),sum(os.path.getsize(r+'/'+x) for x in fs)//1024,'KB')
print({x:os.path.getsize(OUT+x)//1024 for x in sorted(os.listdir(OUT)) if x.endswith(('.webp','.avif'))}); print(geo['breid']['rooms'],geo['mjo']['rooms'])
