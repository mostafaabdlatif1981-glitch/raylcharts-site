// ربط كود الاشتراك (RAYL-XXXX-XXXX) بالحساب علشان الباقة تظهر في أي جهاز
import { json, enabled, off, session, putUser } from './_lib.js';
export async function onRequestPost({ request, env }) {
  if (!enabled(env)) return off();
  const s = await session(request, env);
  if (!s) return json({ ok: false, msg: 'ادخل الأول' }, 401);
  let b = {}; try { b = await request.json(); } catch (e) {}
  const code = String(b.code || '').toUpperCase().replace(/\s+/g, '');
  if (!/^RAYL-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) return json({ ok: false, msg: 'الكود مش صحيح' }, 400);
  const c = await env.SUBS.get('ac:u:' + code);
  if (!c) return json({ ok: false, msg: 'الكود مش موجود' }, 404);
  const owner = await env.SUBS.get('au:c:' + code);
  if (owner && owner !== s.u.uid) return json({ ok: false, msg: 'الكود ده مربوط بحساب تاني. كلّمنا على صفحة رايل' }, 409);
  await env.SUBS.put('au:c:' + code, s.u.uid);
  s.u.code = code; await putUser(env, s.u);
  return json({ ok: true, code });
}
