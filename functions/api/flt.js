// فلتر رايل في التطبيق (قرار مصطفى 30/11/2026)
// مجاني: سهمين مختلفين في الأسبوع (بالجهاز) • رايل برو (user.tier='pro'): 5 أسهم في اليوم • رايل ماكس (user.tier='max'): كل الأسهم + قايمة الأسهم اللي عدّت الفلتر.
// الصياغة سيناريو بس: «لو قفل فوق X المقاومة الجاية Y • لو قفل تحت Z الدعم الجاي W» — ممنوع مستهدف/منطقة دخول/اشتري.
import { json, session, cookieVal } from './ac/_lib.js';
const FREE_WEEK = 2, PRO_DAY = 5;
const cairo = () => new Date(Date.now() + 2 * 3600e3);
function weekKey() { const d = cairo(); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10); }
const dayKey = () => cairo().toISOString().slice(0, 10);
const norm = (s) => String(s || '').toUpperCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
async function useQuota(env, key, sym, max, ttl) {
  const used = JSON.parse((await env.SUBS.get(key)) || '[]');
  if (used.includes(sym)) return { ok: true, left: max - used.length };
  if (used.length >= max) return { ok: false, left: 0, used };
  used.push(sym); await env.SUBS.put(key, JSON.stringify(used), { expirationTtl: ttl });
  return { ok: true, left: max - used.length };
}
function scen(x) {
  const f = (v) => v == null ? '—' : Number(v).toFixed(2);
  const L = [];
  if (x.r1) L.push(`لو قفل فوق ${f(x.r1)} المقاومة الجاية ${f(x.r2 || x.r1)}`);
  if (x.s1) L.push(`لو قفل تحت ${f(x.s1)} الدعم الجاي ${f(x.s2 || x.s1)}`);
  if (x.m50) L.push(`إقفال تحت متوسط 50 (${f(x.m50)}) = السهم يخرج من الفلتر`);
  return L;
}
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const D = JSON.parse((await env.SUBS.get('flt_d')) || '{"s":{}}');
  const s = await session(request, env).catch(() => null);
  const admin = !!env.SEND_KEY && request.headers.get('x-key') === env.SEND_KEY;
  const tier = admin ? 'max' : (s && ['pro', 'max'].includes(s.user.tier) ? s.user.tier : 'free');
  let dev = cookieVal(request, 'ra_fd'); const hdr = {};
  if (!/^[a-z0-9]{16}$/.test(dev)) { dev = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''); hdr['set-cookie'] = `ra_fd=${dev}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`; }
  const names = Object.entries(D.s || {}).map(([k, v]) => [k, v.n]);
  if (url.searchParams.has('meta')) return json({ ok: true, date: D.date, n: names.length, passN: (D.pass_ || []).length, tier, names, name: s ? (s.user.name || '') : '' }, 200, hdr);
  if (url.searchParams.has('list')) {
    if (tier !== 'max') return json({ ok: false, need: 'max', passN: (D.pass_ || []).length, msg: 'قايمة الأسهم اللي عدّت الفلتر في السوق كله متاحة في «رايل ماكس» بس.' }, 403, hdr);
    const all = Object.entries(D.s).map(([k, v]) => ({ sym: k, n: v.n, c: v.c, ch: v.ch, ok: v.ok })).sort((a, b) => b.ok - a.ok || a.sym.localeCompare(b.sym));
    return json({ ok: true, date: D.date, pass: D.pass_ || [], all }, 200, hdr);
  }
  const q = norm(url.searchParams.get('s'));
  if (!q) return json({ ok: false, msg: 'اكتب رمز السهم أو اسمه' }, 400, hdr);
  let sym = D.s[q] ? q : null;
  if (!sym) { const hit = names.filter(([k, n]) => norm(n).includes(q) || norm(k).startsWith(q)); if (hit.length === 1) sym = hit[0][0]; else if (hit.length > 1) return json({ ok: false, many: hit.slice(0, 12) }, 300, hdr); }
  if (!sym) return json({ ok: false, msg: 'السهم مش موجود. اكتب الرمز زي COMI أو الاسم' }, 404, hdr);
  let qo = { ok: true, left: '∞' };
  if (tier === 'free') qo = await useQuota(env, `fltq_f_${dev}_${weekKey()}`, sym, FREE_WEEK, 9 * 86400);
  else if (tier === 'pro') qo = await useQuota(env, `fltq_p_${s.code}_${dayKey()}`, sym, PRO_DAY, 2 * 86400);
  if (!qo.ok) return json({ ok: false, tier, limit: true, used: qo.used, msg: tier === 'free' ? `خلصت حدك المجاني (${FREE_WEEK} أسهم في الأسبوع). اشترك في رايل برو عشان تاخد ${PRO_DAY} أسهم في اليوم.` : `خلصت حدك النهارده (${PRO_DAY} أسهم). رايل ماكس بيفتح كل الأسهم.` }, 429, hdr);
  const x = D.s[sym];
  return json({ ...x, cnt: x.ok, ok: true, date: D.date, tier, left: qo.left, sym, sc: scen(x) }, 200, hdr);
}
