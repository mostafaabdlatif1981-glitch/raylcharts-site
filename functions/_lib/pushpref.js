// اختيارات الإشعارات لكل مشترك. الأنواع: d إفصاح في سهم من أسهمه، c تقرير الإقفال، b حركة الكبار، i اكتتابات، n جديد رايل
export function cleanPrefs(p) {
  if (!p || typeof p !== 'object') return null;
  const t = [...new Set(String(p.t || ''))].filter(x => 'dcbin'.includes(x)).join('');
  const w = [...new Set(String(p.w || '').toUpperCase().split(',').map(x => x.trim()).filter(x => /^[A-Z0-9]{3,9}$/.test(x)))].slice(0, 80).join(',');
  return { t, w };
}
// نوع الرسالة من topic لو مبعوت، ولو لأ من اللينك
export function topicOf(m) {
  if (m.topic && 'dcbin'.includes(m.topic)) return m.topic;
  if (m.alert) return 'd';
  const u = String(m.url || '');
  if (/\/news[^#]*#d/.test(u)) return 'd';
  if (/\/news[^#]*#c|\/market/.test(u)) return 'c';
  if (/\/bigmoney/.test(u)) return 'b';
  if (/\/ipo/.test(u)) return 'i';
  return 'n';
}
// اللي مشترك من قبل الاختيارات (من غير metadata) بيوصله كل حاجة زي الأول
export function wants(meta, topic, sym) {
  if (!meta || typeof meta.t !== 'string') return true;
  if (!meta.t.includes(topic)) return false;
  if (topic === 'd' && sym) return String(meta.w || '').split(',').includes(String(sym).toUpperCase());
  return true;
}
