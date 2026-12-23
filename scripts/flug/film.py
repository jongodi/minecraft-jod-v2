# The land the flight is flown over: how far every pixel of a still is from its camera (geisli.c), and from
# that a picture from anywhere between two stills, both of them brought there and matched to each other.
import numpy as np, cv2, ctypes, json, os
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../'); LAND=R+'scripts/sneid/.vinna/'
lib=ctypes.CDLL('./geisli.so'); cv2.setNumThreads(2)
P=lambda a:a.ctypes.data_as(ctypes.c_void_p)
z=np.load(R+'scripts/sneid/heimur.npz'); H=np.ascontiguousarray(z['h'].astype(np.int16))
carve=np.fromfile(LAND+'carve.bin',np.uint8); W,D=396,286
f=open(LAND+'town.bin','rb'); np.fromfile(f,np.int32,2); tH,tG,tB=[np.fromfile(f,np.int32,W*D) for _ in range(3)]; tK=np.fromfile(f,np.uint8,W*D)
g=np.where((tK==1)|(tK==5),62,np.minimum(tG,tH)).astype(np.int32)
lib.land(P(H),P(carve),P(g))
F=json.load(open(R+'src/lib/map-flight.json'))
SAT=np.array([[.213+.787*.85,.715-.715*.85,.072-.072*.85],[.213-.213*.85,.715+.285*.85,.072-.072*.85],[.213-.213*.85,.715-.715*.85,.072+.928*.85]]); UNSAT=np.linalg.inv(SAT)
class Shape:
    def __init__(s,name):
        s.name=name; d=F[name]; s.w,s.h=d['width'],d['height']; s.M=[np.array(q['m']).reshape(4,4).T for q in d['shots']]; s.d=[q['d'] for q in d['shots']]; s.n=len(s.M)
        s.eye=[np.linalg.solve(m[[0,1,3],:3],-m[[0,1,3],3]) for m in s.M]
        s.im=[]
        for k in range(s.n):
            a=np.asarray(Image.open(f'{R}public/map-flight/{name}-{k}.webp').convert('RGBA')).astype(np.float32)/255
            c=np.clip(a[...,:3]@UNSAT.T.astype(np.float32),0,1); s.im.append(np.dstack([c*a[...,3:],a[...,3]]))
        s.dep=[s.depth(m,e) for m,e in zip(s.M,s.eye)]; s.last=None
        if name=='wide': a=np.asarray(Image.open(R+'public/map-poster.webp').convert('RGB')).astype(np.float32)/255; al=cv2.resize(s.im[-1][...,3],(a.shape[1],a.shape[0]),interpolation=cv2.INTER_CUBIC).clip(0,1); s.last=np.dstack([a*al[...,None],al])
        # the camera's own parts, for the way between the stills
        s.foc=[np.linalg.norm(s.M[0][0,:3]),np.linalg.norm(s.M[0][1,:3])]; from scipy.interpolate import CubicSpline; from scipy.spatial.transform import Rotation, RotationSpline
        B=[np.stack([m[0,:3]/np.linalg.norm(m[0,:3]),m[1,:3]/np.linalg.norm(m[1,:3]),m[3,:3]/np.linalg.norm(m[3,:3])*-1]) for m in s.M]
        k=np.arange(s.n); s.pe=CubicSpline(k,np.array(s.eye)); s.pr=RotationSpline(k,Rotation.from_matrix(np.array(B)))
    def camera(s,at):
        e=s.pe(at); B=s.pr([at]).as_matrix()[0]; M=np.zeros((4,4)); M[0,:3]=B[0]*s.foc[0]; M[1,:3]=B[1]*s.foc[1]; M[3,:3]=-B[2]; M[:,3]=-M[:,:3]@e; M[2]=M[3]; M[2,3]-=.2; return M,e
    def depth(s,m,eye,w=None,h=None):
        w,h=w or s.w,h or s.h; o=np.empty((h,w),np.float32); inv=np.ascontiguousarray(np.linalg.inv(m)); lib.dypt(P(inv),P(np.ascontiguousarray(eye)),w,h,P(o)); return o
    def world(s,m,eye,dep):
        h,w=dep.shape; x=(np.arange(w)+.5)/w*2-1; y=1-(np.arange(h)+.5)/h*2; X,Y=np.meshgrid(x,y); i=np.linalg.inv(m)
        q=np.stack([X,Y,np.full_like(X,.5),np.ones_like(X)],-1)@i.T; d=q[...,:3]/q[...,3:]-eye; d/=np.linalg.norm(d,axis=-1,keepdims=True)
        return eye+d*np.where(dep>0,dep,6000)[...,None]
    def where(s,k,p):
        m=s.M[k]; q=p@m[:, :3].T+m[:,3]; wq=np.maximum(q[...,3],1e-6); return ((q[...,0]/wq+1)/2*s.w-.5).astype(np.float32),((1-q[...,1]/wq)/2*s.h-.5).astype(np.float32)
    def sees(s,k,p,dep,u,v):
        """how well a still saw each of these points: not at all where something stood in front"""
        there=cv2.remap(s.dep[k],u,v,cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE); true=np.linalg.norm(p-s.eye[k],axis=-1).astype(np.float32)
        see=np.where(dep<=0,1.,np.clip(1.6-np.abs(true-there)/(1.2+true*.012),0,1)).astype(np.float32); inn=((u>-1)&(v>-1)&(u<s.w)&(v<s.h)).astype(np.float32); return see*inn+1e-3*inn+1e-6
    def read(s,im,u,v): k=im.shape[1]/s.w; return np.clip(cv2.remap(im,(u+.5)*k-.5,(v+.5)*k-.5,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),0,1)
    def between(s,A,B,sig):
        ga,gb=[cv2.cvtColor((np.sqrt(x[...,:3])*255).astype(np.uint8),cv2.COLOR_RGB2GRAY) for x in (A,B)]
        fl=cv2.GaussianBlur(DIS.calc(ga,gb,None),(0,0),sig); mag=np.linalg.norm(fl,axis=-1,keepdims=True); return fl*np.minimum(1,16/np.maximum(mag,1e-3))
    def view(s,m,eye,a,b,f,w=None,h=None,near=0.):
        dep=s.depth(m,eye,w,h); p=s.world(m,eye,dep); hh,ww=dep.shape; gx,gy=np.meshgrid(np.arange(ww,dtype=np.float32),np.arange(hh,dtype=np.float32))
        def two(ka,kb,ima,imb,f):
            (ua,va),(ub,vb)=s.where(ka,p),s.where(kb,p); fl=s.between(s.read(ima,ua,va),s.read(imb,ub,vb),2.*ww/1280)
            def moved(k,im,u,v,q): x,y=gx+q*fl[...,0],gy+q*fl[...,1]; r=lambda z:cv2.remap(z,x,y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); see=s.sees(k,p,dep,u,v); return s.read(im,r(u),r(v)),r(see)[...,None]
            A,wa=moved(ka,ima,ua,va,-f); B,wb=moved(kb,imb,ub,vb,1-f); return A,wa,B,wb
        A,wa,B,wb=two(a,b,s.im[a],s.im[b],f); wa=wa*(1-f); wb=wb*f; o=(A*wa+B*wb)/(wa+wb)
        if near>0 and s.last is not None: # the start view itself, taken larger, as soon as it shows the same things
            k=s.n-1; u,v=s.where(k,p); C=s.read(s.last,u,v); fl=s.between(o.astype(np.float32),C,2.5*ww/1280); x,y=gx+fl[...,0],gy+fl[...,1]; r=lambda z:cv2.remap(z,x,y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
            C=s.read(s.last,r(u),r(v)); see=np.clip(cv2.GaussianBlur(r(s.sees(k,p,dep,u,v)),(0,0),2),0,1)[...,None]*near; o=o*(1-see)+C*see
        return np.clip(o,0,1),dep
DIS=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
