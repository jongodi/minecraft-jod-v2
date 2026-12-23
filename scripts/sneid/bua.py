# 1. The map's tiles -> baer.npz: quads (origin, two edges, their uv), texture, tint, light; and the textures as one block of texels
import numpy as np, glob, json, base64, io, time
from PIL import Image
from lesa import parse
X0,Z0,W,D=-7500+476-48,-9500+430-48,396+96,286+96
T=json.load(open('town/textures.json')); t0=time.time()
P=[];U=[];M=[];C=[];L=[];K=[]
odd=0
for f in sorted(glob.glob('town/*.prbm')):
    tx,tz=map(int,f.split('/')[1][:-5].split('_')); n,at,g=parse(open(f,'rb').read())
    p=at['position'][0].reshape(-1,3,3).astype(np.float32); uv=at['uv'][0].reshape(-1,3,2); col=at['color'][0].reshape(-1,3,3)[:,0]; bl=at['blocklight'][0].reshape(-1,3)[:,0]; sl=at['sunlight'][0].reshape(-1,3)[:,0]
    mat=np.zeros(n//3,np.int32)
    for m,s,c in g: mat[s//3:(s+c)//3]=m
    off=np.float32([tx*32+2-X0,0,tz*32+2-Z0]); p=p+off
    # pairs of triangles that are one face: A B C, A C D
    N=len(p); a=np.arange(N-1); pair=(p[a,0]==p[a+1,0]).all(-1)&(p[a,2]==p[a+1,1]).all(-1)&(mat[a]==mat[a+1])&(np.abs(p[a,0]+p[a,2]-p[a,1]-p[a+1,2]).max(-1)<2e-3)&(np.abs(uv[a,0]+uv[a,2]-uv[a,1]-uv[a+1,2]).max(-1)<2e-3)
    use=np.zeros(N,np.int8) # 0 alone, 1 first of a pair, 2 second
    i=0
    pr=np.flatnonzero(pair); last=-2; 
    # pairs never chain in practice; keep the ones that start on even steps from the last
    keep=[]; 
    d=np.diff(pr,prepend=-9); 
    if (d==1).any():
        prev=-9
        for q in pr:
            if q>prev+1: keep.append(q); prev=q
        pr=np.array(keep)
    use[pr]=1; use[pr+1]=2; one=np.flatnonzero(use==0); odd+=len(one)
    A=p[pr,0]; e1=p[pr,1]-A; e2=p[pr+1,2]-A; ua=uv[pr,0]; u1=uv[pr,1]-ua; u2=uv[pr+1,2]-ua
    A2=p[one,0]; f1=p[one,1]-A2; f2=p[one,2]-A2; va=uv[one,0]; v1=uv[one,1]-va; v2=uv[one,2]-va
    P.append(np.concatenate([np.stack([A,e1,e2],1),np.stack([A2,f1,f2],1)])); U.append(np.concatenate([np.stack([ua,u1,u2],1),np.stack([va,v1,v2],1)]))
    ix=np.concatenate([pr,one]); M.append(mat[ix].astype(np.uint16)); C.append(col[ix]); L.append(((bl[ix].clip(0,15).astype(np.uint8))<<4)|sl[ix].clip(0,15).astype(np.uint8)); K.append(np.concatenate([np.zeros(len(pr),np.uint8),np.ones(len(one),np.uint8)]))
P=np.concatenate(P);U=np.concatenate(U);M=np.concatenate(M);C=np.concatenate(C);L=np.concatenate(L);K=np.concatenate(K)
c=P[:,0]+(P[:,1]+P[:,2])*np.where(K==0,.5,1/3)[:,None]; inn=(c[:,0]>-1)&(c[:,0]<W+1)&(c[:,2]>-1)&(c[:,2]<D+1); P,U,M,C,L,K=[a[inn] for a in (P,U,M,C,L,K)]
print('faces',len(P),'odd triangles',int(K.sum()),'y',P[:,0,1].min(),P[:,0,1].max(),round(time.time()-t0))
np.savez('baer.npz',P=P.astype(np.float32),U=U.astype(np.float32),M=M,C=C,L=L,K=K)
