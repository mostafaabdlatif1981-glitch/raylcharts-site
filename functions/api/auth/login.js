// الدخول: {id (إيميل أو تليفون), password, dev}
import { json, enabled, off, parseId, hashPw, sameStr, getUser, putUser, idxKey, setSession, cleanDev, limited, pub } from './_lib.js';
export async function onRequestPost({ request, env }) {
  if (!enabled(env)) return off();
  if (await limited(request, env, 'login')) return json({ ok: false, msg: 'محاولات كتير. جرّب كمان ربع ساعة' }, 429);
  let b = {}; try { b = await request.json(); } catch (e) {}
  const id = parseId(b.id);
  const dev = cleanDev(b.dev);
  const bad = json({ ok: false, msg: 'الإيميل أو الرقم أو الباسورد مش صح' }, 401);
  if (!id || typeof b.password !== 'string' || dev.length < 12) return bad;
  const uid = await env.SUBS.get(idxKey(id));
  const u = uid ? await getUser(env, uid) : null;
  if (!u) return bad;
  const { hash } = await hashPw(b.password, u.salt);
  if (!sameStr(hash, u.hash)) return bad;
  if (!u.active) return json({ ok: false, msg: 'الحساب ده متوقف. كلّمنا على صفحة رايل' }, 403);
  const now = new Date().toISOString();
  u.devices = (u.devices || []).filter((d) => d.id !== dev).slice(-9);
  u.devices.push({ id: dev, ua: String(b.ua || '').slice(0, 120), at: now });
  u.last = now;
  await putUser(env, u);
  return json({ ok: true, user: pub(u) }, 200, { 'set-cookie': await setSession(env, u, dev) });
}
