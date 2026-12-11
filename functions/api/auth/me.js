// بيانات الحساب الحالي + باقة الاشتراك لو مربوط بكود
import { json, enabled, off, session, pub } from './_lib.js';
export async function onRequestGet({ request, env }) {
  if (!enabled(env)) return off();
  const s = await session(request, env);
  if (!s) return json({ ok: false }, 401);
  let tier = 'free';
  if (s.u.code) { const c = await env.SUBS.get('ac:u:' + s.u.code); if (c) { const cu = JSON.parse(c); if (cu.active) tier = cu.tier || 'pro'; } }
  return json({ ok: true, user: pub(s.u), tier });
}
