# 3. The long render: the block in each cut, by day, at sunset and at night, and the sea of clouds under it, all by
# the same camera (myndavel.py). P and S are how many pixels to a block and how many samples along each side of one.
import math, os, subprocess, sys
import skyjahaf
from myndavel import CAM, eye
P,S=int(os.environ.get('P',16)),int(os.environ.get('S',4))
# how much of the clouds a screen of any shape can see, in the picture's units, and how many pixels to one of them:
# they lie far below, out of focus, so few will do
HAF={'breid':(1240,720,2.5),'mjo':(360,780,3.5)}
def ljos(scene,out,w,h,fov,e,t,ss,**env): subprocess.run(['./ljos',scene,out,str(w),str(h),str(-fov),*[f'{v:.4f}' for v in (*e,*t)],str(ss)],check=True,env=dict(os.environ,**{k:str(v) for k,v in env.items()}))
def kubbur(cut):
    c=CAM[cut]; d=c['hh']/math.tan(math.radians(c['fov']/2)); ljos(cut+'.bin','sn/'+cut,c['pw']*P,c['ph']*P,c['fov'],eye(cut),c['t'],S,FOG=.00013,FOG0=d-230,HRAUN=1)
def haf(cut):
    c=CAM[cut]; W,H,q=HAF[cut]; e,t=skyjahaf.build(cut); fov=2*math.degrees(math.atan(math.tan(math.radians(c['fov']/2))*H/c['ph'])); ljos(f'haf-{cut}.bin','sn/haf-'+cut,round(W*q),round(H*q),fov,e,t,max(2,S-1),BOTN=1,FOG=.0062,FOG0=30); os.remove(f'haf-{cut}.bin')
if __name__=='__main__':
    for a in sys.argv[1:]: (haf if a.startswith('haf-') else kubbur)(a.removeprefix('haf-'))
