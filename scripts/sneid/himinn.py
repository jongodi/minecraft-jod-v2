# The sky the block hangs in, drawn by himinn.c with the block's own camera (myndavel.py) and in its three lights: the
# game's clouds, squares of twelve blocks, heaped six blocks at a time, in one layer near under the block and others far below it.
import math, os, struct, subprocess
import numpy as np, cv2
from myndavel import CAM, axes
C=12.; HEAP=6.; FRAE=dict(breid=75,mjo=73)
def vn(x,z,seed):
    """smooth chance, from 0 to 1: at every whole number the mean of two dice, so what is far out is rare"""
    a,c=np.floor(x).astype(np.int64),np.floor(z).astype(np.int64); u,w=x-a,z-c; u,w=u*u*(3-2*u),w*w*(3-2*w); r=0
    for i in range(8):
        h=((a+(i&1))*374761393+(i>>2)*668265263+(c+(i>>1&1))*2147483647+seed*1013904223).astype(np.uint32); h=(h^(h>>13))*np.uint32(1274126177); r=r+((h^(h>>16))&0xffff)/131070.*(u if i&1 else 1-u)*(w if i>>1&1 else 1-w)
    return r
def lag(e,F,at,cell,n,base,seed,cover,big,tall,sig,scale=1.,autt=0.,mid=(0,0)):
    """one layer: which squares have cloud, from where to where. `at` says where in the field the eye is. A cloud is many
    heaps, each a dome of its own size on the same flat foot, the biggest where the field is thickest"""
    x0,z0=np.floor(e[0]/cell-n*at[0]),np.floor(e[2]/cell-n*at[1]); Z,X=np.meshgrid(np.arange(n)+z0,np.arange(n)+x0,indexing='ij')
    f=lambda k,q,s:vn(X/(k*scale),Z/(k*q*scale),seed+s)
    m=.60*f(15,.8,1)+.26*f(6,.85,2)+.14*f(2.7,1,3)+.40*(f(46,.9,5)-.5); u,v=(X*cell-mid[0])/520,(Z*cell-mid[1])/520; w=((m-cover-autt*np.exp(-(u*u+v*v)))/(1-cover)).clip(0); g=np.random.default_rng(seed)
    H=np.zeros((n,n),np.float32); pts=np.argwhere(g.random((n,n))<np.where(w>0,.03+.10*w,0))
    for z,x in pts:
        r=(1.1+g.random()**1.6*(1.2+big*min(1,w[z,x]*2.6)**.8)); q=int(r)+1; a,b,c,d=max(0,z-q),min(n,z+q+1),max(0,x-q),min(n,x+q+1)
        yy,xx=np.ogrid[a-z:b-z,c-x:d-x]; k=(1-(yy*yy+xx*xx)/(r*r)).clip(0)**.62*r*tall*(.75+.5*g.random()); np.maximum(H[a:b,c:d],k,out=H[a:b,c:d])
    # smaller heaps stand on the big ones, so none is a ball
    P=H.copy(); pts=np.argwhere((P>.8)&(g.random((n,n))<.085))
    for z,x in pts:
        r=1.3+2.3*g.random()**1.5; q=int(r)+1; a,b,c,d=max(0,z-q),min(n,z+q+1),max(0,x-q),min(n,x+q+1)
        yy,xx=np.ogrid[a-z:b-z,c-x:d-x]; k=(1-(yy*yy+xx*xx)/(r*r)).clip(0)**.5; np.maximum(H[a:b,c:d],np.where(k>0,P[z,x]*.86+k*r*tall*1.15,0),out=H[a:b,c:d])
    H*=.84+.32*f(1.5,1,8); on=H>.35; h=np.where(on,1+np.floor(H),0); d=np.where(on,np.floor((h/6).clip(0,1.6)*f(3,1,7)*1.5),0)
    B=np.where(on,base-d*HEAP,0); T=np.where(on,base+h*HEAP,0); full=np.where(on,T,base-HEAP).astype(np.float32)
    h1=cv2.GaussianBlur(full,(0,0),1.6*12/cell); h2=cv2.GaussianBlur(full,(0,0),5.*12/cell)
    lo,hi=float(B[on].min()),float(T[on].max())
    return struct.pack('<i6f',n,cell,x0*cell,z0*cell,lo-.01,hi+.01,sig)+b''.join(v.astype('<f4').tobytes() for v in (B,T,h1,h2))
# by day, at sunset, at night: where the sun is and how strong, as ljos.c has it; the sky over head and round about,
# the sea far below and the light it throws up, the air between and the sky over it, how much light the picture is taken at, and the lava
LJOS=dict(
    SD=[(-.84,.46,-.06),(-.95,.23,-.18),(-.62,.60,-.50)], SR=[.010,.016,.02],
    SC=[(6.2,5.1,3.75),(7.4,2.65,.66),(.17,.25,.46)],
    ZE=[(.13,.34,.92),(.17,.17,.66),(.014,.030,.105)],
    HZ=[(.26,.45,.86),(.46,.24,.50),(.016,.030,.095)],
    SJ=[(.030,.115,.31),(.055,.060,.25),(.0030,.0085,.038)],
    HAZ=[(.68,1.10,1.62),(1.10,.50,.56),(.020,.042,.125)],
    HV=[(.13,.33,.84),(.24,.22,.62),(.006,.014,.060)],
    EX=[.69,.66,1.5], FOG=[.00034,.00036,.00034], LAVA=[.7,3.6,6.4])
# A camera may have clouds of its own: `sky` how high they lie, `hula` how open the sky is, `mest` and `bratt` how big and
# steep the heaps are, `mistur` how much of the haze there is.
def svid(cut,at=(.30,.70)):
    c=CAM[cut]; e,F,R,U=axes(cut); s=c['sky']
    k=(e[1]-s)/-F[1]; mid=(e[0]+F[0]*k,e[2]+F[2]*k)   # the spot in the clouds that is behind the block: it is clearest there
    L=[lag(e,F,at,12.,900,s,FRAE.get(cut,75),c.get('hula',.545),c.get('mest',8),c.get('bratt',1.05),.30,1.,.10,mid), lag(e,F,at,12.,1300,s-520,175,.585,6,.8,.55), lag(e,F,at,24.,1100,s-1500,271,.585,5,1.1,.5)]
    f=lambda k:np.array(LJOS[k],'<f4').tobytes()
    lava=[(p[0]-8,p[1]-10,p[2],w*24) for p,w in c['lava']]
    return b''.join([struct.pack('<i',len(L)),*L,struct.pack('<f',s-2600),f('SD'),f('SC'),f('SR'),f('ZE'),f('HZ'),f('SJ'),f('HAZ'),f('HV'),f('EX'),(np.array(LJOS['FOG'],'<f4')*c.get('mistur',1)).astype('<f4').tobytes(),f('LAVA'),np.array([*c['a'],*c['b']],'<f4').tobytes(),struct.pack('<i',len(lava)),np.array(lava,'<f4').tobytes(),
        np.array([*e,*F,*R,*U],'<f4').tobytes(),struct.pack('<f',c['ph']/2/math.tan(math.radians(c['fov']/2)))])
_s={}
# How the sky is cut for the shape of a screen (src/components/sneid/Himinn.tsx and sneid.css draw the same lines): the
# piece's left, top, width and height from the block's middle, in the picture's units, with a little to spare, the widths
# it is served in, and the one for a browser without avif. A phone's block stands above the middle of the screen.
SKURDIR=dict(
    m=('mjo',(-125,-235,250,620),(480,640,800,960,1140,1320,1560,1880),800),
    k=('breid',(-252,-315,504,630),(1080,1320,1600,1960,2400,2900),1080),
    b=('breid',(-373,-202,746,404),(1500,1800,2160,2640,3240,3960,4760,5760),1800),
    x=('breid',(-492,-202,984,404),(2000,2440,2960,3640,4400,5400),2000),
    y=('breid',(-712,-202,1424,404),(2900,3600,4400,5400),2900))
def teikna(cut,out,reg,w,h,ss,at=(.30,.70)):
    """a piece of the sky, `reg` from the middle of the picture in its units, into <out>-0.raw to <out>-2.raw"""
    if cut not in _s: _s[cut]=svid(cut,at)
    f=out+'.svid'; open(f,'wb').write(_s[cut]+np.array(reg,'<f4').tobytes())
    subprocess.run([os.environ.get('HIMINN','./himinn'),f,out,str(w),str(h),str(ss)],check=True); os.remove(f)
def vista(j):
    from PIL import Image
    raw,w0,h0,w,h,out=j; m=Image.fromarray(np.fromfile(raw,np.uint8).reshape(h0,w0,3)); m=m if w==w0 else m.resize((w,h),Image.LANCZOS)
    m.save(out,quality=70,method=6) if out.endswith('.webp') else m.save(out,quality=GAEDI(w,out),speed=4 if w<3000 else 6,max_threads=1)
def GAEDI(w,out):
    # a plain screen sees every pixel of what it gets; on a phone that asks for more than 800 or 1200 of them there are two or three to a point
    return (62 if w<=800 else 50 if w<1200 else 38) if '-m-' in out else 63 if w<2000 else 57 if w<3000 else 50
if __name__=='__main__':
    # himinn.py [which pieces]: draws them, writes public/sneid/himinn-<piece>-<light>-<width>.avif, and the numbers the page needs
    import glob, hashlib, json, sys
    from multiprocessing import Pool
    HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'../../public/sneid/'); S=int(os.environ.get('HS',2)); LIGHTS=('dagur','solsetur','nott'); pool=Pool(2)
    for n in sys.argv[1:] or SKURDIR:
        cut,reg,ws,fall=SKURDIR[n]; W=max(ws); H=round(W*reg[3]/reg[2]); jobs=[]
        if 'SKERA' not in os.environ: teikna(cut,'sn/himinn-'+n,reg,W,H,S)   # SKERA=1: only cuts again what has been drawn
        for f in glob.glob(f'{OUT}himinn-{n}-*'): os.remove(f)
        for i,l in enumerate(LIGHTS):
            for w in ws: jobs.append((f'sn/himinn-{n}-{i}.raw',W,H,w,round(w*reg[3]/reg[2]),f'{OUT}himinn-{n}-{l}-{w}.avif'))
            if n in 'mb': jobs.append((f'sn/himinn-{n}-{i}.raw',W,H,fall,round(fall*reg[3]/reg[2]),f'{OUT}himinn-{n}-{l}-{fall}.webp'))
        pool.map(vista,jobs,1); print(n,{os.path.basename(j[5]):os.path.getsize(j[5])//1024 for j in jobs},flush=True)
    v=hashlib.sha256()
    for f in sorted(glob.glob(OUT+'himinn-*')): v.update(open(f,'rb').read())
    json.dump(dict(v=v.hexdigest()[:10],**{n:dict(x=r[0],y=r[1],w=r[2],h=r[3],widths=list(ws),fall=fall) for n,(_,r,ws,fall) in SKURDIR.items()}),open(HERE+'/../../src/components/sneid/himinn.json','w'),separators=(',',':'))
