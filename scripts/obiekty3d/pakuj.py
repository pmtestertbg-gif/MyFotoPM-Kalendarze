"""Rendery PNG -> docs/obiekty/*.js (WebP z przezroczystością) i miniatury do src/data/thumbs.ts.
Użycie: python3 pakuj.py <folder z PNG>"""
import sys,os,re,io,base64,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, median_filter as mf, uniform_filter as uf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); src=sys.argv[1]; out=os.path.join(R,'docs','obiekty'); os.makedirs(out,exist_ok=True)
def clean(im):
    """Odszumia przezroczystość szkła (Cycles nie odszumia kanału alfa) i przycina do obiektu."""
    a=np.asarray(im,'f4')/255; al=a[...,3]; p=a[...,:3]*al[...,None]
    noise=np.sqrt(np.maximum(0,uf(al**2,7)-uf(al,7)**2)); hf=np.abs(al-mf(al,3)); k=np.clip(gf((hf>.06).astype('f4'),6)*9-.35,0,1)
    if k.mean()>.004:
        inside=gf((al>.02).astype('f4'),2)>.97; k=k*gf(inside.astype('f4'),1.5); s=gf(al,4); q=np.stack([gf(p[...,c],1.6) for c in range(3)],-1)
        al=al*(1-k)+s*k; p=p*(1-k[...,None])+q*k[...,None]
    al=np.where(al<.012,0,al); rgb=np.where(al[...,None]>0,p/np.maximum(al,1e-4)[...,None],0); o=np.concatenate([np.clip(rgb,0,1),al[...,None]],-1); o=Image.fromarray((o*255+.5).astype('u1'),'RGBA')
    b=o.getchannel('A').point(lambda v:255 if v>10 else 0).getbbox(); return o.crop((max(0,b[0]-3),max(0,b[1]-3),b[2]+3,b[3]+3))
def webp(im,q): f=io.BytesIO(); im.save(f,'WEBP',quality=q,method=6,alpha_quality=95); return base64.b64encode(f.getvalue()).decode()
tot=0; T={}
first=set(re.findall(r"objs: \['(\w+)'",open(os.path.join(R,'src/data/topics.ts')).read()))
for f in sorted(os.listdir(src)):
    n=f[:-4]
    if not f.endswith('.png'): continue
    im=clean(Image.open(os.path.join(src,f)).convert('RGBA')); s=webp(im,88); tot+=len(s); open(os.path.join(out,n+'.js'),'w').write(f"(self.MFPM_OBIEKTY??={{}})['{n}']='{s}'\n")
    if n in first: t=im.copy(); t.thumbnail((112,112),Image.LANCZOS); T[n]=webp(t,80)
open(os.path.join(R,'src/data/thumbs.ts'),'w').write("/** Miniatury obiektów na kafelkach motywów (plik tworzy scripts/obiekty3d/pakuj.py). */\nexport const THUMBS: Record<string, string> = {\n"+''.join(f"  {k}: '{v}',\n" for k,v in T.items())+"}\n")
print(len(os.listdir(out)),'plików',tot//1024,'KB')
