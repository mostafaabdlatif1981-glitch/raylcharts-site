// إدارة بوت «سهمك مع رايل» — محمي بـ SEND_KEY. الرد ما بيرجّعش التوكن.
// {cfg:{token,secret}} حفظ الإعداد • {data:{date,s}} رفع داتا آخر إقفال (القديمة بتتحفظ stk_p) • {push:true} ملخص يومي لكل مشترك على أسهمه
import { isActive, analysis } from './stock.js';

const esc = (s) => String(s ?? '').replace(/[<&>]/g, c => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;' }[c]));
const f2 = (x) => (x == null || isNaN(x)) ? '—' : (Math.abs(x) < 1 ? Number(x).toFixed(3) : Number(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const sg = (x) => (x > 0 ? '+' : '') + Number(x).toFixed(2) + '%';

function flags(x, p) {
  const F = [];
  const cross = (m, pm, lbl) => {
    if (!m || !p || !pm) return;
    if (p.c < pm && x.c >= m) F.push(`🟢 طلع فوق متوسط ${lbl}`);
    if (p.c >= pm && x.c < m) F.push(`🔴 نزل تحت متوسط ${lbl}`);
  };
  cross(x.m20, p && p.m20, 20); cross(x.m50, p && p.m50, 50); cross(x.m200, p && p.m200, 200);
  if (Math.abs(x.ch) >= 5) F.push(x.ch > 0 ? `🚀 طلع ${sg(x.ch)} في جلسة` : `⚠️ نزل ${sg(x.ch)} في جلسة`);
  if (x.s1 && x.c <= x.s1 * 1.015 && x.c >= x.s1 * 0.985) F.push(`📏 قريب من دعم ${f2(x.s1)}`);
  if (x.r1 && x.c >= x.r1 * 0.985 && x.c <= x.r1 * 1.015) F.push(`📏 قريب من مقاومة ${f2(x.r1)}`);
  if (x.big) F.push(x.big > 0 ? `🐋 الكبار اشتروا بصافي ${f2(x.big)} مليون` : `🐋 الكبار باعوا بصافي ${f2(-x.big)} مليون`);
  if (x.note) F.push('📌 ' + esc(x.note));
  return F;
}

export async function onRequestPost({ request, env }) {
  if (!env.SEND_KEY || request.headers.get('x-key') !== env.SEND_KEY) return new Response('no', { status: 403 });
  const m = await request.json();
  const out = {};
  if (m.cfg) {
    const old = JSON.parse((await env.SUBS.get('stk_cfg')) || '{}');
    const cfg = { ...old };
    for (const k of ['token', 'secret']) if (m.cfg[k] !== undefined) cfg[k] = m.cfg[k];
    await env.SUBS.put('stk_cfg', JSON.stringify(cfg));
    out.cfg = { has_token: !!cfg.token, has_secret: !!cfg.secret };
  }
  if (m.data) {
    const cur = await env.SUBS.get('stk_d');
    if (cur && JSON.parse(cur).date !== m.data.date) await env.SUBS.put('stk_p', cur);
    await env.SUBS.put('stk_d', JSON.stringify(m.data));
    out.data = { date: m.data.date, n: Object.keys(m.data.s || {}).length };
  }
  if (m.push) {
    const cfg = JSON.parse((await env.SUBS.get('stk_cfg')) || '{}');
    const D = JSON.parse((await env.SUBS.get('stk_d')) || '{"s":{}}');
    const P = JSON.parse((await env.SUBS.get('stk_p')) || '{"s":{}}');
    const ix = JSON.parse((await env.SUBS.get('stku_index')) || '[]');
    const pushed = (await env.SUBS.get('stk_pushed')) || '';
    if (pushed === D.date && !m.force) return Response.json({ ...out, push: 'already ' + D.date });
    let sent = 0, skip = 0, fail = 0;
    for (const uid of ix) {
      const l = JSON.parse((await env.SUBS.get('stku_' + uid)) || '[]');
      if (!l.length || !(await isActive(env, uid))) { skip++; continue; }
      const rows = l.filter(s => D.s[s]).map(s => {
        const x = D.s[s]; const F = flags(x, P.s[s]);
        return `<b>${esc(x.n)}</b> <code>${s}</code>: ${f2(x.c)} (${sg(x.ch)})` + (F.length ? '\n   ' + F.join('\n   ') : '');
      });
      if (!rows.length) { skip++; continue; }
      const text = `🔔 <b>ملخص أسهمك</b> — إقفال ${esc(D.date)}\n\n${rows.join('\n\n')}\n\nدوس /my وبعدين اختار أي سهم عشان تشوف تحليله كامل.\n📚 المحتوى تعليمي مش توصية • القرار قرارك.`;
      const r = await fetch(`https://api.telegram.org/bot${cfg.token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: Number(uid), parse_mode: 'HTML', text, protect_content: true }) }).then(r => r.json());
      r.ok ? sent++ : fail++;
    }
    await env.SUBS.put('stk_pushed', D.date);
    out.push = { sent, skip, fail };
  }
  if (m.check) {
    const cfg = JSON.parse((await env.SUBS.get('stk_cfg')) || '{}');
    if (cfg.token) {
      const me = await fetch(`https://api.telegram.org/bot${cfg.token}/getMe`).then(r => r.json());
      const wh = await fetch(`https://api.telegram.org/bot${cfg.token}/getWebhookInfo`).then(r => r.json());
      out.check = { bot: me.result && me.result.username, url: wh.result && wh.result.url, pending: wh.result && wh.result.pending_update_count, last_error: wh.result && wh.result.last_error_message };
    } else out.check = 'no token';
  }
  if (m.test) {
    const cfg = JSON.parse((await env.SUBS.get('stk_cfg')) || '{}');
    const tc = JSON.parse((await env.SUBS.get('tg_cfg')) || '{}');
    const D = JSON.parse((await env.SUBS.get('stk_d')) || '{"s":{}}');
    const x = D.s[m.test];
    const r = await fetch(`https://api.telegram.org/bot${cfg.token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: Number(tc.admin), parse_mode: 'HTML', text: x ? analysis(m.test, x, D.date) : 'no sym' }) }).then(r => r.json());
    out.test = { ok: r.ok, err: r.description };
  }
  if (m.stats) {
    const ix = JSON.parse((await env.SUBS.get('stku_index')) || '[]');
    out.stats = { users: ix.length };
  }
  return Response.json(out);
}
