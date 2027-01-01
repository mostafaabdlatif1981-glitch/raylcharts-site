// بوت «سهمك مع رايل» — للمشتركين في رايل برو بس (قرار مصطفى 29/11/2026).
// المشترك يكتب رمز السهم أو اسمه ← ياخد تحليل تعليمي من آخر إقفال، ويقدر يضيفه لـ «أسهمي» عشان ياخد تنبيه يومي بعد الإقفال.
// الإعداد في KV (SUBS) تحت stk_cfg: {token, secret}. الداتا تحت stk_d (بتترفع كل يوم من /api/stkset). قايمة كل مشترك تحت stku_<uid>.
// الصياغة تعليمية: ممنوع «اشتري/بيع/توصية».
import STATIC from '../_lib/stkdata.js';

async function tg(cfg, m, p) {
  const r = await fetch(`https://api.telegram.org/bot${cfg.token}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p) });
  return r.json();
}
const esc = (s) => String(s ?? '').replace(/[<&>]/g, c => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;' }[c]));
const MAX = 4;      // حد «أسهمي»
const WEEK = 4;     // حد الأسهم اللي المشترك يطلب تحليلها في الأسبوع (قرار مصطفى 29/11) — نفس السهم تاني في نفس الأسبوع ببلاش
function weekKey() { const d = new Date(Date.now() + 2 * 3600e3); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10); } // الأسبوع من الأحد
async function isAdmin(env, uid) { try { const tc = JSON.parse((await env.SUBS.get('tg_cfg')) || '{}'); return tc.admin && String(tc.admin) === String(uid); } catch (e) { return false; } }
async function quota(env, uid, sym) {
  if (await isAdmin(env, uid)) return { ok: true, left: '∞' };
  const k = 'stkq_' + uid + '_' + weekKey();
  const used = JSON.parse((await env.SUBS.get(k)) || '[]');
  if (used.includes(sym)) return { ok: true, left: WEEK - used.length };
  if (used.length >= WEEK) return { ok: false, used };
  used.push(sym); await env.SUBS.put(k, JSON.stringify(used), { expirationTtl: 9 * 86400 });
  return { ok: true, left: WEEK - used.length };
}
const f2 = (x) => (x == null || isNaN(x)) ? '—' : (Math.abs(x) < 1 ? Number(x).toFixed(3) : Number(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const sg = (x, d = 2) => (x > 0 ? '+' : '') + Number(x).toFixed(d) + '%';
const norm = (s) => String(s || '').toUpperCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();

export async function isActive(env, uid) {
  try {
    const tc = JSON.parse((await env.SUBS.get('tg_cfg')) || '{}');
    if (tc.admin && String(tc.admin) === String(uid)) return true;
    const list = JSON.parse((await env.SUBS.get('tg_subs')) || '[]');
    return list.some(a => String(a.uid) === String(uid) && !a.removed && a.until > Date.now());
  } catch (e) { return false; }
}

const DISC = '📚 المحتوى تعليمي مش توصية • القرار قرارك.';
const WELCOME = `أهلاً بيك في <b>سهمك مع رايل</b> 📈

اكتب <b>رمز السهم</b> (مثلاً <code>COMI</code>) أو <b>اسمه</b> (مثلاً <code>طلعت مصطفى</code>)، وهبعتلك تحليله من آخر إقفال:
• وضعه من المتوسطات 20 و50 و100 و200
• الدعوم والمقاومات للأسبوع
• حركة الكبار في آخر جلسة
• أي ملاحظة أو خطر نعرفه عليه

⚠️ <b>حدك ${WEEK} أسهم في الأسبوع</b> (من الأحد للسبت). نفس السهم لو طلبته تاني في نفس الأسبوع مش بيتحسب.
وتقدر تضيف لحد ${MAX} أسهم لـ «📌 أسهمي»، وكل يوم بعد الإقفال يوصلك ملخص عليهم وتنبيه لو حصل حاجة مهمة.

/my أسهمي • /help المساعدة
${DISC}`;
const NOSUB = `خدمة <b>سهمك مع رايل</b> للمشتركين في <b>رايل برو</b> بس 🙏

لو عايز تعرف الخدمات والأسعار وتشترك، دوس الزرار تحت.
ولو انت مشترك وشايف الرسالة دي، ابعت صورة التحويل على @RaylChartsBot ونظبطها لك.`;
const NOSUB_KB = { inline_keyboard: [[{ text: '💰 الاشتراك في رايل برو', url: 'https://t.me/RaylChartsBot?start=stock' }]] };

async function getData(env) {
  const kv = JSON.parse((await env.SUBS.get('stk_d')) || '{"date":"","s":{}}');
  // الداتا الثابتة من الريبو (lib/stkdata.js) بتكسب لو أحدث من KV
  if (STATIC && STATIC.iso && (!kv.iso || STATIC.iso >= kv.iso)) return STATIC;
  return kv;
}
async function getList(env, uid) { return JSON.parse((await env.SUBS.get('stku_' + uid)) || '[]'); }
async function setList(env, uid, l) {
  await env.SUBS.put('stku_' + uid, JSON.stringify(l));
  const ix = JSON.parse((await env.SUBS.get('stku_index')) || '[]');
  if (l.length && !ix.includes(String(uid))) { ix.push(String(uid)); await env.SUBS.put('stku_index', JSON.stringify(ix)); }
}

function find(D, q) {
  const Q = norm(q).replace(/^\//, '');
  if (!Q) return [];
  if (D.s[Q]) return [Q];
  const all = Object.entries(D.s);
  const ex = all.filter(([k, v]) => norm(v.n) === Q).map(([k]) => k);
  if (ex.length) return ex;
  return all.filter(([k, v]) => norm(v.n).includes(Q) || (Q.length >= 3 && k.startsWith(Q))).map(([k]) => k).slice(0, 8);
}

function maLine(c, m, lbl) {
  if (!m) return `• متوسط ${lbl}: —`;
  const d = (c / m - 1) * 100;
  return `• متوسط ${lbl} (${f2(m)}): ${c >= m ? '🟢 فوقه' : '🔴 تحته'} بـ ${Math.abs(d).toFixed(1)}%`;
}
export function analysis(sym, x, date) {
  const c = x.c;
  const above = [x.m20, x.m50, x.m100, x.m200].map(m => m ? c >= m : null);
  const nUp = above.filter(v => v === true).length;
  let trend;
  if (above[3] === true && above[2] === true && above[1] === true && above[0] === true) trend = '🟢 فوق كل المتوسطات: الاتجاه صاعد على المدى القريب والبعيد.';
  else if (above[3] === false && above[2] === false && above[1] === false && above[0] === false) trend = '🔴 تحت كل المتوسطات: الاتجاه هابط، والسهم في وضع حساس.';
  else if (above[3] === true && above[0] === false) trend = '🟡 فوق متوسط 200 (المدى البعيد كويس) بس تحت متوسط 20: بيصحح على المدى القريب.';
  else if (above[3] === false && above[0] === true) trend = '🟡 بيحاول يرتد على المدى القريب، بس لسه تحت متوسط 200 (المدى البعيد ضعيف).';
  else trend = `🟡 فوق ${nUp} من 4 متوسطات: الصورة مختلطة.`;
  const L = [];
  L.push(`📈 <b>${esc(x.n)}</b> <code>${sym}</code>`);
  L.push(`إقفال ${esc(date)}: <b>${f2(c)}</b> (${sg(x.ch)})`);
  L.push('');
  L.push(`<b>🧭 الاتجاه</b>\n${trend}`);
  L.push([maLine(c, x.m20, 20), maLine(c, x.m50, 50), maLine(c, x.m100, 100), maLine(c, x.m200, 200)].join('\n'));
  if (x.rsi != null) L.push(`• RSI: ${Math.round(x.rsi)}${x.rsi >= 70 ? ' (تشبع شرائي، ممكن يهدى)' : x.rsi <= 30 ? ' (تشبع بيعي)' : ''}`);
  if (x.zs1) {
    const z = a => `${f2(a[0])} – ${f2(a[1])}`;
    L.push('');
    L.push(`<b>📏 مناطق الأسبوع</b>\n🟢 دعم 1: ${z(x.zs1)}\n🟢 دعم 2: ${z(x.zs2)}\n🔴 مقاومة 1: ${z(x.zr1)}\n🔴 مقاومة 2: ${z(x.zr2)}`);
    if (x.up != null) L.push(`<b>🎯 المستهدفات</b>\n⬆️ ${f2(x.up)} لو قفل فوق ${f2(x.upc)} بحجم أعلى من المتوسط\n⬇️ ${f2(x.dn)} لو قفل تحت ${f2(x.dnc)}`);
  } else if (x.s1) {
    L.push('');
    L.push(`<b>📏 مستويات الأسبوع</b>\n🟢 دعم ${f2(x.s1)} ثم ${f2(x.s2)}\n🔴 مقاومة ${f2(x.r1)} ثم ${f2(x.r2)}`);
    L.push(`🛡️ إقفال تحت ${f2(x.s1)} يبقى إشارة ضعف، وتحت ${f2(x.s2)} أضعف. وإقفال فوق ${f2(x.r1)} إشارة قوة.`);
  }
  if (x.bb != null || x.bs != null) {
    const net = (x.bb || 0) - (x.bs || 0);
    L.push('');
    L.push(`<b>🐋 الكبار (آخر جلسة)</b>\nشرا ${f2(x.bb || 0)} مليون • بيع ${f2(x.bs || 0)} مليون • الصافي ${net >= 0 ? '🟢' : '🔴'} ${f2(net)} مليون`);
  }
  const notes = [];
  if (x.lq != null && x.lq < 1) notes.push(`⚠️ سيولته ضعيفة (حوالي ${f2(x.lq)} مليون في اليوم)، ممكن يبقى صعب تخرج بسرعة.`);
  if (x.hi && x.lo) notes.push(`📊 أعلى سعر في سنة ${f2(x.hi)} • أقل سعر ${f2(x.lo)}.`);
  if (x.note) notes.push('📌 ' + esc(x.note));
  if (notes.length) { L.push(''); L.push(notes.join('\n')); }
  L.push('');
  L.push(DISC);
  return L.join('\n');
}

async function sendStock(cfg, env, chat, sym, D, uid) {
  const x = D.s[sym];
  const mine0 = (await getList(env, uid)).includes(sym);
  const q = mine0 ? { ok: true, left: null } : await quota(env, uid, sym);
  if (!q.ok) return tg(cfg, 'sendMessage', { chat_id: chat, parse_mode: 'HTML', text: `⚠️ خلصت حدك الأسبوع ده: <b>${WEEK} أسهم</b> (${q.used.map(s => D.s[s] ? D.s[s].n : s).join('، ')}).\nتقدر تشوف الأسهم دي تاني براحتك، والحد بيتجدد يوم الأحد.\nواللي في «📌 أسهمي» بيوصلك ملخصهم كل يوم.` });
  const mine = (await getList(env, uid)).includes(sym);
  const kb = { inline_keyboard: [[mine ? { text: '➖ شيله من أسهمي', callback_data: 'del:' + sym } : { text: '📌 ضيفه لأسهمي', callback_data: 'add:' + sym }], [{ text: '📋 أسهمي', callback_data: 'my' }]] };
  const extra = q.left != null && q.left !== '∞' ? `\n\n🎟️ فاضلك ${q.left} من ${WEEK} أسهم الأسبوع ده.` : '';
  return tg(cfg, 'sendMessage', { chat_id: chat, parse_mode: 'HTML', text: analysis(sym, x, D.date) + extra, reply_markup: kb, protect_content: true });
}

async function myList(cfg, env, chat, uid, D, edit) {
  const l = await getList(env, uid);
  let text;
  if (!l.length) text = `لسه ما ضفتش أسهم 🙂\nاكتب رمز أي سهم ودوس «📌 ضيفه لأسهمي». تقدر تضيف لحد ${MAX} أسهم.`;
  else text = `📌 <b>أسهمي</b> (${l.length}/${MAX}) — إقفال ${esc(D.date)}\n\n` + l.map(s => { const x = D.s[s]; return x ? `• <b>${esc(x.n)}</b> <code>${s}</code>: ${f2(x.c)} (${sg(x.ch)})` : `• ${s}`; }).join('\n') + '\n\nدوس على السهم عشان تشوف تحليله.';
  const kb = { inline_keyboard: l.map(s => [{ text: `📈 ${D.s[s] ? D.s[s].n : s}`, callback_data: 'show:' + s }, { text: '➖', callback_data: 'del:' + s }]) };
  return tg(cfg, 'sendMessage', { chat_id: chat, parse_mode: 'HTML', text, reply_markup: kb });
}

async function onMessage(m, cfg, env) {
  const id = m.from.id;
  if (!(await isActive(env, id))) {
    if ((m.text || '').startsWith('/start') || !(await env.SUBS.get('stkn_' + id))) {
      await env.SUBS.put('stkn_' + id, '1', { expirationTtl: 12 * 3600 });
      return tg(cfg, 'sendMessage', { chat_id: id, parse_mode: 'HTML', text: NOSUB, reply_markup: NOSUB_KB });
    }
    return;
  }
  const t = (m.text || '').trim();
  if (!t) return tg(cfg, 'sendMessage', { chat_id: id, text: 'ابعت رمز السهم أو اسمه كتابة 🙏 (لو عندك سؤال أو صورة ابعتها على @AskRaylBot)' });
  if (t.startsWith('/start') || t === '/help') return tg(cfg, 'sendMessage', { chat_id: id, parse_mode: 'HTML', text: WELCOME });
  const D = await getData(env);
  if (t === '/my' || t === 'أسهمي') return myList(cfg, env, id, id, D);
  const r = find(D, t);
  if (!r.length) return tg(cfg, 'sendMessage', { chat_id: id, text: `ملقيتش سهم بالاسم ده 🤔\nجرّب الرمز بالإنجليزي (زي COMI) أو جزء من الاسم.` });
  if (r.length === 1) return sendStock(cfg, env, id, r[0], D, id);
  return tg(cfg, 'sendMessage', { chat_id: id, text: 'تقصد أنهي سهم؟', reply_markup: { inline_keyboard: r.map(s => [{ text: `${D.s[s].n} (${s})`, callback_data: 'show:' + s }]) } });
}

async function onCallback(q, cfg, env) {
  const id = q.from.id;
  if (!(await isActive(env, id))) return tg(cfg, 'answerCallbackQuery', { callback_query_id: q.id, text: 'الخدمة للمشتركين بس', show_alert: true });
  const [act, sym] = String(q.data || '').split(':');
  const D = await getData(env);
  let l = await getList(env, id);
  if (act === 'add') {
    if (l.includes(sym)) return tg(cfg, 'answerCallbackQuery', { callback_query_id: q.id, text: 'موجود في أسهمك ✅' });
    if (l.length >= MAX) return tg(cfg, 'answerCallbackQuery', { callback_query_id: q.id, text: `الحد ${MAX} أسهم. شيل سهم الأول من /my`, show_alert: true });
    l.push(sym); await setList(env, id, l);
    return tg(cfg, 'answerCallbackQuery', { callback_query_id: q.id, text: `اتضاف ✅ هيوصلك عليه ملخص كل يوم بعد الإقفال` });
  }
  if (act === 'del') {
    l = l.filter(s => s !== sym); await setList(env, id, l);
    await tg(cfg, 'answerCallbackQuery', { callback_query_id: q.id, text: 'اتشال ✅' });
    return;
  }
  await tg(cfg, 'answerCallbackQuery', { callback_query_id: q.id });
  if (act === 'show' && D.s[sym]) return sendStock(cfg, env, id, sym, D, id);
  if (act === 'my') return myList(cfg, env, id, id, D);
}

export async function onRequestPost({ request, env }) {
  const cfg = JSON.parse((await env.SUBS.get('stk_cfg')) || '{}');
  if (!cfg.token || request.headers.get('x-telegram-bot-api-secret-token') !== cfg.secret) return new Response('no', { status: 403 });
  const u = await request.json();
  try {
    if (u.message && u.message.chat && u.message.chat.type === 'private') await onMessage(u.message, cfg, env);
    else if (u.callback_query) await onCallback(u.callback_query, cfg, env);
  } catch (e) { /* 200 عشان تليجرام ما يعيدش */ }
  return new Response('ok');
}
