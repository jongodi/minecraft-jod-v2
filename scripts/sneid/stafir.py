# 4b. The words that are built into the block, set in Joðletur at its own eight pixels: stafir.txt, a bitmap each.
import os
from PIL import Image, ImageDraw, ImageFont
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
F=ImageFont.truetype(os.path.join(R,'src/app/fonts/jodletur.ttf'),8)
# the order is the number each has in the plans; every bitmap is 16 rows with the capitals' top on row 4
ORD=['Heimur','síðan sumarið 2024','síðan sumarið','2024','Taflan','Eftirlýst','Spilakvöld','Á hillunni','Myndir','Einvígi']
out=[]
for t in ORD:
    im=Image.new('1',(160,24)); ImageDraw.Draw(im).text((4,8),t,font=F,fill=1); b=im.getbbox()
    im=im.crop((b[0],7,b[2],23)); out.append([''.join('#' if im.getpixel((x,y)) else '.' for x in range(im.width)) for y in range(16)])
open('stafir.txt','w').write(f'{len(out)}\n'+''.join(f'{len(r[0])}\n'+'\n'.join(r)+'\n' for r in out))
