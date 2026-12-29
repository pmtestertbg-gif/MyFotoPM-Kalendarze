"""Profil FOGRA39L Coated (domena publiczna) + tablica 33^3 sRGB->CMYK policzona przez LittleCMS (relatywna kolorymetria + BPC)."""
import sys,base64,json,numpy as np
from PIL import Image,ImageCms
p=sys.argv[1]; N=33
g=np.round(np.linspace(0,255,N)).astype('uint8')
r,gg,b=np.meshgrid(g,g,g,indexing='ij'); im=Image.fromarray(np.stack([r,gg,b],-1).reshape(N*N,N,3))
tr=ImageCms.buildTransform(ImageCms.createProfile('sRGB'),p,'RGB','CMYK',renderingIntent=1,flags=ImageCms.Flags.BLACKPOINTCOMPENSATION)
o=np.asarray(ImageCms.applyTransform(im,tr)); print(o.shape,'biel',o[-1,-1],'czerń',o[0,0],o[0,0].sum()/2.55,'max TAC',o.sum(-1).max()/2.55)
json.dump({'n':N,'lut':base64.b64encode(o.tobytes()).decode(),'icc':base64.b64encode(open(p,'rb').read()).decode()},open('src/data/cmyk.json','w'))
