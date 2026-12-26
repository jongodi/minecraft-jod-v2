# 9. The day's Yule Lad (src/components/badlands/Season.tsx): built of wool the way the crew would build him, in the
# three lights, seen from where the block is seen. He stands eleven blocks tall, so he is found with a sharp eye.
import math, os, subprocess
import numpy as np
from PIL import Image
import berg
from svid import *
from berg import box
from myndavel import CAM
from ljomi import yfir
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/../../public/sneid/'
B=np.array([40.,20.,40.])
def byggja():
    s=Svid(90,60,90,0); f=lambda p:B+np.asarray(p,np.float64)*[1,1,-1]; b=lambda a,c,t,col=(255,255,255):box(s,f,a,c,t,col)
    skin=(255,226,206)
    for x in (.45,2.15):   # stout boots, and wool breeches in them
        b((x,0,-.35),(x+1.4,.9,1.9),'black_wool'); b((x+.1,.9,.1),(x+1.3,2.4,1.7),'gray_wool')
    b((.2,2.2,-.1),(3.8,5.2,1.9),'brown_wool'); b((.1,2.9,-.2),(3.9,3.4,2.),'black_concrete'); b((1.55,2.8,-.32),(2.45,3.5,-.2),'gold_block')
    b((.05,2.0,-.2),(3.95,2.5,2.),'white_wool')
    for x in (-1.0,3.8): b((x,2.9,.2),(x+1.2,5.2,1.6),'brown_wool'); b((x-.05,2.7,.1),(x+1.25,3.2,1.7),'white_wool'); b((x+.1,2.0,.3),(x+1.1,2.7,1.5),'white_terracotta',skin)
    b((.35,5.2,-.4),(3.65,8.0,2.3),'white_terracotta',skin)
    b((.1,4.2,-1.0),(3.9,6.2,.6),'white_wool'); b((.7,3.5,-.95),(3.3,4.2,.2),'white_wool'); b((.1,5.6,.6),(.36,7.6,1.4),'white_wool')
    b((1.55,6.1,-1.15),(2.45,6.9,-.3),'white_terracotta',(255,186,166))
    for x in (.85,2.6): b((x,6.95,-.46),(x+.55,7.5,-.38),'black_concrete'); b((x-.1,7.55,-.55),(x+.65,7.8,-.38),'white_wool')
    b((-.05,7.8,-.75),(4.05,8.6,2.65),'white_wool')   # the hood: long, red, and down on one side
    b((.3,8.6,-.4),(3.7,9.7,2.3),'red_wool'); b((.0,9.7,-.0),(2.8,10.6,2.0),'red_wool'); b((-.8,10.2,.3),(1.4,11.1,1.7),'red_wool'); b((-1.6,9.2,.45),(-.5,10.7,1.55),'red_wool'); b((-1.75,8.2,.3),(-.35,9.3,1.7),'white_wool')
    # his lantern, held out before him
    b((4.0,.9,-1.0),(4.8,1.8,-.2),'glowstone'); b((3.9,1.8,-1.1),(4.9,2.05,-.1),'black_concrete'); b((3.9,.7,-1.1),(4.9,.9,-.1),'black_concrete'); b((4.3,2.05,-.7),(4.5,2.5,.6),'black_concrete')
    q=B+[4.4,2.6,3.2]; s.lamp(tuple(q),.5,(30,17,7.5)); s.write('lad.bin')
if __name__=='__main__':
    byggja(); c=CAM['breid']; y,p=math.radians(c['yaw']),math.radians(c['pit']-6); F=np.array([math.sin(y)*math.cos(p),-math.sin(p),-math.cos(y)*math.cos(p)]); t=B+[1.6,5.5,-.8]; W,H,V=280,460,12.6
    e=t-F*90; subprocess.run(['./ljos','lad.bin','lad',str(W),str(H),str(-2*math.degrees(math.atan(V/2/90))),*[str(v) for v in (*e,*t)],'5'],check=True,stderr=subprocess.DEVNULL)
    for l,n in enumerate(('dagur','solsetur','nott')):
        a=np.fromfile(f'lad-{l}.raw',np.uint8).reshape(H,W,4); 
        if l==2: a[...,:3]=np.clip(a[...,:3].astype(float)*1.25+6,0,255).astype(np.uint8)   # by the light of the town
        Image.fromarray(a,'RGBA').save(OUT+f'lad-{n}.webp',quality=86,method=6)
    os.remove('lad.bin')
