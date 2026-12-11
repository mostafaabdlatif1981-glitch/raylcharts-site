// تغيير الباسورد: {old, new} — بيخرج كل الأجهزة التانية
import { json, enabled, off, session, hashPw, sameStr, pwOk, putUser, setSession } from './_lib.js';
export async function onRequestPost({ request, env }) {
  if (!enabled(env)) return off();
  const s = await session(request, env);
  if (!s) return json({ ok: false, msg: 'ادخل الأول' }, 401);
  let b = {}; try { b = await request.json(); } catch (e) {}
  const { hash } = await hashPw(String(b.old || ''), s.u.salt);
  if (!sameStr(hash, s.u.hash)) return json({ ok: false, msg: 'الباسورد القديم مش صح' }, 401);
  if (!pwOk(b.new)) return json({ ok: false, msg: 'الباسورد الجديد لازم يكون 8 حروف أو أرقام على الأقل' }, 400);
  const h = await hashPw(b.new);
  s.u.salt = h.salt; s.u.hash = h.hash; s.u.sv = (s.u.sv || 1) + 1;
  s.u.devices = (s.u.devices || []).filter((d) => d.id === s.dev);
  await putUser(env, s.u);
  return json({ ok: true }, 200, { 'set-cookie': await setSession(env, s.u, s.dev) });
}
