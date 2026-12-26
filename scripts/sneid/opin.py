# 4. The rooms stood in: each built full size, seen straight on under a beam and over a floor, with its wall left
# bare for what the page hangs there. Two pictures of each, a wide and a tall, and a mask of what stands in front of the wall
import numpy as np, sys, subprocess, os
import svid, berg
from svid import *
from berg import box, Fr, vn, hsh
import herbergi as H
H.WARM=np.array([1,.77,.52])
from ljomi import ljomi, yfir
from herbergi import Smidur, chest, shelfful, cave, HANG, STAND, hung, hung_flat, ofn, stedji, hlutur
R_=os.path.dirname(os.path.abspath(__file__))+'/'; WARM=H.WARM; GLUGG=np.array([1,.86,.70])
from PIL import Image
# V blocks of the wall from top to bottom of the picture, of which `low` lie under the floor's edge and `high` over the beam's
SN={'breitt':dict(V=10.5,low=1.45,high=1.32,asp=2.5,px=1280,W=30),'hatt':dict(V=13.,low=1.7,high=1.75,asp=.7,px=1800,W=14)}
Z=13.; D=6.
def room(b,c,wall,floor,roof,side=None,lintel=True,skirt=('dark_oak_planks','stripped_dark_oak_log'),sk=.42):
    w=c['W']; h=c['V']+1; x=-w/2; b.reg=((-w/2-.3,-.3,-14),(w/2+.3,h+.3,D+.3)); b.c=c
    b.tiles('f',(x,0),(-x,h),wall,D); b.tiles('u',(x,-2),(-x,D),floor,0); b.tiles('d',(x,-2),(-x,D),roof,h)
    b.tiles('r',(-2,0),(D,h),side or wall,x); b.tiles('l',(-2,0),(D,h),side or wall,-x)
    if skirt: b.box((x,0,D-.5),(-x,sk,D),skirt[0],'fu'); b.box((x,sk,D-.56),(-x,sk+.14,D),skirt[1],'fud',rot=1)
    if lintel: sperra(b)
def sperra(b,t='dark_oak_planks',u='stripped_dark_oak_log'):
    """the beam the room is looked in under, and what it bears on; the room's name is on it"""
    c=b.c; x=-c['W']/2; zc=8.; cy=c['V']/2-c['low']; y=cy+(c['V']/2-c['high'])*zc/Z; k=D-Z+zc; b.ly,b.lk=y,k
    b.box((x,y,k),(-x,y+.34,k+1),u,'fud',rot=1); b.box((x,y+.34,k+.08),(-x,y+4,k+1),t,'f')
def pos(b,sx,k):
    """how far along at depth k, for something seen sx blocks of the wall from the middle"""
    return sx*(Z-D+k)/Z
def hang(b,sx,k,drop,power=22):
    power*=2.1
    """a lantern under the beam; drop: how low its foot is seen, in blocks of the wall over the floor"""
    cy=b.c['V']/2-b.c['low']; z=Z-D+k; j=cy+(drop-cy)*z/Z; b.lantern(pos(b,sx,k),j,k,int(np.ceil(b.ly-j)) if hasattr(b,'ly') else 4,power)
def fill(b,p,wide,col=GLUGG,k=1.8,j=6.2):
    """light from lamps out of sight, behind the beam"""
    p*=.72
    for i in (np.linspace(-9,9,4) if wide else (-2.2,2.2)): b.lamp(i,j,k,p,col,.5)
    for i in (np.linspace(-9,9,3) if wide else (0,)): b.lamp(i,b.ly+.2,-3.2,p*.95,col,.5)   # and on the beam itself, from behind whoever looks in
def rug(b,x0,x1,z0,z1,t='red_wool'):
    b.box((x0,0,z0),(x1,.06,z1),t,'fulr',col=(150,118,112)); 
    for a,c in (((x0+.2,0,z0+.2),(x1-.2,.066,z0+.32)),((x0+.2,0,z1-.32),(x1-.2,.066,z1-.2))): b.box(a,c,'yellow_wool','u',col=(210,170,90))
def crate(b,i,j,k,n=1.): b.box((i,j,k),(i+n,j+n,k+n),{'f':'barrel_side_2','u':'barrel_top','l':'barrel_side','r':'barrel_side'},'fulr')
def barrel(b,i,j,k): b.box((i,j,k),(i+1,j+1,k+1),{'f':'barrel_side','u':'barrel_top','l':'barrel_side','r':'barrel_side'},'fulr')
def table(b,i,k,w=2.6,d=1.3,t='spruce_planks'):
    for x in (i+.1,i+w-.35): b.box((x,0,k+.1),(x+.25,.85,k+d-.1),'dark_oak_planks','flr')
    b.box((i,.85,k),(i+w,1.02,k+d),t,'fudlr')
def taflan(b,c,wide):
    room(b,c,[('spruce_planks',1)],[('dark_oak_planks',1)],[('spruce_planks',1)]); e=8.25 if wide else 9
    b.box((-e,.5,D-.16),(e,c['V'],D),'oak_planks','f',col=(236,214,182))
    if wide:
        for s in (-1,1): b.box((s*e-.18,.5,D-.46),(s*e+.18,c['V'],D),'stripped_dark_oak_log','flr')
        for s in (-1,1): b.beam((s*11.6-.45,0,D-.7),(s*11.6+.45,c['V'],D))
    fill(b,13,wide)
    if wide:
        for s in (-1,1): hang(b,s*8.75,2.6,6.3,20)
        rug(b,-5.4,5.4,D-3.3,D-1.2)
        # left, a barrel to sit at and books; right, the one who writes
        barrel(b,-7.0,0,D-1.75); crate(b,-7.9,0,D-2.5); b.model('candle',-7.0,1,D-1.75); b.lamp(-6.5,1.6,D-1.4,4); b.model('pot',-7.9,1,D-2.5)
        b.box((-9.6,0,D-1.6),(-8.6,1,D-.6),{'f':'bookshelf','s':'oak_planks','u':'oak_planks'},'fulr'); b.box((-9.6,1,D-1.6),(-8.6,2,D-.6),{'f':'chiseled_bookshelf_occupied','s':'oak_planks','u':'oak_planks'},'fulr')
        table(b,5.5,D-2.4,2.7,1.3); b.stand(5.95,1.02,D-1.7,9); hung_flat(b,'mid0',6.5,1.03,D-2.1,.9,.6); hung_flat(b,'mid4',7.3,1.03,D-2.0,.5,.65); b.model('bench',8.6,0,D-1.7,2); b.model('pot2',8.6,1,D-1.7)
    else:
        rug(b,-1.7,1.7,D-3.4,D-1.2); barrel(b,-3.0,0,D-1.7); b.model('candle',-3.0,1,D-1.7); b.lamp(-2.5,1.6,D-1.4,4); b.model('bench',1.9,0,D-1.7,2); b.model('pot',1.9,1,D-1.7)
def eftirlyst(b,c,wide):
    room(b,c,H.BRICK,[('deepslate_tiles',6),('cracked_deepslate_tiles',1)],[('dark_oak_planks',1)],skirt=('polished_deepslate','stripped_dark_oak_log')); fill(b,11,wide)
    if wide:
        for s in (-1,1): b.beam((s*9.0-.4,0,D-.62),(s*9.0+.4,c['V'],D),'stripped_dark_oak_log','stripped_dark_oak_log_top'); hang(b,s*8.6,2.6,6.3,20)
        # the smithy, and the bench where the next shield is made
        b.box((7.0,0,D-1.9),(8.0,1,D-.9),{'f':'smithing_table_front','u':'smithing_table_top','s':'smithing_table_side'},'fulr'); ofn(b,8.05,0,D-1.75,1,7); stedji(b,5.55,0,D-2.5); crate(b,9.3,0,D-1.8); crate(b,9.45,1,D-1.7)
        hlutur(b,'item/iron_pickaxe_02',10.2,3.4,D-.03,1.5); hlutur(b,'item/iron_sword_1',10.2,5.2,D-.03,1.5)
        table(b,-8.1,D-2.5,3.0,1.4); b.stand(-7.7,1.02,D-1.8,9); b.box((-6.9,1.02,D-2.35),(-6.0,1.12,D-1.6),'dark_oak_planks','fulr'); b.model('candle',-6.05,1.02,D-1.95)
        barrel(b,-10.9,0,D-1.7); barrel(b,-12.0,0,D-1.6); barrel(b,-11.4,1,D-1.6)
    else:
        barrel(b,-3.0,0,D-1.7); b.model('candle',-3.0,1,D-1.7); b.lamp(-2.5,1.6,D-1.4,4); ofn(b,1.95,0,D-1.8,1,7)
def hillan(b,c,wide):
    room(b,c,[('spruce_planks',1)],[('spruce_planks',1)],[('dark_oak_planks',1)],skirt=None); fill(b,14,wide); w=c['W']; n=5 if wide else 3; seg=5.6 if wide else 4.6; x0=-n*seg/2
    for q in range(n+1): b.beam((x0+q*seg-.35,0,D-1.4),(x0+q*seg+.35,c['V'],D),'stripped_dark_oak_log','stripped_dark_oak_log_top')
    for r in range(8):
        j=.12+r*1.45
        for q in range(n):
            i0=x0+q*seg+.35; i1=i0+seg-.7; b.box((i0,j-.12,D-1.25),(i1,j+.04,D),'oak_planks','fud'); m=int((i1-i0)//1); o=(i1-i0-m)/2
            shelfful(b,i0+o,i0+o+m,j+.04,D-1.12,['kista2','tunna','kista2','baekur','kista2','tunna','kista','baekur'],q*7+r*3+4)
    if wide:
        for s in (-1,1): hang(b,s*8.9,2.6,6.3,20)
        rug(b,-4.6,4.6,D-4.0,D-2.0,'blue_wool'); 
        for i,j,k in ((-8.9,0,D-3.0),(-7.8,0,D-2.7),(-8.4,1,D-2.9)): crate(b,i,j,k)
        chest(b,6.6,0,D-2.9,True); chest(b,6.9,.875,D-2.9,False); b.model('bench',9.0,0,D-2.8,2); b.model('candle',9.0,1,D-2.8); b.lamp(9.5,1.6,D-2.5,4)
    else: chest(b,-3.2,0,D-2.8,True); crate(b,1.9,0,D-2.7); b.model('candle',1.9,1,D-2.7); b.lamp(2.4,1.6,D-2.4,4)
def myndir(b,c,wide):
    room(b,c,[(os.environ.get('VEGG','warped_planks'),1)],[('dark_oak_planks',1)],[('spruce_planks',1)],sk=.62); fill(b,17,wide)
    rug(b,-16,16,D-3.6,D-1.3)
    def bench(i): 
        for x in (i,i+2.1): b.box((x,0,D-3.0),(x+.25,.45,D-2.2),'spruce_planks','flr')
        b.box((i-.12,.45,D-3.05),(i+2.47,.6,D-2.15),'spruce_planks','fulr')
    if wide:
        for s in (-1,1): hang(b,s*8.7,2.6,6.3,18)
        bench(-1.2); 
        for i in (-9.4,8.4): b.box((i+.1,0,D-1.3),(i+.9,.5,D-.5),'spruce_planks','fulr'); b.model('pot',i,.5,D-1.4)
    else: bench(-1.2)
def einvigi(b,c,wide):
    room(b,c,[('spruce_planks',1)],[('sand',8),('coarse_dirt',1)],[('dark_oak_planks',1)],[('bricks',1)],skirt=None); fill(b,14,wide); w=c['W']; hb=5 if wide else 7
    for j in range(hb):
        for i in range(-w//2,w//2): b.box((i+.01,j,D-1),(i+.99,j+1,D),{'f':'hay_block_side' if (i*7+j*3)%4 else 'hay_block_top','u':'hay_block_side'},'fu',rot=(i+j)%2)
    for s in ((-1,1) if wide else ()): b.beam((s*9.2-.4,0,D-1.5),(s*9.2+.4,c['V'],D-.7)); hang(b,s*8.4,2.6,6.4,22)
    z=D-4.2; s=(Z-D+z)/Z
    for i in np.arange(-w/2+.4,w/2,2.6): b.box((i,0,z),(i+.25,1,z+.25),'oak_planks','fulr')
    for j in (.42,.80): b.box((-w/2,j,z+.05),(w/2,j+.15,z+.2),'oak_planks','fud')
    for i in range(-24,25): y=b.ly-.01-.13*np.sin(np.pi*((i%8)/8)); b.box((i*.46,y-.30,b.lk+1.1),(i*.46+.27,y,b.lk+1.12),['red_wool','white_wool','yellow_wool','white_wool'][i%4],'fb')
def kvold(b,c,wide,logar=True):
    w=c['W']; b.c=c; h=c['V']+1.5
    if wide: x=-15; w_=30
    else: x=-6; w_=12
    b.reg=((-20,-1,-14),(20,16,D+3)); f=b.f
    class S: pass
    o=b.f; b.f=lambda p,o=o,x=x:o(np.asarray(p,np.float64)+[x,0,0])
    air=cave(b,w_,8.6 if wide else 12.5,D,[('stone',9),('andesite',3),('cobblestone',1),('mossy_cobblestone',.5)],[('stone',4),('gravel',3),('coarse_dirt',3)],2.4,11,.42,6 if wide else 7); b.f=o; b.reg=((-20,-1,-14),(20,16,D+3)); sperra(b)
    for i in ((-9,0,9) if wide else (0,)): b.lamp(i,b.ly+.2,-3.2,11,GLUGG,.5)
    if wide:   # the props a mine is held up by
        for s in (-1,1): b.beam((s*9.3-.35,0,1.6),(s*9.3+.35,b.ly+.1,2.3),'stripped_spruce_log','stripped_spruce_log_top')
    fx,fz=(3.75,D-3.1) if wide else (0.,D-3.3)
    if logar: b.model('campfire',fx-.5,0,fz-.5,sc=1.3); b.lamp(fx,1.0,fz,50,(1,.55,.22),.34)
    else:   # burnt out: the logs without their flames, and what glows in them yet
        m=H.LK['campfire'][0]; q=~np.isin(m[2],[tid('campfire_fire')]); b.model(tuple(a[q] for a in m[:5])+tuple(m[5:]),fx-.5,0,fz-.5,sc=1.3); b.lamp(fx,.55,fz,3.2,(1,.42,.14),.2)
    for i in ((-5,1.8) if wide else (0,)): b.lamp(i,5.5 if wide else 8,.4,8 if logar else 3.4,(1,.62,.34) if logar else (.62,.74,1),.6)
    L=[(fx-3.1,fz-.1,1.0),(fx+2.1,fz-.1,1.0)] if wide else [(-2.9,fz+.1,.8),(2.1,fz+.1,.8)]
    for i,k,l in L: b.beam((i,0,k-l),(i+.85,.75,k+l),'spruce_log','spruce_log_top')
    if wide: b.stand(fx-6.2,0,D-2.2,6); b.model('bench',fx+3.6,0,D-2.4,1); b.model('candle',fx+3.6,1,D-2.4)
def skipun(b,i,j,k,t,on=True):
    """a command block that looks into the room"""
    b.box((i,j,k),(i+1,j+1,k+1),{'f':t+'command_block_front','u':t+'command_block_side','l':t+'command_block_side','r':t+'command_block_side'},'fulr')
def lampi(b,i,j,k,on=True):
    b.box((i,j,k),(i+1,j+1,k+1),'redstone_lamp_on' if on else 'redstone_lamp','fulr')
    if on: b.lamp(i+.5,j+.5,k-.5,5,(1,.66,.34),.3)
def lever(b,i,j,k,up):
    """on the face of a block at depth k, thrown up or down"""
    b.box((i+5/16,j+4/16,k-3/16),(i+11/16,j+12/16,k),'cobblestone','fudlr')
    for q in range(6): y=j+.5+(.06+q*.075)*(1 if up else -1); b.box((i+7/16,y,k-(3.4+q*.75)/16),(i+9/16,y+.08,k-(1.6+q*.75)/16),'spruce_log','fudlr')
RAUTT=(255,46,22)
def thradur(b,i0,i1,k):
    """redstone along the floor, lit, with a repeater at every fourth block"""
    for n,i in enumerate(np.arange(i0,i1)):
        if n%4==2:
            b.box((i,0,k),(i+1,.125,k+1),{'u':'repeater_on','f':'smooth_stone','l':'smooth_stone','r':'smooth_stone'},'fulr',uv={'u':(0,16,16,0)},rot=1)
            for o in (.2,.62): b.box((i+o,.125,k+.44),(i+o+.125,.45,k+.565),'redstone_block','fulr',col=(255,150,130))
            b.lamp(i+.5,.7,k+.4,1.6,(1,.3,.16),.12)
        else: b.box((i,.012,k+.38),(i+1,.02,k+.62),'redstone_block','u',col=RAUTT); b.box((i+.3,.012,k+.3),(i+.55,.022,k+.7),'redstone_block','u',col=RAUTT)
        if n%4==0: b.lamp(i+.5,.5,k+.5,1.1,(1,.16,.08),.2)
def velar(b,c,wide):
    """where the server is run from: command blocks, lamps and levers, and redstone between them over the floor"""
    room(b,c,[('tuff_bricks',1)],[('polished_tuff',1)],[('dark_oak_planks',1)],skirt=('waxed_oxidized_cut_copper','waxed_exposed_cut_copper')); fill(b,11,wide)
    K=['','chain_','repeating_']; z=D-1.35
    def bank(x,cols,rows,seed):
        r=np.random.default_rng(seed)
        for p in range(cols):
            for q in range(rows):
                t=(p*2+q+seed)%5
                if t in (0,3): lampi(b,x+p,q,z,bool((p+q+seed)%4))
                else: skipun(b,x+p,q,z,K[(p+q*2)%3]); 
                if t==2: lever(b,x+p,q,z,bool(r.integers(2)))
    if wide:
        for s in (-1,1): b.beam((s*9.35-.4,0,D-.62),(s*9.35+.4,c['V'],D),'waxed_oxidized_copper','waxed_oxidized_copper'); hang(b,s*8.6,2.6,6.3,18)
        bank(-8.9,3,2,1); skipun(b,-8.4,2,z,'repeating_'); lampi(b,-7.4,2,z)
        bank(-12.4,2,4,2)
        thradur(b,-5.8,5.2,D-1.55)
        b.box((5.3,0,z),(6.3,1,z+1),{'f':'observer_front','u':'observer_top','l':'observer_side','r':'observer_side'},'fulr'); b.box((6.3,0,z),(7.3,1,z+1),{'f':'crafter_north','u':'crafter_top','l':'crafter_east','r':'crafter_west'},'fulr'); b.box((7.3,0,z),(8.3,1,z+1),{'f':'dispenser_front','s':'furnace_side','u':'furnace_top'},'fulr'); lampi(b,6.8,1,z); b.box((7.8,1,z),(8.8,2,z+1),{'f':'note_block','s':'note_block','u':'note_block'},'fulr')
        bank(10.3,2,4,3)
    else:
        bank(-3.35,1,3,1); skipun(b,-2.35,0,z,'repeating_'); lever(b,-2.35,0,z,True); thradur(b,-1.3,1.7,D-1.55)
        b.box((1.75,0,z),(2.75,1,z+1),{'f':'crafter_north','u':'crafter_top','l':'crafter_east','r':'crafter_west'},'fulr'); lampi(b,2.1,1,z)
def landakort():
    """the town seen from above, as the game draws it on a map: one of its few colours to a pixel, on its brown paper"""
    d=np.load(R_+'heimur.npz'); col=d['col'][430:716,476:872].astype(np.float32); h=d['h'][430:716,476:872].astype(int)
    im=np.asarray(Image.fromarray(np.clip(col,0,255).astype(np.uint8)).resize((192,128),Image.BOX)).astype(float); q=np.asarray(Image.fromarray(np.clip(h,0,255).astype(np.uint8)).resize((192,128),Image.BOX)).astype(int)
    up=np.sign(np.diff(q,axis=0,prepend=q[:1])); im=np.clip(im*1.12*np.choose(up+1,[.78,.9,1.04])[...,None],0,255); im=(im//20*20+8).clip(0,255)
    for x in range(3):
        for y in range(2): H.pic(f'kort{x}{y}',Image.fromarray(im[y*64:y*64+64,x*64:x*64+64].astype(np.uint8)))
def kort(b,c,wide):
    """where the map is drawn: a cartography table, a stand to read at, and the town in six frames"""
    landakort(); room(b,c,[('stripped_birch_log',0),('birch_planks',1)],[('spruce_planks',1)],[('dark_oak_planks',1)],skirt=('dark_oak_planks','stripped_dark_oak_log')); fill(b,11,wide); z=D-1.5
    def table_(i): b.box((i,0,z),(i+1,1,z+1),{'f':'cartography_table_side3','u':'minecraft:custom_textures/cartography_table/cartography_table_top','l':'cartography_table_side3','r':'minecraft:custom_textures/cartography_table/cartography_table_side1'},'fulr')
    def books(i,j,t='bookshelf'): b.box((i,j,z+.2),(i+1,j+1,z+1.2),{'f':t,'s':'oak_planks','u':'oak_planks'},'fulr')
    def frames(i,j,s,cols=3,rows=2):
        for x in range(cols):
            for y in range(rows): hung(b,f'kort{x}{rows-1-y}',i+x*s+.07*s,j+y*s+.07*s,s*.86,s*.86,D,.05,'birch_planks' if 0 else 'spruce_planks')
    if wide:
        for s in (-1,1): b.beam((s*9.2-.4,0,D-.62),(s*9.2+.4,c['V'],D)); hang(b,s*8.6,2.6,6.3,20)
        rug(b,-5.2,5.2,D-3.4,D-1.2,'green_wool')
        frames(9.75,3.3,1.5); frames(-14.25,3.3,1.5)
        table_(-7.4); books(-8.6,0,'chiseled_bookshelf_occupied'); books(-8.6,1); b.stand(-7.0,1.0,z+.5,9); hung_flat(b,'kort11',-6.95,1.012,z+.12,.62,.62)
        chest(b,5.4,0,D-2.2,False); books(7.6,0); books(7.6,1,'chiseled_bookshelf_occupied'); books(6.6,0,'chiseled_bookshelf_occupied'); b.model('candle',6.6,1,z+.2); b.lamp(7.1,1.6,z+.5,4)
    else:
        rug(b,-1.7,1.7,D-3.4,D-1.2,'green_wool'); table_(-3.0); b.stand(-2.6,1.0,z+.5,9); books(1.95,0,'chiseled_bookshelf_occupied'); books(1.95,1)
RM=dict(taflan=taflan,eftirlyst=eftirlyst,hillan=hillan,myndir=myndir,einvigi=einvigi,kvold=kvold)
RM_STJORN=dict(velar=velar,kort=kort)   # the two rooms only the panel has (src/app/admin)
RM_BREF=dict(slokkt=lambda b,c,wide: kvold(b,c,wide,False))   # the cave when no night is planned, on the page and in the letters (src/lib/mail-scene.ts)
def bal(n):
    """one of the fire's eight frames"""
    import json,base64,io
    t=next(t for t in json.load(open('town/textures.json')) if t['resourcePath']=='minecraft:block/campfire_fire'); a=np.asarray(Image.open(io.BytesIO(base64.b64decode(t['texture'].split(',')[1]))).convert('RGBA'))[n*16:n*16+16]
    o=svid.Tx[tid('campfire_fire')]['off']; svid.Texels[o:o+256]=a.reshape(-1,4)
def gera(k,snid,scale=1.,ss=4):
    c=SN[snid]
    if not svid.EXTRA.get('mid0'): H.papers()
    berg.setex(16); svid.Tx[tid('campfire_fire')]['emit']=208; s=Svid(c['W']+60,24,30,1); f=Fr(1,-berg.GO-16+s.G[0]/2,berg.YB+3,1); f.D=20; b=Smidur(s,f,False,3); (RM|RM_BREF|RM_STJORN)[k](b,c,snid=='breitt'); fn=f'opin-{k}-{snid}.bin'; s.write(fn)
    cy=c['V']/2-c['low']; e=f((0,cy,D-Z)); t=f((0,cy,D)); px=int(c['px']*scale); w=int(round(px*c['asp'])); fov=2*np.degrees(np.arctan(c['V']/2/Z)); th={'kvold':2.6,'slokkt':2.6,'einvigi':1.2,'hillan':1.45}.get(k,.4)
    subprocess.run(['./ljos',fn,f'opin/{k}-{snid}',str(w),str(px),str(-fov),*[str(v) for v in (*e,*t)],str(ss),str(Z-th),str(3+.02 if k not in ('kvold','slokkt') else 3+.3)],check=True,stderr=subprocess.DEVNULL); return w,px
def lesa(k,snid,h,w):
    """the picture as it came, with the light round its lanterns"""
    a=np.fromfile(f'opin/{k}-{snid}-0.raw',np.uint8).reshape(h,w,4)[...,:3]; g=np.fromfile(f'opin/{k}-{snid}-g0.raw',np.float32).reshape((h+3)//4,(w+3)//4,3); return yfir(a,ljomi(g,h/SN[snid]['V']*13/(Z-D+2.6)/4*.16,.55))
if __name__=='__main__':
    os.makedirs('opin',exist_ok=True); sc=float(sys.argv[2]); ss=int(sys.argv[3])
    for k in (sys.argv[1].split(',') if sys.argv[1]!='allt' else RM):
        for snid in (sys.argv[4].split(',') if len(sys.argv)>4 else SN):
            w,h=gera(k,snid,sc,ss); a=lesa(k,snid,h,w); Image.fromarray(a).save(f'opin/{k}-{snid}.png'); m=np.fromfile(f'opin/{k}-{snid}-m.raw',np.uint8).reshape(h,w); Image.fromarray(m).save(f'opin/{k}-{snid}-m.png'); print(k,snid,w,h,flush=True)
            if k!='kvold': continue
            # the fire again in other frames of its own, cut out where it burns
            A=[a]
            for n in (2,4,6): bal(n); gera(k,snid,sc,max(2,ss-1)); A.append(lesa(k,snid,h,w))
            bal(0); c=SN[snid]; q=h/c['V']; mx=w/2+(3.75*Z/(Z-3.1) if snid=='breitt' else 0)*q; x0,x1=int(mx-1.15*q),int(mx+1.15*q); y1=int(h-.35*q); y0=int(y1-2.45*q)
            Image.fromarray(np.concatenate([i[y0:y1,x0:x1] for i in A],1)).save(f'opin/bal-{snid}.png'); print('bal',snid,[round(v,4) for v in ((x0-w/2)/q,(h-y1)/q,(x1-x0)/q,(y1-y0)/q)],flush=True)
