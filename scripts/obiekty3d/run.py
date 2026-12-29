import sys,time,os; from lib import *; import obj1; mods=[obj1]
for q in('obj2','obj3'):
    try: mods.append(__import__(q))
    except ModuleNotFoundError: pass
res=int(sys.argv[1]); spp=int(sys.argv[2]); out=sys.argv[3]; os.makedirs(out,exist_ok=True)
CAM={'pills':(.2,-1,.95),'coins':(.3,-1,.6),'football':(0,-1,.15),'pizza':(.1,-1,1.3),'pan':(.2,-1,1),'gem':(0,-1,.42)}
for n in sys.argv[4:]:
    if os.path.exists(f'{out}/{n}.png'): continue
    t=time.time()
    try:
        fn=next(getattr(m,n) for m in mods if hasattr(m,n)); reset(); fn(); render(f'{out}/{n}.png',CAM.get(n,(.3,-1,.32)),res,spp); print('OK',n,round(time.time()-t,1),flush=True)
    except Exception as e: import traceback; print('ERR',n,traceback.format_exc().splitlines()[-3:],flush=True)
