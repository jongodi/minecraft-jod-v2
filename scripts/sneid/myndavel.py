# The camera, one for each cut: a long lens, looking a little down on the near corner. Everything that has to know
# where something of the block falls in the picture asks here, and the page is told the same numbers (ut.py, rum.ts).
import numpy as np, math
# fov: from top to bottom, degrees; hh: how many blocks from the middle to the top, at the distance of t; pw ph: the
# picture in units of its own, a block at that distance; a b: the block's corners; sky: how high the clouds lie
G=40; Y0=112
CAM={'breid':dict(fov=30,yaw=48,pit=25.5,hh=219,t=(229,123,139),pw=480,ph=384,a=(G+20,Y0-60,4),b=(G+380,Y0+58,282),sky=-52,lava=[((G+4,60,z),95.) for z in (130,175,215,255)]),
     'mjo':dict(fov=30,yaw=47,pit=26,hh=131,t=(141,115,86),pw=240,ph=240,a=(G+30,Y0-60,4),b=(G+196,Y0+58,152),sky=-52,lava=[((G+14,60,z),80.) for z in (30,68)])}
def eye(cut):
    c=CAM[cut]; y,p=math.radians(c['yaw']),math.radians(c['pit']); d=c['hh']/math.tan(math.radians(c['fov']/2)); F=(math.sin(y)*math.cos(p),-math.sin(p),-math.cos(y)*math.cos(p)); return [c['t'][i]-F[i]*d for i in range(3)]
def axes(cut):
    e=np.array(eye(cut)); F=np.array(CAM[cut]['t'],float)-e; F/=np.linalg.norm(F); R=np.cross(F,[0,1,0]); R/=np.linalg.norm(R); return e,F,R,np.cross(R,F)
def mynd(cut,p):
    """where a point of the scene falls, in the picture's own units from its upper left corner"""
    c=CAM[cut]; e,F,R,U=axes(cut); v=np.asarray(p,float)-e; d=v@F; k=c['ph']/2/math.tan(math.radians(c['fov']/2)); return np.stack([c['pw']/2+(v@R)/d*k,c['ph']/2-(v@U)/d*k],-1)
