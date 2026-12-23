# 3. The whole block for one cut: the town, the rock, the words, the rooms
import numpy as np, sys, os
import berg; from berg import *
import svid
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
    sh=np.float32([GO-62-cx,64,-48-cz]); p=p[m]; p[:,0]+=sh; s.add(p,U[m],M[m],C[m],K[m]); f=np.floor(q[m]+n[m]*1e-3+sh).astype(int); G=np.array(s.G); ok=((f>=0)&(f<G)).all(1); f=f[ok]; np.maximum.at(s.BL,(f[:,2],f[:,0],f[:,1]),((L[m][ok]>>4)+1).astype(np.uint8))
    if cx==0: # and the lake where it stood
        wt=np.isin(M,[i for i,k in enumerate(NAME) if k.endswith('water_still')])&(n[:,1]>.5)&(q[:,1]>62.7)&(q[:,1]<63.1); have=set(zip(X[m&wt].astype(int),Z[m&wt].astype(int))); t=C[wt][0]; o=[];b=[]
        for x in range(EX,47):
            for zz in range(0,30):
                if (x,zz) not in have: o.append([[GO+x,62.875+64,zz+1],[1,0,0],[0,0,-1]]); b.append([[GO+x,55+64,zz+1],[1,0,0],[0,0,-1]])
        for zz in range(30):
            if (EX,zz) not in have: s.add([[[GO+EX,62.875+64,zz],[0,-7.875,0],[0,0,1]]],[[[0,0],[0,7.875],[1,0]]],tid('water_still'),t)
        if o: s.add(o,[[[0,1],[1,0],[0,-1]]]*len(o),tid('water_still'),t); s.add(b,[[[0,1],[1,0],[0,-1]]]*len(b),tid('sand'))
def cells(s,f,on,k0,k1,t,c=(255,255,255)):
    """blocks where on (rows from the top, columns) is set, from depth k0 to k1, hidden sides left out"""
    on=np.asarray(on,bool); h,w=on.shape; at=lambda r,q: 0<=r<h and 0<=q<w and on[r,q]
    for r,q in np.argwhere(on):
        F='f'+('u' if not at(r-1,q) else '')+('d' if not at(r+1,q) else '')+('l' if not at(r,q-1) else '')+('r' if not at(r,q+1) else ''); box(s,f,(q,-r-1,k0),(q+1,-r,k1),t,c,F)
def build(cut,rooms=None,out=None):
    c=CUT[cut]; berg.setex(c['EX']); W,D,EX=c['W'],c['D'],c['EX']; z=[np.load('baer.npz')[k] for k in 'PUMCLK']; s=Svid(W+GO+4,300,D+10); town(s,z,c); wd=words(); holes=[];plain=[];todo=[];voids=[]
    qz=np.asarray(svid.Texels[svid.Tx[tid('quartz_block_bottom')]['off']:][:256]).reshape(16,16,4); own('ord',np.clip(qz[...,:3]*[.985,.965,.90],0,255),5,201); gb=np.asarray(svid.Texels[svid.Tx[tid('gold_block')]['off']:][:256]).reshape(16,16,4); own('gull',np.clip(gb[...,:3]*[.98,.78,.42],0,255),6,202)
    def sel(a,face,u0,u1,y0,y1,d0,d1,v=True):
        u0,u1,y0,y1,d0,d1=[int(np.floor(q+.5)) for q in (u0,u1,y0-YB,y1-YB,d0,d1)]
        if face: a[max(0,D-d1):D-d0,EX+u0:EX+u1,y0:y1]=v
        else: a[u0:u1,EX+d0:EX+d1,y0:y1]=v
    for l in open(SN+c['plan']):
        q=l.split(); 
        if not q: continue
        k,face,a=q[0],int(q[1]),[int(v) for v in q[2:]]; f=Fr(face,a[0],a[1]); f.EX=EX; f.D=D
        if k=='letters':
            u,out_=a[2],a[3]; x=0; f=Fr(face,a[0],a[1],u); f.D=D
            for g in JOD: on=np.array([[ch=='#' for ch in r] for r in g]); todo.append((cells,(s,f,np.pad(on,((0,0),(x,0))),-out_/u,1/u,'gull'))); x+=on.shape[1]+1
        elif k=='ord':
            u,out_,n=a[2],a[3],a[4]; lw,rows=wd[n]; on=np.array([[ch=='#' for ch in r] for r in rows]); f=Fr(face,a[0],a[1]+4*u,u); f.D=D; todo.append((cells,(s,f,on,-max(out_,.6 if face else 1.1)/u,1/u,'ord')))
            sh=np.zeros((17,lw+1),bool); sh[1:,1:]=on; sh[:16,:lw]&=~on
            def dig(v,sh=sh,face=face,a=a,u=u):
                for r,q_ in np.argwhere(sh): sel(v,face,a[0]+q_*u,a[0]+q_*u+u,a[1]+4*u-(r+1)*u,a[1]+4*u-r*u,0,1)
            if face: holes.append(dig)   # the shaded side needs its own shadow round the words, the sunny one casts it
            plain.append(lambda v,face=face,a=a,u=u,lw=lw: sel(v,face,a[0]-10,a[0]+lw*u+10,a[1]-12*u-6,a[1]+4*u+6,0,3))
        elif rooms: rooms(s,k,face,a,c,voids,plain,todo,sel)
    sol,gt=berg.ground(s,z,c['cx'],W,D,holes,plain,voids)
    for fn,ar in todo: fn(*ar)
    s.write(out or cut+'.bin'); np.save(cut+'-gt.npy',gt); return s
if __name__=='__main__':
    from herbergi import i_berg
    build(sys.argv[1],i_berg)
