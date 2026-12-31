/* RAYL: منع التحميل والنسخ والطباعة — المحتوى للمشاهدة على الموقع بس */
(function(){
var css=document.createElement('style');
css.textContent='body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}'+
'input,textarea,[contenteditable]{-webkit-user-select:text;user-select:text}'+
'img,video,svg,canvas{-webkit-user-drag:none;user-drag:none;-webkit-touch-callout:none}'+
'a[href$=".pdf"],a[href*=".pdf?"],a[href*=".pdf#"]{display:none!important}'+
'@media print{html,body{display:none!important}}'+
'#rpshield{position:fixed;inset:0;background:#EAF5EC;z-index:2147483647;display:none;align-items:center;justify-content:center;font:800 22px sans-serif;color:#14532D;text-align:center;padding:20px}';
(document.head||document.documentElement).appendChild(css);
function stop(e){e.preventDefault();e.stopPropagation();return false}
document.addEventListener('contextmenu',function(e){if(!e.target.closest||!e.target.closest('input,textarea'))stop(e)},true);
document.addEventListener('dragstart',stop,true);
document.addEventListener('copy',function(e){if(!e.target.closest||!e.target.closest('input,textarea'))stop(e)},true);
document.addEventListener('keydown',function(e){var k=(e.key||'').toLowerCase();
 if((e.ctrlKey||e.metaKey)&&['s','p','u'].indexOf(k)>-1)return stop(e);
 if((e.ctrlKey||e.metaKey)&&e.shiftKey&&['i','j','c','s'].indexOf(k)>-1)return stop(e);
 if(k==='f12')return stop(e);
 if(k==='printscreen'){shield();try{navigator.clipboard.writeText('raylcharts.com')}catch(_){}}},true);
document.addEventListener('keyup',function(e){if((e.key||'').toLowerCase()==='printscreen'){try{navigator.clipboard.writeText('raylcharts.com')}catch(_){}}},true);
var sh;function shield(){if(!sh){sh=document.createElement('div');sh.id='rpshield';sh.textContent='المحتوى للمشاهدة على raylcharts.com بس 🙏';document.body.appendChild(sh)}sh.style.display='flex';clearTimeout(sh.t);sh.t=setTimeout(function(){sh.style.display='none'},1500)}
window.addEventListener('beforeprint',shield);
function fix(root){(root.querySelectorAll?root:document).querySelectorAll('video').forEach(function(v){v.setAttribute('controlsList','nodownload noplaybackrate noremoteplayback');v.disablePictureInPicture=true;v.setAttribute('disablePictureInPicture','');v.setAttribute('disableRemotePlayback','')});
 (root.querySelectorAll?root:document).querySelectorAll('img').forEach(function(i){i.setAttribute('draggable','false')});
 (root.querySelectorAll?root:document).querySelectorAll('a[href$=".pdf"]').forEach(function(a){var p=a.parentNode;if(p&&p.tagName==='P'&&p.textContent.trim()===a.textContent.trim())p.style.display='none'})}
function init(){fix(document);new MutationObserver(function(m){m.forEach(function(r){r.addedNodes.forEach(function(n){if(n.nodeType===1)fix(n)})})}).observe(document.documentElement,{childList:true,subtree:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
/* تهنئة 2027 (مؤقت لحد 2/1/2027) */
(function(){if(Date.now()>Date.parse('2027-01-02T22:00:00Z'))return;var s=document.createElement('script');s.src='/ny27.js?v=1';s.defer=true;(document.head||document.documentElement).appendChild(s)})();
