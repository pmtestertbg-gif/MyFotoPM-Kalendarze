"""Statyczne, przycięte (Latin + Latin Extended-A) wersje fontów OFL z github.com/google/fonts."""
import base64,json,io,sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
src=sys.argv[1]
F=[('Kaushan','Kaushan',None),('Pacifico','Pacifico',None),('Caveat-Bold','Caveat',700),('Playfair-Regular','Playfair',500),('Playfair-Bold','Playfair',800),
('Cormorant-Regular','Cormorant',500),('Cormorant-Bold','Cormorant',700),('Montserrat-Regular','Montserrat',500),('Montserrat-Bold','Montserrat',800),
('Lato-Regular','LatoR',None),('Lato-Bold','LatoB',None),('Oswald-Regular','Oswald',400),('Oswald-Bold','Oswald',600),('Barlow-Regular','BarlowR',None),('Barlow-Bold','BarlowB',None),('Nunito-Regular','Nunito',500),('Nunito-Bold','Nunito',800)]
u=list(range(0x20,0x7f))+list(range(0xa0,0x180))+[0x218,0x219,0x21a,0x21b,0x2013,0x2014,0x2018,0x2019,0x201a,0x201c,0x201d,0x201e,0x2022,0x2026,0x20ac,0x2192,0x2190,0x2116]
out={}
for name,f,w in F:
    t=TTFont(f'{src}/{f}.ttf')
    if w and 'fvar' in t: t=instancer.instantiateVariableFont(t,{'wght':w})
    o=subset.Options(); o.layout_features=['kern','liga','calt','ccmp','locl','mark','mkmk']; o.hinting=False; o.name_IDs=[0,1,2,3,4,5,6,13,14]; o.notdef_outline=True
    s=subset.Subsetter(o); s.populate(unicodes=u); s.subset(t)
    for r in t['name'].names:
        if r.nameID==6: r.string='KAL'+name
    cm=t.getBestCmap(); miss=[c for c in 'ąćęłńóśźżĄĆĘŁŃÓŚŹŻ–•…' if ord(c) not in cm]
    b=io.BytesIO(); t.save(b); out[name]=base64.b64encode(b.getvalue()).decode()
    print(name,len(b.getvalue()),'brak:',miss, 'glyf' in t)
json.dump(out,open('src/data/fonts.json','w'))
