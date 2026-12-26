# The site's icon (src/app/icon.svg; the png sizes in public/ are the same drawing) and the share picture, from the block.
import os
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../')
from PIL import Image, ImageDraw
# --- icon: one block of it, turned so the letter faces us: a tab shows it 16 px wide, and the J has to read there.
# Grass on top, the J of JOÐ in lava in the wide side as in the title on the block, a lit room in the narrow one
import math
th,ph,k=math.radians(25),math.radians(21),43.4        # how far it is turned, how far down we look, the length of an edge
lw,ld,rw,rd,h=k*math.cos(th),k*math.sin(ph)*math.sin(th),k*math.sin(th),k*math.sin(ph)*math.cos(th),k*math.cos(ph)
nx,ny=32-(lw+rw)/2+lw,32-(ld+rd+h)/2+rd+ld            # the near corner of the top
A=lambda u,v:(nx-lw+u*lw,ny-ld+u*ld+v*h)              # the wide side, u,v in 0..1
B=lambda u,v:(nx+u*rw,ny-u*rd+v*h)                    # the narrow one
T=lambda u,v:(nx-lw+u*lw+v*rw,ny-ld+u*ld-v*rd)        # the top
def path(p): return 'M%s z'%' L'.join('%g %g'%(round(x,2),round(y,2)) for x,y in p)
def poly(p,f): return '<path fill="%s" d="%s"/>'%(f,path(p))
def cell(F,x,y,w,h,f,n=8): return poly([F(x/n,y/n),F((x+w)/n,y/n),F((x+w)/n,(y+h)/n),F(x/n,(y+h)/n)],f)
s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
s+='<path fill="#101425" stroke="#101425" stroke-width="1.6" stroke-linejoin="round" d="%s"/>'%path([T(0,1),T(1,1),B(1,1),A(1,1),A(0,1),T(0,0)])
s+=cell(T,0,0,8,8,'#6fb84a')
for x,y,c in ((1,1,'#83cc5a'),(4,0,'#5da03c'),(2,4,'#5da03c'),(5,3,'#83cc5a'),(6,6,'#83cc5a'),(3,6,'#83cc5a'),(0,5,'#5da03c'),(4,5,'#7cc353')): s+=cell(T,x,y,1,1,c)
s+=cell(A,0,0,8,8,'#6c6c76')+cell(A,0,0,8,1,'#8a5f3a')+cell(B,0,0,8,8,'#45454f')+cell(B,0,0,8,1,'#5f4027')
G=["....##","....##","....##","....##","##..##","##..##",".####."]
on=lambda x,y:0<=y<7 and 0<=x<6 and G[y][x]=='#'
Q=lambda x,y,f,to=None:cell(A,1+x,1+y*.93,1,(min(8,1+(y+1)*.93) if to is None else to)-1-y*.93,f)
# the crust round it, what has run over at its foot, and the lava, hotter towards the bend it runs down to
CR=[(x,y) for y in range(8) for x in range(-1,7) if not on(x,y) and any(on(x+i,y+j) for i in (-1,0,1) for j in (-1,0,1))]
LV=[(x,y) for y in range(7) for x in range(6) if on(x,y)]
# each lies on a bed of its own colour, or the wall shows as hairlines between the squares
bed=lambda P,f:'<g stroke="%s" stroke-width=".4">%s</g>'%(f,''.join(Q(x,y,f) for x,y in P))
s+=bed(CR,'#3b2a2c')+bed(LV,'#ff9a2a')
for x,y in CR:
    if not (x*3+y*5)%4: s+=Q(x,y,'#5a2f26')
s+=Q(3,7,'#ff7a1c',8.6)
L=['#f4541a','#ff7a1c','#ff9a2a','#ffbf45','#ffdf70']
H=["....12","....21","....32","....23","21..32","32..43",".2343."]
for x,y in LV:
    if H[y][x]!='2': s+=Q(x,y,L[int(H[y][x])])
s+=cell(B,2,3.3,4,2.7,'#2a1a0c')+cell(B,2.7,3.9,2.6,2.1,'#d9963f')+cell(B,2.7,5.4,2.6,.6,'#7a4a22')
s+='</svg>'
open(R+'src/app/icon.svg','w').write(s)
import io, cairosvg
# how much of the picture the block fills, and what is behind it: nothing in the site's own sizes, the night sky on a home
# screen. icon-maskable is cut to a circle by the phone, so there the block's corners stay inside the middle four fifths
SKY=(20,24,48,255)
for f,n,fill,bg in (('icon-32',32,1,None),('icon-192',192,.92,None),('icon-512',512,.92,None),('icon-maskable-512',512,.66,SKY),('apple-touch-icon',180,.84,SKY)):
    k=round(n*fill); im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(),output_width=k*4,output_height=k*4))).convert('RGBA').resize((k,k),Image.LANCZOS)
    b=Image.new('RGBA',(n,n),bg or (0,0,0,0)); b.alpha_composite(im,((n-k)//2,(n-k)//2)); (b.convert('RGB') if bg else b).save(R+f'public/{f}.png',optimize=True)
# --- share picture: the block at sunset over its clouds, near enough that the title is read in a chat
if os.path.exists('sn/heild.png'):
    import numpy as np, himinn
    from myndavel import CAM
    k=2.35; c=CAM['breid']; w,h=1240,640; W,H=round(w*k),round(h*k); himinn.teikna('breid','sn/himinn-deiling',(-w/2,-h/2,w,h),W,H,3); sky=Image.fromarray(np.fromfile('sn/himinn-deiling-1.raw',np.uint8).reshape(H,W,3)); b=Image.open('sn/heild.png').resize((round(c['pw']*k),round(c['ph']*k)),Image.LANCZOS)
    x,y=(sky.width-b.width)//2,(sky.height-b.height)//2; sky.paste(b,(x,y),b); sky.crop((x-36,y+round(118*k),x-36+1200,y+round(118*k)+630)).save(R+'public/sneid/deiling.jpg',quality=88)
