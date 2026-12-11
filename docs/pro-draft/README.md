# مسودة رايل برو شارت (11/12/2026)

artifact خاص لمصطفى: https://claude.ai/artifact/HRwS2n34Dg7aaxxELhNWYx

- fetchall.py: يسحب شموع المؤشرات الخمسة (EGX30, EGX70EWI, EGX100EWI, SHARIAH, TAMAYUZ) وكل الأسهم: يومي + ساعة + 5 دقايق من tvws
- build.py: يبني d/list.json و d/s/<رمز>.json (شموع، متوسطات، دعوم ومستهدفات من wk1210/calc.json، أرباح وقيمة عادلة من sec1210/ext.json، الكبار من bigLive/*_1435، الإفصاحات من news.html، التطهير من egx33/report_rows.json). آخر شمعة يومي بتاخد الإقفال الرسمي.
- app.html: الصفحة (Lightweight Charts 4.1.3)

مش منشورة على الموقع — مسودة للمناقشة.
