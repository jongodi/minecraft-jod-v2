# one of the map's tiles (BlueMap's PRBM): its triangles, with their pictures, tints and light
import numpy as np, struct
KIND=[None,np.float32,None,np.int8,np.int16,None,np.int32,np.uint8,np.uint16,None,np.uint32]
def parse(b):
    fl=b[1]; n=b[2]|(b[3]<<8)|(b[4]<<16); at={}; f=8
    for _ in range(fl&31):
        e=b.index(0,f); name=b[f:e].decode(); f=e+1; t=b[f]; f+=1; size=((t>>4)&3)+1; K=KIND[t&15]; f=(f+3)//4*4
        at[name]=(np.frombuffer(b,K,n*size,f).reshape(n,size),bool(t&0x40)); f+=np.dtype(K).itemsize*size*n
    f=(f+3)//4*4; g=[]
    while f<len(b):
        m,=struct.unpack_from('<i',b,f)
        if m==-1: break
        g.append(struct.unpack_from('<3i',b,f)); f+=12
    return n,at,g
