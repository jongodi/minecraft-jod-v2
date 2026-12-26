# 3. The whole block for one cut: the town, the rock, the words, the rooms
import numpy as np, sys, os
import berg; from berg import *
import svid
from idur import Idur
CUT={'breid':dict(cx=(0,0),W=382,D=286,EX=16,plan='plan-breid.txt',cam=(199,126,143),pw=480,ph=384,oy=-47),'mjo':dict(cx=(38,130),W=198,D=156,EX=26,plan='plan-mjo.txt',cam=(112,126,78),pw=240,ph=240,oy=-50.5)}
SN=os.path.dirname(os.path.abspath(__file__))+'/'
JOD=[["....##","....##","....##","....##","##..##","######",".####."],[".####.","######","##..##","##..##","##..##","######",".####."],["..####..","..#####.","..##..##","#####.##","..##..##","..#####.","..####.."]]
def words():
    r=open('stafir.txt').read().split(); n=int(r[0]); o=[]; i=1
    for _ in range(n): o.append((int(r[i]),r[i+1:i+17])); i+=17
    return o
def town(s,z,c):
    P,U,M,C,L,K=z; cx,cz=c['cx']; W,D,EX=c['W'],c['D'],c['EX']; q=P[:,0]+(P[:,1]+P[:,2])*np.where(K==0,.5,1/3)[:,None]; n=np.cross(P[:,1],P[:,2]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; w=np.floor(q-n*1e-3); X=w[:,0]-62-cx; Y=w[:,1]; Z=w[:,2]-48-cz
    tx_=X+cx; tz_=Z+cz   # in the wide cut's blocks
    m=(Y>=40)&(X>=EX)&(X<W)&(Z>=0)&(Z<D)
    hill=(tx_<47)&(tz_<30)&(Y>=62); m&=~hill                       # the foot of a mountain that stands outside the cut
    m&=~((Y<58)&(((np.abs(q[:,2]-48-cz-D)<.01)&(n[:,2]>.9))|((np.abs(q[:,0]-62-cx-EX)<.01)&(n[:,0]<-.9)))) # walls that lie in the cut itself
    m&=~((tx_>=130)&(tx_<137)&(tz_<5)&(Y>=74)&(Y<79))              # a scaffold whose foot is outside it
    if cx==0: m|=(X>=-2)&(X<EX)&(Y>84)&(Z>=184)&(Z<222)             # the balloons that hang over the edge
    ov=np.isin(M,[i for i,k in enumerate(NAME) if 'overlay' in k]); p=P.copy(); p[ov,0]+=(n[ov]*.004).astype(np.float32)
    sh=np.float32([GO-62-cx,-YB,-48-cz]); p=p[m]; p[:,0]+=sh; s.add(p,U[m],M[m],C[m],K[m]); f=np.floor(q[m]+n[m]*1e-3+sh).astype(int); G=np.array(s.G); ok=((f>=0)&(f<G)).all(1); f=f[ok]; np.maximum.at(s.BL,(f[:,2],f[:,0],f[:,1]),((L[m][ok]>>4)+1).astype(np.uint8))
    if cx==0: # and the lake where it stood
        wt=np.isin(M,[i for i,k in enumerate(NAME) if k.endswith('water_still')])&(n[:,1]>.5)&(q[:,1]>62.7)&(q[:,1]<63.1); have=set(zip(X[m&wt].astype(int),Z[m&wt].astype(int))); t=C[wt][0]; o=[];b=[]
        for x in range(EX,47):
            for zz in range(0,30):
                if (x,zz) not in have: o.append([[GO+x,62.875-YB,zz+1],[1,0,0],[0,0,-1]]); b.append([[GO+x,55-YB,zz+1],[1,0,0],[0,0,-1]])
        for zz in range(30):
            if (EX,zz) not in have: s.add([[[GO+EX,62.875-YB,zz],[0,-7.875,0],[0,0,1]]],[[[0,0],[0,7.875],[1,0]]],tid('water_still'),t)
        if o: s.add(o,[[[0,1],[1,0],[0,-1]]]*len(o),tid('water_still'),t); s.add(b,[[[0,1],[1,0],[0,-1]]]*len(b),tid('sand'))
def cells(s,f,on,k0,k1,t,c=(255,255,255)):
    """blocks where on (rows from the top, columns) is set, from depth k0 to k1, hidden sides left out"""
    on=np.asarray(on,bool); h,w=on.shape; at=lambda r,q: 0<=r<h and 0<=q<w and on[r,q]
    for r,q in np.argwhere(on):
        F='f'+('u' if not at(r-1,q) else '')+('d' if not at(r+1,q) else '')+('l' if not at(r,q-1) else '')+('r' if not at(r,q+1) else ''); box(s,f,(q,-r-1,k0),(q+1,-r,k1),t,c,F)
HK={1:'berg',2:'gras',3:'drop',5:'hraun'}
def skilti(s,face,D,um,y,u,up_,on):
    """a room's name on a board hung on chains, a lantern at each end: letters of pale wood, three blocks of ours to one of its own"""
    S=3.; lw=on.shape[1]*u; rows=np.flatnonzero(on.any(1)); t0=y+(4-rows[0])*u; b0=y+(4-rows[-1]-1)*u; f=Fr(face,um-lw/2,0,S); f.D=D; f.y=-YB; w=lw/S; p=4./S; x0,x1=-p,w+p; j0,j1=(b0-2.4)/S,(t0+2.4)/S; W_=(255,250,240)
    box(s,f,(x0,j0,-.40),(x1,j1,-.05),'spruce_planks',(214,196,176),'fudlr')
    for a,c in (((x0-.2,j1-.06,-.62),(x1+.2,j1+.26,.0)),((x0-.2,j0-.26,-.62),(x1+.2,j0+.06,.0))): box(s,f,a,c,'stripped_spruce_log',W_,'fudlr',rot=1)
    for x in (x0-.2,x1-.08): box(s,f,(x,j0,-.6),(x+.28,j1,.0),'stripped_spruce_log',W_,'flr')
    f2=Fr(face,um-lw/2,y+4*u,u); f2.D=D; cells(s,f2,on,-2.0/u,-1.2/u,'ordtre')
    from herbergi import HANG,Smidur,WARM
    b=Smidur(s,f,False); b.reg=((x0-4,j0-6,-7),(x1+4,j1+5,2.))
    for x in (x0+.55,x1-.55): # the chains
        n=max(1,int(np.ceil(up_/S-.2)))
        for c_ in range(n):
            q0=j1+.26+c_; q1=min(q0+1,j1+up_/S)
            box(s,f,(x-.10,q0,-.30),(x+.10,q1,-.299),'iron_chain',(255,255,255),'fb',uv={'f':(0,0,3,16*(q1-q0)),'b':(0,0,3,16*(q1-q0))}); box(s,f,(x,q0,-.40),(x+.001,q1,-.20),'iron_chain',(255,255,255),'lr',uv={'l':(3,0,6,16*(q1-q0)),'r':(3,0,6,16*(q1-q0))})
    for x,sg in ((x0-.2,-1),(x1+.2,1)): # an arm out from each end, and the lantern on it
        xa,xb=sorted((x,x+sg*.95)); box(s,f,(xa,j1-.02,-.46),(xb,j1+.2,-.24),'stripped_spruce_log',W_,'fudlr',rot=1); b.model(HANG,x+sg*.62-.5,j1-1.02,-.85); b.lamp(x+sg*.62,j1-.72,-.75,9)
def build(cut,rooms=None,out=None):
    c=CUT[cut]; berg.setex(c['EX']); W,D,EX=c['W'],c['D'],c['EX']; z=[np.load('baer.npz')[k] for k in 'PUMCLK']; s=Svid(W+GO+4,236-YB,D+10); town(s,z,c); wd=words(); idur=Idur(); idur.fotur=[]; plain=[];todo=[];voids=[]
    qz=np.asarray(svid.Texels[svid.Tx[tid('quartz_bricks')]['off']:][:256]).reshape(16,16,4); own('ord',np.clip(qz[...,:3]*[1.0,.985,.945],0,255),0,201); own('ordtre',np.clip(qz[...,:3]*[1.0,.94,.80],0,255),0,207)
    def sel(a,face,u0,u1,y0,y1,d0,d1,v=True):
        u0,u1,y0,y1,d0,d1=[int(np.floor(q+.5)) for q in (u0,u1,y0-YB,y1-YB,d0,d1)]
        if face: a[max(0,D-d1):D-d0,EX+u0:EX+u1,y0:y1]=v
        else: a[u0:u1,EX+d0:EX+d1,y0:y1]=v
    for l in open(SN+c['plan']):
        q=l.split(); 
        if not q: continue
        k,face,a=q[0],int(q[1]),[float(v) if '.' in v else int(v) for v in q[2:]]; f=Fr(face,a[0],a[1]); f.EX=EX; f.D=D
        if k=='#': continue
        if k=='letters':   # u y blocks-to-a-drawn-pixel: JOÐ, cut into the rock and full of lava (idur.py)
            u=a[2]; idur.letur.append((face,a[0],a[1],u,np.concatenate([np.pad(np.array([[ch=='#' for ch in r] for r in g]),((0,0),(0,1))) for g in JOD],1)[:,:-1])); idur.ro(face,a[0]-3,a[0]+22*u+3,a[1]-7*u-3,a[1]+3,5)
        elif k=='ord':     # words of white stone, set in the rock
            u,out_,n=a[2],a[3],a[4]; lw,rows=wd[n]; on=np.array([[ch=='#' for ch in r] for r in rows]); f=Fr(face,a[0],a[1]+4*u,u); f.D=D; todo.append((cells,(s,f,on,-1.2/u,4/u,'ord'))); idur.ro(face,a[0]-1,a[0]+lw*u+1,a[1]-9*u,a[1]+3*u,5)
            plain.append(lambda v,face=face,a=a,u=u,lw=lw: sel(v,face,a[0]-10,a[0]+lw*u+10,a[1]-12*u-6,a[1]+4*u+6,0,6))
        elif k=='skilti':  # a board hung over a room, middle of it, top of the capitals, blocks to a drawn pixel, how far up its chains go
            u,up_,n=a[2],a[3],a[4]; lw,rows=wd[n]; on=np.array([[ch=='#' for ch in r] for r in rows]); todo.append((skilti,(s,face,D,a[0],a[1],u,up_,on))); idur.ro(face,a[0]-lw*u/2-6,a[0]+lw*u/2+6,a[1]-11*u,a[1]+4*u,3)
        elif k=='hellir': idur.hellir(face,*a[:5],HK[a[5]],a[6])
        elif k=='foss': idur.foss.append((face,a[0],a[1],a[2],a[3]))
        elif k=='sjor': idur.sjor=(face,a[0]); idur.yfir=[tuple(a[i:i+3]) for i in range(3,len(a),3)]; idur.fotur.append((face,a[1],a[2]))
        elif rooms: rooms(s,k,face,a,c,voids,plain,todo,sel); u0,rw,ry,rh=a[:4]; idur.ro(face,u0-3,u0+rw+3,ry-3,ry+rh+3,3)
    sol,gt=berg.ground(s,z,c['cx'],W,D,idur,plain,voids)
    for fn,ar in todo: fn(*ar)
    s.write(out or cut+'.bin'); np.save(cut+'-gt.npy',gt); return s
if __name__=='__main__':
    from herbergi import i_berg
    build(sys.argv[1],i_berg)
