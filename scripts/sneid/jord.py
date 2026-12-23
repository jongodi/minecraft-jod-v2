# 1. The world from above (heimur.npz: colour, height and block light of a thousand blocks square,
# from BlueMap's own top view) -> town.bin: the ground under everything, what each column is, and
# where what hangs in the air begins. Arguments: x z w d out, in blocks from the world's -7500, -9500.
import os
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../')
import numpy as np, cv2, sys
d=np.load(os.path.join(HERE,'heimur.npz')); col,h,l=d['col'],d['h'].astype(np.int32),d['l']
X0,Z0,W,D,out=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
P=24
sl=np.s_[Z0-P:Z0+D+P,X0-P:X0+W+P]
c=col[sl].astype(np.float32); H=h[sl].copy(); L=l[sl]
H=np.clip(H,40,None)
hsv=cv2.cvtColor(col[sl],cv2.COLOR_RGB2HSV)
hue,sat,val=[hsv[...,i].astype(int) for i in range(3)]
water=(hue>100)&(hue<135)&(sat>70)&(H<=63)
# ground: opening that eats buildings, trees and balloons
f=H.astype(np.float32)
f2=np.minimum(f,110)
g=cv2.erode(f2,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(23,23)))
g=cv2.dilate(g,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
g=np.minimum(cv2.GaussianBlur(g,(0,0),3),f)
g=np.maximum(np.round(g),62).astype(np.int32)
green=(hue>32)&(hue<88)&(sat>45)
leaf=green&(H>g+1)
kind=np.zeros(H.shape,np.uint8)     # 0 ground 1 water 2 leaf 3 building 4 floating
kind[water]=1; kind[leaf&~water]=2; kind[(H>g+1)&~leaf&~water]=3
lo=np.where(kind==3,g,0)
# floating: high components far over the ground
fl=(H>g+34)&(H>104)
n,lab,st,_=cv2.connectedComponentsWithStats(fl.astype(np.uint8),connectivity=8)
bottom=g.copy()
for i in range(1,n):
    m=lab==i; a=st[i,4]
    cx,cz=st[i,0]+st[i,2]/2-P+X0,st[i,1]+st[i,3]/2-P+Z0
    if any(abs(cx-u)<14 and abs(cz-v)<14 for u,v in ((684,442),(845,681),(746,790))): continue
    if a<12: H[m]=g[m]; kind[m]=0; continue
    rim=np.percentile(H[m],6)
    w,hh=st[i,2],st[i,3]
    roundish=a/(w*hh)>.6 and 8<w<40 and 8<hh<40
    if cx<512 and cz<607 or cx<533 and cz<470: continue
    kind[m]=4
    if a>1100 and 160<rim<200:
        dist=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,3)[m]; kind[m]=5; bottom[m]=np.round(rim-16-dist*1.7); print('hus',rim); continue
    bottom[m]=np.maximum((2*rim-H[m] if roundish else np.minimum(rim,H[m])-3-(cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,3)[m]*0.9)),g[m]+8)
    print('float',i,st[i],int(rim),roundish)
if X0==476:  # the stub of a mountain that stands outside the cut
    s0=np.s_[P:P+50,P:P+62]; m=np.zeros(H.shape,bool); m[s0]=H[s0]>80; m[P:P+40,P:P+40]|=H[P:P+40,P:P+40]>63; m[(kind==5)]=False; H[m]=62; g[m]=62; kind[m]=1; c[m]=np.median(c[kind==1],0)*np.random.default_rng(1).uniform(.96,1.04,(m.sum(),1))
g[kind==5]=62   # under the floating house is the lake
# colours: BlueMap's lowres is dim, lift it towards the game's daylight
c=c/255
c=np.clip(c,0,1)**0.86*1.10
lum=c.mean(-1,keepdims=True); c=lum+(c-lum)*1.12
c[kind==1]=c[kind==1]*0.62+np.array([.16,.36,.62])*0.42
c=np.clip(c,0,1)
# what a building's walls are made of, from its roof
b=(kind==3).astype(np.uint8); n,lab,st,_=cv2.connectedComponentsWithStats(b,connectivity=4)
hs=cv2.cvtColor((c*255).astype(np.uint8),cv2.COLOR_RGB2HSV)
q=(np.arange(H.shape[0])[:,None]//26)*997+(np.arange(H.shape[1])[None]//26)
key=lab*100000+q; u,inv=np.unique(key[b>0],return_inverse=True)
S=np.bincount(inv,hs[...,1][b>0].astype(float))/np.bincount(inv); Hu=np.zeros(len(u)); 
hv=hs[...,0][b>0]; ss_=hs[...,1][b>0]; order=np.argsort(inv,kind='stable'); sp=np.split(order,np.cumsum(np.bincount(inv))[:-1])
cls=np.zeros(len(u),np.uint8)
for i,o in enumerate(sp):
    m=ss_[o]>50; hh=np.median(hv[o][m]) if m.sum()>len(o)*.35 else -1
    cls[i]=11 if hh<0 else 13 if 70<hh<105 else 12 if (hh<6 or hh>165) and i%3 else 10
kind[b>0]=cls[inv]
s=np.s_[P:P+D,P:P+W]
hdr=np.array([W,D],np.int32)
with open(out,'wb') as fo:
    fo.write(hdr.tobytes())
    for a,t in ((H,np.int32),(g,np.int32),(bottom,np.int32),(kind,np.uint8),(L,np.uint8),((c*255).astype(np.uint8),np.uint8)): fo.write(np.ascontiguousarray(a[s]).astype(t).tobytes())
print(W,D,[(k,int((kind[s]==k).sum())) for k in (0,1,2,4,5,10,11,12,13)],H[s].max(),g[s].max())
