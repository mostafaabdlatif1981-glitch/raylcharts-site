// فلتر رايل — رفع داتا آخر إقفال (محمي بـ SEND_KEY). {data:{date,s,pass_}}
export async function onRequestPost({ request, env }) {
  if (!env.SEND_KEY || request.headers.get('x-key') !== env.SEND_KEY) return new Response('no', { status: 403 });
  const m = await request.json();
  if (m.data && m.data.s) await env.SUBS.put('flt_d', JSON.stringify(m.data));
  const d = JSON.parse((await env.SUBS.get('flt_d')) || '{"s":{}}');
  return new Response(JSON.stringify({ ok: true, date: d.date, n: Object.keys(d.s || {}).length, pass: d.pass_ || [] }), { headers: { 'content-type': 'application/json' } });
}
