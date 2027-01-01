#!/usr/bin/env python3
# بيبني بيانات التصميم الجديد (app/data.json و app/tick.json) من صفحات الموقع نفسها.
# التشغيل من جذر الموقع بعد أي تحديث لأي صفحة:  python3 tools/build_app.py   ثم commit + push
# لو ما اتشغلش، الصفحة بتلاحظ إن فيها يوم أحدث وبتعرض الشكل الكامل القديم لحد ما يتشغل.
# تاريخ المؤشرات في app/idx.json بيكمّل لوحده من تقرير الإقفال في news.html، وشموع اليوم من indices.html.
import json,re,os,datetime as D
from bs4 import BeautifulSoup as B
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
def rd(f):
    m=B(open(f+'.html',encoding='utf8'),'html.parser').find('main')
    for x in m.select('script'): x.decompose()
    return m
MN={m:i+1 for i,m in enumerate('يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split())}
num=lambda s:float(re.sub(r'[^\d.\-]','',s.replace('−','-')) or 0)
tx=lambda e:re.sub(r'\s+',' ',e.get_text(' ',strip=True)).strip()
inl=lambda e:re.sub(r'\s+',' ',e.get_text('')).strip()
EMO=re.compile('[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D\u23E9-\u23FF\u2066-\u2069\U000E0000-\U000E007F]')
cl=lambda s:re.sub(r'\s+',' ',EMO.sub('',s)).strip(' •')
def iso(t):
    m=re.search(r'(\d{1,2})\s+([^\s\d]+)\s+(20\d\d)',t); return f'{m[3]}-{MN[m[2]]:02d}-{int(m[1]):02d}' if m and m[2] in MN else ''
L=lambda u:u if re.match(r'https?:|/',u) else '/'+u
t=open('functions/_lib/stkdata.js',encoding='utf8').read(); K=json.loads(t[t.index('{"date"'):t.rindex('}')+1])['s']
raw=open('sector.html',encoding='utf8').read(); SD=json.JSONDecoder().raw_decode(raw[raw.index('D={"v"')+2:])[0]
sec={s['t']:(x['n'],k) for k,x in SD['S'].items() for s in x['s']}
MORE={'AIHC':('الخدمات المالية',''),'FCMD':('الرعاية الصحية',''),'KASABF':('صناديق',''),'EGREF':('صناديق',''),'EGX30ETF':('صناديق','')}
# ---------- تعاملات كل الأسهم ----------
T=[s for s in rd('trades').select('section') if s.get('id') and s.select('tbody tr')]; ser={}; today={}
for i,s in enumerate(T):
    dt=iso(tx(s.p))
    for r in s.select('tbody tr'):
        c=r.select('td'); sm=c[1].small
        if not sm or len(c)<7: continue
        sym=sm.get_text(strip=True); n=c[2].find('span'); pc=c[2].b; ch=num(pc.get_text()) if pc else 0
        ser.setdefault(sym,[]).append((dt,num(n.get_text()),ch))
        if i==0:
            sm.extract(); today[sym]=dict(n=tx(c[1]),c=num(n.get_text()),cs=n.get_text(strip=True),ch=ch,b=num(tx(c[3])),s=num(tx(c[4])),k=int(num(tx(c[5]))),v=num(tx(c[6])))
TD=iso(tx(T[0].p)); ops=sum(x['k'] for x in today.values())
m=re.search(r'([\d,]{5,})\s*عملية',inl(T[0])); ops=int(m[1].replace(',','')) if m else ops
# ---------- الكبار ----------
big=[]; bn={}
for s in [x for x in rd('bigmoney').select('section') if (x.get('id') or '').startswith('d20')][:10]:
    dt=s['id'][1:]; rows=[]
    for r in s.select('tbody tr'):
        c=r.select('td')
        if len(c)<6 or not c[1].small: continue
        sym=c[1].small.extract().get_text(strip=True); net=num(tx(c[5])); rows.append([sym,tx(c[1]),num(tx(c[3])),num(tx(c[4])),net]); bn.setdefault(sym,{})[dt]=net
    big.append(dict(d=dt,t=cl(inl(s.h2)).replace('جلسة ',''),p=cl(inl(s.p)),rows=rows))
days=[b['d'] for b in big][::-1]
# ---------- الأسهم ----------
ST=[]
for sym,x in today.items():
    k=K.get(sym,{}); z=sec.get(sym) or MORE.get(sym) or ('أخرى',''); h=[a for a in sorted(ser[sym]) if a[1]>0][-16:]; p=[h[-1][1]]
    for i in range(len(h)-1,0,-1):            # لو فيه مجاني أو تجزئة أو كوبون، الأسعار القديمة بتتعدل بنسبة التغير الرسمية
        ref=h[i][1]/(1+h[i][2]/100); adj=p[0]/h[i][1]; q=h[i-1][1]; p.insert(0,(ref if abs(ref/q-1)>.03 else q)*adj)
    o=dict(t=sym,sec=z[0],sk=z[1],h=[[h[i][0],float(f'{p[i]:.5g}')] for i in range(len(h))],**x)
    for q in('m50','m200','hi','lo','zs1','zs2','zr1','zr2'):
        if k.get(q) is not None:o[q]=k[q]
    if sym in bn:o['bg']=[bn[sym].get(d,0) for d in days]
    ST.append(o)
# ---------- الأخبار ----------
NW=[]
for s in [x for x in rd('news').select('section') if x.get('id') and (x.h2 or x.h3)][:16]:
    for a in s.select('p a'):
        if 'الدراسة كاملة' in a.get_text(): a.decompose()
    for x in s.select('p br'): x.replace_with(' • ')
    ps=[cl(re.sub(r'[✅❌⏳]\s*•?','',inl(p))) for p in s.select('p')][1:]; ps=[re.sub(r'(?:\s*•\s*)+',' • ',p) for p in ps if len(p)>12 and '←' not in p]
    i=s['id']; NW.append(dict(id=i,k='إقفال' if i[0]=='c' else 'إفصاحات' if i[0]=='d' else 'تقارير',d=cl(inl(s.p)),t=cl(inl(s.h2 or s.h3)),p=ps))
CL=next(n for n in NW if n['k']=='إقفال'); body=' '.join(CL['p']); CD=iso(CL['d'])
# ---------- المؤشرات ----------
DEF=[('EGX30','المؤشر الثلاثيني','أكبر 30 شركة في البورصة',r'EGX30'),('EGX70','المؤشر السبعيني','الشركات الصغيرة والمتوسطة',r'السبعيني'),('EGX100','المؤشر المئوي','100 شركة بأوزان متساوية',r'المئوي'),('الشريعة','مؤشر الشريعة EGX33','أسهم متوافقة مع الشريعة',r'الشريعة')]
J=json.load(open('app/idx.json',encoding='utf8')); allc=[n for n in NW if n['k']=='إقفال']
ci=B(open('indices.html',encoding='utf8'),'html.parser').find('main')
def candles(code):                             # قفل كل شمعة ربع ساعة من رسم اليوم
    s=ci.select_one(f'section#{code}'); 
    if not s or not s.svg: return []
    g=s.svg; ax=[(float(x['y'])-6,num(x.get_text())) for x in g.select('text') if x.get('fill')=='#4B5B55' and re.fullmatch(r'[\d,.]+',x.get_text()) and float(x['x'])>1200]
    if len(ax)<2: return []
    (y1,v1),(y2,v2)=ax[0],ax[-1]; f=lambda y:v1+(y-y1)*(v2-v1)/(y2-y1); o=[]
    for r in g.select('rect'):
        if r.get('fill') not in('#15803D','#DC2626'): continue
        y,h=float(r['y']),float(r['height']); o.append(round(f(y if r['fill']=='#15803D' else y+h),1))
    return o
IX=[]
for code,nm,sub,rx in DEF:
    d=J['day'][code]
    for n in reversed(allc):
        dt=iso(n['d']); m=re.search(rx+r'[^•%]{0,12}?\s([\d,]+\.\d+)\s*\(([+−-][\d.]+)%',' • '.join(p for p in n['p'] if p.count('•')>1 and 'قفل' in p[:14]))
        if m and dt>d[-1][0]: d.append([dt,num(m[1])])
        elif m and dt==d[-1][0]: d[-1][1]=num(m[1])
    d[:]=d[-270:]; c=[r[1] for r in d]; last=d[-1]; prev=c[-2]; y=[r for r in d if r[0][:4]<last[0][:4]]; M=lambda n:round(sum(c[-n:])/min(n,len(c)),1)
    q=J['intra'].get(code,{}); pts=q.get('p',[]) if q.get('d')==last[0] else []
    if not pts and code!='الشريعة':
        k=candles(code)
        if k and abs(k[-1]/last[1]-1)<.0006: pts=[[f'{10+(i*15)//60}:{(i*15)%60:02d}',v] for i,v in enumerate(k)]
    o=dict(code=code,nm=nm,sub=sub,c=last[1],dt=last[0],ch=round((last[1]/prev-1)*100,2),pt=round(last[1]-prev,1),prev=prev,ytd=round((last[1]/y[-1][1]-1)*100,2) if y else None,hi=max(c[-250:]),m50=M(50),m200=M(200),m1=round((last[1]/c[-23]-1)*100,2),d=pts,day=d[-250:])
    if q.get('d')==last[0] and q.get('h'): o.update(o=q['o'],h=q['h'],l=q['l'])
    elif pts: o.update(h=max(p[1] for p in pts),l=min(p[1] for p in pts))
    IX.append(o)
json.dump(J,open('app/idx.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
# ---------- ملخص الجلسة ----------
m=re.search(r'(\d+) سهم طلعوا، قصاد (\d+) نزلوا(?: و(\d+) ثابتين)?',body); v=re.search(r'قيمة تداول الأسهم ([\d.]+ مليار)',body); nx=next((y for y in (re.search(r'الجلسة الجاية ([^•.]+)',p) for p in CL['p']) if y),None)
S=dict(d=CD,dl=CL['d'],adv=int(m[1]) if m else 0,dec=int(m[2]) if m else 0,unc=int(m[3] or 0) if m else 0,val=v[1] if v else '',ops=ops if TD==CD else 0,lead=CL['p'][0].rstrip(':').rstrip()+('' if CL['p'][0].rstrip(':').rstrip().endswith('.') else '.'),next=(nx[1].strip() if nx else ''))
# ---------- باقي الأقسام ----------
def secs(f):
    for s in rd(f).select('section'):
        if s.get('id') and s.h2:
            x=s.select_one('.dt,.meta,p'); yield s,cl(inl(s.h2)),cl(inl(x)) if x else ''
pg=lambda k,i:f'/{k}/{i}' if os.path.exists(f'{k}/{i}.html') else f'/{k}s?all=1#{i}'
RP=[dict(t=h,d=d,u=next((a['href'] for a in s.select('a') if a['href'].startswith('/report/')),pg('report',s['id']))) for s,h,d in secs('reports')]
AR=[dict(t=h,d=d,p=cl(inl(s.select('p')[1]))[:230],u=pg('article',s['id'])) for s,h,d in secs('articles')]
VD=[dict(i=s['id'],t=h,d=d,p=L(s.video.get('poster') or ''),s=L(s.video.get('src') or (s.video.source or {}).get('src','')),x=cl(inl(s.select('p')[-1]))) for s,h,d in secs('videos') if s.video]
RS=[]
for r in rd('results').select('table tr')[1:]:
    c=r.select('td')
    if len(c)<6: continue
    p=c[4].select_one('.pill'); k=c[1].select_one('.tk'); RS.append([cl(tx(c[0])),tx(c[1].b or c[1]),tx(k) if k else '',cl(tx(c[2])),cl(tx(c[3])),p['class'][1][2:] if p else 'WAIT',cl(tx(p)) if p else '',cl(tx(c[5]))])
IP=[];g='';now=(D.datetime.now(D.UTC)+D.timedelta(hours=2)).strftime('%Y-%m-%d')
for r in rd('ipo').select('table')[0].select('tr')[1:]:
    c=r.select('td')
    if len(c)==1: g=cl(tx(c[0])); continue
    if r.get('data-end') and r['data-end']<now: continue
    k=c[0].select_one('.tk'); IP.append([tx(c[0].b or c[0]),tx(k) if k else '',cl(tx(c[1])),cl(tx(c[2])),g,r.get('data-end','')])
CR=[dict(t=cl(inl(s.h2)),m=cl(inl(s.select('p')[1])).replace('أكاديمية رايل • ',''),p=cl(inl(s.select('p')[2])),l=[[cl(inl(a)),L(a['href'])] for a in s.select('li a')]) for s,h,d in secs('academy') if s['id'].endswith('-course')]
BK=[]
for s,h,d in secs('books'):
    a=re.sub(r'^\(\d+\)\s*','',h).split(' • '); ps=[cl(inl(p)) for p in s.select('p')]; q=next((p for p in ps if p.startswith('الدرس')),'')
    BK.append(dict(t=a[0],a=a[1] if len(a)>1 else '',k=cl(inl(s.h3)).replace('المعلومة:','').strip() if s.h3 else '',q=q.split(':',1)[-1].strip(),u='/books?all=1#'+s['id']))
GL=[[c.h3.contents[0].strip(),tx(c.h3.small) if c.h3.small else '',tx(c.p)] for c in rd('glossary').select('.card.g')]
TK=[[a['code'],f"{a['c']:,.2f}",a['ch']] for a in IX]+[[x['t'],x['cs'],x['ch']] for x in sorted(ST,key=lambda x:-x['v'])[:14]]
core=dict(S=S,TD=TD,SV=SD.get('date',''),ST=ST,IX=IX,NW=NW,RP=RP,AR=AR,VD=VD,RS=RS,IP=IP,CR=CR,BK=BK,GL=GL,big=big,TK=TK)
for k in('ST','IX','NW','RP','AR','VD','RS','IP','CR','BK','GL','big'): assert core[k],('قسم فاضي',k)
W=lambda f,o:json.dump(o,open(f,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'),allow_nan=False)
W('app/data.json',core); W('app/tick.json',TK)
print('إقفال',CD,'• كشف',TD,'• كبار',big[0]['d'],'•',{k:len(core[k]) for k in('ST','NW','RP','AR','VD','RS','IP','CR','BK','GL','big')},'• شموع اليوم',{a['code']:len(a['d']) for a in IX})
