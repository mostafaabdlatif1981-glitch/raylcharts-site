#!/usr/bin/env python3
# بيضيف ملخص مكتوب لكل محاضرة تحت صفحات الكورسين، ويخلّي وصف كل صورة فيه اسم المحاضرة. آمن يتشغل أكتر من مرة.
import re, os, html
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from course_lessons import TECH, FIN
CFG = [('course-tech.html', TECH, [3, 6, 11, 15, 19, 26, 33, 38, 43, 47, 51, 56, 61, 65, 69, 73, 78, 82, 86, 89, 92], 'كورس التحليل الفني الكامل'),
       ('course-fin.html', FIN, [3, 7, 11, 15, 19, 22, 26, 29, 33, 36, 39, 42, 47, 51, 54, 58, 65, 70], 'كورس التحليل المالي')]
e = lambda s: html.escape(s, quote=False)
for f, L, starts, cname in CFG:
    h = open(f, encoding='utf-8').read()
    h = re.sub(r'<!--ctext-->.*?<!--/ctext-->', '', h, flags=re.S)
    h = re.sub(r'(<p class="sub">.*?)(</p>)', lambda m: m.group(1) + '<br><!--ctext--><a href="#ctext">📝 اقرا ملخص كل محاضرة مكتوب</a><!--/ctext-->' + m.group(2), h, count=1, flags=re.S)
    def lec(p):
        k = max([i for i, s in enumerate(starts) if s <= p], default=None)
        return k
    def alt(m):
        p = int(m.group(2)); k = lec(p)
        a = f'{cname} — صفحة {p}' + (f' • {("المحاضرة " + str(k + 1)) if k < len(L) - 1 else "الملحق"}: {L[k][0]}' if k is not None else '')
        return m.group(1) + e(a) + '"'
    h = re.sub(r'(<img src="courses/(?:tech|fin)/p-(\d+)\.jpg"[^>]*? alt=")[^"]*"', alt, h)
    parts = ['<!--ctext--><section class="card" id="ctext" style="margin-top:24px"><h2>📝 الكورس مكتوب: ملخص كل محاضرة</h2>'
             '<p>ملخص مكتوب لكل محاضرة بأهم النقط. دوس على أي محاضرة عشان تفتح الملخص، وفيه لينك يوديك لصفحات المحاضرة نفسها فوق.</p>']
    for i, (t, p, pts) in enumerate(L):
        n = f'المحاضرة {i + 1}' if i < len(L) - 1 else 'الملحق'
        parts.append(f'<details style="margin:10px 0;border:2px solid #14532d33;border-radius:14px;padding:10px 14px;background:#fff">'
                     f'<summary style="cursor:pointer;font-weight:800;font-size:20px">{n}: {e(t)}</summary>'
                     f'<h3 style="margin:10px 0 6px">{e(t)}</h3><p>{e(p)}</p><ul>' + ''.join(f'<li>{e(x)}</li>' for x in pts) +
                     f'</ul><p><a href="#L{i}">📖 افتح صفحات {n}</a></p></details>')
    parts.append('<p style="font-size:15px;opacity:.75">المحتوى تعليمي مش توصية.</p></section><!--/ctext-->')
    anchor = '<a class="top2"'
    assert anchor in h, f
    h = h.replace(anchor, ''.join(parts) + anchor, 1)
    open(f, 'w', encoding='utf-8').write(h)
    print(f, 'lectures', len(L))
