# The ground the town stands on, cut open: rock, earth and water in the cut, the words built into it, the caves
import numpy as np, ctypes, os, re
from svid import *
import svid
GO=40; EX=16; UT=3; YB=-112; DEYFT=222   # where the block starts, the air left in front of the cut (for what stands out of it), the lowest height there is, and the rock a shade darker than the game's, so the words stand clear of it
def setex(v):
    global EX
    EX=v
hx=lambda s:np.array([int(s[i:i+2],16) for i in (0,2,4)],np.uint8)
def hsh(x,y,z,k=0):
    with np.errstate(over='ignore'):
        h=(np.asarray(x,np.int64)*374761393+np.asarray(y,np.int64)*668265263+np.asarray(z,np.int64)*2147483647+k*1013904223).astype(np.uint32); h=(h^(h>>13))*np.uint32(1274126177); return ((h^(h>>16))&0xffff)/65535.
def vn(x,y,z,k=0):
    x,y,z=np.broadcast_arrays(*[np.asarray(v,np.float64) for v in (x,y,z)]); a,b,c=[np.floor(v).astype(np.int64) for v in (x,y,z)]; u,v,w=x-a,y-b,z-c; u,v,w=[t*t*(3-2*t) for t in (u,v,w)]; r=0
    for i in range(8): r=r+hsh(a+(i&1),b+(i>>1&1),c+(i>>2),k)*(u if i&1 else 1-u)*(v if i>>1&1 else 1-v)*(w if i>>2 else 1-w)
    return r
_c={}
def wholes(z):
    """which cells the open air reaches, and the block each whole one shows"""
    P,U,M,C,L,K=z; n=np.cross(P[:,1],P[:,2]); a=np.linalg.norm(n,axis=1); lo=np.minimum(np.minimum(P[:,0],P[:,0]+P[:,1]),np.minimum(P[:,0]+P[:,2],P[:,0]+P[:,1]+P[:,2]))
    kd=svid.Tx['kind'][M]; full=(K==0)&(np.abs(a-1)<1e-3)&np.isin(kd,(0,5,6))&(np.abs(lo-np.round(lo))<1e-3).all(1); y0,y1=30,250; GX,GY,GZ=492,y1-y0,382; tops=np.zeros((GZ,GX,GY),np.uint16); col=np.zeros((GZ,GX,GY,3),np.uint8)
    f=np.round(lo[full]).astype(int)-np.array([0,y0,0]); ax=np.abs(n[full]).argmax(1); sg=n[full][np.arange(len(f)),ax]>0; ok=((f>=0)&(f<np.array([GX,GY,GZ]))).all(1); f,ax,sg=f[ok],ax[ok],sg[ok]; ids=np.flatnonzero(full)[ok]
    # the block behind each whole face
    b=f.copy(); b[np.arange(len(b)),ax]-=sg.astype(int); ok=(b>=0).all(1); side=ax!=1; names=np.array(NAME); ov=np.char.find(names.astype(str),'overlay')>=0; 
    for s_ in (False,True): m=ok&(side==s_)&~ov[M[ids]]; tops[b[m,2],b[m,0],b[m,1]]=M[ids[m]]+1; col[b[m,2],b[m,0],b[m,1]]=C[ids[m]]
    up=np.zeros((GZ,GX,GY),bool); m=ok&(ax==1)&sg&~ov[M[ids]]; up[b[m,2],b[m,0],b[m,1]]=True; return y0,tops,col,up
class Fr:
    """a place on one of the two cut faces: i along it, j up, k in; s blocks to one of its own"""
    def __init__(f,face,u,y,s=1.,x0=0): f.face=face; f.u=u; f.y=y-YB; f.s=s; f.D=0
    def __call__(f,p):
        p=np.asarray(p,np.float64); i,j,k=p[...,0]*f.s,p[...,1]*f.s,p[...,2]*f.s
        return np.stack([GO+EX+f.u+i,f.y+j,f.D-k],-1) if f.face else np.stack([GO+EX+k,f.y+j,f.u+i],-1)
def box(s,f,a,b,t,c=(255,255,255),faces='fbudlr',uv=None,rot=0):
    """a box from a to b in the frame's own blocks; t one texture, or by face (f front, b back, u up, d down, l left, r right)"""
    a=np.float64(a); b=np.float64(b); (x0,y0,z0),(x1,y1,z1)=a,b; F={'f':((x0,y1,z0),(0,y0-y1,0),(x1-x0,0,0),0,1),'b':((x1,y1,z1),(0,y0-y1,0),(x0-x1,0,0),0,1),'u':((x0,y1,z1),(0,0,z0-z1),(x1-x0,0,0),0,2),'d':((x0,y0,z0),(0,0,z1-z0),(x1-x0,0,0),0,2),'l':((x0,y1,z1),(0,y0-y1,0),(0,0,z0-z1),2,1),'r':((x1,y1,z0),(0,y0-y1,0),(0,0,z1-z0),2,1)}
    for k in faces:
        o,e1,e2,iu,iv=F[k]; o,e1,e2=map(np.float64,(o,e1,e2)); n=t.get(k,t.get('s')) if isinstance(t,dict) else t
        if n is None: continue
        w,h=np.abs(e2).sum(),np.abs(e1).sum()
        if uv and k in uv: u0,v0,u1,v1=[q/16 for q in uv[k]]
        else:
            u0=abs(o[iu]) if iu==0 else abs(o[2]); v0=-o[1] if iv==1 else abs(o[2]); u0-=np.floor(u0+1e-6); v0-=np.floor(v0+1e-6); u1,v1=u0+w,v0+h
        q=np.stack([f(o),f(o+e1)-f(o),f(o+e2)-f(o)]); U=[[u0,v0],[0,v1-v0],[u1-u0,0]]
        if rot: U=[[v0,u0],[v1-v0,0],[0,u1-u0]]
        s.add([q],[U],tx(n),c)
def rocks(x,y,z,g):
    """what the rock is made of at a block (its own heights; g the top of the ground there)"""
    wy=y+YB; d=g-y; t=np.full(np.shape(x),tid('stone'),np.uint16); b=vn(x*.055,wy*.085,z*.055,1); c=vn(x*.055,wy*.085,z*.055,2); e=vn(x*.07,wy*.10,z*.07,3)
    t[b>.66]=tid('andesite'); t[c>.80]=tid('granite'); deep=wy<-3+8*vn(x*.05,1,z*.05,4)+4*(hsh(x,y,z)-.5); t[deep]=tid('deepslate'); t[deep&(b>.78)]=tid('tuff')
    gv=vn(x*.08,wy*.12,z*.08,5); t[(gv>.80)&~deep]=tid('gravel'); t[(gv<.16)&~deep]=tid('dirt')
    o=vn(x*.30+9,wy*.30,z*.30+5,6); on=(o>.855)&(hsh(x,y+9,z)>.18); w=vn(x*.05,9,z*.05+wy*.05,7)
    for lo,hi,a,dn in ((0,.36,'coal_ore','deepslate_redstone_ore'),(.36,.48,'iron_ore','deepslate_gold_ore'),(.48,.58,'copper_ore','deepslate_diamond_ore'),(.58,.70,'lapis_ore','deepslate_lapis_ore'),(.70,1.1,'gold_ore','deepslate_diamond_ore')): m=on&(w>=lo)&(w<hi); t[m&~deep]=tid(a); t[m&deep]=tid(dn)
    t[wy<=-61+np.floor(4*hsh(x,7,z)).astype(int)]=tid('bedrock'); t[d<3+np.floor(2.5*vn(x*.12,3,z*.12,8))]=tid('dirt'); return t
def ground(s,z,cx,W,D,idur,plain,voids=()):
    """x cx.. of the town (as the page counts), W wide with the strip of air, D deep; idur: what is dug in it and runs through it (idur.py); plain: where no ore may lie; voids: the rooms"""
    y0,tops,col,up=wholes(z); HY=230-64-YB; X=np.arange(EX,W); Z=np.arange(D); ax=X+62+cx[0]; az=Z+48+cx[1]; lo=y0-YB
    # the ground in each column: the highest whole block at or just over the ground the first survey found
    f=open('town.bin','rb'); np.fromfile(f,np.int32,2); tH,tG,tB=[np.fromfile(f,np.int32,396*286).reshape(286,396) for _ in range(3)]; tK=np.fromfile(f,np.uint8,396*286).reshape(286,396)
    ref=np.where(tK==1,61,np.minimum(tG,tH)+2)[np.ix_(np.clip(Z+cx[1],0,285),np.clip(X+14+cx[0],0,395))]; u=up[np.ix_(az,ax)]; ys=np.arange(u.shape[2])+y0; nat=np.array([bool(re.search(r'(^|/)(grass_block|dirt|coarse_dirt|podzol|rooted_dirt|moss_block|sand|gravel|stone|clay)[^/]*$',k)) and 'bricks' not in k for k in NAME]+[False])[tops[np.ix_(az,ax)].astype(int)-1]
    gt=np.where(u&(ys<=ref[...,None]+4*nat),ys,0).max(-1)   # a slope may have been smoothed lower than it is: earth and stone count a little higher
    bad=(gt<ref-12)|(gt==0); from scipy import ndimage as nd; ix=nd.distance_transform_edt(bad,return_distances=False,return_indices=True); gt=np.where(bad,np.minimum(gt[ix[0],ix[1]],ref),gt)
    for e_ in (gt[-1],gt[:,0]):   # and a hollow one block wide in the cut itself is filled, or the sky would show through it
        for w_ in (1,2): lo_=np.minimum(np.roll(e_,1),np.roll(e_,-w_)); lo_[[0,-1,-2]]=0; e_[:]=np.maximum(e_,lo_)
    if cx[0]==0: hill=np.zeros((D,W-EX),bool); hill[:30,:47-EX]=True; gt=np.where(hill,np.minimum(gt,54),gt)
    gt=np.pad(np.pad(gt,((0,UT),(0,0)),mode='edge'),((0,0),(EX,0)),mode='edge')-YB; B0=-64-YB; yy_=np.arange(HY)[None,None]; sol=(yy_<=gt[...,None])&(yy_>=B0); sol[:,:EX]=False; sol[D:]=False
    pl=np.zeros((D+UT,W,HY),bool)
    for f_ in plain: f_(pl)
    void=np.zeros_like(sol)
    for f_ in voids: f_(void)
    sol&=~void; dug=idur.grafa(sol,gt,void,W,D); sol&=~dug; idur._sol=sol
    open_=dug.copy(); open_[:,EX-UT:EX]=True; open_[D:,EX:]=True; open_&=~sol
    tt=np.concatenate([np.zeros((D,W,lo),np.uint16),np.pad(tops[np.ix_(az,ax)],((0,0),(EX,0),(0,0)))],2)[...,:HY]; cc=np.pad(col[np.ix_(az,ax)],((0,0),(EX,0),(lo,0),(0,0)))[:,:,:HY]; tt=np.pad(tt,((0,UT),(0,0),(0,0))); cc=np.pad(cc,((0,UT),(0,0),(0,0),(0,0)))
    def put(zz,xx,yy,ax_,sg):
        n=len(zz); t=tt[zz,xx,yy].astype(int)-1; g_=gt[zz,xx]; r=rocks(xx,yy,zz,g_); o_=idur.mat[zz,xx,yy].astype(int)-1; near=(yy>g_-7)&(t>=0)&(o_<0); m=np.where(near,t,np.where(o_>=0,o_,r)); c=np.where(near[:,None],cc[zz,xx,yy],DEYFT).astype(np.uint8)
        ore=np.char.find(np.array(NAME)[m].astype(str),'_ore')>=0; q=pl[zz,xx,yy]; m[ore&q]=np.where(yy[ore&q]+YB>0,tid('stone'),tid('deepslate')); c[ore&q]=DEYFT; c[o_>=0]=255
        o=np.stack([xx+GO,yy,zz],-1).astype(np.float32); grass=np.isin(m,[tid('grass_block_top')]+[i for i,k in enumerate(NAME) if 'grass_block_top' in k]); path=np.isin(m,[i for i,k in enumerate(NAME) if 'dirt_path_top' in k]); m[path]=tid('dirt')
        if ax_==0: O=o+[0,1,0] if sg<0 else o+[1,1,1]; e1=[0,-1,0]; e2=[0,0,1] if sg<0 else [0,0,-1]
        elif ax_==2: O=o+[0,1,1] if sg>0 else o+[1,1,0]; e1=[0,-1,0]; e2=[1,0,0] if sg>0 else [-1,0,0]
        else: O=o+[0,1,0] if sg>0 else o; e1=[0,0,1] if sg>0 else [0,0,0]; e2=[1,0,0]
        if ax_==1 and sg<0: O=o+[0,0,1]; e1=[0,0,-1]
        PP=np.stack([O,np.broadcast_to(np.float32(e1),O.shape),np.broadcast_to(np.float32(e2),O.shape)],1); UU=np.broadcast_to(np.float32([[0,0],[0,1],[1,0]]),(n,3,2)).copy()
        if ax_!=1:
            tint=c.copy(); m2=np.where(grass,tid('grass_block_side'),m); c2=np.where(grass[:,None],255,c).astype(np.uint8); s.add(PP,UU,m2,c2)
            if grass.any(): p2=PP[grass].copy(); p2[:,0,ax_]+=sg*.003; s.add(p2,UU[grass],tid('grass_block_side_overlay'),tint[grass])
        else:
            # turned four ways, so the rock does not repeat
            s.add(PP,UU,m,c)
    # and a house the cut goes through: the map leaves out a face with a block against it, so what stands over the ground is
    # closed there with its own picture, a hair behind any face it does have
    for sl,ax_ in ((np.s_[D-1,:,:],2),(np.s_[:,EX,:],0)):
        a_,yy=np.nonzero((tt[sl]>0)&~sol[sl]&(np.arange(HY)>gt[sl[:2]][:,None])); xx,zz=(a_,np.full(len(a_),D-1)) if ax_==2 else (np.full(len(a_),EX),a_); ok=(xx>=EX)&~((cx[0]==0)&(xx<47)&(zz<30)); xx,zz,yy=xx[ok],zz[ok],yy[ok]; o=np.stack([xx+GO,yy,zz],-1).astype(np.float32); n_=len(o)
        O,e2=(o+np.float32([0,1,.997]),[1,0,0]) if ax_==2 else (o+np.float32([.003,1,0]),[0,0,1]); s.add(np.stack([O,np.broadcast_to(np.float32([0,-1,0]),O.shape),np.broadcast_to(np.float32(e2),O.shape)],1),np.broadcast_to(np.float32([[0,0],[0,1],[1,0]]),(n_,3,2)),tt[zz,xx,yy].astype(int)-1,cc[zz,xx,yy])
    for ax_,sg in ((0,-1),(0,1),(2,-1),(2,1),(1,1),(1,-1)):
        sh={0:(1,sg),1:(2,sg),2:(0,sg)}[ax_]; nb=np.roll(open_,-sh[1],sh[0]); e=sol&nb; k=[slice(None)]*3; k[sh[0]]=-1 if sg>0 else 0; e[tuple(k)]=False
        zz,xx,yy=np.nonzero(e); 
        if len(zz): put(zz,xx,yy,ax_,sg)
    # the lake, seen from the side
    P,U,M,C,L,K=z; w=np.isin(M,[i for i,k in enumerate(NAME) if k.endswith('water_still')])&(np.cross(P[:,1],P[:,2])[:,1]>.5); c=P[w,0]+(P[w,1]+P[w,2])*.5; wx=np.floor(c[:,0]).astype(int)-62-cx[0]; wz=np.floor(c[:,2]).astype(int)-48-cx[1]; wy=c[:,1]-YB; tint=C[w]
    for i in np.flatnonzero(((wx==EX)&(wz>=0)&(wz<D))|((wz==D-1)&(wx>=EX)&(wx<W))):
        if abs(wy[i]-(62.9-YB))>1.2: continue
        y=int(wy[i]-.01); b=y
        while b>0 and not sol[wz[i],wx[i],b-1] and y-b<30: b-=1
        h_=wy[i]-b
        if wx[i]==EX: s.add([[[GO+EX,wy[i],wz[i]],[0,-h_,0],[0,0,1]]],[[[0,0],[0,h_],[1,0]]],tid('water_still'),tint[i])
        if wz[i]==D-1: s.add([[[wx[i]+GO,wy[i],D],[0,-h_,0],[1,0,0]]],[[[0,0],[0,h_],[1,0]]],tid('water_still'),tint[i])
    idur.vlit=tint[0]; idur.skreyta(s,sol,open_); return sol,gt
