# 4b. The words that are built into the block, set in Joðletur at its own eight pixels: stafir.txt, a bitmap each.
import os
from PIL import Image, ImageDraw, ImageFont
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
F=ImageFont.truetype(os.path.join(R,'src/app/fonts/jodletur.ttf'),8)
# the order is the number each has in the plans; every bitmap is 16 rows with the capitals' top on row 4
ORD=['Heimur','síðan sumarið 2024','síðan sumarið','2024','Taflan','Harðhausar','Spilakvöld','Á hillunni','Myndir','Taka mið']
# seen from the side and in blocks, the font's ð closes up and reads as å: on the boards it gets a stroke that is open
ED=['  # #','   # ','  # #',' ####','#   #','#   #','#   #',' ### ']
def skrifa(t,board):
    im=Image.new('1',(200,24)); d=ImageDraw.Draw(im); x=4
    for i,p in enumerate(t.split('ð') if board else [t]):
        if i:
            for r,l in enumerate(ED):
                for q,c in enumerate(l):
                    if c=='#': im.putpixel((x+q,10+r),1)
            x+=6
        d.text((x,8),p,font=F,fill=1); x+=round(F.getlength(p))
    return im
out=[]
for n,t in enumerate(ORD):
    im=skrifa(t,n>3); b=im.getbbox()
    im=im.crop((b[0],7,b[2],23)); out.append([''.join('#' if im.getpixel((x,y)) else '.' for x in range(im.width)) for y in range(16)])
open('stafir.txt','w').write(f'{len(out)}\n'+''.join(f'{len(r[0])}\n'+'\n'.join(r)+'\n' for r in out))
