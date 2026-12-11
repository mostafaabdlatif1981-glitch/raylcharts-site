// إدارة الحسابات (بالمفتاح x-key):
// GET → قايمة الحسابات (اسم، إيميل/تليفون، تاريخ التسجيل، آخر دخول، عدد الأجهزة، الكود)
// POST {op:'stop'|'start', id} • {op:'resetpw', id} → باسورد مؤقت يتبعت للمستخدم يدوي
import { json, isAdmin, parseId, idxKey, getUser, putUser, hashPw } from './_lib.js';
async function find(env, raw) { const id = parseId(raw); const uid = id && (await env.SUBS.get(idxKey(id))); return uid ? getUser(env, uid) : null; }
export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) return json({ ok: false }, 403);
  const out = []; let cursor;
  do {
    const r = await env.SUBS.list({ prefix: 'au:u:', cursor });
    for (const k of r.keys) { const u = await getUser(env, k.name.slice(5)); if (u) out.push({ name: u.name, email: u.email || '', phone: u.phone || '', created: u.created, last: u.last, devices: (u.devices || []).length, code: u.code || '', active: u.active }); }
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  out.sort((a, b) => (a.created < b.created ? 1 : -1));
  return json({ ok: true, count: out.length, users: out });
}
export async function onRequestPost({ request, env }) {
  if (!isAdmin(request, env)) return json({ ok: false }, 403);
  let b = {}; try { b = await request.json(); } catch (e) {}
  const u = await find(env, b.id);
  if (!u) return json({ ok: false, msg: 'مش موجود' }, 404);
  if (b.op === 'stop' || b.op === 'start') { u.active = b.op === 'start'; if (!u.active) u.sv = (u.sv || 1) + 1; await putUser(env, u); return json({ ok: true, active: u.active }); }
  if (b.op === 'resetpw') {
    const A = 'abcdefghjkmnpqrstuvwxyz23456789'; const r = crypto.getRandomValues(new Uint8Array(10));
    const tmp = [...r].map((x) => A[x % A.length]).join('');
    const h = await hashPw(tmp); u.salt = h.salt; u.hash = h.hash; u.sv = (u.sv || 1) + 1; u.devices = [];
    await putUser(env, u); return json({ ok: true, temp: tmp });
  }
  return json({ ok: false, msg: 'op؟' }, 400);
}
