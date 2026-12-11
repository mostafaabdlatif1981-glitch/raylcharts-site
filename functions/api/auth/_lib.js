// حسابات رايل — التسجيل والدخول بالإيميل أو رقم التليفون + باسورد
// التخزين: KV باسم SUBS • المفتاح السري: SEND_KEY • التفعيل: متغير البيئة AUTH_ON = "1"
// المفاتيح: au:u:<uid> بيانات الحساب • au:e:<email> و au:p:<phone> بيوصلوا للـ uid • au:rl:<ip> عداد المحاولات
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');

export const json = (o, status = 200, extra = {}) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });

export const enabled = (env) => env.AUTH_ON === '1' && !!env.SEND_KEY && !!env.SUBS;
export const off = () => json({ ok: false, off: true, msg: 'تسجيل الحسابات لسه ما اتفعّلش. قريب إن شاء الله' }, 503);
export const isAdmin = (request, env) => !!env.SEND_KEY && request.headers.get('x-key') === env.SEND_KEY;

// الأرقام العربي والهندي → إنجليزي
export const digits = (s) => String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));

// يرجّع {type:'email'|'phone', key} أو null
export function parseId(raw) {
  const s = digits(raw).trim();
  if (s.includes('@')) {
    const e = s.toLowerCase();
    return /^[^\s@]{1,64}@[^\s@]+\.[a-z]{2,}$/.test(e) && e.length <= 120 ? { type: 'email', key: e } : null;
  }
  let p = s.replace(/[\s\-()]/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  else if (p.startsWith('00')) p = p.slice(2);
  else if (/^01[0125]\d{8}$/.test(p)) p = '20' + p.slice(1);      // مصر 01xxxxxxxxx
  else if (/^05\d{8}$/.test(p)) p = '966' + p.slice(1);          // السعودية 05xxxxxxxx
  else if (/^05\d{8}$/.test(p) === false && /^0\d+$/.test(p)) return null;
  if (!/^\d{8,15}$/.test(p)) return null;
  if (p.startsWith('20') && !/^201[0125]\d{8}$/.test(p)) return null;
  return { type: 'phone', key: '+' + p };
}

export async function hashPw(pw, saltHex) {
  const salt = saltHex ? Uint8Array.from(saltHex.match(/../g).map((h) => parseInt(h, 16))) : crypto.getRandomValues(new Uint8Array(16));
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, k, 256);
  return { salt: hex(salt), hash: hex(bits) };
}
export function sameStr(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
export const pwOk = (pw) => typeof pw === 'string' && pw.length >= 8 && pw.length <= 100;

export async function sign(env, s) {
  const k = await crypto.subtle.importKey('raw', enc.encode('au|' + env.SEND_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', k, enc.encode(s)));
}
export const newUid = () => b64u(crypto.getRandomValues(new Uint8Array(12)));
export const getUser = async (env, uid) => { const v = await env.SUBS.get('au:u:' + uid); return v ? JSON.parse(v) : null; };
export const putUser = (env, u) => env.SUBS.put('au:u:' + u.uid, JSON.stringify(u));
export const idxKey = (id) => (id.type === 'email' ? 'au:e:' : 'au:p:') + id.key;

export function cookieVal(request, name) {
  const c = request.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : '';
}
export const cleanDev = (d) => String(d || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 40);

// كوكي الجلسة: uid.sv.dev.sig — sv بيتغير لما يخرج من كل الأجهزة أو يغيّر الباسورد
export async function setSession(env, u, dev) {
  const base = `${u.uid}.${u.sv || 1}.${dev}`;
  const val = base + '.' + (await sign(env, base));
  return `ra_u=${encodeURIComponent(val)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`;
}
export const clearSession = 'ra_u=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax';
export async function session(request, env) {
  const p = cookieVal(request, 'ra_u').split('.');
  if (p.length !== 4) return null;
  const [uid, sv, dev, sig] = p;
  if (!sameStr(sig, await sign(env, `${uid}.${sv}.${dev}`))) return null;
  const u = await getUser(env, uid);
  if (!u || !u.active || String(u.sv || 1) !== sv) return null;
  return { u, dev };
}

// حد المحاولات: 20 محاولة كل 15 دقيقة لكل IP
export async function limited(request, env, kind) {
  const ip = request.headers.get('cf-connecting-ip') || 'x';
  const k = `au:rl:${kind}:${ip}`;
  const n = parseInt((await env.SUBS.get(k)) || '0', 10);
  if (n >= 20) return true;
  await env.SUBS.put(k, String(n + 1), { expirationTtl: 900 });
  return false;
}
export const pub = (u) => ({ name: u.name, email: u.email || '', phone: u.phone || '', created: u.created, code: u.code || '' });
