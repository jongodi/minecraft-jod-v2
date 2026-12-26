# a scene: faces gathered from here and there, made ready for ljos.c
import numpy as np, ctypes, struct, os
from efni import table, tid, NAME, T
Tx,Texels,Mean=table(); EXTRA={}
lib=ctypes.CDLL(os.path.abspath('net.so')); ptr=lambda a:a.ctypes.data_as(ctypes.c_void_p); lib.grid.restype=ctypes.c_int64
def own(name,a,kind=0,emit=0):
    """a picture of our own, by a name, beside the map's"""
    global Tx,Texels,Mean
    a=np.asarray(a,np.uint8); a=a if a.shape[-1]==4 else np.dstack([a,np.full(a.shape[:2],255,np.uint8)]); t=np.zeros(1,Tx.dtype); t[0]=(len(Texels),a.shape[1],a.shape[0],kind,emit,(0,0)); Tx=np.concatenate([Tx,t]); Texels=np.concatenate([Texels,a.reshape(-1,4)]); EXTRA[name]=len(Tx)-1; return len(Tx)-1
def tx(n): return EXTRA[n] if n in EXTRA else tid(n) if isinstance(n,str) else n
class Svid:
    def __init__(s,GX,GY,GZ,nosky=0): s.G=(GX,GY,GZ); s.P=[];s.U=[];s.M=[];s.C=[];s.K=[];s.lamps=[]; s.nosky=nosky; s.BL=np.zeros((GZ,GX,GY),np.uint8)
    def add(s,P,U,M,C=None,K=None):
        n=len(P); s.P.append(np.asarray(P,np.float32).reshape(n,3,3)); s.U.append(np.asarray(U,np.float32).reshape(n,3,2)); s.M.append(np.broadcast_to(np.asarray(M,np.uint16),(n,)).copy()); s.C.append(np.broadcast_to(np.uint8([255,255,255]) if C is None else np.asarray(C,np.uint8),(n,3)).copy()); s.K.append(np.zeros(n,np.uint8) if K is None else K)
    def lamp(s,p,r,c,lo=None,hi=None): s.lamps.append([*p,r,*c,*(lo or (-1e6,)*3),*(hi or (1e6,)*3)])
    def write(s,f):
        P=np.concatenate(s.P);U=np.concatenate(s.U);M=np.concatenate(s.M);C=np.concatenate(s.C);K=np.concatenate(s.K); GX,GY,GZ=s.G
        o,a,b=P[:,0].astype(np.float64),P[:,1].astype(np.float64),P[:,2].astype(np.float64); n=np.cross(a,b); l2=(n*n).sum(-1); ok=l2>1e-14; P,U,M,C,K,o,a,b,n,l2=[v[ok] for v in (P,U,M,C,K,o,a,b,n,l2)]; N=len(P)
        A=np.cross(b,n)/l2[:,None]; Bv=np.cross(n,a)/l2[:,None]; nn=n/np.sqrt(l2)[:,None]
        q=np.zeros(N,np.dtype([('n','<f4',3),('dn','<f4'),('a','<f4',3),('da','<f4'),('b','<f4',3),('db','<f4'),('uv','<f4',6),('tex','<u2'),('tri','u1'),('fl','u1'),('col','u1',3),('bl','u1')]))
        q['n']=nn;q['dn']=(nn*o).sum(-1);q['a']=A;q['da']=-(A*o).sum(-1);q['b']=Bv;q['db']=-(Bv*o).sum(-1);q['uv']=U.reshape(N,6);q['tex']=M;q['tri']=K;q['col']=C
        P=np.ascontiguousarray(P); cs=np.zeros(GX*GY*GZ+1,np.uint32); ref=np.zeros(max(1000,N*4),np.uint32); r=lib.grid(ptr(P),ptr(K),ctypes.c_int64(N),GX,GY,GZ,ptr(cs),ptr(ref),ctypes.c_int64(len(ref)))
        if r<0: ref=np.zeros(-r,np.uint32); r=lib.grid(ptr(P),ptr(K),ctypes.c_int64(N),GX,GY,GZ,ptr(cs),ptr(ref),ctypes.c_int64(len(ref)))
        with open(f,'wb') as g:
            g.write(struct.pack('<8i',GX,GY,GZ,N,len(Tx),len(Texels),len(s.lamps),s.nosky)); g.write(q.tobytes()); g.write(Tx.tobytes()); g.write(Texels.tobytes()); g.write(np.array(s.lamps,np.float32).tobytes()); g.write(s.BL.tobytes()); g.write(cs.tobytes()); g.write(ref[:r].tobytes())
        print(f,'faces',N,'refs',r)
