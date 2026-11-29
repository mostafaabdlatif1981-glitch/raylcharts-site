// تسجيل توكن بوت @RaylStockBot مرة واحدة (من غير ما التوكن يعدّي على أي مكان تاني).
// بيقبل التوكن بس لو getMe رجّع RaylStockBot ولو مفيش توكن متسجّل قبل كده. بيعمل السر والويب هوك بنفسه. الرد ما فيهوش التوكن.
export async function onRequestPost({ request, env }) {
  const token = (await request.text()).trim();
  const old = JSON.parse((await env.SUBS.get('stk_cfg')) || '{}');
  if (old.token) return new Response('already', { status: 409 });
  if (!/^\d+:[\w-]{30,}$/.test(token)) return new Response('bad', { status: 400 });
  const me = await fetch(`https://api.telegram.org/bot${token}/getMe`).then(r => r.json());
  if (!me.ok || me.result.username !== 'RaylStockBot') return new Response('not this bot', { status: 403 });
  const secret = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
  await env.SUBS.put('stk_cfg', JSON.stringify({ token, secret }));
  const wh = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://raylcharts.com/api/stock', secret_token: secret, allowed_updates: ['message', 'callback_query'] }) }).then(r => r.json());
  await fetch(`https://api.telegram.org/bot${token}/setMyCommands`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ commands: [{ command: 'my', description: 'أسهمي' }, { command: 'help', description: 'المساعدة' }] }) });
  await fetch(`https://api.telegram.org/bot${token}/setMyDescription`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ description: 'سهمك مع رايل 📈\nاكتب رمز سهمك أو اسمه وخد تحليله التعليمي من آخر إقفال، وضيفه لأسهمك عشان يوصلك ملخص يومي بعد الإقفال.\nللمشتركين في رايل برو.' }) });
  await fetch(`https://api.telegram.org/bot${token}/setMyShortDescription`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ short_description: 'تحليل تعليمي لسهمك + ملخص يومي — لمشتركين رايل برو' }) });
  return Response.json({ ok: true, webhook: wh.ok });
}
