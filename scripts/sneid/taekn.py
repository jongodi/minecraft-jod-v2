# The site's icon (src/app/icon.svg; the png sizes in public/ are the same drawing) and the share picture, from the block.
import os
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../')
from PIL import Image, ImageDraw
# --- icon: one block of it. Grass on top, the letter in lava in the lit side, a room in the dark one
W=64; cx=32
A=lambda u,v:(cx-28+u*28, 18+u*14+v*32)          # left face, u,v in 0..1
B=lambda u,v:(cx+u*28, 32-u*14+v*32)              # right face
def poly(p,f): return '<path fill="%s" d="M%s z"/>'%(f,' L'.join('%g %g'%(round(x,2),round(y,2)) for x,y in p))
def cell(F,x,y,w,h,f,n=8): return poly([F(x/n,y/n),F((x+w)/n,y/n),F((x+w)/n,(y+h)/n),F(x/n,(y+h)/n)],f)
s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1.5 1 67 67">'
s+=poly([(32,3.5),(60.5,18),(60.5,50.5),(32,65),(3.5,50.5),(3.5,18)],'#101425')
s+=poly([(cx,4),(cx+28,18),(cx,32),(cx-28,18)],'#6fb84a')
T=lambda u,v:(cx+(u-v)*28,4+(u+v)*14)
for x,y,c in ((1,1,'#83cc5a'),(4,0,'#5da03c'),(2,4,'#5da03c'),(5,3,'#83cc5a'),(6,6,'#83cc5a'),(3,6,'#83cc5a'),(0,5,'#5da03c'),(4,5,'#7cc353')): s+=poly([T(x/8,y/8),T((x+1)/8,y/8),T((x+1)/8,(y+1)/8),T(x/8,(y+1)/8)],c)
s+=cell(A,0,0,8,8,'#7d7d86')+cell(A,0,0,8,1,'#8a5f3a')+cell(B,0,0,8,8,'#4c4c56')+cell(B,0,0,8,1,'#5f4027')
G=[".####.",".#...#",".#...#","###..#",".#...#",".#...#",".####."]
on=lambda x,y:0<=y<7 and 0<=x<6 and G[y][x]=='#'
Q=lambda x,y,f:poly([A((1+x)/8,(1.0+y*.93)/8),A((2+x)/8,(1.0+y*.93)/8),A((2+x)/8,(1.0+(y+1)*.93)/8),A((1+x)/8,(1.0+(y+1)*.93)/8)],f)
# the crust round it, what has run over at its foot, and the lava, hotter towards the middle of each stroke
for y in range(-1,8):
    for x in range(-1,7):
        if not on(x,y) and any(on(x+i,y+j) for i in (-1,0,1) for j in (-1,0,1)) and y<7.2: s+=Q(x,min(y,6.6),'#3b2a2c' if (x*3+y*5)%4 else '#5a2f26')
for x,y,f in ((4,7,'#ff7a1c'),): s+=poly([A((1+x)/8,(1.0+y*.93)/8),A((2+x)/8,(1.0+y*.93)/8),A((2+x)/8,1.10),A((1+x)/8,1.10)],f)
L=['#f4541a','#ff7a1c','#ff9a2a','#ffbf45','#ffdf70']
H=[".1231.",".1...2",".3...3","243..2",".2...1",".3...3",".2431."]
for y in range(7):
    for x in range(6):
        if on(x,y): s+=Q(x,y,L[int(H[y][x])])
s+=cell(B,1.5,3,5,3,'#2a1a0c')+cell(B,2,3.4,4,2.6,'#ffb347')+cell(B,2,5.2,4,.8,'#a8652a')
s+='</svg>'
open(R+'src/app/icon.svg','w').write(s)
import io, cairosvg
for f,n in (('icon-32',32),('icon-192',192),('icon-512',512),('apple-touch-icon',180)):
    im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(),output_width=n*4,output_height=n*4))).convert('RGBA').resize((n,n),Image.LANCZOS)
    # room round it where the phone cuts the picture to a shape of its own, and there and on the home screen the night sky behind it
    if n>32: b=Image.new('RGBA',(n,n),(20,24,48,255) if f=='apple-touch-icon' else (0,0,0,0)); k=round(n*.84); i=im.resize((k,k),Image.LANCZOS); b.alpha_composite(i,((n-k)//2,(n-k)//2)); im=b.convert('RGB') if f=='apple-touch-icon' else b
    im.save(R+f'public/{f}.png',optimize=True)
# --- share picture: the block at sunset over its clouds, near enough that the title is read in a chat
if os.path.exists('sn/heild.png'):
    import numpy as np, himinn
    from myndavel import CAM
    k=2.35; c=CAM['breid']; w,h=1240,640; W,H=round(w*k),round(h*k); himinn.teikna('breid','sn/himinn-deiling',(-w/2,-h/2,w,h),W,H,3); sky=Image.fromarray(np.fromfile('sn/himinn-deiling-1.raw',np.uint8).reshape(H,W,3)); b=Image.open('sn/heild.png').resize((round(c['pw']*k),round(c['ph']*k)),Image.LANCZOS)
    x,y=(sky.width-b.width)//2,(sky.height-b.height)//2; sky.paste(b,(x,y),b); sky.crop((x-36,y+round(118*k),x-36+1200,y+round(118*k)+630)).save(R+'public/sneid/deiling.jpg',quality=88)
