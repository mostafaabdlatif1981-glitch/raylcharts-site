// إنشاء حساب: {name, id (إيميل أو تليفون), password, dev}
import { json, enabled, off, parseId, pwOk, hashPw, newUid, putUser, idxKey, setSession, cleanDev, limited, pub } from './_lib.js';
export async function onRequestPost({ request, env }) {
  if (!enabled(env)) return off();
  if (await limited(request, env, 'reg')) return json({ ok: false, msg: 'محاولات كتير. جرّب كمان ربع ساعة' }, 429);
  let b = {}; try { b = await request.json(); } catch (e) {}
  const name = String(b.name || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  const id = parseId(b.id);
  const dev = cleanDev(b.dev);
  if (name.length < 2) return json({ ok: false, msg: 'اكتب اسمك' }, 400);
  if (!id) return json({ ok: false, msg: 'اكتب إيميل صحيح أو رقم تليفون صحيح' }, 400);
  if (!pwOk(b.password)) return json({ ok: false, msg: 'الباسورد لازم يكون 8 حروف أو أرقام على الأقل' }, 400);
  if (dev.length < 12) return json({ ok: false, msg: 'حصلت مشكلة في الجهاز. اقفل الصفحة وافتحها تاني' }, 400);
  if (await env.SUBS.get(idxKey(id))) return json({ ok: false, msg: id.type === 'email' ? 'الإيميل ده عليه حساب بالفعل. ادخل بيه' : 'الرقم ده عليه حساب بالفعل. ادخل بيه' }, 409);
  const { salt, hash } = await hashPw(b.password);
  const now = new Date().toISOString();
  const u = { uid: newUid(), name, salt, hash, sv: 1, active: true, created: now, last: now,
    devices: [{ id: dev, ua: String(b.ua || '').slice(0, 120), at: now }] };
  if (id.type === 'email') u.email = id.key; else u.phone = id.key;
  await env.SUBS.put(idxKey(id), u.uid);
  await putUser(env, u);
  return json({ ok: true, user: pub(u) }, 200, { 'set-cookie': await setSession(env, u, dev) });
}
