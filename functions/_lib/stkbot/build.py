import json,os,sys,datetime as dt,openpyxl
CUT=sys.argv[1]   # YYYY-MM-DD last close
XL=sys.argv[2] if len(sys.argv)>2 else ''    # big-money xlsx (كل الأسهم) — اختياري
names={}
for l in open(os.environ.get('NAMES','/home/claude/egx_symbols_names.md')):
    if l.startswith('| ') and ('| NOPL |' in l or '| SME |' in l):
        p=[x.strip() for x in l.split('|')]; names[p[1]]=p[2]
big={}
if XL and os.path.exists(XL):
  ws=openpyxl.load_workbook(XL,read_only=True)['كل الأسهم']
  for r in list(ws.iter_rows(values_only=True))[1:]:
    if r and r[0] and r[7] is not None: big[r[0]]=(r[7]/1e6,r[8]/1e6)
cut=dt.date.fromisoformat(CUT)
def d(t): return (dt.datetime.utcfromtimestamp(t)+dt.timedelta(hours=2)).date()
def sma(a,n): return round(sum(a[-n:])/n,4) if len(a)>=n else None
def rsi(c,n=14):
    if len(c)<n+1: return None
    g=l=0
    for i in range(1,n+1):
        x=c[i]-c[i-1]; g+=max(x,0); l+=max(-x,0)
    g/=n; l/=n
    for i in range(n+1,len(c)):
        x=c[i]-c[i-1]; g=(g*(n-1)+max(x,0))/n; l=(l*(n-1)+max(-x,0))/n
    return round(100 if l==0 else 100-100/(1+g/l),1)
S={}
for f in os.listdir('bars'):
    s=f[:-5]; b=[x for x in json.load(open('bars/'+f)) if d(x[0])<=cut]
    if len(b)<2 or d(b[-1][0])!=cut: continue
    c=[x[4] for x in b]; v=[x[5] if len(x)>5 else 0 for x in b]
    # previous completed week (Sat-start weeks)
    wk=lambda t: d(t)-dt.timedelta(days=(d(t).weekday()+2)%7)
    cw=wk(b[-1][0]) if d(b[-1][0]).weekday()!=3 else None
    weeks={}
    for x in b: weeks.setdefault(wk(x[0]),[]).append(x)
    ks=sorted(weeks); pw=weeks[ks[-2]] if (cw and len(ks)>1) else weeks[ks[-1]]
    H=max(x[2] for x in pw); L=min(x[3] for x in pw); C=pw[-1][4]; P=(H+L+C)/3
    y=b[-250:]
    x={'n':names.get(s,s),'c':c[-1],'ch':round((c[-1]/c[-2]-1)*100,2),
       'm20':sma(c,20),'m50':sma(c,50),'m100':sma(c,100),'m200':sma(c,200),'rsi':rsi(c[-200:]),
       's1':round(2*P-H,3),'s2':round(P-(H-L),3),'r1':round(2*P-L,3),'r2':round(P+(H-L),3),
       'hi':max(q[2] for q in y),'lo':min(q[3] for q in y),
       'lq':round(sum(a*bb for a,bb in zip(c[-20:],v[-20:]))/20/1e6,2)}
    if s in big: x['bb'],x['bs']=round(big[s][0],2),round(big[s][1],2)
    S[s]={k:v for k,v in x.items() if v is not None}
D={'date':cut.strftime('%d/%m'),'iso':CUT,'s':S}
os.makedirs('/home/claude/raylcharts-site/functions/_lib',exist_ok=True)
open('/home/claude/raylcharts-site/functions/_lib/stkdata.js','w').write('// داتا بوت «سهمك مع رايل» — آخر إقفال. بتتبني من stkbot/build.py\nexport default '+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(S),D['date']); print(json.dumps(S.get('COMI'),ensure_ascii=False))

# مناطق الدعم والمقاومة والمستهدفات الأسبوعية (نفس تقارير القطاعات)
import glob,subprocess
cz=sorted(glob.glob('/home/claude/wk*/calc.json'),key=os.path.getmtime)
if cz: subprocess.run([sys.executable,'/home/claude/raylcharts-site/tools/zones_merge.py',cz[-1]],cwd='/home/claude/raylcharts-site')
