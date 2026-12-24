# The light round what shines, as a lens and the air give it: three soft halos, wide, wider and widest, in blocks.
import cv2, numpy as np
HALOS=((.7,.30),(2.4,.16),(8.,.10))
def ljomi(g,unit,k):
    """g: what shines by itself, a quarter of the picture's size, as ljos.c writes it; unit: how many of its points a block is"""
    b=np.zeros_like(g)
    for s,w in HALOS: b+=w*cv2.GaussianBlur(g,(0,0),max(.3,s*unit))
    return .85*np.clip(1-np.exp(-b*k),0,1)**(1/1.9)
def yfir(a,g):
    """a picture (0 to 255) with the halos laid over it"""
    h,w=a.shape[:2]; b=cv2.resize(g,(w,h),interpolation=cv2.INTER_LINEAR); return ((1-(1-a.astype(np.float32)/255)*(1-b))*255+.5).clip(0,255).astype(np.uint8)
