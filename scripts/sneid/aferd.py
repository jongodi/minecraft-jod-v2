# The materials' own pictures, sixteen by sixteen, drawn here -> aferd.bin. A texel multiplies its
# block's colour (alpha 255), stands as it is (alpha 254), or is a hole (alpha 0).
import numpy as np
class M: PLAIN,GRASS,DIRT,STONE,DEEP,BEDROCK,ORE,SAND,COBBLE,PLANK,LOG,LEAF,SBRICK,BRICK,SMOOTH,WOOL,COPPER,WATER,TILE,PANE,PATH,TUFT,BLOOM,POST,LANTERN,PETALS,WILD,SHROOM,MOSS,MUD,GOLD,OREDEEP=range(1,33)
N=33
def make():
    A=np.zeros((N,3,4,16,16,4),np.float32); A[...,:3]=1; A[...,3]=255   # material, face (top, side, bottom), variant
    R=np.random.default_rng(24); yy,xx=np.mgrid[0:16,0:16]
    hx=lambda s:np.array([int(s[i:i+2],16) for i in (0,2,4)],np.float32)/255
    def wrap(n,s,seed):  # soft noise that meets itself at the edges
        r=np.random.default_rng(seed).normal(size=(16,16)); f=np.fft.fft2(r); k=np.fft.fftfreq(16); e=np.exp(-2*(np.pi*s)**2*(k[:,None]**2+k[None]**2)); o=np.real(np.fft.ifft2(f*e)); return o/o.std()
    lev=lambda a,l:np.array(l)[np.clip(((np.argsort(np.argsort(a.ravel()))/a.size)*len(l)).astype(int),0,len(l)-1)].reshape(a.shape)  # a few flat shades, evenly shared
    def put(m,face,v,g,al=None): A[m,face,v,...,:3]=g[...,None] if g.ndim==2 else g; A[m,face,v,...,3]=255 if al is None else al
    for v in range(4):
        s=100+v*17; n0,n1,n2=wrap(16,.0,s),wrap(16,.55,s+1),wrap(16,1.3,s+2)
        turf=lev(n0+.7*n1,[.80,.90,.97,1.03,1.10,1.20]); dirt=lev(n0*.8+n1,[.72,.86,.98,1.05,1.15,1.28])
        for f in range(3):
            put(M.PLAIN,f,v,lev(n0,[.965,1,1.035])); put(M.DIRT,f,v,dirt); put(M.STONE,f,v,lev(wrap(16,.4,s+3)+np.roll(n1,1,1),[.86,.94,1,1.04,1.10])); put(M.SAND,f,v,lev(n0+.4*n1,[.93,.98,1.01,1.05]))
            put(M.DEEP,f,v,lev(np.repeat(wrap(16,.5,s+4)[::2],2,0)*.7+n1*.6+.8*np.sin(yy*1.57),[.74,.9,1.02,1.14,1.24])); put(M.BEDROCK,f,v,lev(n1,[.35,.7,1,1.45,1.9])); put(M.WOOL,f,v,lev(n0*.5+((xx+yy)%4<2)*.9+((xx-yy)%4<2)*.5,[.92,.98,1.02,1.07]))
            put(M.SMOOTH,f,v,lev(n1,[.965,1,1.03])*np.where((yy==15)|(xx==15),.95,1)); put(M.MUD,f,v,lev(n1,[.9,1,1.08])); put(M.MOSS,f,v,lev(n0+n1*.8,[.74,.88,1,1.1,1.22])); put(M.PATH,f,v,lev(n0+n1*.5,[.86,.94,1,1.05,1.12]))
            # cobble: stones between dark joints
            pts=np.random.default_rng(s+9).uniform(0,16,(9,2)); dd=np.min([np.sort([np.hypot((yy-p[0]+a+8)%16-8,(xx-p[1]+b+8)%16-8) for a in(0,)for b in(0,)],0)[0] for p in pts],0); ds=np.sort([np.hypot((yy-p[0]+8)%16-8,(xx-p[1]+8)%16-8) for p in pts],0); put(M.COBBLE,f,v,np.where(ds[1]-ds[0]<1.1,.68,1.08-.03*ds[0])*lev(n0,[.95,1,1.05]))
            # planks: four boards, a joint in each, the grain along them
            g=1+.05*np.repeat(np.random.default_rng(s+5).normal(size=(16,4)),4,1)+.03*n0; row=yy//4; j=[3+v*3,11,6+v,14][0]; jt=np.array([(3+v*5)%16,(11+v*3)%16,(7+v*7)%16,(14+v)%16]); g=g*np.where(yy%4==3,.74,np.where(yy%4==0,1.07,1)); g=np.where((xx==jt[row])&(yy%4!=3),.78,g)*np.array([1,.95,1.04,.98])[row]; put(M.PLANK,f,v,g)
            def bricks(h,w,shift,lo,hi,mort,se):
                rr=yy//h; q=(xx+rr*shift)%16; b=q//w; tone=np.random.default_rng(se).uniform(lo,hi,(16,16))[rr,b]; e=np.where((yy%h==h-1)|(q%w==w-1),mort,np.where((yy%h==0)|(q%w==0),1.10,1)); return tone*e*lev(n0,[.96,1,1.04])
            put(M.SBRICK,f,v,bricks(8,16 if v%2 else 8,8 if v%2==0 else 5,.94,1.05,.70,s+6)); put(M.BRICK,f,v,bricks(4,8,4,.88,1.10,1.28,s+7)); put(M.TILE,f,v,bricks(8 if f else 4,8,4,.88,1.12,.62,s+8)); put(M.COPPER,f,v,bricks(8,8,0,.96,1.05,.84,s+10)*lev(n1,[.94,1,1.05]))
            put(M.GOLD,f,v,1.0*np.where((xx==0)|(yy==0),1.30,np.where((xx==15)|(yy==15),.66,np.where((xx==1)|(yy==1),1.12,np.where((xx==14)|(yy==14),.84,1))))*np.where(np.isin(xx+yy,(9,10,17,21,22)),1.14,.98)); put(M.SHROOM,f,v,lev(n0+n1,[.86,.97,1.05,1.16,1.3])); put(M.WATER,f,v,1+0*n0)
            # leaves: clumps, with holes between them
            c=n1+.7*n0; al=np.where(lev(c,[0,0,1,1,1,1,1,1,1])>0,255,0); put(M.LEAF,f,v,lev(c,[.6,.6,.70,.80,.90,1,1.1,1.2,1.34]),al)
            # bark, and the rings where it is cut
            bark=lev(np.repeat(np.random.default_rng(s+11).normal(size=(4,16)),4,0)+.5*n0,[.70,.86,1,1.12,1.26]); r=np.maximum(abs(xx-7.5),abs(yy-7.5)); ring=np.where(r>6.6,.85,np.where((r.astype(int)%2)==0,1.55,1.8)); put(M.LOG,f,v,ring if f!=1 else bark); put(M.POST,f,v,bark)
            fr=(xx<1)|(yy<1)|(xx>14)|(yy>14)|(xx==7); gl=np.where(fr,.55,np.where((xx+yy)%16<3,1.25,1)); put(M.PANE,f,v,gl)
            lan=np.where((xx%5==0)|(yy%7==0),.32,1.2); put(M.LANTERN,f,v,lan)
            for m,cs,b in ((M.ORE,1,M.STONE),(M.OREDEEP,1,M.DEEP)):
                o=A[b,f,v].copy(); q=np.random.default_rng(s+f*0+m); gem=np.zeros((16,16),np.float32)
                for _ in range(6):
                    a,b_=q.integers(1,13,2); gem[a:a+2,b_:b_+3]=1.0; gem[a,b_]=1.45; gem[a+1,b_+2]=.62
                o[...,3]=np.where(gem>0,255,253); o[...,:3]=np.where((gem>0)[...,None],gem[...,None],o[...,:3]); A[m,f,v]=o  # 253: the rock round the gems, in its own colour
        put(M.GRASS,0,v,turf); 
        # a side of grass hangs down over the dirt in a ragged edge
        fr=2+(np.random.default_rng(s+12).random(16)*3.2).astype(int); side=np.zeros((16,16,3),np.float32); e=yy<fr[None]; side[:]=hx('8a6242')*dirt[...,None]; al=np.full((16,16),254.); side[e]=(turf[e]*np.where(yy[e]==fr[xx[e]]-1,.80,1))[:,None]; al[e]=255
        for m in (M.GRASS,M.PETALS,M.WILD): put(m,1,v,side,al)
        for m in (M.GRASS,M.PETALS,M.WILD): put(m,2,v,np.ones((16,16,3))*hx('8a6242')*dirt[...,None],np.full((16,16),254.))
        for m,cs in ((M.PETALS,('f9c3dc','ee9fc6','fbdcea')),(M.WILD,('ffe25e','fdf6e3','ffd23c'))):
            t=np.repeat(turf[...,None],3,2).astype(np.float32); al=np.full((16,16),255.); q=np.random.default_rng(s+m)
            for i in range(7):
                a,b_=q.integers(0,15,2); c=hx(cs[i%3])
                for da,db in ((0,0),(0,1),(1,0),(1,1)) if i%2 else ((0,1),(1,0),(1,2),(2,1),(1,1)):
                    p,o=(a+da)%16,(b_+db)%16; t[p,o]=c*(.8 if (da,db)==(1,1) and i%2==0 else 1); al[p,o]=254
            put(m,0,v,t,al)
        # crossed plants: blades, and a stem with a flower on it
        q=np.random.default_rng(s+30); t=np.ones((16,16,3),np.float32); al=np.zeros((16,16))
        for i in range(9):
            x=q.uniform(2,13); l=q.uniform(5,13); b=q.uniform(-.25,.25)
            for k in range(int(l)): c=int(round(x+b*k)); 
            for k in range(int(l)):
                c=int(round(x+b*k))
                if 0<=c<16: al[15-k,c]=255; t[15-k,c]=.75+.5*k/l
        put(M.TUFT,1,v,t,al)
        t=np.ones((16,16,3),np.float32); al=np.zeros((16,16)); h=7+v%2
        for k in range(h): al[15-k,7]=254; t[15-k,7]=hx('4f7a35')
        al[13,6]=al[12,5]=al[11,8]=254; t[13,6]=t[12,5]=t[11,8]=hx('5f8f3f'); a=15-h
        for da,db,k in ((0,0,.0),(-1,0,1),(1,0,.92),(0,-1,1),(0,1,.92),(-1,-1,1.08),(-1,1,1),(1,-1,.95),(1,1,.88),(-2,0,1.1),(0,-2,1.02),(0,2,.9)): al[a+da,7+db]=255 if k else 254; t[a+da,7+db]=k if k else hx('ffd75a')
        put(M.BLOOM,1,v,t,al)
    return A
if __name__=='__main__':
    a=make(); a[...,:3]=np.clip(a[...,:3]*100,0,255); a.round().astype(np.uint8).tofile('aferd.bin')
    try:
        from PIL import Image
        s=np.concatenate([np.concatenate([np.where((a[m,f,0,...,3:]>250)&(a[m,f,0,...,3:]!=254),a[m,f,0,...,:3]*1.28,a[m,f,0,...,:3]*2.55) *(a[m,f,0,...,3:]>0) for f in (0,1)],0) for m in range(1,N)],1); Image.fromarray(np.clip(s,0,255).astype(np.uint8)).resize((s.shape[1]*3,s.shape[0]*3),0).save('aferd.png')
    except ImportError: pass
