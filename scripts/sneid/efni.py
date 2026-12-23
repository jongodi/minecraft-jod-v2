# 5. What every block of the town is -> kubbar.bin: a colour and a material for each, with the trees,
# the lamp posts and the flowers put back into their own shapes. The map's top view gives each block's
# own average colour, so the tops are known for what they are; a wall is what the stills saw, snapped
# to the blocks its building is made of. The materials' pictures are drawn in aferd.py.
import os
HERE=os.path.dirname(os.path.abspath(__file__))
import numpy as np, cv2
from scipy import ndimage as nd
from aferd import M
W,D,NY,Y0=396,286,262,56
f=open('town.bin','rb'); np.fromfile(f,np.int32,2); H,G,B=[np.fromfile(f,np.int32,W*D).reshape(D,W) for _ in range(3)]; K,L=[np.fromfile(f,np.uint8,W*D).reshape(D,W) for _ in range(2)]; col=np.fromfile(f,np.uint8,W*D*3).reshape(D,W,3); raw=col; col=np.minimum(col,np.array([236,234,228],np.uint8))   # white is paint, not light
C=np.fromfile('carve.bin',np.uint8).reshape(D,W,NY,4)
hx=lambda s:np.array([int(s[i:i+2],16) for i in (0,2,4)],np.float32)
TOPS=[('638763',M.GRASS),('698757',M.GRASS),('63875d',M.GRASS),('758751',M.GRASS),('6b8b4b',M.GRASS),('636951',M.DIRT),('5d6351',M.DIRT),('6f6f57',M.DIRT),('51572d',M.MOSS),('758d39',M.MOSS),('6f8d39',M.MOSS),
 ('c3995d',M.PATH),('f9e1b7',M.SAND),('cfc399',M.SAND),('b17b63',M.STONE),('b77b57',M.DIRT),('ab8163',M.MUD),('999999',M.SBRICK),('9f9f9f',M.COBBLE),('8d8d8d',M.SBRICK),('878d81',M.SBRICK),('757b75',M.SBRICK),('7b8175',M.COBBLE),
 ('575d5d',M.TILE),('5d5d5d',M.TILE),('636363',M.TILE),('4b4b4b',M.TILE),('7b5d39',M.PLANK),('75512d',M.PLANK),('7b5721',M.PLANK),('87693f',M.PLANK),('c99f63',M.PLANK),('4b3327',M.PLANK),('513f21',M.PLANK),('93453f',M.PLANK),('338181',M.PLANK),('8d572d',M.PLANK),('d5936f',M.SMOOTH),
 ('b17563',M.BRICK),('b77563',M.BRICK),('ab7563',M.BRICK),('63b799',M.COPPER),('63b18d',M.COPPER),('2d4545',M.SBRICK),('ffffff',M.SMOOTH),('fffff9',M.SMOOTH),('c9c3c3',M.SMOOTH),('bdcfd5',M.SMOOTH),('6f99ab',M.SMOOTH),('93abc9',M.SMOOTH),
 ('ffab51',M.SHROOM),('ab9f9f',M.PETALS),('8d9f69',M.WILD),('3f633f',M.LEAF),('4b6f4b',M.LEAF),('456945',M.LEAF),('75b115',M.WOOL),('45cfff',M.WOOL),('ffa5c9',M.WOOL),('15abb1',M.WOOL),('e151d5',M.WOOL),('ffe727',M.WOOL),('ff930f',M.WOOL),('c9332d',M.WOOL)]
tc=np.array([hx(a) for a,_ in TOPS]); tm=np.array([b for _,b in TOPS],np.uint8)
d2=((raw[:,:,None].astype(np.float32)-tc)**2*[1,1.2,1]).sum(-1); near=d2.argmin(-1); top=tm[near]; off=np.sqrt(d2.min(-1))
sat=(col.max(-1).astype(int)-col.min(-1)); green=(col[...,1]>=col[...,0]+4)&(col[...,1]>col[...,2]+4)
top=np.where(off>34,np.where(green,M.GRASS,np.where(sat>110,M.WOOL,M.SMOOTH)),top).astype(np.uint8)
build=K>=10
# a roof the first pass took for a crown: copper, or moss laid in planes
lb,n=nd.label(K==2); flat=np.zeros(H.shape)
for a,b in ((0,1),(1,0),(0,-1),(-1,0)): flat+=np.abs(H-np.roll(H,(a,b),(0,1)))<=1
cop=(top==M.COPPER)|(top==M.PLANK)|(top==M.WOOL)&(col[...,2]>120); build|=(K==2)&cop
for x,z,w,d in ((262,236,68,34),(318,212,18,20),(352,252,16,22),(372,270,16,16),(338,226,14,18)): # the greenhouse and its mossy neighbours
    s=np.s_[z:z+d,x:x+w]; build[s]|=(K[s]==2)&(H[s]>G[s]+3)
top=np.where(build&np.isin(top,(M.GRASS,M.LEAF)),M.MOSS,top)
leaf=(K==2)&~build
leaf&=~((col[...,1]>165)&(col[...,2]<60))   # the lime pillars are not trees
wat=K==1; g=np.where(wat,62,np.minimum(G,H)); g0=g.copy()

RGB=C[...,:3].copy(); T=np.zeros((D,W,NY),np.uint8); y=np.arange(NY)[None,None]+Y0
under=y<=g[...,None]
# ---- the ground: what stands one block proud of its neighbours is lying on it ----
land=(K==0)|(leaf&(H-G<=2))
low=nd.minimum_filter(np.where(wat,62,np.where(land,H,999)),5); med=nd.median_filter(np.where(land|wat,H,62),7); base=np.where(land,np.minimum(H,np.maximum(low,med)),H)
bump=land&(H>base)&(H-base<=2)
flora=land&np.isin(top,(M.PETALS,M.WILD)); tuft=bump&~flora&green
ground=np.where(bump&(flora|green),base,np.where(land,H,g))
gt=np.where(flora,top,np.where(land,top,M.STONE)).astype(np.uint8)
gt=np.where(land&np.isin(top,(M.LEAF,M.MOSS))&(H-G<=2)&~build,M.GRASS,gt)
# grass takes the meadow's colour round it, not the flower's
gr=land&(gt==M.GRASS)&~bump; wgt=nd.gaussian_filter(gr.astype(np.float32),3)+1e-4
mead=np.stack([nd.gaussian_filter(np.where(gr,col[...,i],0).astype(np.float32),3)/wgt for i in range(3)],-1); mead=np.where((wgt>.02)[...,None],mead,hx('638763'))
gc=np.where((gt==M.GRASS)[...,None],mead*.65+np.where(gr[...,None],col,mead)*.35,col.astype(np.float32)); gc=np.where(np.isin(gt,(M.PETALS,M.WILD))[...,None],mead,gc)
gm=np.isin(gt,(M.GRASS,M.PETALS,M.WILD)); lum=gc.mean(-1,keepdims=True); gc=np.where(gm[...,None],lum+(gc-lum)*1.35,gc)
# what is under a building or a tree
no=~land&~wat; ix=nd.distance_transform_edt(no|bump,return_distances=False,return_indices=True); gt=np.where(no,np.where(build,M.STONE,M.GRASS),gt); gc=np.where(no[...,None],np.where(build[...,None],hx('999999'),mead),gc)
# ---- buildings: the carved shape, without the crumbs and the notches ----
solid=(C[...,3]>0)&(y>g0[...,None])&(y<=H[...,None])&(~land|build)[...,None]
b3=(build|(K==4)|(K==5))[...,None]; cap=y<=H[...,None]; s=solid&b3
for _ in range(2):
    p=np.pad(s,1); a=((p[1:-1,:-2,1:-1]&p[1:-1,2:,1:-1])|(p[:-2,1:-1,1:-1]&p[2:,1:-1,1:-1])); s|=a&b3&cap&~under
    p=np.pad(s|under,1); s|=p[1:-1,1:-1,:-2]&(p[1:-1,1:-1,2:]|np.pad(p,1)[2:-2,2:-2,4:])&b3&cap&~under   # nor a crack one or two blocks high
hole=b3&cap&~under&~s; lab,n=nd.label(hole); sz=np.bincount(lab.ravel()); s|=hole&(sz[lab]<70)
# and nothing hangs in the air by a thread
lab,n=nd.label(s|under); sz=np.bincount(lab.ravel()); ok=np.zeros(n+1,bool); ok[np.unique(lab[...,0])]=True; ok|=sz>400; ok[0]=False; fl=(K==4)|(K==5); s&=ok[lab]|fl[...,None]
# lamp posts, poles and signs: a slim thing on the ground is a post with what it carries
lb,n=nd.label(build&(H-g0<=14)); ar=np.bincount(lb.ravel()); small=(ar[lb]<=9)&(lb>0); hi=nd.maximum(H,lb,np.arange(n+1)); cen=np.zeros(H.shape,bool)
for i in np.unique(lb[small]):
    zz,xx=np.where(lb==i); q=np.argmin((zz-zz.mean())**2+(xx-xx.mean())**2-np.where(H[zz,xx]==hi[i],.4,0)); cen[zz[q],xx[q]]=True
s&=~small[...,None]
# ---- walls ----
r=RGB.astype(np.float32); seen=(C[...,3]>0)&s; topm=s&(y==H[...,None])
kern=(.8,.8,.9); w_=(seen&~topm).astype(np.float32); den=nd.gaussian_filter(w_,kern)+1e-3; sm=np.clip(np.stack([nd.gaussian_filter(r[...,i]*w_,kern)/den for i in range(3)],-1)*1.5,0,255)   # BlueMap draws a side that faces west or east at six tenths of the light a top gets
WALL=[('999999',M.SBRICK),('5d5d5d',M.TILE),('7b5d39',M.PLANK),('4b3327',M.LOG),('c99f63',M.PLANK),('b17563',M.BRICK),('93453f',M.PLANK),('f3eee4',M.SMOOTH),('d9cdb4',M.SMOOTH),('7b8175',M.SBRICK),('63b799',M.COPPER),('338181',M.PLANK),('e6d6a6',M.SAND),('ab8163',M.MUD),('5f7f4b',M.LEAF),('c3bdb8',M.SMOOTH),('b9b9b5',M.SBRICK),('a8332c',M.SMOOTH),('9a4b5f',M.SMOOTH),('cf7a30',M.SMOOTH)]
wc=np.array([hx(a) for a,_ in WALL]); wm=np.array([b for _,b in WALL],np.uint8)
lab8=lambda a:cv2.cvtColor((np.clip(a,0,255)/255).astype(np.float32).reshape(-1,1,3),cv2.COLOR_RGB2LAB).reshape(a.shape)
wl=lab8(wc); idx=np.argwhere(s&~topm); q=lab8(sm[tuple(idx.T)]); e=((q[:,None]-wl)*[.75,1.25,1.25]); cost=(e**2).sum(-1)**.5
# each building keeps to the blocks its roofs show, and the plain ones
bl,n=nd.label(nd.binary_dilation(build)&build); use=np.zeros((n+1,len(WALL)),np.float32); tl=lab8(col.astype(np.float32)); dt=np.sqrt((((tl[:,:,None]-wl)*[.75,1.25,1.25])**2).sum(-1)); cl=dt.argmin(-1)
for i in range(len(WALL)): use[:,i]=np.bincount(bl.ravel(),((cl==i)&(dt.min(-1)<14)).ravel().astype(float),n+1)
use/=np.maximum(np.bincount(bl.ravel(),minlength=n+1)[:,None],1); pen=np.where(use>.02,0,9.); pen[:,[0,3]]=np.minimum(pen[:,[0,3]],3); pen[:,14]=14; pen[:,16]=0; pen[:,[7,8]]=np.minimum(pen[:,[7,8]],3); pen[:,17:]=5
cost+=pen[bl[idx[:,0],idx[:,1]]]
pr=np.exp(-cost/7); pr/=pr.sum(-1,keepdims=True); vol=np.zeros((D,W,NY),np.float32); mask=np.zeros_like(vol); mask[tuple(idx.T)]=1
best=np.zeros((D,W,NY),np.float32); pick=np.zeros((D,W,NY),np.uint8)
UP,ALONG=(3,3,11),(11,11,3); nu,na=[nd.uniform_filter(mask,k)+1e-3 for k in (UP,ALONG)]
def ask(): return np.maximum(nd.uniform_filter(vol,UP)/nu,nd.uniform_filter(vol,ALONG)/na)   # up the wall or along it, whichever is surer: what is built is built in straight lines
for i in range(len(WALL)):
    vol[:]=0; vol[tuple(idx.T)]=pr[:,i]; v=ask(); m=v>best; best[m]=v[m]; pick[m]=i
hist=np.zeros((n+1,len(WALL))); np.add.at(hist,(bl[idx[:,0],idx[:,1]],pick[tuple(idx.T)]),1)
rank=np.argsort(np.argsort(-hist,1),1); keep=(rank<4)&(hist>.05*hist.sum(1,keepdims=True)); keep[np.arange(n+1),hist.argmax(1)]=True
best[:]=0
for i in range(len(WALL)):
    ok_=keep[bl[idx[:,0],idx[:,1]],i]; vol[:]=0; vol[tuple(idx.T)]=pr[:,i]*ok_
    v=ask(); m=v>best; best[m]=v[m]; pick[m]=i
# a patch of a few blocks in a wall is a misreading: it takes after what is round it
del vol,best,r,w_,den,nu,na; wa=mask>0
for _ in range(2):
    bad=np.zeros_like(wa)
    for i in np.unique(pick[wa]): lb2,_n=nd.label((pick==i)&wa,np.ones((3,3,3))); bad|=(lb2>0)&(np.bincount(lb2.ravel())[lb2]<60); del lb2
    ix2=nd.distance_transform_edt(~(wa&~bad),return_distances=False,return_indices=True); q=tuple(a[bad] for a in ix2); del ix2; pick[bad]=pick[q]
# and a panel in a flat wall has corners: what fills most of its own rectangle fills all of it
airy=~(s|under); face=wa&(np.pad(airy,((0,0),(1,0),(0,0)))[:,:-1]|np.pad(airy,((0,1),(0,0),(0,0)))[1:]); del airy; todo=[]
for i in np.unique(pick[wa]):
    lb2,_n=nd.label((pick==i)&face,np.ones((3,3,3))); sz2=np.bincount(lb2.ravel())
    for n_,o in enumerate(nd.find_objects(lb2),1):
        d_=[a.stop-a.start for a in o]; ax_=0 if d_[0]<=3 else 1 if d_[1]<=3 else -1
        if ax_<0 or min(d_[1-ax_],d_[2])<4 or sz2[n_]>900: continue
        flat2=(lb2[o]==n_).any(ax_); wall2=face[o].any(ax_)
        if .55<flat2.sum()/flat2.size<.97 and wall2.mean()>.9: todo.append((sz2[n_],i,o))
    del lb2
for _s,i,o in sorted(todo,key=lambda t:-t[0]): pick[o][face[o]]=i
print('panels squared',len(todo))
base_=wc[pick]; ls=sm.mean(-1); lb_=base_.mean(-1); k=np.clip(ls/np.maximum(lb_,1),.85,1.12); wall=np.clip(base_*(.85+.15*k)[...,None],0,255)
RGB[s&~topm]=wall[s&~topm]; T[s&~topm]=wm[pick][s&~topm]
RGB[topm]=np.repeat(col[:,:,None],NY,2)[topm]; T[topm]=np.repeat(top[...,None],NY,2)[topm]
# under a roof's edge its own planks or tiles go on for a block
for a in (M.PLANK,M.TILE,M.BRICK,M.COPPER,M.WOOL,M.SMOOTH,M.MOSS): 
    m=s&(y==H[...,None]-1)&(top==a)[...,None]&build[...,None]; RGB[m]=np.repeat(col[:,:,None],NY,2)[m]; T[m]=a
# a roof comes down in steps of its own blocks: the side of a step is roof as far as the next one down
roof=build&np.isin(top,(M.PLANK,M.TILE,M.BRICK,M.COPPER,M.WOOL,M.SMOOTH,M.MOSS,M.SBRICK,M.STONE))
for dz,dx in ((0,1),(0,-1),(1,0),(-1,0)):
    Hn,tn,rn,cn=[np.roll(a_,(dz,dx),(0,1)) for a_ in (H,top,roof,col.astype(int))]; step=roof&rn&(tn==top)&(np.abs(cn-col).max(-1)<26)&(H-Hn>1)&(H-Hn<=5)
    m=s&step[...,None]&(y>Hn[...,None])&(y<H[...,None]); RGB[m]=np.repeat(col[:,:,None],NY,2)[m]; T[m]=np.repeat(top[...,None],NY,2)[m]
own={}
for l in open(os.path.join(HERE,'hus.txt')):
    q=l.split('#')[0].split()
    if not q: continue
    x,z,w,d,a=map(int,q[1:6]); sl=np.s_[z:z+d,x:x+w]; ss=s[sl]&(y>g0[sl][...,None]); wy=np.broadcast_to(y,ss.shape); done=own.setdefault((x,z),np.zeros(ss.shape,bool)); cl_,t_=RGB[sl],T[sl]
    if q[0]=='box': m=ss&~done&(wy>=a)&(wy<=int(q[6])); cl_[m]=hx(q[8]); t_[m]=getattr(M,q[7]); done|=m
    if q[0]=='viti': # how the stripes lie is asked of the stills: the turn and the height that fit what they saw best
        m=ss&(wy>=a)&(wy<=int(q[6])); zz,xx,yy=np.nonzero(m); hh=H[sl]; cz,cx=[c_.mean() for c_ in np.nonzero(hh>=hh.max()-25)]; th=np.arctan2(zz-cz,-(xx-cx)); Y_=yy+Y0
        e=sm[sl][m]; red=(e[:,0]-e[:,1:].mean(1))-e.mean(1)*.25; red-=red.mean(); west=(xx<cx)
        fit=max((float((red[west]*np.sign(np.sin(2*np.pi*(Y_[west]/p-n_*th[west]/(2*np.pi)+f_)))).mean()),p,n_,f_) for p in np.arange(9,24,.5) for n_ in (-2,-1,0,1,2) for f_ in np.arange(0,1,.05)); print('the stripes of the lighthouse',fit)
        _,p,n_,f_=fit; on=np.sin(2*np.pi*(Y_/p-n_*th/(2*np.pi)+f_))>0; cl_[zz,xx,yy]=np.where(on[:,None],hx(q[8]),hx(q[9])); t_[m]=getattr(M,q[7]); done|=m
    if q[0]=='klukka': clock=(x,z,w,d,a)
x,z,w,d,a=clock; hh=np.where(H[z:z+d,x:x+w]>=H[z:z+d,x:x+w].max()-9,1,0); zz,xx=np.nonzero(hh); x0,x1,z0,z1=x+xx.min(),x+xx.max(),z+zz.min(),z+zz.max(); print('clock tower',x0,x1,z0,z1)
for u in range(-3,4):
    for v in range(-3,4):
        rr=np.hypot(u,v); zc=(z0+z1+1)//2+u; q=np.nonzero(s[zc,x0-1:x1+1,a+v-Y0])[0]
        if rr>3.7 or not len(q): continue
        i_=(zc,x0-1+q[0],a+v-Y0); RGB[i_]=hx('3a3032') if (u==0 and 0<=v<=2) or (v==0 and 0<=u<=1) else hx('f1ead6'); T[i_]=M.SMOOTH
marks=np.zeros(H.shape,bool)
for (x,z),d_ in own.items(): marks[z:z+d_.shape[0],x:x+d_.shape[1]]|=d_.any(-1)
pane=(C[...,3]==2)&s&~topm&~marks[...,None]; T[pane]=M.PANE; RGB[pane]=hx('9fc3d8')
f4=(K==4)[...,None]&s; T[f4&~topm]=M.WOOL
RGB[f4&~topm]=C[...,:3][f4&~topm]
# ---- the ground, laid in ----
for d in range(0,3):
    m=(y==(ground-d)[...,None])&(~wat)[...,None]&~s; T[m]=np.repeat((gt if d==0 else np.where(np.isin(gt,(M.SAND,)),M.SAND,M.DIRT))[...,None],NY,2)[m]
    cc=np.repeat((gc if d==0 else np.where((gt==M.SAND)[...,None],col,hx('8a6242'))).astype(np.uint8)[:,:,None],NY,2); RGB[m]=cc[m]
T[(y<=(ground-3)[...,None])&(~wat)[...,None]&(T==0)]=255   # the rock's own (sneid.c)
# small plants, some as tall grass, a few in flower
rng=np.random.default_rng(7); pl=np.zeros(H.shape,np.uint8); rr=rng.random(H.shape)
pl[tuft&(rr<.8)]=M.TUFT; pl[flora&(rr<.16)]=M.BLOOM; pl[gr&(rr>.985)]=M.TUFT
tone=np.array([hx(c) for c in ('f7b7d6','ffd84a','fff4e4','e8503c','b58cf0','f7b7d6')]); pc=np.where((pl==M.BLOOM)[...,None],tone[rng.integers(0,6,H.shape)],mead*.95)
zz,xx=np.where((pl>0)&(~wat)); yy=ground[zz,xx]+1-Y0; fr=T[zz,xx,yy]==0; T[zz[fr],xx[fr],yy[fr]]=pl[zz[fr],xx[fr]]; RGB[zz[fr],xx[fr],yy[fr]]=pc[zz[fr],xx[fr]]
# the posts
for z,x in np.argwhere(small):
    h_=H[z,x]; a=max(ground[z,x],g0[z,x])
    if cen[z,x]:
        for v in range(a+1,h_): T[z,x,v-Y0]=M.POST; RGB[z,x,v-Y0]=hx('6d4f2e')
    T[z,x,h_-Y0]=top[z,x] if top[z,x] not in(M.GRASS,M.DIRT) else M.PLANK; RGB[z,x,h_-Y0]=col[z,x]
    if not cen[z,x] and h_-a>2 and L[z,x]>9: T[z,x,h_-1-Y0]=M.LANTERN; RGB[z,x,h_-1-Y0]=hx('ffb552')
# ---- trees: a crown, open below, on a trunk ----
hf=nd.gaussian_filter(np.where(leaf,H,G).astype(np.float32),.8); pk=(nd.maximum_filter(hf,5)==hf)&leaf&(H-g0>=4)
mk,n=nd.label(pk); lt=leaf&(H-g0>=3); dist,ix=nd.distance_transform_edt(mk==0,return_indices=True); own=mk[ix[0],ix[1]]
ht=np.zeros(n+1); gd=np.zeros(n+1); 
if n: ht[1:]=nd.maximum(H,mk,np.arange(1,n+1)); gd[1:]=nd.median(g0,mk,np.arange(1,n+1))
tall=ht[own]-g0; bot=g0+np.clip(np.round(tall*.42-np.minimum(dist,4)*.35),1,9).astype(np.int32); bot=np.minimum(bot,H-1)
cr=lt[...,None]&(y<=H[...,None])&(y>=np.maximum(bot,H-6-(rng.random(H.shape)*2).astype(int))[...,None])&~s
bush=leaf&~lt&(H>g0); cr|=bush[...,None]&(y<=H[...,None])&(y>g0[...,None])
rag=rng.random(cr.shape,dtype=np.float32); edge=cr&~(np.pad(cr,1)[1:-1,1:-1,:-2]); cr&=~(edge&(rag<.35)&lt[...,None])
lc=np.stack([nd.uniform_filter(np.where(leaf,col[...,i],0).astype(np.float32),3)/np.maximum(nd.uniform_filter(leaf.astype(np.float32),3),.1) for i in range(3)],-1); lu=lc.mean(-1,keepdims=True); lc=np.clip(lu+(lc-lu)*1.3,0,255)*1.12
T[cr]=M.LEAF; RGB[cr]=np.repeat(np.clip(lc,0,255).astype(np.uint8)[:,:,None],NY,2)[cr]
for i in range(1,n+1):
    zz,xx=np.where(mk==i); j=len(zz)//2; z,x=zz[j],xx[j]; a=g0[z,x]+1-Y0; b=H[z,x]-1-Y0; T[z,x,a:b]=M.LOG; RGB[z,x,a:b]=hx('5d4127')
RGB=RGB.copy(); H2=np.where(T>0,y,0).max(-1)
np.concatenate([RGB,T[...,None]],-1).tofile('kubbar.bin'); ground.astype(np.int32).tofile('jord.bin')
print({k:int((T==v).sum()) for k,v in vars(M).items() if k.isupper()}); print('trees',n,'posts',int(cen.sum()))
