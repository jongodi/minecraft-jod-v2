# ut.py wide|tall: the whole flight, frame by frame, into a near lossless file
from film import *; import subprocess, sys, time
name=sys.argv[1]; s=Shape(name); W_,H_=(1600,900) if name=='wide' else (900,1600); N=336; step=int(sys.argv[2]) if len(sys.argv)>2 else 1
a,b=.25,2.; S=lambda t:1-((1-t)**3)*(a/3+b/12*(1+3*t))/(a/3+b/12)   # already under way as the portal lets go, and slower and slower down to a stand
assert abs(S(0))<1e-9 and abs(S(1)-1)<1e-9
rng=np.random.default_rng(4); st=rng.normal(size=(900,3)); st[:,1]=np.abs(st[:,1])*.7+.02; st/=np.linalg.norm(st,axis=1,keepdims=True); br=rng.uniform(.25,.9,900)
lin=lambda c:np.array([int(c[i:i+2],16)/255 for i in (0,2,4)],np.float32)
def sky(M,e):
    inv=np.linalg.inv(M); y=1-(np.arange(H_)+.5)/H_*2; q=np.stack([np.zeros(H_),y,np.full(H_,.5),np.ones(H_)],-1)@inv.T; d=q[:,:3]/q[:,3:]-e; up=d[:,1]/np.linalg.norm(d,axis=1); t=np.clip(up/.8,0,1); t=(t*t*(3-2*t))[:,None].astype(np.float32)
    o=np.repeat((lin('15100d')*(1-t)+lin('0c0a14')*t)[:,None],W_,1).copy(); p=st@M[:,:3].T; k=p[:,3]>1e-3; x=(p[k,0]/p[k,3]+1)/2*W_; yy=(1-p[k,1]/p[k,3])/2*H_
    for X,Y,B in zip(x,yy,br[k]):
        if 0<=X<W_ and 0<=Y<H_: cv2.circle(o,(int(X*16),int(Y*16)),int(1.1*16),(float(B),float(B),float(B*.96)),-1,cv2.LINE_AA,4)
    return o
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W_}x{H_}','-r','60','-i','-','-c:v','libx264','-preset','veryfast','-crf','6','-pix_fmt','yuv444p',f'{name}.mkv'],stdin=subprocess.PIPE)
keep=None; t0=time.time()
for i in range(0,N,step):
    at=S(i/(N-1))*(s.n-1); k=min(s.n-2,int(at)); M,e=s.camera(at); near=np.clip((at-(s.n-7))/4.5,0,1); near=near*near*(3-2*near)
    v,_=s.view(M,e,k,k+1,at-k,W_,H_,near=near); g=cv2.cvtColor(np.sqrt(v[...,:3]).astype(np.float32),cv2.COLOR_RGB2GRAY); L=cv2.Laplacian(g,cv2.CV_32F).std()
    keep=L if keep is None else max(L,keep*.985+L*.015); rgb=v[...,:3].astype(np.float32); am=min(.9,max(0,(keep/L-1)*1.1)); 
    if am>.01: rgb=np.clip(rgb+am*(rgb-cv2.GaussianBlur(rgb,(0,0),1.1)),0,1)
    o=rgb+(1-v[...,3:].astype(np.float32))*sky(M,e); ff.stdin.write((np.clip(o,0,1)*255+.5).astype(np.uint8).tobytes())
    if i%24==0: print(i,round(float(at),2),round(float(L)*1000),round(am,2),round(time.time()-t0),flush=True)
ff.stdin.close(); ff.wait(); print('BUID')
