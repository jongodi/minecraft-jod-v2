# the textures: one block of texels, and what each is to the light
import json, base64, io, numpy as np, re
from PIL import Image
T=json.load(open('town/textures.json')); NAME=[t['resourcePath'] for t in T]; IX={n:i for i,n in enumerate(NAME)}
LEAFY=re.compile(r'leaves|vine|grass(?!_block)|fern|flower|petal|azalea|sapling|kelp|sugar_cane|wheat|carrot|potato|beet|bamboo_(large|small|single|stalk)|rose|tulip|dandelion|poppy|lily|lilac|peony|orchid|allium|bluet|daisy|bush|sprout|roots|leaf_litter|stem$|hanging_moss|dripleaf|cactus_flower|spore|moss_carpet')
POL=re.compile(r'polished|quartz|smooth_stone|glazed|/ice|packed_ice|blue_ice|concrete$|prismarine|obsidian'); MET=re.compile(r'gold_block|iron_block|copper_block|cut_copper$|netherite_block|bell|lightning_rod')
FULLE=re.compile(r'shroomlight|glowstone|sea_lantern|froglight|lava_|sea_pickle|fire(_0|_1)?$|/beacon|end_rod'); PARTE=re.compile(r'lantern|torch|candle.*lit|_lit|_on$|jack_o|campfire_fire|soul|magma|bulb|lamp_on|glow|active|portal')
def table():
    Tx=np.zeros(len(T),np.dtype([('off','<i4'),('w','<u2'),('h','<u2'),('kind','u1'),('emit','u1'),('pad','u1',2)])); tx=[]; off=0; mean=np.zeros((len(T),4),np.float32)
    for i,t in enumerate(T):
        a=np.asarray(Image.open(io.BytesIO(base64.b64decode(t['texture'].split(',')[1]))).convert('RGBA')) if t.get('texture','').startswith('data:') else np.full((1,1,4),255,np.uint8)
        h,w=a.shape[:2]; n=NAME[i]
        if h>w and h%w==0 and 'entity' not in n and 'item/' not in n: a=a[:w]; h=w   # the first picture of one that moves
        al=a[...,3]; holes=(al<100).any(); half=((al>8)&(al<247)).mean()>.02
        if 'water_' in n and 'cauldron' not in n: k=3
        elif re.search(r'/lava_(still|flow)$',n): k=7
        elif t['halfTransparent'] and re.search(r'glass|ice|honey|slime|portal|bottle',n): k=2
        elif holes and LEAFY.search(n): k=4
        elif holes: k=1
        elif POL.search(n): k=5
        elif MET.search(n) and 'oxid' not in n: k=6
        else: k=4 if 'leaves' in n else 0
        e=255 if FULLE.search(n) else 150 if PARTE.search(n) and 'unlit' not in n and not n.endswith('_off') else 0
        Tx[i]=(off,w,h,k,e,(1 if re.search(r'grass_block_(top|side_overlay)',n) else 0,0)); tx.append(a.reshape(-1,4)); off+=w*h
        m=al.reshape(-1)>100; mean[i,:3]=a.reshape(-1,4)[m,:3].mean(0) if m.any() else 0; mean[i,3]=m.mean()
    return Tx,np.concatenate(tx).copy(),mean
def tid(n):
    for p in ('','minecraft:block/','minecraft:'):
        if p+n in IX: return IX[p+n]
    raise KeyError(n)
