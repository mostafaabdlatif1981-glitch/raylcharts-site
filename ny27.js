/* RAYL: فيديو تهنئة 2027 — بيظهر مرة في كل زيارة، وبيقف لوحده بعد يوم السبت 2/1/2027 (القاهرة) */
(function(){
if(window.top!==window.self||window.__ny27)return;window.__ny27=1;
if(Date.now()>Date.parse('2027-01-02T22:00:00Z'))return;
if(/^\/(admin|login|account|pay|view)/.test(location.pathname))return;
try{if(sessionStorage.getItem('ny27'))return}catch(e){}
var L=['422075','422079','422080','422081'],i=0;
try{i=(parseInt(localStorage.getItem('ny27i')||'-1',10)+1)%L.length||0;}catch(e){}
function go(){
 var o=document.createElement('div');o.id='ny27';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','تهنئة رايل بالعام الجديد');
 o.style.cssText='position:fixed;inset:0;z-index:2147483000;background:rgba(10,35,22,.82);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl';
 var b='font:800 19px \'Playpen Sans Arabic\',sans-serif;border:2px solid #14532D;border-radius:14px;padding:8px 18px;cursor:pointer;';
 o.innerHTML='<div style="display:flex;flex-direction:column;gap:10px;align-items:center;max-height:100%"><video playsinline muted preload="auto" poster="/media/ny27/'+L[i]+'.jpg" src="/media/ny27/'+L[i]+'.mp4" style="height:min(78vh,calc((100vw - 24px)*16/9));aspect-ratio:9/16;max-width:100%;border-radius:18px;background:#EAF5EC;display:block"></video><div style="display:flex;gap:10px"><button type="button" data-s style="'+b+'background:#fff;color:#14532D">🔊 شغّل الصوت</button><button type="button" data-x style="'+b+'background:#FFE07A;color:#14321F">ادخل الموقع ←</button></div></div>';
 document.body.appendChild(o);
 var v=o.querySelector('video'),s=o.querySelector('[data-s]'),x=o.querySelector('[data-x]'),t=null;
 try{sessionStorage.setItem('ny27','1');localStorage.setItem('ny27i',i)}catch(e){}
 v.muted=true;
 function close(){clearTimeout(t);document.removeEventListener('keydown',k,true);try{v.pause()}catch(e){}if(o.parentNode)o.parentNode.removeChild(o)}
 function k(e){if(e.key==='Escape')close()}
 document.addEventListener('keydown',k,true);
 x.onclick=close;o.onclick=function(e){if(e.target===o)close()};
 s.onclick=function(){v.muted=!v.muted;if(!v.muted){v.volume=1;if(v.currentTime>1)v.currentTime=0;v.play()}s.textContent=v.muted?'🔊 شغّل الصوت':'🔇 اقفل الصوت'};
 v.onended=function(){t=setTimeout(close,1200)};v.onerror=close;
 var p=v.play();if(p&&p.catch)p.catch(function(){v.controls=true});
 x.focus({preventScroll:true});
}
if(document.body)go();else document.addEventListener('DOMContentLoaded',go);
})();
