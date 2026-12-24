# 7. The pictures of ljos.c -> what the site serves: the whole block in several widths, tiles for close up, and the numbers the page places things by (src/components/sneid/sneid.json, src/lib/sneid-haed.json).
import os
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../')
import hashlib, json, math, shutil
import cv2, numpy as np
from multiprocessing import Pool
from PIL import Image, ImageFilter
import myndavel as M
from ljomi import ljomi
Image.MAX_IMAGE_PIXELS=None
OUT=R+'public/sneid/'
LIGHTS=['dagur','solsetur','nott']; UNIT=int(os.environ.get('P',16)); TILE=48
CUTS={'breid':dict(x=-7500+476+14,z=-9500+430,w=382,d=286,ex=16,plan='plan-breid.txt',widths=(1000,1200,1400,1680,2000,2400,3000),fall=1200),
      'mjo':dict(x=-7500+476+52,z=-9500+430+130,w=198,d=156,ex=26,plan='plan-mjo.txt',widths=(560,760,960,1160,1300,1440),fall=760)}
GO,Y0=M.G,M.Y0
GAEDI=lambda n,w:50 if n=='mjo' and w==1300 else 62 if w<2000 else 56   # 1300 is for the largest phones, with three pixels to a point
STYRK=(.35,.8,1.)   # how much of the light round what shines (ljomi.py) is seen by day, at sunset and at night
def glod(g,l,h,w):
    b=ljomi(g,UNIT/4,STYRK[l]); b[b<.012]=0
    # none of it may reach the picture's edge, where it would end in a line
    e=6*UNIT/4; f=lambda n:np.clip(np.minimum(np.arange(n)+.5,n-.5-np.arange(n))/e,0,1); y,x=f(b.shape[0]),f(b.shape[1]); k=(y*y*(3-2*y))[:,None]*(x*x*(3-2*x))[None]; return (b*k[...,None]).astype(np.float32)
def mynd(n,l,w,h):
    """the block in one light with its glow round it, as a picture that can be laid over any sky"""
    a=np.fromfile(f'sn/{n}-{l}.raw',np.uint8).reshape(h,w,4); g=glod(np.fromfile(f'sn/{n}-g{l}.raw',np.float32).reshape((h+3)//4,(w+3)//4,3),l,h,w); S=512; s=TILE*UNIT
    has={r*100+q for r in range(math.ceil(h/s)) for q in range(math.ceil(w/s)) if a[r*s:(r+1)*s,q*s:(q+1)*s,3].max()>23}   # the block itself, whose edge is the same in every light
    for y in range(0,h,S):
        y1=min(h,y+S); M_=np.float32([[4,0,1.5],[0,4,1.5-y]]); b=cv2.warpAffine(g,M_,(w,y1-y),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        al=a[y:y1,:,3:].astype(np.float32)/255; c=a[y:y1,:,:3].astype(np.float32)/255; m=b.max(-1,keepdims=True); A=1-(1-al)*(1-m); C=(b+(1-b)*c*al)/np.maximum(A,1e-4)
        a[y:y1,:,:3]=(np.clip(C,0,1)*255+.5).astype(np.uint8); a[y:y1,:,3:]=(A*255+.5).astype(np.uint8)
    return a,g,has
# ---- the lava's colours as the pictures have them, for the page's own (src/effects/hraun.ts): the renderer's tone ----
def tone(v):
    a=v@np.array([[.842479062,.0423282422,.0423756549],[.0784335999,.878468636,.0784336],[.0792237451,.0791661274,.879142973]]); x=(np.clip(np.log2(np.maximum(a,1e-10)),-12.47393,4.026069)+12.47393)/16.500002
    a=np.maximum(15.5*x**6-40.14*x**5+31.96*x**4-6.868*x**3+.4298*x*x+.1191*x-.00232,0)**1.34; l=a@np.array([.2126,.7152,.0722]); a=l[:,None]+1.34*(a-l[:,None])
    return np.clip(a@np.array([[1.19687900,-.0528968518,-.0529716355],[-.0980208811,1.15190313,-.0980434501],[-.0990297441,-.0989611768,1.15107367]]),0,1)
def litir(l,b):
    """from the coolest lava to the hottest in a light, with the glow that lies over it there"""
    f=np.linspace(0,1,24); rgb=np.floor(np.stack([f*100+155,f*f*255,f**4*128],-1))/255; lin=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)*.92
    c=tone(lin*(3.2,2.7,1.75)[l]*(.88,.80,1.35)[l]); return ''.join('%02x'*3%tuple(int(v*255+.5) for v in p) for p in 1-(1-c)*(1-b))
FR=.75
def hraun(n,c,h,w,glows):
    """where the lava is seen on the west face, the piece of the face it is all in, and where it runs"""
    m=np.fromfile(f'sn/{n}-h.raw',np.uint8).reshape(h,w); ys,xs=np.nonzero(m.max(1)>8)[0],np.nonzero(m.max(0)>8)[0]; q=UNIT; u0,u1,v0,v1=xs[0]//q,xs[-1]//q+1,ys[0]//q,ys[-1]//q+1
    k=5 if n=='breid' else 7; s=cv2.resize(m[v0*q:v1*q,u0*q:u1*q],((u1-u0)*k,(v1-v0)*k),interpolation=cv2.INTER_AREA); Image.merge('LA',(Image.new('L',s.shape[::-1],0),Image.fromarray(s))).convert('RGBA').save(f'{OUT}{n}-hraun.webp',quality=60,alpha_quality=70,method=6)
    foss=[]; lo,hi,a,b=1e9,-1e9,1e9,-1e9
    for l in open(os.path.join(HERE,c['plan'])):
        p=l.split()
        if p[0]=='letters': u,t,px=int(p[2]),int(p[3]),int(p[4]); a=min(a,u); hi=max(hi,t); b=max(b,c['d'])
        if p[0]=='foss': u,ww,t,s_=map(int,p[2:6]); foss.append((u-3.2,u+ww+3.2,s_,t-1))
        if p[0]=='sjor':
            lvl,s0,s1=int(p[2]),int(p[3]),int(p[4]); a=min(a,s0); o=list(map(int,p[5:]))
            for i in range(0,len(o),3): foss.append((o[i],o[i]+o[i+1],lvl-o[i+2]-6,lvl-1)); lo=min(lo,lvl-o[i+2]-6)
    lo-=2; hi+=2; a-=2; W,H=math.ceil((b-a)/FR),math.ceil((hi-lo)/FR); b,lo=a+W*FR,hi-H*FR; x=GO+c['ex']+2
    corner=[M.mynd(n,(x,y+Y0,z)) for z,y in ((a,hi),(b,hi),(b,lo),(a,lo))]; on=m[::4,::4]>250
    return dict(w=W,h=H,q=[round(float(v),3) for p in corner for v in p],m=[int(u0),int(v0),int(u1-u0),int(v1-v0)],foss=[[round((p[0]-a)/FR),round((p[1]-a)/FR),round((hi-p[3])/FR),round((hi-p[2])/FR)] for p in foss],
        litir=[litir(l,g[on].mean(0)) for l,g in enumerate(glows)])
# a picture made smaller loses its edge; this gives it back, so a block is a block on a plain screen too
def minni(m,w,h):
    s=m.resize((w,h),Image.LANCZOS); a=s.getchannel('A'); s=s.convert('RGB').filter(ImageFilter.UnsharpMask(.7,55,0)); s.putalpha(a); return s
def vista(j):
    im,f,q=j; im.save(f,quality=q,**(dict(speed=5,max_threads=1) if f.endswith('.avif') else dict(method=6,alpha_quality=80)))
def rum(n,c):
    """each room's mouth in the picture, and its door: the mouth and the board over it. Lower left, lower right, upper right, upper left"""
    P=lambda f,u,y:[round(float(v),2) for v in M.mynd(n,(GO+c['ex'],y+Y0,u) if f==0 else (GO+c['ex']+u,y+Y0,c['d']))]; out={}; bord={}
    L=[l.split() for l in open(os.path.join(HERE,c['plan']))]
    for p in L:
        if p[0]=='skilti': bord[int(p[6])]=int(p[3])
    NR=dict(taflan=4,eftirlyst=5,kvold=6,hillan=7,myndir=8,einvigi=9)
    for p in L:
        if p[0] not in NR and p[0]!='gatt': continue
        f,u,w,y,h=map(int,p[1:6]); q=lambda t:P(f,u,y)+P(f,u+w,y)+P(f,u+w,t)+P(f,u,t); out[p[0]]=q(y+h)+(q(bord[NR[p[0]]]+4) if p[0] in NR and NR[p[0]] in bord else [])
    return out
NAER={'breid':(44,28,36),'mjo':(24,46,40)}   # the picture of the portal close to (gatt.py): how many units wide and tall, and pixels to a unit
def gattin(n,c):
    """where the portal's own opening falls in the picture (herbergi.py stands it in its cave), its corners as a room's; and the piece of the picture that is drawn again for going through it"""
    for l in open(os.path.join(HERE,c['plan'])):
        p=l.split()
        if p[0]=='gatt': u,rw,ry,rh=map(int,p[2:6])
    S=3. if c['w']>300 else 2.6; w,h=rw/S,rh/S; z=4.4*.62+.38; hi=min(5,int(h-.6))-1
    q=[M.mynd(n,(GO+c['ex']+z*S,ry+Y0+y*S,u+x*S)) for x,y in ((w/2-1,1),(w/2+1,1),(w/2+1,hi),(w/2-1,hi))]; m=np.mean(q,0); W,H,_=NAER[n]
    return dict(op=[round(float(v),3) for p in q for v in p],naer=[round(float(m[0])-W/2,2),round(float(m[1])-H/2,2),W,H])
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    for f in os.listdir(OUT):
        if f.startswith(('breid','mjo')): (shutil.rmtree if os.path.isdir(OUT+f) else os.remove)(OUT+f)
    geo={}; pool=Pool(2); jobs=[]
    for n,c in CUTS.items():
        cam=M.CAM[n]; pw,ph=cam['pw'],cam['ph']; W,H=pw*UNIT,ph*UNIT; glows=[]
        for li,l in enumerate(LIGHTS):
            a,g,tiles=mynd(n,li,W,H); glows.append(cv2.resize(g,(W//4,H//4))); m=Image.fromarray(a,'RGBA')
            if n=='breid' and li==1: m.resize((1800,1440),Image.LANCZOS).save('sn/heild.png')
            for w in c['widths']:
                s=minni(m,w,round(w*ph/pw)); jobs.append(pool.apply_async(vista,((s,f'{OUT}{n}-{l}-{w}.avif',GAEDI(n,w)),)))
                if w==c['fall']: jobs.append(pool.apply_async(vista,((s,f'{OUT}{n}-{l}-{w}.webp',72),)))   # for a browser without avif
            os.makedirs(f'{OUT}{n}/{l}')
            s=TILE*UNIT
            for t in tiles: r,q=divmod(t,100); jobs.append(pool.apply_async(vista,((m.crop((q*s,r*s,(q+1)*s,(r+1)*s)),f'{OUT}{n}/{l}/{r}-{q}.avif',52),)))
        e,F,Rt,U=M.axes(n); e=e-[GO-c['x'],Y0,-c['z']]
        geo[n]={k:c[k] for k in('x','z','w','d','ex')}|dict(pw=pw,ph=ph,cam=dict(e=[round(float(v),3) for v in e],f=[round(float(v),6) for v in F],r=[round(float(v),6) for v in Rt],u=[round(float(v),6) for v in U],k=round(ph/2/math.tan(math.radians(cam['fov']/2)),3)),
            widths=list(c['widths']),fall=c['fall'],rooms=rum(n,c),gatt=gattin(n,c),tiles=sorted(tiles),hraun=hraun(n,c,H,W,glows))
    geo['tile']=TILE
    for j in jobs: j.get()
    # which drawing this is: in every address, so the browser may keep a picture for good (next.config.mjs)
    v=hashlib.sha256()
    for r,ds,fs in sorted(os.walk(OUT)):
        ds.sort()
        if 'flisar' in r: continue
        for f in sorted(fs):
            if r!=OUT or f.startswith(('breid','mjo','lad-')): v.update(open(os.path.join(r,f),'rb').read())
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
    print({x:os.path.getsize(OUT+x)//1024 for x in sorted(os.listdir(OUT)) if x.endswith(('.webp','.avif'))}); print(geo['breid']['rooms'],geo['mjo']['rooms'],geo['breid']['hraun'],geo['mjo']['hraun'])
