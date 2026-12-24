# The rooms, built of blocks: dug into the big block four times life size, and stood in when they are opened
import numpy as np, pickle, os
import svid, berg
from svid import *
from berg import box, Fr, vn, hsh
from PIL import Image, ImageDraw
R=os.path.dirname(os.path.abspath(__file__))+'/../../'; LK=pickle.load(open('likon.pkl','rb')); LK['pot2']=LK['pot'][1:]; WARM=np.array([1,.68,.38])
def pic(name,im,emit=0,kind=0):
    if name not in svid.EXTRA: own(name,np.asarray(im.convert('RGBA')),kind,emit)
    return name
def papers():
    r=np.random.default_rng(4)
    for k in range(6): # notes: a few lines of ink, or a small drawing
        w,h=[(28,20),(20,24),(24,24),(30,18),(22,28),(26,20)][k]; im=Image.new('RGB',(w,h),(236,223,192)); d=ImageDraw.Draw(im); a=np.asarray(im).astype(int)+r.integers(-6,6,(h,w,1)); im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im); d.rectangle((w//2-1,1,w//2,2),fill=(170,40,28))
        if k%3!=1:
            for y in range(6,h-2,3): d.line((3,y,3+int((w-7)*r.uniform(.5,1)),y),fill=(96,76,54))
        else: d.rectangle((3,5,w-4,h-6),fill=(120,168,210)); d.rectangle((3,h-10,w-4,h-6),fill=(86,130,66)); d.rectangle((w//2-3,h-14,w//2+3,h-9),fill=(130,92,54)); d.polygon([(w//2-5,h-14),(w//2,h-18),(w//2+5,h-14)],fill=(128,50,40))
        pic(f'mid{k}',im)
    FC=[[0xFF,0xFF,0xC3,0x81,0xA5,0x81,0x99,0xC3],[0xFF,0xBD,0x81,0x81,0xA5,0x99,0xBD,0xFF],[0x7E,0xFF,0xFF,0xDB,0x81,0x99,0x81,0xC3],[0xFF,0xE7,0xC3,0x81,0xA5,0x81,0xA5,0x99]]
    for k in range(4):
        im=Image.new('RGB',(24,32),(226,200,146)); a=np.asarray(im).astype(int)+r.integers(-8,8,(32,24,1)); im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im); d.rectangle((3,2,20,4),fill=(116,40,26))
        for y in range(8):
            for x in range(8): d.rectangle((4+x*2,7+y*2,5+x*2,8+y*2),fill=(92,62,38) if FC[k][y]>>(7-x)&1 else (196,148,98))
        for y,w in ((25,14),(28,9)): d.line((5,y,5+w,y),fill=(96,70,44))
        d.rectangle((0,0,23,31),outline=(196,166,112)); pic(f'vegg{k}',im)
    for k,n in enumerate(('waterfront','spawn-hill','mushroom-isle','the-castle')):
        im=Image.open(R+f'public/screenshots/{n}.webp').convert('RGB'); w,h=im.size; m=min(w/16,h/9); im=im.crop((int((w-16*m)/2),int((h-9*m)/2),int((w+16*m)/2),int((h+9*m)/2))).resize((160,90),Image.LANCZOS); pic(f'mynd{k}',im,204)
    a=np.asarray(svid.Texels[svid.Tx[tid('nether_portal')]['off']:][:256]).reshape(16,16,4)[...,:3].astype(int); own('gatt',np.clip(a*[1.25,1.1,1.25]+[20,0,30],0,255),0,205)
class Smidur:
    """builds in a frame; full: with what hangs on the walls, which the page itself hangs when the room is opened"""
    def __init__(b,s,f,full,seed=1): b.s=s; b.f=f; b.full=full; b.r=np.random.default_rng(seed); b.reg=None
    def box(b,a,c,t,faces='fudlr',col=(255,255,255),**k): box(b.s,b.f,a,c,t,col,faces,**k)
    def cube(b,i,j,k,t,faces='fudlr',n=(1,1,1),**kw): b.box((i,j,k),(i+n[0],j+n[1],k+n[2]),t,faces,**kw)
    def tiles(b,plane,a,c,mix,at,rot=False):
        """a wall, floor or roof of single blocks out of a mix. plane f (back wall), u floor, d roof, r left wall, l right wall"""
        names,p=zip(*mix); p=np.array(p)/sum(p)
        for u in range(int(np.floor(a[0])),int(np.ceil(c[0]))):
            for v in range(int(np.floor(a[1])),int(np.ceil(c[1]))):
                u0,u1,v0,v1=max(u,a[0]),min(u+1,c[0]),max(v,a[1]),min(v+1,c[1]); t=names[b.r.choice(len(names),p=p)]; e=.05
                B={'f':((u0,v0,at),(u1,v1,at+e)),'u':((u0,at-e,v0),(u1,at,v1)),'d':((u0,at,v0),(u1,at+e,v1)),'r':((at-e,v0,u0),(at,v1,u1)),'l':((at,v0,u0),(at+e,v1,u1))}[plane]; b.box(*B,t,plane)
    def model(b,n,i,j,k,rot=0,sc=1.,drop=None):
        m=LK[n][0] if isinstance(n,str) else n; p,u,M,C,K=m[0].astype(np.float64).copy(),m[1],m[2],m[3],m[4]
        o=p[:,0]-[.5,0,.5]
        for _ in range(rot%4): o=np.stack([-o[:,2],o[:,1],o[:,0]],-1); p[:,1:]=np.stack([-p[:,1:,2],p[:,1:,1],p[:,1:,0]],-1)
        L=np.stack([i+.5+o[:,0]*sc,j+o[:,1]*sc,k+.5-o[:,2]*sc],-1); e=p[:,1:]*[1,1,-1]*sc; w0=b.f(L); w=np.stack([w0,b.f(L+e[:,0])-w0,b.f(L+e[:,1])-w0],1); b.s.add(w,u,M,C,K)
    def lamp(b,i,j,k,power=20,col=None,r=.24):
        col=WARM if col is None else col
        S=b.f.s; p=b.f((i,j,k)); lo,hi=b.reg; q=np.stack([b.f(lo),b.f(hi)]); b.s.lamp(tuple(p),r*S,tuple(np.array(col)*power*S*S),tuple(q.min(0)-.05),tuple(q.max(0)+.05))
    def lantern(b,i,j,k,chain=1,power=20):
        """hung from the roof by its chain, j where its foot is"""
        b.model(HANG,i-.5,j,k-.5)
        for c in range(chain): b.box((i-.09,j+.9+c,k),(i+.09,j+1.9+c,k+.001),'iron_chain','fb',uv={'f':(0,0,3,16),'b':(0,0,3,16)}); b.box((i,j+.9+c,k-.09),(i+.001,j+1.9+c,k+.09),'iron_chain','lr',uv={'l':(3,0,6,16),'r':(3,0,6,16)})
        b.lamp(i,j+.28,k,power)
    def stand(b,i,j,k,power=9): b.model(STAND,i-.5,j,k-.5); b.lamp(i,j+.3,k,power)
    def beam(b,a,c,t='dark_oak_log',end='dark_oak_log_top'):
        L=[c[q]-a[q] for q in range(3)]; ax=int(np.argmax(L)); f={'s':t}
        if ax==0: b.box(a,c,{'f':t,'u':t,'d':t,'l':end,'r':end},'fudlr',rot=1) 
        elif ax==1: b.box(a,c,{'f':t,'l':t,'r':t,'u':end,'d':end},'fudlr')
        else: b.box(a,c,{'f':end,'u':t,'d':t,'l':t,'r':t},'fudlr')
    def shell(b,w,h,d,wall,floor,roof,side=None):
        b.reg=((-.3,-.3,-1.5),(w+.3,h+.3,d+.3)); b.tiles('f',(0,0),(w,h),wall,d); b.tiles('u',(0,0),(w,d),floor,0); b.tiles('d',(0,0),(w,d),roof,h); b.tiles('r',(0,0),(d,h),side or wall,0); b.tiles('l',(0,0),(d,h),side or wall,w)
def orient(m):
    """which way a hung or a stood lantern is, by where its faces are"""
    y=m[0][:,0,1]+(m[0][:,1:,1].clip(0).sum(1)); return y.max()
_L=LK['lantern']; _h=[orient(m) for m in _L]; HANG=_L[int(np.argmax(_h))]; STAND=_L[int(np.argmin(_h))]
BRICK=[('stone_bricks',10),('cracked_stone_bricks',2),('mossy_stone_bricks',1)]; 
def shelfful(b,i0,i1,j,k,kinds,seed=0):
    r=np.random.default_rng(seed); i=i0
    while i<i1-.01:
        t=kinds[r.integers(len(kinds))]
        if t=='tunna': b.box((i+.02,j,k),(i+.98,j+.98,k+1),{'f':['barrel_top','barrel_top','barrel_side_2'][r.integers(3)],'u':'barrel_side','l':'barrel_side','r':'barrel_side'},'fulr'); i+=1
        elif t=='kista2' and i+2<=i1: chest(b,i,j,k+.06,True); i+=2
        elif t=='kista2': i+=0; t='baekur'; b.box((i,j,k),(i+1,j+1,k+1),{'f':'bookshelf','s':'oak_planks'},'fulr'); i+=1
        elif t=='kista': chest(b,i,j,k+.06,False); i+=1
        elif t=='baekur': b.box((i,j,k),(i+1,j+1,k+1),{'f':['bookshelf','bookshelf0','bookshelf4','bookshelf6'][0],'s':'oak_planks'},'fulr'); i+=1
        elif t=='hilla': b.box((i,j,k),(i+1,j+1,k+1),{'f':'chiseled_bookshelf_occupied','s':'oak_planks'},'fulr'); i+=1
        elif t=='pottur': b.model('pot',i,j,k); i+=1
        else: i+=1
def chest(b,i,j,k,double=False):
    """the game's chest, faced to the room: lid, body and lock out of its own picture"""
    def part(t,x0,x1,u,wd):
        q=lambda *v:tuple(c/4 for c in v)   # the picture is 64 across, uv here in sixteenths
        b.box((x0,j,k+.0625),(x1,j+.625,k+.9375),t,'f',uv={'f':q(u+14+wd,43,u+14,33)}); b.box((x0,j+.5625,k+.0625),(x1,j+.875,k+.9375),t,'fu',uv={'f':q(u+14+wd,19,u+14,14),'u':q(u+14,0,u+14+wd,14)})
    if double:
        part('entity/chest/normal_left',i+1,i+2-.0625,0,15); part('entity/chest/normal_right',i+.0625,i+1,0,15)
        b.box((i+1-.0625,j+.4375,k),(i+1+.0625,j+.6875,k+.0625),'gold_block','fudlr')
    else:
        part('entity/chest/normal',i+.0625,i+.9375,0,14); b.box((i+.4375,j+.4375,k),(i+.5625,j+.6875,k+.0625),'gold_block','fudlr')
    t='entity/chest/normal'; x1=i+(2 if double else 1)-.0625
    for x,f in ((i+.0625,'l'),(x1,'r')): b.box((x-.0,j,k+.0625),(x+.0,j+.625,k+.9375),t,f,uv={f:(0,33/4,14/4,43/4)}); b.box((x,j+.5625,k+.0625),(x,j+.875,k+.9375),t,f,uv={f:(0,14/4,14/4,19/4)})
def hung(b,t,i,j,w,h,k,th=.06,frame=None,col=(255,255,255)):
    if frame: b.box((i-.12,j-.12,k-th),(i+w+.12,j+h+.12,k),frame,'fudlr'); k-=th
    b.box((i,j,k-.03),(i+w,j+h,k),t,'f',uv={'f':(0,0,16,16)},col=col)
def taflan(b,w,h,d):
    b.shell(w,h,d,[('spruce_planks',1)],[('dark_oak_planks',1)],[('spruce_planks',1)]); 
    b.box((0,0,d-.12),(w,1,d),'dark_oak_planks','fu'); b.box((0,1,d-.2),(w,1.14,d),'stripped_dark_oak_log','fud',rot=1)
    x0,x1,y0,y1=3.,w-3.,1.5,h-1.1; b.box((x0,y0,d-.1),(x1,y1,d),'oak_planks','f')
    for a,c in (((x0-.3,y0-.3,d-.32),(x1+.3,y0,d)),((x0-.3,y1,d-.32),(x1+.3,y1+.3,d))): b.box(a,c,'stripped_dark_oak_log','fud',rot=1)
    for x in (x0-.3,x1): b.box((x,y0,d-.32),(x+.3,y1,d),'stripped_dark_oak_log','flr')
    for i in np.linspace(0,w-.8,max(2,round(w/7)+1)): 
        if i<2.2 or i>w-3: b.beam((i,0,d-.55),(i+.8,h,d))
        b.beam((i,h-.75,0),(i+.8,h,d))
    n=max(2,round(w/6.5)); 
    for q in range(n): b.lantern((q+.5)*w/n,h-1.95 if h<6.5 else h-2.4,d*.42,0 if h<6.5 else 1,24)
    b.box((w*.25,0,d*.2),(w*.75,.06,d*.72),'red_wool','fulr',col=(150,120,112)); b.box((w*.25+.25,.0,d*.2+.25),(w*.75-.25,.075,d*.72-.25),'red_wool','u',col=(122,96,90))
    b.box((.2,0,d-1.2),(1.2,1,d-.2),{'f':'barrel_top','u':'barrel_side','l':'barrel_side','r':'barrel_side'},'fulr'); b.box((1.25,0,d-1.15),(2.25,1,d-.15),{'f':'barrel_side_2','u':'barrel_top','l':'barrel_side','r':'barrel_side'},'fulr'); b.model('pot',1.25,1,d-1.15); b.model('candle',.2,1,d-1.2); b.lamp(.7,1.5,d-.75,3)
    b.model('bench',w-1.3,0,d-1.2,2); b.model('pot2',w-1.3,1,d-1.2); b.box((w-2.4,0,d-1.1),(w-1.4,1,d-.1),{'f':'bookshelf','s':'oak_planks','u':'oak_planks'},'fulr'); b.model('candle',w-2.4,1,d-1.1,1); b.lamp(w-1.9,1.5,d-.6,3)
    if b.full:
        r=np.random.default_rng(6); i=x0+.5; k=0
        while i<x1-1.9:
            s=.062 if h<7.5 else .07; im=svid.Tx[svid.EXTRA[f'mid{k%6}']]; ww,hh=im['w']*s,im['h']*s; j=y0+.3+r.random()*max(.05,(y1-y0-hh-.6)); hung(b,f'mid{k%6}',i,j,ww,hh,d-.1); i+=ww+.35+r.random()*.35; k+=1
def eftirlyst(b,w,h,d):
    b.shell(w,h,d,BRICK,[('deepslate_tiles',6),('cracked_deepslate_tiles',1)],[('dark_oak_planks',1)])
    b.box((0,0,d-.15),(w,.8,d),'polished_deepslate','fu')
    for i in np.linspace(0,w-.8,max(3,round(w/6)+1)): b.beam((i,h-.7,0),(i+.8,h,d)); b.beam((i,.0,d-.45),(i+.8,h,d),'stripped_dark_oak_log','stripped_dark_oak_log_top')
    c=min(5.,w*.2) # the lock-up at the far end
    for q in np.arange(w-c+.12,w-.1,.36): b.box((q-.05,0,d*.42),(q+.05,h-.7,d*.42+.1),'iron_block','flr',col=(120,122,130))
    for y in (.5,h*.5,h-1.1): b.box((w-c,y,d*.42-.02),(w,y+.12,d*.42+.12),'iron_block','fud',col=(105,107,115))
    b.box((w-c+.5,0,d-1.4),(w-.4,.55,d-.3),{'f':'spruce_planks','u':'white_wool','l':'spruce_planks'},'ful'); b.box((w-1.4,.55,d-1.35),(w-.45,.7,d-.35),'white_wool','ful'); b.model('cobweb',w-1.0,h-1,d-1.02)
    # the sheriff's desk
    b.box((.9,0,d-1.6),(1.2,.85,d-.4),'dark_oak_planks','flr'); b.box((3.3,0,d-1.6),(3.6,.85,d-.4),'dark_oak_planks','flr'); b.box((.7,.85,d-1.75),(3.8,1.02,d-.3),'spruce_planks','fulr'); b.stand(1.35,1.02,d-1.1,8); b.model('candle',2.9,1.02,d-1.4); hung_flat(b,'vegg0',2.0,1.03,d-1.45,.7,.9)
    n=max(2,round(w/7)); 
    for q in range(n): b.lantern((q+.5)*(w-c)/n,h-2.0 if h<6.5 else h-2.5,d*.40,0 if h<6.5 else 1,25)
    b.lantern(w-c*.5,h-1.9,d*.75,0,9)
    if b.full:
        n=int((w-c-1.2)//3.1); s=(w-c-.8)/n; hh=min(3.4,h-2.7); ww=hh*.75
        for q in range(n): hung(b,f'vegg{q%4}',.6+q*s+(s-ww)/2,1.45+(q%2)*.18,ww,hh,d-.02)
def hung_flat(b,t,i,j,k,w,h): b.box((i,j-.01,k),(i+w,j,k+h),t,'u',uv={'u':(0,0,16,16)})
def hillan(b,w,h,d):
    b.shell(w,h,d,[('spruce_planks',1)],[('spruce_planks',1)],[('dark_oak_planks',1)]); n=max(1,round((w-1)/8)); seg=(w-.8)/n; rows=max(2,int((h-.9)//1.55)); gap=(h-.75)/rows; depth=1.0
    for q in range(n+1): b.beam((q*seg,0,d-1.25),(q*seg+.8,h,d),'stripped_dark_oak_log','stripped_dark_oak_log_top')
    for r_ in range(rows):
        j=.12+r_*gap
        for q in range(n):
            i0=q*seg+.8; i1=(q+1)*seg; b.box((i0,j-.12,d-1.2),(i1,j+.04,d),'oak_planks','fud'); m=int((i1-i0)//1); o=(i1-i0-m)/2
            shelfful(b,i0+o,i0+o+m,j+.04,d-1.08,['kista2','tunna','kista2','baekur','kista2','tunna','kista'],q*7+r_*3+int(w))
    for i in np.linspace(0,w-.8,max(3,round(w/6)+1)): b.beam((i,h-.7,0),(i+.8,h,d-1.2))
    n=max(2,round(w/6.5)); 
    for q in range(n): b.lantern((q+.5)*w/n,h-1.95 if h<6.5 else h-2.4,d*.30,0 if h<6.5 else 1,26)
    b.box((.2,0,.5+d*.1),(1.2,1,1.5+d*.1),{'f':'barrel_side_2','u':'barrel_top','l':'barrel_side','r':'barrel_side'},'fulr'); b.model('bench',w-1.4,0,.5+d*.1,2)
def myndir(b,w,h,d):
    b.shell(w,h,d,[('warped_planks',1)],[('dark_oak_planks',1)],[('spruce_planks',1)],[('warped_planks',1)])
    b.box((0,0,d-.14),(w,1.0,d),'dark_oak_planks','fu'); b.box((0,1.0,d-.22),(w,1.13,d),'stripped_dark_oak_log','fud',rot=1); b.box((0,h-.35,d-.3),(w,h,d),'stripped_dark_oak_log','fd',rot=1)
    b.box((0,0,d*.18),(w,.06,d*.62),'red_wool','fu',col=(138,110,104))
    for i in np.linspace(0,w-.6,max(3,round(w/7)+1)): b.beam((i,h-.6,0),(i+.6,h,d))
    if b.full:
        n=max(2,int((w-1)//6.6)); s=w/n; hh=min(h-2.2,3.2); ww=min(hh*16/9,s-1.0); hh=ww*9/16
        for q in range(n): hung(b,f'mynd{q%4}',q*s+(s-ww)/2,1.55+(h-2.1-hh)/2*.6,ww,hh,d,.16,'dark_oak_planks'); b.lantern(q*s+s/2,h-1.7,d*.45,0,17)
        for q in range(1,n): b.model('pot',q*s-.5,0,d-1.1)
    else:
        n=max(3,round(w/5)); 
        for q in range(n): b.lantern((q+.5)*w/n,h-2.0,d*.5,1,20)
        for i in (.5,w-1.5): b.model('pot',i,0,d-1.2)
    for i in (w*.30,w*.64): b.box((i,0,d*.36),(i+.25,.45,d*.36+.8),'spruce_planks','flr'); b.box((i+1.6,0,d*.36),(i+1.85,.45,d*.36+.8),'spruce_planks','flr'); b.box((i-.1,.45,d*.36-.05),(i+1.95,.58,d*.36+.85),'spruce_planks','fulr')
def einvigi(b,w,h,d):
    b.shell(w,h,d,[('spruce_planks',1)],[('sand',8),('coarse_dirt',1)],[('dark_oak_planks',1)],[('bricks',1)])
    hb=min(h-1.6,3 if h<7.5 else 4); hb=int(hb)
    for j in range(hb):
        for i in range(int(np.ceil(w))): 
            if i+1<=w+.01: b.box((i+.01,j,d-1),(i+.99,j+1,d),{'f':'hay_block_side' if (i*7+j*3)%4 else 'hay_block_top','u':'hay_block_side'},'fu',rot=(i+j)%2)
    for i in np.linspace(0,w-.8,max(3,round(w/6.5)+1)): b.beam((i,h-.7,0),(i+.8,h,d)); b.beam((i,0,d-1.3),(i+.7,h,d-.6))
    if b.full:
        n=max(2,round(w/7)); 
        for q in range(n): i=(q+.5)*w/n-.9; j=.55+(q%2)*.5; b.box((i,j,d-1.3),(i+1.8,j+1.8,d-1),'target_side','fudlr',uv={'f':(0,0,16,16)})
    for q in range(max(2,round(w/6))): b.lantern((q+.5)*w/max(2,round(w/6)),h-1.95 if h<6.5 else h-2.4,d*.45,0 if h<6.5 else 1,26)
    # a rail to stand behind
    z=.35 if d<4 else 1.2
    for i in np.arange(.4,w,2.1 if d<4 else 2.6): b.box((i,0,z),(i+.25,1,z+.25),'oak_planks','fulr')
    for j in (.42,.80): b.box((0,j,z+.05),(w,j+.15,z+.2),'oak_planks','fud')
    # bunting along the beam
    if h>7:
        for i in range(int(w/1.1)): b.box((i*1.1+.3,h-1.35-.25*np.sin(np.pi*((i%6)/6)),d*.62),(i*1.1+.8,h-.85-.25*np.sin(np.pi*((i%6)/6)),d*.62+.03),'red_wool' if i%2 else 'white_wool','fb')
def cave(b,w,h,d,mix,floor,open_,seed,rough=.55,bare=99):
    """a natural hollow, a block at a time; open_ how much wider at the mouth; no rock from the height `bare` up in the very mouth, where a beam goes"""
    b.reg=((-3,-1,-2),(w+3,h+3,d+3)); W,H,Dk=int(w)+6,int(h)+5,int(d)+5; I,J,K=np.meshgrid(np.arange(W)-3+.5,np.arange(H)-1+.5,np.arange(Dk)+.5,indexing='ij'); e=((I-w/2)/(w/2+open_))**2+((K-.5)/(d+.3))**2*.95+(np.maximum(J,0)/(h+.2))**2+rough*(vn(I*.35,J*.4,K*.35,seed)-.5); air=(e<.95)&(J>0); air[:,:, -1]=False
    names,p=zip(*mix); p=np.array(p)/sum(p); pickd=b.r.choice(len(names),air.shape,p=p); fn,fp=zip(*floor); fp=np.array(fp)/sum(fp); pf=b.r.choice(len(fn),air.shape,p=fp)
    for (di,dj,dk),fc in (((0,0,1),'f'),((0,-1,0),'u'),((0,1,0),'d'),((-1,0,0),'r'),((1,0,0),'l')):
        a,bb,c=np.nonzero(air); i,j,k=a+di,bb+dj,c+dk; ok=(i>=0)&(i<W)&(j>=0)&(j<H)&(k<Dk); i,j,k=i[ok],j[ok],k[ok]; m=~air[i,j,k]
        for x,y,z in zip(i[m],j[m],k[m]):
            if z>1 or y-1<bare: b.box((x-3,y-1,z),(x-2,y,z+1),fn[pf[x,y,z]] if fc=='u' and y==0 else names[pickd[x,y,z]],fc)
    return air
def kvold(b,w,h,d):
    cave(b,w,h,d,[('stone',9),('andesite',3),('cobblestone',1),('mossy_cobblestone',.5)],[('stone',4),('gravel',3),('coarse_dirt',3)],.6,11); c=w/2; z=d*.42
    b.model('campfire',c-.5,0,z-.5,sc=1.25); b.lamp(c,.95,z,52,(1,.50,.17),.34); 
    for sg in (-1,1): 
        b.beam((c+sg*2.9-.5,0,z-1.1),(c+sg*2.9+.5,.8,z+1.1),'spruce_log','spruce_log_top'); b.beam((c+sg*5.2-.9 if sg>0 else c+sg*5.2-.9,0,z+.5),(c+sg*5.2+.9,.8,z+1.35),'spruce_log','spruce_log_top')
    b.stand(c+6.6 if w>15 else c+4.2,0,z-.6,6); b.model('bench',c-7.6 if w>17 else c-5.2,0,z+.4,1)
def stigi(b,w,h,d):
    """the shaft: timbered, from under the grass down to the lowest rooms, a ladder in it and a floor where the rooms are"""
    b.shell(w,h,d,[('stone',5),('andesite',2),('cobblestone',2),('mossy_cobblestone',1)],[('dark_oak_planks',1)],[('dark_oak_planks',1)]); e=.42
    for x in (0,w-e): b.box((x,0,0),(x+e,h,e),'stripped_dark_oak_log','flr'); b.box((x,0,d-e),(x+e,h,d),'stripped_dark_oak_log','flr')
    for j in np.arange(3.6,h-1,3.75): b.box((0,j,.02),(w,j+.4,.34),'stripped_dark_oak_log','fud',rot=1)
    c=w*.5; 
    for j in range(int(h)): b.box((c-.5,j,d-.1),(c+.5,j+1,d-.09),'ladder','f')
    fl=[0.,round(h*.54,2)]
    for q,j in enumerate(fl):
        if q: b.box((0,j-.2,0),(c-.7,j,d),'dark_oak_planks','fudr'); b.box((c+.7,j-.2,0),(w,j,d),'dark_oak_planks','fudl')
        b.box((.45,j,d-1.3),(1.45,j+1,d-.3),{'f':'barrel_side_2','u':'barrel_top','l':'barrel_side','r':'barrel_side'},'fulr'); b.model('candle',.45,j+1,d-1.3); b.lamp(.95,j+1.5,d-.85,4)
    for j in np.arange(6.2,h,7.4): b.lantern(w*.5,j,.5,1,5)
def gatt(b,w,h,d):
    cave(b,w,h,d,[('deepslate',8),('tuff',2),('blackstone',2),('crying_obsidian',.35)],[('netherrack',5),('blackstone',3),('magma',.7),('deepslate',3)],.4,23); c=w/2; z=d*.62; fw,fh=4,min(5,int(h-.6)); x0=c-fw/2
    for i in range(fw):
        for j in range(fh):
            if i in (0,fw-1) or j in (0,fh-1): b.box((x0+i,j,z),(x0+i+1,j+1,z+1),'crying_obsidian' if (i*5+j*3)%7==0 else 'obsidian','fudlr')
    b.box((x0+1,1,z+.38),(x0+fw-1,fh-1,z+.62),'gatt','f'); b.lamp(c,fh/2,z-.55,46,(.62,.20,1.),.8); b.lamp(c-w*.32,.4,z-.8,5,(1,.4,.12))
ROOMS=dict(taflan=taflan,eftirlyst=eftirlyst,hillan=hillan,myndir=myndir,einvigi=einvigi,kvold=kvold,gatt=gatt,stigi=stigi)
def i_berg(s,k,face,a,c,holes,plain,todo,sel):
    """the same room, dug into the block at four times its size"""
    if not svid.EXTRA.get('mid0'): papers()
    u0,rw,ry,rh,_=a; cv=k in('kvold','gatt'); S=3. if c['pw']>300 else 2.6; w,h=rw/S,rh/S; d={'stigi':3.}.get(k,3.6 if not cv else 5.2 if k=='kvold' else 4.4)
    f=Fr(face,u0,ry,S); f.D=c['D']
    if cv:
        def dig(v): # a hole somewhat bigger than the hollow; its own blocks line it
            sel(v,face,u0-S*.6,u0+rw+S*.6,ry,ry+rh+S*.5,0,1)
        b=Smidur(s,f,True,3); ROOMS[k](b,w,h,d); t='stone' if k=='kvold' else 'deepslate'; u,v=-1.6,w+1.6
        for a_,c_,g in (((u,-.02,d+1),(v,h+2,d+1.1),'f'),((u,-.12,0),(v,-.02,d+1),'u'),((u-.1,-.02,0),(u,h+2,d+1),'r'),((v,-.02,0),(v+.1,h+2,d+1),'l'),((u,h+1.6,0),(v,h+1.7,d+1),'d')): b.box(a_,c_,t,g)   # rock behind the rock, so the sky never shows through
        # the mouth: the rock is open where the hollow is
        I=np.arange(-12,rw+12); J=np.arange(0,rh+10)
        def dig(v):
            for y in J:
                for x in I:
                    e=((x+.5)/S-w/2)/(w/2+(.6 if k=='kvold' else .4)); q=e*e+(max((y+.5)/S,0)/(h+.2))**2+.55*(vn(((x+.5)/S)*.35,((y+.5)/S)*.4,.5*.35,11 if k=='kvold' else 23)-.5)
                    if q<.95: sel(v,face,u0+x,u0+x+1,ry+y,ry+y+1,0,1)
        holes.append(dig)
    else:
        holes.append(lambda v: sel(v,face,u0,u0+rw,ry,ry+rh,0,1)); b=Smidur(s,f,True,3); ROOMS[k](b,w,h,d); t=.45
        for a_,c_ in (((-t,h,-.12),(w+t,h+t,.25)),((-t,-t,-.12),(w+t,0,.25))): b.box(a_,c_,'dark_oak_log','fud',rot=1)
        for x in (-t,w): b.box((x,0,-.12),(x+t,h,.25),'dark_oak_log','flr')
