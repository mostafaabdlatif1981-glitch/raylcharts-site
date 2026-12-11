// خروج من الجهاز ده • {all:true} = خروج من كل الأجهزة
import { json, enabled, off, session, putUser, clearSession } from './_lib.js';
export async function onRequestPost({ request, env }) {
  if (enabled(env)) {
    let b = {}; try { b = await request.json(); } catch (e) {}
    const s = await session(request, env);
    if (s && b.all) { s.u.sv = (s.u.sv || 1) + 1; s.u.devices = []; await putUser(env, s.u); }
  }
  return json({ ok: true }, 200, { 'set-cookie': clearSession });
}
