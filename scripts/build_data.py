"""Buduje src/data/namedays.json z trzech opublikowanych baz (licencja MIT).
Użycie: python3 scripts/build_data.py <name-day-calendar/PL.yaml> <imieniny/lib/imiona.js> <nameday-api/namedays.json>"""
import sys, re, json, yaml, calendar
pl, js, api = sys.argv[1:4]
days=[f"{m:02d}-{d:02d}" for m in range(1,13) for d in range(1,calendar.monthrange(2024,m)[1]+1)]
y=yaml.safe_load(open(pl,encoding='utf8'))
root=y['namedays']['PL']['days']
A={k:[n['name'] for n in v] for k,v in root.items()}
t=open(js,encoding='utf8').read(); t=t[t.index('['):t.rindex(']')+1]
t=re.sub(r"'(ulku|cenk)'","''",t); t=re.sub(r'//.*','',t).replace("'",'"'); t=re.sub(r',(?:\s*,)+',',',t); t=re.sub(r',(\s*[\]}])',r'\1',t)
B={f"{m+1:02d}-{d+1:02d}":v for m,mm in enumerate(json.loads(t)) for d,v in enumerate(mm)}
t=re.sub(r',(\s*[\]}])',r'\1',open(api,encoding='utf8').read())
C={f"{r['month']:02d}-{r['day']:02d}":[s.strip() for s in r['pl'].split(',') if s.strip()] for r in json.loads(t)}
for n,S in (('scienny',A),('rozszerzony',B),('api',C)):
    miss=[d for d in days if not S.get(d) or S[d]==['n/a']]
    print(n,len(S),'brak:',miss,'extra:',[k for k in S if k not in days])
def ov(X,Y): return sum(any(n in Y.get(d,[]) for n in X.get(d,[])) for d in days)
print('zgodność dni: ściennego z rozszerzonym',ov(A,B),'z api',ov(A,C))
if len(sys.argv)>4:
    P={}
    for l in open(sys.argv[4],encoding='utf8').read().split('\n')[1:]:
        if ',' in l:
            n,d=l.strip().split(',');dd,mm=d.split('.');P.setdefault(f'{mm}-{dd}',[]).append(n)
    print('kontrola pnd: dni',ov(A,P),'imion zgodnych',sum(n in P.get(d,[]) for d in days for n in A[d]),'/',sum(len(A[d]) for d in days))
    print('B vs pnd',ov(B,P)); print([ (d,A[d],P.get(d)) for d in days if not any(n in P.get(d,[]) for n in A[d])][:9])
def clean(S):
    # poprawki oczywistych błędów zapisu w bazach dodatkowych (kropka zamiast przecinka, mała litera, odnośniki)
    o={}
    for d,a in S.items():
        r=[]
        for n in a:
            for q in re.split(r'[.,]\s*',n):
                q=q.strip(); q=q[:1].upper()+q[1:]
                if re.match(r'^[A-ZŁŚŻŹĆ][a-ząćęłńóśźżé]+([ -][A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+)*$',q) and q not in r: r.append(q)
                elif q: print('pominięto',d,repr(n))
        o[d]=r
    return o
A,B,C=clean(A),clean(B),clean(C)
json.dump({'scienny':[A[d] for d in days],'rozszerzony':[B.get(d,[]) for d in days],'api':[C.get(d,[]) for d in days]},open('src/data/namedays.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
