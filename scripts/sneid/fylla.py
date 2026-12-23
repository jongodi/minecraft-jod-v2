# 4. The carved town -> carve.bin: a colour for every block, seen or not, and the panes that are lit at night.
import os
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../')
import numpy as np, sys
from scipy import ndimage as nd
W,D,NY,Y0=396,286,262,56
raw=np.fromfile('rista/ut.bin',np.uint8); N=W*D*NY
S=raw[:N].reshape(D,W,NY); C=raw[N:].reshape(D,W,NY,4)
f=open('town.bin','rb'); np.fromfile(f,np.int32,2); H,G,B=[np.fromfile(f,np.int32,W*D).reshape(D,W) for _ in range(3)]; K,L=[np.fromfile(f,np.uint8,W*D).reshape(D,W) for _ in range(2)]; col=np.fromfile(f,np.uint8,W*D*3).reshape(D,W,3)
y=np.arange(NY)[None,None]+Y0
seen=C[...,3]>=2
solid=S>0
g=np.where(K==1,62,G); g=np.minimum(g,H)
above=(y>g[...,None])&(y<=H[...,None])
leaf=(K==2)[...,None]
# under a crown nobody looked: air, save the crown itself
t=H-g
crown=y>=np.where(t>5,H-4,g+1+(t>3))[...,None]
keep=solid&above&(~leaf|seen|crown)
# crumbs the carving left hanging in the air
base=(y<=g[...,None]); lab,n=nd.label(keep|base,np.ones((3,3,3))); size=np.bincount(lab.ravel()); grounded=np.unique(lab[...,0]); drop=np.ones(n+1,bool); drop[grounded]=False; drop&=size<150; keep&=~drop[lab]
rgb=C[...,:3].astype(np.float32)/255
# the stills are as BlueMap draws them; the same lift as the map's own colours get (prep.py)
rgb=np.clip(rgb,0,1)**.86*1.10; lum=rgb.mean(-1,keepdims=True); rgb=np.clip(lum+(rgb-lum)*1.18,0,1)
top=y==H[...,None]
rgb[top]=(np.repeat(col[:,:,None],NY,2)[top])/255
known=(seen&keep)|(top&above)
walls=seen&keep&~top
ix=nd.distance_transform_edt(~walls,sampling=(1,1,2.2),return_distances=False,return_indices=True)
fill=rgb[ix[0],ix[1],ix[2]]
rgb=np.where((walls|top)[...,None],rgb,fill)
kind=np.where(keep,1,0).astype(np.uint8)
# panes: in the walls of houses, two blocks tall, more where the wall is dark (glass and openings are)
zz,xx,yy=np.meshgrid(np.arange(D),np.arange(W),np.arange(NY),indexing='ij')
wall=keep&~top&(K[...,None]>=10)&(yy+Y0>=g[...,None]+2)&(yy+Y0<H[...,None]-2)
air=~(keep|base); west=np.zeros_like(air); west[:,1:]=air[:,:-1]; south=np.zeros_like(air); south[:-1]=air[1:]
wall&=west|south
hs=lambda a,b,c:((a*73856093)^(b*19349663)^(c*83492791))&1023
u=np.where(west,zz,xx); fl=(yy+Y0-g[...,None]); cell=hs(u//5,fl//5,zz//40+xx//40)
lum_=rgb.mean(-1); dark=lum_<np.minimum(.46,nd.uniform_filter(np.where(keep,lum_,lum_[keep].mean()),7))
pane=wall&(u%5>=2)&(u%5<=3)&(fl%5>=2)&(fl%5<=3)&(cell<np.where(dark,560,260))
kind[pane]=2
gr=(y<=g[...,None])&seen; kind[gr]=1
out=np.concatenate([(np.clip(rgb,0,1)*255).astype(np.uint8),kind[...,None]],-1); out.tofile('carve.bin')
print('blocks over ground',int(keep.sum()),'seen walls',int(walls.sum()),'leaf',int((keep&leaf).sum()))
# the screenshots for the album room
from PIL import Image
S=R+'public/screenshots/'
with open('ljosm.bin','wb') as o:
    for n in ('waterfront','spawn-hill','mushroom-isle','the-castle'):
        im=Image.open(S+n+'.webp').convert('RGB'); w,h=im.size; k=min(w/28,h/16); im=im.crop((int((w-28*k)/2),int((h-16*k)/2),int((w+28*k)/2),int((h+16*k)/2))).resize((28,16),Image.BOX)
        a=np.array(im).astype(float)/255; a=np.clip(a/np.percentile(a,97),0,1)**.8; o.write((a*255).astype(np.uint8).tobytes())
