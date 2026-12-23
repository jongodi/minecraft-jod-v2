# lenda.py wide|tall out.mp4: brings the film down on the very picture the page shows when it lands (public/map-poster.webp),
# which stands a few pixels off the last still: the difference is let in over the last two seconds. Then H.264, for every browser.
import cv2, numpy as np, subprocess, sys
from film import R
name,out=sys.argv[1:3]; W,H=(1600,900) if name=='wide' else (900,1600); ow,oh=(1600,900) if name=='wide' else (720,1280)
c=cv2.VideoCapture(f'{name}.mkv'); N=336; FROM=205
po=cv2.imread(R+'public/map-poster.webp'); s=H/po.shape[0]; po=cv2.resize(po,(round(po.shape[1]*s),H),interpolation=cv2.INTER_AREA); x=(po.shape[1]-W)//2; po=po[:,x:x+W]
def fit(a,b):
    a,b=[cv2.cvtColor(v,cv2.COLOR_BGR2GRAY) for v in(a,b)]; q=cv2.goodFeaturesToTrack(a,1500,.01,8); n,st,_=cv2.calcOpticalFlowPyrLK(a,b,q,None,winSize=(41,41),maxLevel=5); k=st.ravel()==1; M,_=cv2.estimateAffinePartial2D(q[k],n[k],ransacReprojThreshold=1.); return M
l=subprocess.run(['ffmpeg','-loglevel','error','-sseof','-0.03','-i',f'{name}.mkv','-frames:v','1','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True).stdout; last=np.frombuffer(l,np.uint8).reshape(H,W,3)
M=fit(last,po); print(name,'to the still:',M.round(4).tolist())
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','60','-i','-','-vf',f'scale={ow}:{oh}:flags=lanczos:out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','slow','-crf','28' if name=='wide' else '27','-pix_fmt','yuv420p','-profile:v','high','-g','120','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-movflags','+faststart','-an',out],stdin=subprocess.PIPE)
I=np.float64([[1,0,0],[0,1,0]])
for i in range(N):
    ok,f=c.read(); assert ok,i
    t=max(0,(i-FROM)/(N-1-FROM)); t=t*t*t*(t*(6*t-15)+10)
    if t>0: f=cv2.warpAffine(f,I+(M-I)*t,(W,H),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
    if i==N-1: print('left over:',fit(f,po).round(4).tolist())
    ff.stdin.write(cv2.cvtColor(f,cv2.COLOR_BGR2RGB).tobytes())
ff.stdin.close(); ff.wait()
