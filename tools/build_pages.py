#!/usr/bin/env python3
# بيبني صفحة مستقلة لكل مقال وكل تقرير مكتوب، وصفحة لكل سهم ليه تقرير، ويحدّث خريطة الموقع.
# التشغيل من جذر الموقع بعد أي تحديث لـ articles.html أو reports.html أو functions/_lib/stkdata.js:
#   python3 tools/build_pages.py   ثم commit + push
import re, os, json, html, subprocess, shutil
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
BASE = 'https://raylcharts.com'
MINW = 300                      # أقل عدد كلمات عشان المقال/التقرير ياخد صفحة لوحده
SKIP = re.compile(r'^(sec-|sr\d|sectors)')
rd = lambda f: open(f, encoding='utf-8').read()
def wr(f, s):
    os.makedirs(os.path.dirname(f) or '.', exist_ok=True); open(f, 'w', encoding='utf-8').write(s)
def text(h): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', h))).strip()
def esc(s): return html.escape(s, quote=True)
def cut(s, n):
    if len(s) <= n: return s
    s = s[:n]; return s[:s.rfind(' ')] + '…'

# ---------- shell من صفحة الأسهم ----------
S = rd('stocks.html')
PRE, POST = S[:S.index('<main>')], S[S.index('</main>'):]
PRE = re.sub(r'<!--seo-->.*?<!--/seo-->', '', PRE, flags=re.S)
PRE = re.sub(r'<link rel="canonical"[^>]*>', '', PRE).replace(' class=on>', '>')
ASSET = r"""(['"])(?!/|https?:|#|data:)((?:fonts/)?[\w.-]+\.(?:js|png|json|webmanifest|css|jpg|woff2)(?:\?[^'"]*)?)\1"""
PRE = re.sub(ASSET, r'\1/\2\1', PRE); POST = re.sub(ASSET, r'\1/\2\1', POST)
def page(path, title, desc, body, img=None, typ='article', css=''):
    url = BASE + path; img = img or BASE + '/og-rayl.png?v=27'
    head = (f'<link rel="canonical" href="{url}"><!--seo--><meta property="og:type" content="{typ}"><meta property="og:site_name" content="RAYL">'
            f'<meta property="og:locale" content="ar_EG"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">'
            f'<meta property="og:url" content="{url}"><meta property="og:image" content="{img}"><meta name="twitter:card" content="summary_large_image">'
            f'<meta name="twitter:site" content="@raylcharts"><meta name="twitter:image" content="{img}"><!--/seo-->')
    p = re.sub(r'<title>[^<]*</title>', f'<title>{esc(title)}</title>', PRE, count=1)
    p = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{esc(desc)}">', p, count=1)
    return p.replace('</head>', head + css + '</head>', 1) + '<main><div class="wrap">' + body + '</div>' + POST

def absol(b):   # روابط الصور والملفات النسبية تبقى من جذر الموقع
    return re.sub(r'((?:src|href)=")(?!/|https?:|#|mailto|data:)', r'\1/', b)
def sections(f):
    return re.findall(r'(<section class="card[^"]*" id="([^"]+)">(.*?)</section>)', rd(f), re.S)
def h2(b):
    m = re.search(r'<h2[^>]*>(.*?)</h2>', b, re.S); return text(m.group(1)) if m else ''
def first_img(b):
    m = re.search(r'<img[^>]+src="([^"?]+\.(?:jpe?g|png|webp))', b); return (BASE + '/' + m.group(1).lstrip('/')) if m else None

# ---------- داتا الأسهم ----------
sd = rd('functions/_lib/stkdata.js'); SD = json.loads(sd[sd.index('{'):sd.rindex('}') + 1]); ST = SD['s']
def F(v):
    if v is None: return '—'
    return f'{v:,.0f}' if v >= 1000 else f'{v:,.2f}' if v >= 1 else f'{v:.3f}'
RES = {}
for key, row in re.findall(r'<tr data-s="([^"]*)">(.*?)</tr>', rd('results.html'), re.S):
    t = key.split()[-1]; RES.setdefault(t, []).append(row)

pages = []      # (path, lastmod source file)
links = {}      # section id -> path
# ---------- المقالات والتقارير ----------
for src, kind, lab, back in [('articles.html', 'article', 'مقالات', '/articles'), ('reports.html', 'report', 'تقارير الأسهم', '/reports')]:
    CSS = ''.join(re.findall(r'<style>.*?</style>', rd(src), re.S))
    for full, sid, b in sections(src):
        if SKIP.match(sid) or len(text(b).split()) < MINW: continue
        b2 = re.sub(r'<!--pl-->.*?<!--/pl-->', '', b, flags=re.S)
        t = h2(b2)
        body_txt = text(re.sub(r'<p[^>]*>\s*📅.*?</p>', '', re.sub(r'<h2.*?</h2>', '', b2, count=1, flags=re.S), count=1, flags=re.S))
        title = cut(re.sub(r'^[^\w\d«(]+', '', t), 75) + ' | RAYL'
        desc = cut(body_txt.replace('• 🎬 الفيديو بصوت رايل', '').replace('  ', ' '), 155)
        path = f'/{kind}/{sid}'
        body = (f'<p style="margin:10px 0"><a href="{back}">← كل ال{lab}</a></p>'
                f'<section class="card" id="{sid}">{absol(b2)}</section>'
                f'<p style="margin:14px 0"><a href="{back}">← كل ال{lab}</a> • <a href="/">الرئيسية</a></p>')
        wr(f'{kind}/{sid}.html', page(path, title, desc, body, first_img(b2), css=CSS))
        pages.append((path, src)); links[(src, sid)] = path

# ---------- صفحة لكل سهم ليه تقرير ----------
TK = {}
for full, sid, b in sections('reports.html'):
    if SKIP.match(sid): continue
    for t in re.findall(r'\b[A-Z]{3,5}\b', h2(b)):
        if t in ST: TK.setdefault(t, []).append((sid, b))
for t, reps in TK.items():
    x = ST[t]; nm = x['n']; c = x['c']
    def pos(k, n):
        v = x.get(k)
        return '' if v is None else f'{"فوق" if c >= v else "تحت"} متوسط {n} يوم ({F(v)})'
    mas = '، و'.join(p for p in (pos('m20', 20), pos('m50', 50), pos('m100', 100), pos('m200', 200)) if p)
    para = (f'<p>{esc(nm)} (<b>{t}</b>) قفل على إقفال {SD["date"]} عند <b dir="ltr">{F(c)}</b> جنيه '
            f'(<bdi dir="ltr">{x.get("ch", 0):+.2f}%</bdi>). السهم {mas}.'
            + (f' مؤشر القوة النسبية RSI عند {x["rsi"]}.' if x.get('rsi') is not None else '')
            + (f' منطقة الدعم الأولى من {F(x["zs1"][0])} لـ {F(x["zs1"][1])} والتانية من {F(x["zs2"][0])} لـ {F(x["zs2"][1])}، ومنطقة المقاومة الأولى من {F(x["zr1"][0])} لـ {F(x["zr1"][1])} والتانية من {F(x["zr2"][0])} لـ {F(x["zr2"][1])}.'
               + (f' المستهدف الصاعد {F(x["up"])} لو قفل فوق {F(x["upc"])} بحجم أعلى من المتوسط، والهابط {F(x["dn"])} لو قفل تحت {F(x["dnc"])}.' if x.get('up') else '')
               if x.get('zs1') else f' أقرب دعم {F(x.get("s1"))} وبعده {F(x.get("s2"))}، وأقرب مقاومة {F(x.get("r1"))} وبعدها {F(x.get("r2"))}.')
            + (f' أعلى سعر في سنة {F(x["hi"])} وأقل سعر {F(x["lo"])}.' if x.get('hi') and x.get('lo') else '')
            + (f' متوسط التداول اليومي حوالي {x["lq"]:,.1f} مليون جنيه.' if x.get('lq') else '') + '</p>')
    tbl = ('<table class="fz"><tr><th>البند</th><th>القيمة</th></tr>' + ''.join(
        f'<tr><td>{a}</td><td dir="ltr">{F(x.get(k))}</td></tr>' for a, k in
        [('الإقفال', 'c'), ('متوسط 20 يوم', 'm20'), ('متوسط 50 يوم', 'm50'), ('متوسط 100 يوم', 'm100'), ('متوسط 200 يوم', 'm200'),
         ('دعم 1', 's1'), ('دعم 2', 's2'), ('مقاومة 1', 'r1'), ('مقاومة 2', 'r2')] if x.get(k) is not None and not (x.get('zs1') and k[0] in 'sr')) + ''.join(
        f'<tr><td>{a}</td><td dir="ltr">{F(x[k][0])} – {F(x[k][1])}</td></tr>' for a, k in
        [('منطقة دعم 1', 'zs1'), ('منطقة دعم 2', 'zs2'), ('منطقة مقاومة 1', 'zr1'), ('منطقة مقاومة 2', 'zr2')] if x.get(k)) + ''.join(
        f'<tr><td>{a}</td><td dir="ltr">{F(x[k])}</td></tr>' for a, k in [('مستهدف صاعد', 'up'), ('مستهدف هابط', 'dn')] if x.get(k) is not None) + '</table>')
    res = ''
    if t in RES:
        res = '<h2>📊 النتايج المالية</h2><ul>' + ''.join(
            '<li>' + ' • '.join(text(td) for i, td in enumerate(re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)) if i in (0, 2, 3, 5)) + '</li>' for r in RES[t]) + '</ul>'
    replist = '<h2>📄 تقارير رايل عن السهم</h2><ul>' + ''.join(
        f'<li><a href="{links.get(("reports.html", sid), "/reports#" + sid)}">{esc(h2(b))}</a></li>' for sid, b in reps) + '</ul>'
    emb = ''.join(f'<section class="card" id="{sid}">{absol(re.sub(r"<!--pl-->.*?<!--/pl-->", "", b, flags=re.S))}</section>'
                  for sid, b in reps if (('reports.html', sid) not in links))
    title = f'سهم {nm} ({t}): التحليل والدعوم والمقاومات والنتايج | RAYL'
    desc = cut(f'{nm} ({t}): الإقفال والمتوسطات المتحركة والدعوم والمقاومات والنتايج المالية وتقارير رايل عن السهم. محتوى تعليمي مش توصية.', 155)
    body = (f'<p style="margin:10px 0"><a href="/stocks">← كل الأسهم</a></p><section class="card"><h1 style="font-size:30px">{esc(nm)} <span class="tk">{t}</span></h1>'
            f'{para}{tbl}<p style="font-size:15px;opacity:.75">الأرقام على إقفال {SD["date"]} • المحتوى تعليمي مش توصية</p>{res}{replist}</section>{emb}')
    wr(f'stock/{t}.html', page(f'/stock/{t}', title, desc, body, typ='website', css=''.join(re.findall(r'<style>.*?</style>', rd('reports.html'), re.S))))
    pages.append((f'/stock/{t}', 'reports.html'))

# ---------- لينك الصفحة الكاملة جوه القوايم ----------
for src in ('articles.html', 'reports.html'):
    h = re.sub(r'<!--pl-->.*?<!--/pl-->', '', rd(src), flags=re.S)
    def add(m):
        p = links.get((src, m.group(2)))
        tks = [] if (src != 'reports.html' or SKIP.match(m.group(2))) else [t for t in dict.fromkeys(re.findall(r'\b[A-Z]{3,5}\b', h2(m.group(1)))) if t in TK]
        parts = ([f'<a href="{p}">🔗 افتح في صفحة لوحده</a>'] if p else []) + [f'<a href="/stock/{t}">📈 صفحة سهم {t}</a>' for t in tks]
        return m.group(1) + (f'<!--pl--><p style="margin-top:10px">{" • ".join(parts)}</p><!--/pl-->' if parts else '') + '</section>'
    h = re.sub(r'(<section class="card[^"]*" id="([^"]+)">.*?)</section>', add, h, flags=re.S)
    wr(src, h)

# ---------- خريطة الموقع ----------
def lm(f):
    return subprocess.run(['git', 'log', '-1', '--format=%cs', '--', f], capture_output=True, text=True).stdout.strip() or __import__('datetime').date.today().isoformat()
MAIN = ['index', 'stocks', 'market', 'news', 'indices', 'filter', 'levels', 'sector', 'reports', 'results', 'bigmoney', 'trades',
        'ipo', 'articles', 'books', 'glossary', 'videos', 'academy', 'course-tech', 'course-fin']
x = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for n in MAIN: x.append(f'<url><loc>{BASE}{"/" if n == "index" else "/" + n}</loc><lastmod>{lm(n + ".html")}</lastmod></url>')
for p, src in pages: x.append(f'<url><loc>{BASE}{p}</loc><lastmod>{lm(src)}</lastmod></url>')
x.append('</urlset>')
wr('sitemap.xml', '\n'.join(x) + '\n')
print(len(links), 'article/report pages •', len(TK), 'stock pages:', ' '.join(sorted(TK)), '• sitemap', len(MAIN) + len(pages))
# التصميم الجديد 2027: ابني بيانات الشاشات (app/data.json) بعد الصفحات
import subprocess, sys
subprocess.run([sys.executable, 'tools/build_app.py'], check=True)
