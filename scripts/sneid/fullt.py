# 3. The long render: the block in each cut, by day, at sunset and at night (its sky is himinn.py's), by the camera in myndavel.py. P and S are how many pixels to a block and how many samples along each side of one.
import math, os, subprocess, sys
from myndavel import CAM, eye
P,S=int(os.environ.get('P',16)),int(os.environ.get('S',4))
def ljos(scene,out,w,h,fov,e,t,ss,**env): subprocess.run(['./ljos',scene,out,str(w),str(h),str(-fov),*[f'{v:.4f}' for v in (*e,*t)],str(ss)],check=True,env=dict(os.environ,**{k:str(v) for k,v in env.items()}))
def kubbur(cut):
    c=CAM[cut]; d=c['hh']/math.tan(math.radians(c['fov']/2)); ljos(cut+'.bin','sn/'+cut,c['pw']*P,c['ph']*P,c['fov'],eye(cut),c['t'],S,FOG=.00013,FOG0=d-230,HRAUN=1)
if __name__=='__main__':
    for a in sys.argv[1:]: kubbur(a)
