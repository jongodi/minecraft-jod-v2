# Blocky clouds in the block's own projection.
import os
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../')
import math
from PIL import Image, ImageDraw
Y=math.pi/4;T=math.radians(33); AX=(math.cos(Y),0,math.sin(Y));U=(math.sin(Y)*math.sin(T),math.cos(T),-math.cos(Y)*math.sin(T))
S=['.##..|#####|.###.','.###..|######|..####|..##..','##..|####|.##.']
for k,s in enumerate(S,1):
    rows=s.split('|'); c=12; t=4
    P=lambda x,y,z:(sum(a*b for a,b in zip(AX,(x,y,z))),-sum(a*b for a,b in zip(U,(x,y,z))))
    cells=[(i,j) for j,r in enumerate(rows) for i,ch in enumerate(r) if ch=='#']
    pts=[P((i+a)*c,b*t,(j+d)*c) for i,j in cells for a in(0,1) for b in(0,1) for d in(0,1)]
    x0=min(p[0] for p in pts);x1=max(p[0] for p in pts);y0=min(p[1] for p in pts);y1=max(p[1] for p in pts); q=5; ss=3
    im=Image.new('RGBA',(math.ceil((x1-x0)*q*ss),math.ceil((y1-y0)*q*ss))); d=ImageDraw.Draw(im)
    X=lambda *a:((P(*a)[0]-x0)*q*ss,(P(*a)[1]-y0)*q*ss)
    for i,j in sorted(cells,key=lambda v:(-v[0]+v[1])):
        x,z=i*c,j*c
        d.polygon([X(x,0,z+c),X(x+c,0,z+c),X(x+c,t,z+c),X(x,t,z+c)],(206,222,243,255)); d.polygon([X(x,0,z),X(x,0,z+c),X(x,t,z+c),X(x,t,z)],(226,236,250,255))
    for i,j in cells:
        x,z=i*c,j*c; d.polygon([X(x,t,z),X(x+c,t,z),X(x+c,t,z+c),X(x,t,z+c)],(255,255,255,255))
    im=im.resize((im.width//ss,im.height//ss),Image.LANCZOS); im.save(f'{R}public/sneid/sky-{k}.webp',quality=80,method=6); print(im.size)
