// RAYL: ممنوع فتح أو تحميل ملفات المحتوى مباشرة (قرار مصطفى 30/11/2026).
// الصور والفيديو بيشتغلوا عادي جوه صفحات الموقع، بس فتح الملف لوحده (تاب جديد/حفظ) بيترفض. وملفات PDF مقفولة خالص.
const MEDIA = /\.(pdf|mp4|jpe?g|png|webp|webm|mov)$/i;
export async function onRequest(ctx) {
  const { request, next } = ctx;
  const url = new URL(request.url);
  if (!MEDIA.test(url.pathname)) return next();
  const p = url.pathname;
  if (/^\/(favicon|apple-touch-icon|icon-|maskable-|badge-|avatar)/.test(p)) return next();
  const dest = request.headers.get('sec-fetch-dest') || '';
  const isPdf = /\.pdf$/i.test(p);
  // لينكات PDF القديمة لتقارير القطاعات وقائمة الدعوم: بدل ما تترفض، بتودّي على صفحة العرض الجديدة (5/12/2026)
  const sec = isPdf && p.match(/^\/reports\/sectors\/([a-z]+)\//);
  if (sec) return Response.redirect(url.origin + '/sector?s=' + sec[1], 302);
  if (isPdf && /^\/reports\/sr\d+\//.test(p)) return Response.redirect(url.origin + '/levels', 302);
  // باقي ملفات PDF (تقارير، كشوف، نشرات): بتتعرض صور جوه صفحة /view بدل المنع (5/12/2026)
  if (isPdf && !/^\/courses\//.test(p)) return Response.redirect(url.origin + '/view?f=' + encodeURIComponent(p), 302);
  if (isPdf || dest === 'document' || dest === 'iframe' || dest === 'embed' || dest === 'object') {
    // بدون sec-fetch (بوتات المعاينة والأدوات بتاعتنا) بيعدّي، ما عدا PDF من متصفح
    if (!isPdf && !dest) return next();
    if (isPdf && !dest && !/mozilla/i.test(request.headers.get('user-agent') || '')) return next();
    return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;background:#EAF5EC;color:#14532D;text-align:center;padding:60px 20px"><h2>المحتوى ده للمشاهدة على الموقع بس 🙏</h2><p>التحميل مقفول. تقدر تشوفه على <a href="https://raylcharts.com">raylcharts.com</a></p></body>', { status: 403, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  }
  const res = await next();
  const r = new Response(res.body, res);
  r.headers.set('content-disposition', 'inline');
  r.headers.set('x-content-type-options', 'nosniff');
  return r;
}
