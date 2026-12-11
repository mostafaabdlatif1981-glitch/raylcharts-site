import json,sys,time
sys.path.insert(0,'/home/claude/wk1210');from tvws import bars
from concurrent.futures import ThreadPoolExecutor
C=json.load(open('/home/claude/wk1210/calc.json'))
IDX=['EGX30','EGX70EWI','EGX100EWI','SHARIAH','TAMAYUZ']
syms=IDX+[s for s in C]
jobs=[(s,tf,n) for s in syms for tf,n in (('D',2500 if s in IDX else 1500),('60',500),('5',500))]
def go(j):
    s,tf,n=j
    for i in range(3):
        try:
            b=bars(s,tf,n)
            if b: return j,b
        except Exception: time.sleep(1)
    return j,None
R={}
with ThreadPoolExecutor(8) as ex:
    for (s,tf,n),b in ex.map(go,jobs): R.setdefault(s,{})[tf]=b
json.dump(R,open('allbars.json','w'))
miss=[(s,tf) for s,v in R.items() for tf,b in v.items() if not b]
print(len(R),'missing',len(miss),miss[:40])
