# يدمج مناطق الدعم والمقاومة والمستهدفات (نفس تقارير القطاعات) في داتا البوت وصفحات الأسهم
import json,re,sys
CALC=sys.argv[1]  # wk<MMDD>/calc.json
P='functions/_lib/stkdata.js'
s=open(P).read();hdr,js=s.split('export default ',1);D=json.loads(js.rstrip().rstrip(';'))
X=json.load(open(CALC))
r2=lambda v,c:None if v is None else round(v,3 if c<1 else 2)
n=0
for t,v in X.items():
    if not v: continue
    x=D['s'].get({'AIH':'AIHC'}.get(t,t))
    if x is None: continue
    c=v['c']
    same=v.get('lastd')==D.get('iso')
    if same: x['c']=c
    c=x['c']
    for k in ('20','50','100','200'):
        m=v['ma'].get(k) if isinstance(v['ma'],dict) else None
        if m is None: m=v['ma'].get(int(k)) if isinstance(v['ma'],dict) else None
        if m is not None and same: x['m'+k]=r2(m,c)
    x['zs1']=[r2(a,c) for a in v['S1'][:2]];x['zs2']=[r2(a,c) for a in v['S2'][:2]]
    x['zr1']=[r2(a,c) for a in v['R1'][:2]];x['zr2']=[r2(a,c) for a in v['R2'][:2]]
    x['s1'],x['s2'],x['r1'],x['r2']=x['zs1'][0],x['zs2'][0],x['zr1'][1],x['zr2'][1]
    x['up'],x['upc'],x['dn'],x['dnc']=r2(v['UP'],c),r2(v['UPc'],c),r2(v['DN'],c),r2(v['DNc'],c)
    n+=1
for t,x in D['s'].items():
    if 'zs1' not in x:
        for k in ('s1','s2','r1','r2'):
            if k in x: x[k]=r2(x[k],x['c'])
open(P,'w').write(hdr+'export default '+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
print('zones',n,'of',len(D['s']),'missing',[t for t in X if X[t] and t not in D['s']])
