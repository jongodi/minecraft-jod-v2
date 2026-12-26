# What is in the rock: the broken face of it, the caves, the water and the lava. Works on the block as an array of
# blocks before berg.py gives them their faces, and puts what grows and hangs in the caves in after.
import numpy as np
from scipy import ndimage as nd
import svid, berg
from svid import *
from berg import Fr, box, vn, hsh, GO, YB
KIND=dict(berg=1,gras=2,drop=3,hraun=5)
def face(A,f):
    """an array [z,x,y] as one of the cut faces has it: [along, up, in], counted from just outside it"""
    E=berg.EX-berg.UT
    return A[:-berg.UT,E:,:].transpose(0,2,1) if f==0 else A[::-1,berg.EX:,:].transpose(1,2,0)
# ---- lava, as the game itself first painted it (TextureLavaFX, 2009): heat that rises, spreads and dies out ----
def hraun(w,h,n,seed=7,frames=1,step=2):
    r=np.random.default_rng(seed); a=np.zeros((h,w)); c=np.zeros((h,w)); d=np.zeros((h,w)); J,I=np.mgrid[0:h,0:w]; sj=(np.sin(J*np.pi/8)*1.2).astype(int); si=(np.sin(I*np.pi/8)*1.2).astype(int); out=[]
    for t in range(n+(frames-1)*step):
        f=np.zeros((h,w))
        for y in (-1,0,1):
            for x in (-1,0,1): f+=a[(J+y+si)%h,(I+x+sj)%w]
        b=f/10+(c+np.roll(c,-1,1)+np.roll(c,-1,0)+np.roll(np.roll(c,-1,0),-1,1))/4*.8; c=np.maximum(c+d*.01,0); d-=.06; d[r.random((h,w))<.005]=1.5; a=b
        if t>=n-1 and (t-n+1)%step==0: out.append(litur(a))
    return out if frames>1 else out[0]
def litur(a):
    f=np.clip(a*2,0,1); return np.stack([f*100+155,f*f*255,f**4*128],-1).astype(np.uint8)
FR=.75   # how many blocks a point of the lava is
class Idur:
    def __init__(s): s.kyrrt=[]; s.holur=[]; s.letur=[]; s.foss=[]; s.sjor=None; s.bord=0
    # ---- what is asked for ----
    def ro(s,f,u0,u1,y0,y1,m=4.): s.kyrrt.append((f,u0,u1,y0-YB,y1-YB,m))             # leave the face whole here, and m blocks round it nearly so
    def hellir(s,f,u,y,w,h,d,kind,seed=1): s.holur.append((f,u,y-YB,w,h,d,KIND[kind],seed))
    # ---- the digging ----
    def grafa(s,sol,gt,void,W,D):
        """sol: what is rock; gt: the top of the ground in each column. Returns dug, and a block of its own for some cells"""
        Z,X,Y=sol.shape; dug=np.zeros_like(sol); s.mat=np.zeros(sol.shape,np.uint16); s.hr=np.zeros_like(sol); s.bio=np.zeros(sol.shape,np.uint8); B0=-64-YB; UT=berg.UT; s.D=D
        for f in (0,1):
            S=face(sol,f); G=face(dug,f); V=face(void,f); n,h,dk=S.shape; U,H=np.meshgrid(np.arange(n),np.arange(h),indexing='ij'); g=(face(gt[...,None],f)[:,0,UT])[:,None]
            w=np.ones((n,h))
            for ff,u0,u1,y0,y1,m in s.kyrrt:
                if ff!=f: continue
                q=np.maximum(np.maximum(u0-U,U-u1+1),np.maximum(y0-H,H-y1+1)).clip(0); w=np.minimum(w,np.clip((q-1)/m,0,1))
            # ledges: long and low, as rock breaks, with smaller breaks in them
            a=.50*vn(U/19,H/6.5,f*50+.5,31)+.32*vn(U/7,H/3.2,f*50+.5,32)+.18*vn(U/2.6,H/2.0,f*50+.5,33); r=np.floor(np.clip((a-.375)*17,0,5)*w).astype(int)
            top=(H<g-3-np.floor(3*vn(U/5,.5,f*9.,34)))
            for k in range(6): G[:,:,UT+k]|=(k<r)&top
            # the world's foot is not level: bedrock lies in lumps, and the lowest of it has come away
            K=np.arange(26)
            foot=np.clip(15*vn(np.arange(n)/12,.5,f*7.+.5,35)+6*vn(np.arange(n)/3.7,.5,f*7.+.5,36)-7.5,0,11)
            for ff,u0,u1 in getattr(s,'fotur',[]):
                if ff==f: uu=np.arange(n); foot*=np.clip(np.maximum(u0-uu,uu-u1)/10,0,1)
            for ff,u0,u1,y0,y1,m in s.kyrrt:
                if ff==f: i0,i1=int(max(0,u0)),int(max(0,u1)); foot[i0:i1]=np.minimum(foot[i0:i1],max(0,y0-B0))
            for k in K: G[:,:,UT+k]|=(H-B0<(foot[:,None]-.75*k))&(H>=B0)
            # caves
            for ff,u,y,cw,ch,cd,kind,seed in s.holur:
                if ff!=f: continue
                a0,a1=max(0,int(u-8)),min(n,int(u+cw+8)); b0,b1=max(B0,int(y-6)),int(y+ch+8); kk=min(int(cd*1.3)+4,dk-UT); u3,y3,k3=np.meshgrid(np.arange(a0,a1)+.5,np.arange(b0,b1)+.5,np.arange(kk)+.5,indexing='ij'); cy=y+ch*.46
                e=((u3-u-cw/2)/(cw/2))**2+np.where(y3<cy,((y3-cy)/(ch*.46))**2,((y3-cy)/(ch*.54))**2)+(k3/cd)**2
                e=e+(1.15*(vn(u3*.10,y3*.15,k3*.10,seed)-.5)+.65*(vn(u3*.27,y3*.33,k3*.27,seed+1)-.5)); m=(e<.92)&(y3<g[a0:a1,:,None]-5+UT*0)
                if kind==5: m=((np.abs(u3-u-cw/2)<cw/2-6*vn(y3*.2,k3*.2,3.,seed))&(y3<y+ch-1.5+4.5*(vn(u3*.09,.5,k3*.12,seed)-.5)+2.5*(vn(u3*.33,.5,k3*.3,seed+1)-.5)-.12*k3)&(k3<cd-5*vn(u3*.1,3.,y3*.2,seed)))&(y3>=y)
                m&=~V[a0:a1,b0:b1,UT:UT+kk]; G[a0:a1,b0:b1,UT:UT+kk]|=m; s_=face(s.bio,f)[a0:a1,b0:b1,UT:UT+kk]; s_[m]=kind
        Zz,Xx=np.meshgrid(np.arange(Z),np.arange(X),indexing='ij'); kl=(Xx-berg.EX).clip(0); kr=(D-1-Zz).clip(0)
        for y in range(B0,Y):   # the upright edges, worn
            if y>B0+150: break
            e=1.5+8*vn(y/10,.5,.5,41)+2.5*hsh(y//3,1,1); e2=8*vn(y/9,.5,.5,42)+2.*hsh(y//2,2,1); e3=8*vn(y/11,.5,.5,43)+2.*hsh(y//2,3,1); t=y<gt-3
            q=5*(vn(kl*.45,y*.30,kr*.45,44)-.5)+2.5*(vn(kl*1.1,y*.55,kr*1.1,45)-.5); dug[:,:,y]|=t&(((kl+kr)<e+q)|((Zz+.9*kl)<e2+q)|((X-1-Xx+.9*kr)<e3+q))&(Xx>=berg.EX)&(Zz<D)
        dug&=sol
        s.stafina(sol,dug,D); s.fljota(sol,dug,D)
        # the letters' and the falls' lava stands in what was dug
        s.klaeda(sol,dug)
        return dug
    def stafina(s,sol,dug,D):
        """the letters: cut three deep, lava at two, and a crust of what lava turns to round them"""
        UT=berg.UT; r=np.random.default_rng(12)
        for f,u0,y0,px,on in s.letur:   # y0 the top of them
            G=face(dug,f); S=face(sol,f); M=face(s.mat,f); L=face(s.hr,f); big=np.kron(on,np.ones((px,px),bool)); h,w=big.shape; m=np.zeros(G.shape[:2],bool); top=y0-YB
            for i in range(h): m[u0:u0+w,top-1-i]=big[i]
            s.stafur=m
            ring=nd.distance_transform_edt(~m); n,hh=m.shape; U,H=np.meshgrid(np.arange(n),np.arange(hh),indexing='ij'); lim=2.3+2.4*vn(U*.23,H*.23,1.,51); q=(ring>0)&(ring<=lim)
            for k in range(3): G[:,:,UT+k][m]=True
            for k in range(6): G[:,:,UT+k][q]=False; S[:,:,UT+k][q]=True
            L[:,:,UT+2][m]=True; S[:,:,UT+3][m]=True; G[:,:,UT+3][m]=False
            out=np.floor(2.9*vn(U*.31,H*.31,2.,52)+.9*hsh(U,H,3)-.35*ring).clip(0,2).astype(int)
            T=[tid(t)+1 for t in ('blackstone','basalt_side','smooth_basalt','magma','blackstone','cobbled_deepslate')]; pick=np.where((ring<=1.5)&(hsh(U,H,7)<.30),3,np.array([0,0,1,2,4,5])[np.minimum(5,(hsh(U,H,8)*6).astype(int))]); mt=np.array(T)[pick]
            for k in range(-2,4):
                c=q&(-k<=out); M[:,:,UT+k][c]=mt[c]
                if k<0: S[:,:,UT+k][c]=True
            M[:,:,UT+3][m]=T[0]
    def fljota(s,sol,dug,D):
        """lava that has run over: down its own groove to the sea, and from the sea over the edge of the world"""
        UT=berg.UT; B0=-64-YB
        for f,u,w,y0,y1 in s.foss:   # from y0 down to y1 in the face
            G=face(dug,f); S=face(sol,f); L=face(s.hr,f); M=face(s.mat,f); a,b=y1-YB,y0-YB; mid=lambda y:u+1.6*(vn(y/9,.5,.5,int(u))-.5)*2
            for y in range(a,b):
                c=mid(y); ww=w/2+.8*(vn(y/5,1.5,.5,int(u)+1)-.3); i0,i1=int(round(c-ww)),int(round(c+ww))
                for i in range(i0-1,i1+1):
                    if i<i0 or i>=i1:
                        if hsh(i,y,5)<.6: M[i,y,UT]=tid('blackstone' if hsh(i,y,6)<.6 else 'magma')+1; G[i,y,UT]=False; S[i,y,UT]=True
                        continue
                    G[i,y,UT:UT+2]=True; L[i,y,UT+1]=True; G[i,y,UT+2]=False; S[i,y,UT+2]=True; M[i,y,UT+2]=tid('blackstone')+1
        if s.sjor:
            f,lvl=s.sjor; b=face(s.bio,f); L=face(s.hr,f); y=np.arange(b.shape[1])[None,:,None]; q=(b==5)&(y<lvl-YB); L[q]=True
            for u,w,ln in s.yfir:   # over the edge
                for i in range(u,u+w):
                    l=ln*(.55+.45*np.sin(np.pi*(i-u+.5)/w))+5*(hsh(i,3,3)-.5); y0=lvl-YB
                    for yy in range(int(B0-l),y0): 
                        if yy>=0: L[i,yy,UT-1]=True
    def klaeda(s,sol,dug):
        """what the walls of the caves are of"""
        st=np.ones((3,3,3),bool)
        for k,name in ((2,'gras'),(3,'drop'),(5,'hraun')):
            a=s.bio==k
            if not a.any(): continue
            bx=nd.find_objects(nd.binary_dilation(a,st,2).astype(int))[0]; a=a[bx]; M=s.mat[bx]; z,x,y=[np.arange(b.start,b.stop) for b in bx]; Zz,Xx,Yy=np.meshgrid(z,x,y,indexing='ij'); near=nd.binary_dilation(a,st)&~a; up=np.roll(a,-1,2)&near; dn=np.roll(a,1,2)&near; h=hsh(Xx,Yy,Zz,3); n=vn(Xx*.16,Yy*.16,Zz*.16,61); free=M==0
            def put(m,t): M[m&free]=tid(t)+1
            if k==2: put(near&(n>.52),'moss_block'); put(near&(n<=.52)&(h<.25),'stone'); put(dn&(h<.75),'moss_block'); put(dn&(h>.88),'rooted_dirt'); M[up]=tid('moss_block')+1; M[up&(n<.36)]=tid('clay')+1
            if k==3: put(near&(n>.36),'dripstone_block'); put(up&(h<.3),'dripstone_block')
            if k==5: put(near&(n>.55),'blackstone'); put(near&(n<=.40),'basalt_side'); put(near&(h<.10),'magma'); put(up,'magma')
    # ---- the faces of the fluids, and what is in the caves ----
    def skreyta(s,sc,sol,open_):
        n0=len(sc.P); D=s.D; Zm,Xm,Ym=sol.shape
        TW,TH=int(400/FR),int(280/FR); own('hraun',np.flipud(hraun(TW,TH,90)),7,206)
        arr=s.hr
        if arr.any():
            for ax,sg in ((0,-1),(0,1),(2,-1),(2,1),(1,1),(1,-1)):
                dim={0:1,1:2,2:0}[ax]; nb=np.roll(sol|arr,-sg,dim); e=arr&~nb; ix=[slice(None)]*3; ix[dim]=-1 if sg>0 else 0; e[tuple(ix)]=arr[tuple(ix)]; z,x,y=np.nonzero(e)
                if not len(z): continue
                o=np.stack([x+GO,y,z],-1).astype(np.float32)
                if ax==0: O=o+([0,1,0] if sg<0 else [1,1,1]); e1=[0,-1,0]; e2=[0,0,1] if sg<0 else [0,0,-1]; U0=z.astype(float) if sg<0 else z+1.; Vv=y+1.; d2=1 if sg<0 else -1
                elif ax==2: O=o+([0,1,1] if sg>0 else [1,1,0]); e1=[0,-1,0]; e2=[1,0,0] if sg>0 else [-1,0,0]; U0=x+(0. if sg>0 else 1.); Vv=y+1.; d2=1 if sg>0 else -1
                else: O=o+([0,.89,0] if sg>0 else [0,0,1]); e1=[0,0,1] if sg>0 else [0,0,-1]; e2=[1,0,0]; U0=x*1.; Vv=280.-z; d2=1
                P=np.stack([O,np.broadcast_to(np.float32(e1),O.shape),np.broadcast_to(np.float32(e2),O.shape)],1)
                W_,H_=TW*FR,TH*FR; UV=np.stack([np.stack([U0/W_,1-Vv/H_],-1),np.broadcast_to([0,1/H_],(len(z),2)),np.broadcast_to([d2/W_,0],(len(z),2))],1); sc.add(P,UV,svid.EXTRA['hraun'])
        s.ljosin(sc); s.grodur(sc,sol)
    def ljosin(s,sc):
        """lamps along the lava: one for every seven blocks or so of it that shows"""
        for f in (0,1):
            L=face(s.hr,f); 
            if not L.any(): continue
            S=face(s._sol,f); fr=Fr(f,0,YB,1); fr.D=s.D; n,h,dk=L.shape; seen=L&~np.concatenate([np.zeros((n,h,1),bool),L[:,:,:-1]|S[:,:,:-1]],2); topp=L&~np.concatenate([L[:,1:]|S[:,1:],np.zeros((n,1,dk),bool)],1)
            for a,up in ((seen,0),(topp,1)):
                u,y,k=np.nonzero(a); 
                if not len(u): continue
                c=7; key=(u//c)*100000+(y//c)*100+(k//c); ks,inv,cnt=np.unique(key,return_inverse=True,return_counts=True)
                for i in range(len(ks)):
                    m=inv==i; q=cnt[i]
                    if q<3: continue
                    cu,cy,ck=u[m].mean()+.5,y[m].mean()+.5,k[m].mean()-berg.UT; p=fr((cu,cy,ck-4.2 if not up else ck+.5)); p[1]+=2.2 if up else 0; r=min(3.,.5*np.sqrt(q)); reach=62; pw=q*(3.6 if not up else 1.6)
                    sc.lamp(tuple(p),r,tuple(np.array([1.,.36,.075])*pw),tuple(p-reach),tuple(p+reach))
    def grodur(s,sc,sol):
        r=np.random.default_rng(5); UT=berg.UT
        cr=lambda O,t,c=(255,255,255),h=1.,w=1.: [sc.add([[O+np.float32([.5-.5*w,h,.5-.5*w*q]),[0,-h,0],[w,0,q*w]]],[[[0,0],[0,1],[1,0]]],tid(t),c) for q in (1,-1)]
        for k in (2,3):
            a=s.bio==k
            if not a.any(): continue
            air=a; z,x,y=np.nonzero(air&np.roll(sol,1,2)); fl=list(zip(z,x,y)); z,x,y=np.nonzero(air&np.roll(sol,-1,2)); lo=list(zip(z,x,y)); r.shuffle(fl); r.shuffle(lo)
            if k==2:
                for z,x,y in lo:
                    if r.random()<.17:
                        n=0; m=r.integers(2,9)
                        while n<m and air[z,x,y-n]: t='cave_vines' if n==m-1 or not air[z,x,y-n-1] else 'cave_vines_plant'; lit=r.random()<.42; cr(np.float32([x+GO,y-n,z]),t+('_lit' if lit else '')); n+=1
                        if r.random()<.30: p=np.array([x+GO+.5,y-1.5,z+.5]); sc.lamp(tuple(p),.5,(7.5,5.0,1.7),tuple(p-17),tuple(p+17))
                    elif r.random()<.10: cr(np.float32([x+GO,y,z]),'hanging_roots')
                for z,x,y in fl:
                    q=r.random()
                    if q<.12: cr(np.float32([x+GO,y,z]),'azalea_plant')
                    elif q<.24: cr(np.float32([x+GO,y,z]),'short_grass',(120,190,80))
                    elif q<.275: # a bush of azalea in flower
                        for dx in (-1,0,1):
                            for dz in (-1,0,1):
                                for dy in (0,1):
                                    if abs(dx)+abs(dz)+dy<=2 and r.random()<.9 and 0<=z+dz<air.shape[0] and air[z+dz,x+dx,y+dy]: box(sc,lambda p,o=np.float64([x+dx+GO,y+dy,z+dz]):o+np.asarray(p,np.float64),(0,0,0),(1,1,1),'flowering_azalea_leaves' if r.random()<.5 else 'azalea_leaves')
            if k==3:
                for L_,sg in ((lo,-1),(fl,1)):
                    for z,x,y in L_:
                        if r.random()<.20:
                            m=int(1+r.random()**2*7); nm='down' if sg<0 else 'up'
                            for n in range(m):
                                if not (0<=y+sg*n<air.shape[2] and air[z,x,y+sg*n]): break
                                e=m-1-n; cr(np.float32([x+GO,y+sg*n,z]),f'pointed_dripstone_{nm}_'+('tip' if e==0 else 'frustum' if e==1 else 'base' if n==0 else 'middle'))
