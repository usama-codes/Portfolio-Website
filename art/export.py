import glob,os
from PIL import Image
D='/home/iosamaayaz/Coding/Portfolio-Website/public/sea/'; os.makedirs(D,exist_ok=True)
for t in('day','night'):
  for s in 'lp':
    f=f'out/sea-{t}-{s}.png'; fs=sorted(glob.glob(f'out/seascout-{t}-{s}_*.png'))
    if len(fs)<20: continue
    Image.open(f).convert('RGB').save(D+f'sea-{t}-{s}.webp',quality=80,method=6)
    a=[Image.open(q).convert('RGBA') for q in fs]; S=Image.new('RGBA',(a[0].width*20,a[0].height))
    for i,q in enumerate(a): S.paste(q,(i*q.width,0))
    S.save(D+f'scout-{t}-{s}.webp',quality=80,method=6)
for q in sorted(os.listdir(D)): print(q,os.path.getsize(D+q)//1024,'KB')
