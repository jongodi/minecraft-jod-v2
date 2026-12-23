# The clouds round the block: the game's own kind, twelve blocks to a square and four thick, in the block's own
# projection and at its scale. Written beside the block's numbers in sneid.json, which ut.py has made.
import hashlib, json, math, os
from PIL import Image, ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../')
Y=math.pi/4;T=math.radians(33); AX=(math.cos(Y),0,math.sin(Y));U=(math.sin(Y)*math.sin(T),math.cos(T),-math.cos(Y)*math.sin(T))
P=lambda x,y,z:(sum(a*b for a,b in zip(AX,(x,y,z))),-sum(a*b for a,b in zip(U,(x,y,z))))
# the squares, seen from above with north up, and where the middle of the cloud is in the wide picture and in the narrow one
SKY=[('....####|..######|.######.|####....|.##.....',(508,96),(232,44)),
     ('..###...|.#####..|########|..#####.|...##...',(-26,262),(-4,226)),
     ('.####.|######|..###.',(388,18),(60,4))]
F='src/components/sneid/sneid.json'; geo=json.load(open(R+F)); geo['sky']=[]; v=hashlib.sha256(geo['v'].encode())
for k,(s,at,mat) in enumerate(SKY,1):
    rows=s.split('|'); c=12; t=4
    cells=[(i,j) for j,r in enumerate(rows) for i,ch in enumerate(r) if ch=='#']
    pts=[P((i+a)*c,b*t,(j+d)*c) for i,j in cells for a in(0,1) for b in(0,1) for d in(0,1)]
    x0=min(p[0] for p in pts);x1=max(p[0] for p in pts);y0=min(p[1] for p in pts);y1=max(p[1] for p in pts); q=6; ss=3
    im=Image.new('RGBA',(math.ceil((x1-x0)*q*ss),math.ceil((y1-y0)*q*ss)),(255,255,255,0)); d=ImageDraw.Draw(im)
    X=lambda *a:((P(*a)[0]-x0)*q*ss,(P(*a)[1]-y0)*q*ss)
    for i,j in sorted(cells,key=lambda v:(-v[0]+v[1])):
        x,z=i*c,j*c
        d.polygon([X(x,0,z+c),X(x+c,0,z+c),X(x+c,t,z+c),X(x,t,z+c)],(196,209,226,255)); d.polygon([X(x,0,z),X(x,0,z+c),X(x,t,z+c),X(x,t,z)],(226,233,243,255))
    for i,j in cells:
        x,z=i*c,j*c; d.polygon([X(x,t,z),X(x+c,t,z),X(x+c,t,z+c),X(x,t,z+c)],(255,255,255,255))
    im=im.resize((im.width//ss,im.height//ss),Image.LANCZOS); f=f'{R}public/sneid/sky-{k}.webp'; im.save(f,quality=80,method=6); v.update(open(f,'rb').read())
    w,h=round(x1-x0,1),round(y1-y0,1); geo['sky'].append(dict(n=k,u=round(at[0]-w/2,1),v=round(at[1]-h/2,1),mu=round(mat[0]-w/2,1),mv=round(mat[1]-h/2,1),w=w,h=h)); print(im.size,geo['sky'][-1])
geo['v']=v.hexdigest()[:10]
json.dump(geo,open(R+F,'w'),separators=(',',':'))
