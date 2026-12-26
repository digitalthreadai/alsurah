# Turns one finished pair of renders, the surah map and the positions into the files the app loads.
import sys,json,os
from PIL import Image
import numpy as np
k,shape=sys.argv[1:3]; R=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../..')+'/'; O=os.environ.get('SCENE_WORK',R+'.scenes')+'/'; D=R+'public/worlds/'; t=f'{O}{k}-{shape}'
size=None
for part in ('night','lit'):
    im=Image.open(f'{t}-{part}.png').convert('RGB'); size=im.size; im.save(f'{D}{k}-{shape}-{part}.webp',quality=84,method=6)
a=np.array(Image.open(f'{t}-id.png').convert('RGB'))[...,0]; small=(size[0]//2,size[1]//2)
ids=Image.fromarray(a).resize(small,Image.NEAREST); ids.save(f'{D}{k}-{shape}-id.png',optimize=True)
b=np.array(ids); found=[n for n in range(1,115) if (b==n).any()]; J=json.load(open(f'{t}-centers.json')); spots={}
for n in range(1,115):
    ys,xs=np.nonzero(a==n)
    if len(xs)<4: continue
    c=J['centers'][str(n)]; H,W=a.shape
    # Books and lamps are measured from their own pixels. A dome window keeps its star as the centre.
    if k=='dome': spots[n]=[round(float(v),4) for v in c]
    else: x0,x1=np.percentile(xs,[1,99]); y0,y1=np.percentile(ys,[1,99]); spots[n]=[round(float((x0+x1)/2/W),4),round(float((y0+y1)/2/H),4),round(float((x1-x0)/2/W),4),round(float((y1-y0)/2/H),4)]
out={'width':small[0],'height':small[1],'spots':spots}
if 'mirror' in J: out['mirror']={n:p for n,p in J['mirror'].items() if p[1]<1.1}
json.dump(out,open(f'{D}{k}-{shape}-plan.json','w'),separators=(',',':'))
if shape=='tall': im=Image.open(f'{t}-lit.png').convert('RGB'); w,h=im.size; im.resize((600,1000),Image.LANCZOS).save(f'{D}{k}-thumb.webp',quality=80,method=6)
odd=[int(v) for v in np.unique(b) if v>114 and v not in (200,255)]
print('PACKED',k,shape,small,'surahs on the map:',len(found),'missing:',[n for n in range(1,115) if n not in found],'stray values:',odd,flush=True)
