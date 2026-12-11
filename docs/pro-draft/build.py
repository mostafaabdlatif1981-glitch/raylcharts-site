import json,re,os,html,sys
sys.path.insert(0,'/home/claude/bigLive')
from names import NAMES
A=json.load(open('allbars.json'));C=json.load(open('/home/claude/wk1210/calc.json'))
E=json.load(open('/home/claude/sec1210/ext.json'));D=json.load(open('/home/claude/wk1210/D_old.json'))
RES=json.load(open('results.json'))
RDB={}
for r in json.load(open('rdb.json')): RDB.setdefault(r[0],[]).append(r[1:])
SH={r['c']:r for r in json.load(open('/home/claude/egx33/report_rows.json'))}
SECN={k:(v['n'],v['ic']) for k,v in D['S'].items()}
def pk(b): return [[x[0]+7200,round(x[1],4),round(x[2],4),round(x[3],4),round(x[4],4),int(x[5]) if len(x)>5 and x[5] else 0] for x in (b or [])]
# الكبار: آخر لقطة في اليوم
BIG={}
for d in sorted(os.listdir('/home/claude/bigLive')):
    if not d.endswith('_1435'): continue
    k=json.load(open(f'/home/claude/bigLive/{d}/k.json'))
    for r in k['r']: BIG.setdefault(r[0],[]).append([k['d'],r[6],r[7],r[3]])
# الإفصاحات من صفحة الأخبار
N=open('/home/claude/raylcharts-site/news.html',encoding='utf8').read()
DIS={}
for m in re.finditer(r'<section class="card day" id="d(\d\d)(\d\d)">(.*?)</section>',N,re.S):
    mo,dd,body=m.groups(); date=f'2026-{mo}-{dd}'
    for p in re.findall(r'<p>(.*?)</p>',body,re.S):
        t=html.unescape(re.sub('<[^>]+>','',p))
        if t.startswith('المصدر'): continue
        for seg in t.split(' • '):
            for sym in set(re.findall(r'\b[A-Z]{3,5}\b',seg)):
                if sym in C: DIS.setdefault(sym,[]).append([date,seg.strip()[:220]])
for m in re.finditer(r'<div class="item[^"]*">(.*?)<div class="meta">([^<]*)',N,re.S):
    pass
IDX={'EGX30':'إيجي إكس 30','EGX70EWI':'إيجي إكس 70','EGX100EWI':'إيجي إكس 100','SHARIAH':'مؤشر الشريعة EGX33','TAMAYUZ':'مؤشر تميز'}
import datetime as _dt
def fixlast(D,c):
    # آخر شمعة يومي تاخد الإقفال الرسمي للبورصة
    if D and _dt.datetime.utcfromtimestamp(D[-1][0]).date().isoformat()==c['lastd']:
        D[-1][4]=c['c'];D[-1][2]=max(D[-1][2],c['c']);D[-1][3]=min(D[-1][3],c['c'])
    return D
L={'idx':[],'stk':[]}
def last2(b): return (b[-1][4], (b[-1][4]/b[-2][4]-1)*100) if len(b)>1 else (None,None)
for s,nm in IDX.items():
    b=pk(A[s]['D']); c,ch=last2(b)
    json.dump({'t':s,'n':nm,'D':b,'60':pk(A[s]['60']),'5':pk(A[s]['5'])},open(f'site/d/s/{s}.json','w'),separators=(',',':'))
    L['idx'].append({'t':s,'n':nm,'c':c,'ch':round(ch,2)})
for s,c in C.items():
    if not A.get(s) or not A[s]['D']: continue
    e=E.get(s,{}); sec=e.get('sec') or next((k for k,v in D['S'].items() if any(x['t']==s for x in v['s'])),'')
    nm=NAMES.get(s) or e.get('n') or next((x['n'] for v in D['S'].values() for x in v['s'] if x['t']==s),s)
    ind={k:c.get(k) for k in ('rsi','adx','pdi','mdi','macd','sig','atr','hi65','lo65','v20','vr','bbu','bbl')}
    lv={k:c.get(k) for k in ('S1','S2','R1','R2','UP','UPc','DN','DNc')}
    def num(x):
        try: return float(str(x).replace(',',''))
        except: return None
    eps=num(e.get('eps')); fv=[num(x) for x in (e.get('fv_seg') or [])[:3]] if e.get('has_fv') and len(e.get('fv_seg') or [])>=3 else [None]*3
    fin={'eps':eps,'pe':(round(c['c']/eps,1) if eps and eps>0 else None),'mcap':e.get('mcap'),'shares':e.get('shares'),'fv':{'opt':fv[0],'fair':fv[1],'cons':fv[2]}}
    sh=SH.get(s); shd=None
    if sh: shd={'a':sh['Au'],'as':sh['As'],'b':sh['Bu'],'bs':sh['Bs'],'same':sh['A']==sh['B'],'gov':sh['gov']}
    o={'t':s,'n':nm,'sec':sec,'secn':SECN.get(sec,('',''))[0],'c':c['c'],'pc':c['pc'],'ch':round(c['dch'],2),'lastd':c['lastd'],'ma':c['ma'],'ind':ind,'lv':lv,'fin':fin,'sh':shd,
       'res':RES.get(s,[])[:6],'rdb':RDB.get(s,[]),'big':BIG.get(s,[]),'dis':DIS.get(s,[])[-12:],'D':fixlast(pk(A[s]['D']),c),'60':pk(A[s]['60']),'5':pk(A[s]['5'])}
    json.dump(o,open(f'site/d/s/{s}.json','w'),separators=(',',':'),ensure_ascii=False)
    L['stk'].append({'t':s,'n':nm,'sec':sec,'c':c['c'],'ch':round(c['dch'],2),'v':round(c.get('v20') or 0)})
L['sec']={k:{'n':v[0],'ic':v[1]} for k,v in SECN.items()}
L['date']=max(x['lastd'] for x in C.values())
json.dump(L,open('site/d/list.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(L['stk']),L['date'],sum(1 for s in L['stk'] if DIS.get(s['t'])),'with dis', len(BIG),'big', [x for x in L['idx']])
