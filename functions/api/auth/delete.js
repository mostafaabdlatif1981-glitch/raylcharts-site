// مسح الحساب نهائي (مطلوب من جوجل بلاي): {password}
import { json, enabled, off, session, hashPw, sameStr, idxKey, clearSession } from './_lib.js';
export async function onRequestPost({ request, env }) {
  if (!enabled(env)) return off();
  const s = await session(request, env);
  if (!s) return json({ ok: false, msg: 'ادخل الأول' }, 401);
  let b = {}; try { b = await request.json(); } catch (e) {}
  const { hash } = await hashPw(String(b.password || ''), s.u.salt);
  if (!sameStr(hash, s.u.hash)) return json({ ok: false, msg: 'الباسورد مش صح' }, 401);
  const u = s.u;
  if (u.email) await env.SUBS.delete(idxKey({ type: 'email', key: u.email }));
  if (u.phone) await env.SUBS.delete(idxKey({ type: 'phone', key: u.phone }));
  if (u.code) await env.SUBS.delete('au:c:' + u.code);
  await env.SUBS.delete('au:u:' + u.uid);
  return json({ ok: true }, 200, { 'set-cookie': clearSession });
}
