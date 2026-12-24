# The sea of clouds the block hangs over, seen by the same camera and lit by the same sun: the game's own clouds,
# twelve blocks to a square and four thick, heaped where they are thickest. One square is one block here.
import numpy as np, sys
import svid
from svid import *
from berg import vn, hsh
from myndavel import CAM, eye
C=12.
def build(cut,at=(.30,.70)):
    c=CAM[cut]; e=np.array(eye(cut)); N=960; NY=56; s=Svid(N,NY,N); ox,oz=e[0]/C-N*at[0],e[2]/C-N*at[1]; oy=-(NY-14)   # the camera is up in one corner of it, looking over the rest
    X,Z=np.meshgrid(np.arange(N),np.arange(N),indexing='ij'); wx,wz=X+np.floor(ox),Z+np.floor(oz); f=lambda k,q,seed:vn(wx/k,.5,wz/(k*q),seed)
    n=.40*f(17,.8,71)+.30*f(7.5,.8,72)+.19*f(3.4,1,73)+.11*f(1.5,1,74); big=f(52,.9,75); n=n+.26*(big-.5); th=1/3; top=6
    H=np.where(n>.53,1+np.floor(((n-.53).clip(0)/.36)**1.15*13),0).astype(int).clip(0,9)
    P=[];col=[]
    pad=np.pad(H,1); 
    m=H>0; x,z=np.nonzero(m); h=H[m]*th; o=np.stack([x,top+h,z+1],-1); P.append(np.stack([o,np.broadcast_to([1.,0,0],o.shape),np.broadcast_to([0,0,-1.],o.shape)],1))
    o=np.stack([x,np.full(len(x),top*1.),z],-1); P.append(np.stack([o,np.broadcast_to([1.,0,0],o.shape),np.broadcast_to([0,0,1.],o.shape)],1))
    for dx,dz in ((1,0),(-1,0),(0,1),(0,-1)):
        q=pad[1+dx:N+1+dx,1+dz:N+1+dz]; m=H>q; x,z=np.nonzero(m); a,b=q[m]*th,H[m]*th
        if dx: o=np.stack([x+(dx>0),top+a,z],-1); e2=np.broadcast_to([0,0,1.],o.shape)
        else: o=np.stack([x,top+a,z+(dz>0)],-1); e2=np.broadcast_to([1.,0,0],o.shape)
        e1=np.stack([np.zeros(len(x)),b-a,np.zeros(len(x))],-1); P.append(np.stack([o,e1,e2],1))
    P=np.concatenate(P); own('sky',np.full((1,1,3),255,np.uint8)); own('svart',np.full((1,1,3),20,np.uint8)); s.add(P,np.zeros((len(P),3,2)),svid.EXTRA['sky'])
    # what the block itself keeps the sun from, and what its lava lights
    to=lambda p:np.array([p[0]/C-np.floor(ox),(p[1]-c['sky'])/C+top,p[2]/C-np.floor(oz)])
    a,b=to(c['a']),to(c['b']); d=b-a
    for o,u,v in ((a,(d[0],0,0),(0,0,d[2])),(a+[0,d[1],0],(d[0],0,0),(0,0,d[2])),(a,(d[0],0,0),(0,d[1],0)),(a+[0,0,d[2]],(d[0],0,0),(0,d[1],0)),(a,(0,0,d[2]),(0,d[1],0)),(a+[d[0],0,0],(0,0,d[2]),(0,d[1],0))): s.add([[o,u,v]],[[[0,0]]*3],svid.EXTRA['svart'])
    for p,w in c['lava']: q=to(p); s.lamp(tuple(q),.35,tuple(np.array([1,.36,.075])*w),tuple(q-60),tuple(q+60))
    s.write(f'haf-{cut}.bin'); return e/C-np.array([np.floor(ox),c['sky']/C-top,np.floor(oz)]),to(c['t'])
