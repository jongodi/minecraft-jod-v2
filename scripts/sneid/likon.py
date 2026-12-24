# 2. Models taken from the town -> likon.pkl: the lanterns, the campfire and the like, as the map has them, for the rooms
import numpy as np, re, pickle, collections
from efni import NAME, T
z=np.load('baer.npz'); P,U,M,C,L,K=[z[k] for k in 'PUMCLK']; q=P[:,0]+(P[:,1]+P[:,2])*np.where(K==0,.5,1/3)[:,None]; n=np.cross(P[:,1],P[:,2]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; w=np.floor(q-n*1e-3).astype(int)
key=(w[:,0]+8)+(w[:,2]+8)*600+(w[:,1]+70)*600*600; o=np.argsort(key,kind='stable'); ks,st=np.unique(key[o],return_index=True); en=np.append(st[1:],len(o))
nm=np.array([re.sub('^minecraft:(block/)?','',n_) for n_ in NAME])
def find(rx,need=None,limit=99999):
    """every different block whose textures include one that fits; how often it is met"""
    ids=np.flatnonzero([bool(re.search(rx,k)) for k in nm]); hit=np.unique(key[np.isin(M,ids)]); out=collections.OrderedDict(); cnt=collections.Counter()
    for k in hit[:limit]:
        i=np.searchsorted(ks,k); ix=o[st[i]:en[i]]; c0=w[ix[0]]; p=P[ix].copy(); p[:,0]-=c0; sig=(tuple(sorted(set(nm[M[ix]]))),np.round(p[np.lexsort(p[:,0].T)],2).tobytes()); cnt[sig]+=1
        if sig not in out: out[sig]=(p,U[ix],M[ix],C[ix],K[ix],c0)
    return [(cnt[s],s[0],out[s]) for s in sorted(out,key=lambda s:-cnt[s])]
# what the rooms use: by a texture of it, and how many different ones
WANT={'lantern':('^lantern$',3),'campfire':('^campfire_fire',1),'candle':('candle_lit',1),'pot':('flower_pot',2),'bench':('crafting_table_front',1),'cobweb':('^cobweb',1)}
R={}
for k,(rx,m) in WANT.items():
    r=[x for x in find(rx) if len(x[2][0])>1]; r.sort(key=lambda x:(-min(len(x[2][0]),160)-min(x[0],30)*2)); R[k]=[x[2] for x in r[:m]]
# the one in town has flowers standing about it: only what is the fire's own comes along
R['campfire']=[tuple(a[np.array(['campfire' in nm[t] or nm[t].endswith('_log') or nm[t].endswith('_log_top') for t in c[2]])] for a in c[:5])+tuple(c[5:]) for c in R['campfire']]
pickle.dump(R,open('likon.pkl','wb')); print({k:len(v) for k,v in R.items()})
