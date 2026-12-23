# The site's icon (src/app/icon.svg; the png sizes in public/ are the same drawing) and the share picture, from the block.
import os
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../')
from PIL import Image, ImageDraw
# --- icon: one block of it. Grass on top, the gold letter in the lit side, a room in the dark one
W=64; cx=32
A=lambda u,v:(cx-28+u*28, 18+u*14+v*32)          # left face, u,v in 0..1
B=lambda u,v:(cx+u*28, 32-u*14+v*32)              # right face
def poly(p,f): return '<path fill="%s" d="M%s z"/>'%(f,' L'.join('%g %g'%(round(x,2),round(y,2)) for x,y in p))
def cell(F,x,y,w,h,f,n=8): return poly([F(x/n,y/n),F((x+w)/n,y/n),F((x+w)/n,(y+h)/n),F(x/n,(y+h)/n)],f)
s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
s+=poly([(32,3.5),(60.5,18),(60.5,50.5),(32,65),(3.5,50.5),(3.5,18)],'#101425')
s+=poly([(cx,4),(cx+28,18),(cx,32),(cx-28,18)],'#6fb84a')
T=lambda u,v:(cx+(u-v)*28,4+(u+v)*14)
for x,y,c in ((1,1,'#83cc5a'),(4,0,'#5da03c'),(2,4,'#5da03c'),(5,3,'#83cc5a'),(6,6,'#83cc5a'),(3,6,'#83cc5a'),(0,5,'#5da03c'),(4,5,'#7cc353')): s+=poly([T(x/8,y/8),T((x+1)/8,y/8),T((x+1)/8,(y+1)/8),T(x/8,(y+1)/8)],c)
s+=cell(A,0,0,8,8,'#7d7d86')+cell(A,0,0,8,1,'#8a5f3a')+cell(B,0,0,8,8,'#4c4c56')+cell(B,0,0,8,1,'#5f4027')
G=[".####.",".#...#",".#...#","###..#",".#...#",".#...#",".####."]
for r,l in enumerate(G):
    q=0
    while q<6:
        if l[q]=='#':
            e=q
            while e<6 and l[e]=='#': e+=1
            s+=poly([A((1+q)/8,(1.0+r*.93)/8),A((1+e)/8,(1.0+r*.93)/8),A((1+e)/8,(1.0+(r+1)*.93)/8),A((1+q)/8,(1.0+(r+1)*.93)/8)],'#ffd04a'); q=e
        else: q+=1
s+=cell(B,1.5,3,5,3,'#2a1a0c')+cell(B,2,3.4,4,2.6,'#ffb347')+cell(B,2,5.2,4,.8,'#a8652a')
s+='</svg>'
open(R+'src/app/icon.svg','w').write(s)
# --- share picture: the block on its sky, near enough that the title is read in a chat
sky=Image.new('RGB',(1200,630),(150,196,232))
for n,x,y,w in ((2,-90,190,240),(3,70,-30,230)):
    c=Image.open(R+f'public/sneid/sky-{n}.webp').convert('RGBA'); c=c.resize((w,round(c.height*w/c.width)),Image.LANCZOS); sky.paste(c,(x,y),c)
b=Image.open('sn/breid-0.png'); w=900; b=b.resize((w,round(w*.8)),Image.LANCZOS); sky.paste(b,(292,-126),b)
sky.save(R+'public/sneid/deiling.jpg',quality=88)
