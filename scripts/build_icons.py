"""Ikony Lucide (ISC) -> ścieżki bezwzględne M/L/C/Z (działają tak samo w SVG, Canvas i PDF)."""
import re,json,xml.etree.ElementTree as E,sys
from fontTools.svgLib.path import parse_path
from fontTools.pens.recordingPen import RecordingPen
D='node_modules/lucide-static/icons/'
N={'cake':'Tort','party-popper':'Impreza','gift':'Prezent','heart':'Serce','gem':'Pierścionek','baby':'Dziecko','star':'Gwiazda','trophy':'Trofeum','crown':'Korona','plane':'Samolot','car':'Samochód','train-front':'Pociąg','ship':'Statek','tent':'Namiot','tree-palm':'Palma','mountain':'Góry','bike':'Rower','dumbbell':'Trening','sofa':'Kanapa','pizza':'Pizza','coffee':'Kawa','beer':'Piwo','wine':'Wino','cat':'Kot','dog':'Pies','paw-print':'Łapa','rabbit':'Zając','fish':'Ryba','egg':'Jajko','flower-2':'Kwiat','leaf':'Liść','tree-pine':'Choinka','snowflake':'Śnieżynka','sun':'Słońce','moon':'Księżyc','flame':'Ogień','umbrella':'Parasol','church':'Kościół','cross':'Krzyż','flag':'Flaga','shield':'Tarcza','book-open':'Książka','graduation-cap':'Szkoła','briefcase':'Praca','hammer':'Narzędzia','stethoscope':'Lekarz','house':'Dom','bell':'Dzwonek','music':'Muzyka','camera':'Aparat','drone':'Dron','aperture':'Przysłona','glasses':'Okulary','smile':'Uśmiech','anchor':'Kotwica','syringe':'Strzykawka','pill':'Lek','heart-pulse':'Puls','activity':'EKG','bandage':'Plaster','thermometer':'Termometr','ambulance':'Karetka','hand-heart':'Opieka','clipboard-plus':'Karta pacjenta','wind':'Oddech','gauge':'Wskaźnik','monitor':'Monitor','brain':'Mózg','bone':'Kość','test-tube':'Probówka','microscope':'Mikroskop','flask-conical':'Kolba','atom':'Atom','sparkles':'Blask','shield-check':'Ochrona','droplets':'Krople','siren':'Syrena','helicopter':'Śmigłowiec','cog':'Zębatka','drill':'Wiertarka','bolt':'Nakrętka','circle-gauge':'Miernik','cylinder':'Wałek','factory':'Fabryka','glass-water':'Szklanka','diamond':'Diament','axe':'Siekiera','trees':'Las','ruler':'Linijka','zap':'Piorun','anvil':'Kowadło','wrench':'Klucz','hard-hat':'Kask','brick-wall':'Mur','construction':'Budowa','shovel':'Łopata','plug':'Wtyczka','lightbulb':'Żarówka','cpu':'Procesor','cable':'Kabel','landmark':'Urząd','building-2':'Budynek','stamp':'Pieczęć','file-text':'Dokument','map':'Mapa','handshake':'Uścisk dłoni','coins':'Monety','calculator':'Kalkulator','receipt':'Paragon','percent':'Procent','chart-column':'Wykres','chart-pie':'Wykres kołowy','chart-line':'Trend','database':'Baza danych','scale':'Waga','gavel':'Młotek sędziego','scroll-text':'Zwój','briefcase-business':'Teczka','signature':'Podpis','volleyball':'Siatkówka','goal':'Cel','shirt':'Koszulka','whistle':'Gwizdek','timer':'Stoper','medal':'Medal','footprints':'Ślady','route':'Trasa','waves':'Fale','pencil':'Ołówek','apple':'Jabłko','backpack':'Plecak','blocks':'Klocki','puzzle':'Puzzle','palette':'Paleta','fire-extinguisher':'Gaśnica','badge':'Odznaka','radio':'Radio','binoculars':'Lornetka','compass':'Kompas','bird':'Ptak','tractor':'Traktor','sprout':'Kiełek','scissors':'Nożyczki','spray-can':'Spray','fan':'Wentylator','chef-hat':'Czapka kucharza','cooking-pot':'Garnek','utensils':'Sztućce','croissant':'Rogalik','soup':'Zupa','fuel':'Paliwo','key-round':'Kluczyk','truck':'Ciężarówka','code':'Kod','terminal':'Terminal','laptop':'Laptop','image':'Zdjęcie','guitar':'Gitara','piano':'Pianino','mic':'Mikrofon','headphones':'Słuchawki','drum':'Bęben'}
f=lambda v:('%.2f'%v).rstrip('0').rstrip('.')
def ell(cx,cy,rx,ry): return f'M{cx-rx} {cy}A{rx} {ry} 0 1 1 {cx+rx} {cy}A{rx} {ry} 0 1 1 {cx-rx} {cy}Z'
out={}
for n,l in N.items():
    s=''
    for e in E.parse(D+n+'.svg').getroot():
        t=e.tag.split('}')[-1]; a={k:v for k,v in e.attrib.items()}; g=lambda k,d=0:float(a.get(k,d))
        if t=='path': d=a['d']
        elif t=='circle': d=ell(g('cx'),g('cy'),g('r'),g('r'))
        elif t=='ellipse': d=ell(g('cx'),g('cy'),g('rx'),g('ry'))
        elif t=='line': d=f"M{a['x1']} {a['y1']}L{a['x2']} {a['y2']}"
        elif t in('polyline','polygon'): d='M'+a['points']+('Z' if t=='polygon' else '')
        elif t=='rect':
            x,y,w,h=g('x'),g('y'),g('width'),g('height'); r=float(a.get('rx',a.get('ry',0)))
            d=f'M{x+r} {y}H{x+w-r}A{r} {r} 0 0 1 {x+w} {y+r}V{y+h-r}A{r} {r} 0 0 1 {x+w-r} {y+h}H{x+r}A{r} {r} 0 0 1 {x} {y+h-r}V{y+r}A{r} {r} 0 0 1 {x+r} {y}Z' if r else f'M{x} {y}H{x+w}V{y+h}H{x}Z'
        else: raise SystemExit(t)
        p=RecordingPen(); parse_path(d,p)
        for op,pts in p.value:
            if op in('closePath',): s+='Z'
            elif op=='endPath': pass
            else: s+={'moveTo':'M','lineTo':'L','curveTo':'C','qCurveTo':'Q'}[op]+' '.join(f(c) for q in pts for c in q)
    out[n]=[l,s]
json.dump(out,open('src/data/icons.json','w'),ensure_ascii=False); print(len(out),sum(len(v[1]) for v in out.values()))
