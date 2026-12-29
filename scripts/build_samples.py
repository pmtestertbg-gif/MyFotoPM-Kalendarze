"""Zdjęcia przykładowe -> docs/przyklady/<miesiąc>.js (JPEG bez EXIF/GPS, jako base64).
Pliki .js, a nie .jpg, bo tylko tak wczytają się także po dwukliku w plik HTML (file://).
Użycie: python3 scripts/build_samples.py styczen=plik.jpg luty=plik.jpg ..."""
import sys, io, base64, os
from PIL import Image, ImageOps
os.makedirs('docs/przyklady', exist_ok=True); total=0
for a in sys.argv[1:]:
    m,f=a.split('=',1); im=Image.open(f); ex=bool(im.getexif().get_ifd(0x8825)); src=im.size
    icc=im.info.get('icc_profile'); im=ImageOps.exif_transpose(im)
    if icc:
        from PIL import ImageCms
        try: im=ImageCms.profileToProfile(im,ImageCms.ImageCmsProfile(io.BytesIO(icc)),ImageCms.createProfile('sRGB'),outputMode='RGB')
        except Exception as e: print('icc',e)
    im=im.convert('RGB'); w=min(im.width,2600 if im.width>im.height else 2400); im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS) if w<im.width else im
    b=io.BytesIO(); im.save(b,'JPEG',quality=84,optimize=True,progressive=True,subsampling=0 if m=='maj' else 2)
    total+=len(b.getvalue()); print(m,src,'->',im.size,len(b.getvalue())//1024,'KB','GPS' if ex else '')
    open(f'docs/przyklady/{m}.js','w').write(f'(self.MFPM_PRZYKLADY??={{}})[{m!r}]="{base64.b64encode(b.getvalue()).decode()}"\n')
print(total//1024,'KB razem')
