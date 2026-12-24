# 6. The rooms' pictures -> what the site serves (public/sneid/rum)
import os, shutil
from PIL import Image, ImageFilter
OUT=os.path.dirname(os.path.abspath(__file__))+'/../../public/sneid/rum/'; shutil.rmtree(OUT,ignore_errors=True); os.makedirs(OUT)
S={'breitt':('b',(840,1280)),'hatt':('h',(1280,1800))}
def small(m,h):
    w=round(m.width*h/m.height); return m if h==m.height else m.resize((w,h),Image.LANCZOS).filter(ImageFilter.UnsharpMask(.7,50,0))
for k in ('taflan','eftirlyst','hillan','myndir','einvigi','kvold'):
    for s,(n,H) in S.items():
        a=Image.open(f'opin/{k}-{s}.png').convert('RGB'); m=Image.open(f'opin/{k}-{s}-m.png').convert('L')
        for i,h in enumerate(H): small(a,h).save(f'{OUT}{k}-{n}{i+1}.avif',quality=[58,50][i],speed=4)
        h=900; w=round(m.width*h/m.height); m=m.resize((w,h),Image.LANCZOS); z=Image.new('L',m.size,0); Image.merge('RGBA',(z,z,z,m)).save(f'{OUT}{k}-{n}m.webp',quality=1,alpha_quality=100,method=6)
for s,(n,H) in S.items():
    if os.path.exists(f'opin/bal-{s}.png'): Image.open(f'opin/bal-{s}.png').save(f'{OUT}bal-{n}.avif',quality=60,speed=4)
Image.open('opin/skotmark.png').save(OUT+'skotmark.webp',quality=88,method=6)
r=Image.open('opin/rammi.png'); r.save(OUT+'rammi.webp',quality=86,method=6)
for n in ('bladid','skinn'): Image.open(f'opin/{n}.png').save(OUT+n+'.webp',quality=96,method=6)
# the ground under the board and the walls, 1280 of the page across, and the 440 in the middle of it for a phone, which sees no more
j=Image.open('opin/jord.png').convert('RGB'); q=j.width//32
for f,y0,y1 in (('gras',0,8),('berg',8,32)):
    i=j.crop((0,y0*q,j.width,y1*q)); m=round(j.width*440/1280/2); i.save(OUT+f+'.avif',quality=46,speed=4); i.crop((j.width//2-m,0,j.width//2+m,i.height)).save(OUT+f+'-h.avif',quality=46,speed=4)
for f in sorted(os.listdir(OUT)): print(f,os.path.getsize(OUT+f)//1024,end='  ')
