// RAYL — تفعيل الإشعارات (Firebase Cloud Messaging)
(function(){
  var CFG={apiKey:"AIzaSyDH36M3JbgwsIyaPbphM8asBKjYO3B8P9I",authDomain:"rayl-app.firebaseapp.com",projectId:"rayl-app",storageBucket:"rayl-app.firebasestorage.app",messagingSenderId:"777146388506",appId:"1:777146388506:web:9f41683d996c4750aa41a3"};
  var VAPID="BNwUX3ZGT67w4rWo9tXu5GPiD8gk-nJzCsuvW5H0TUrqkU5eyGOiPzZePBITjMfMFSBAU_nPgAizEXVSeQafpnE";
  var V='10.12.2';
  if(!('serviceWorker' in navigator)||!('Notification' in window)||!('PushManager' in window))return;
  function ld(src){return new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
  var done=false;try{done=localStorage.getItem('rayl_push')==='1'}catch(e){}
  // pr = {t:'dcbin' الأنواع اللي اختارها, w:'COMI,TMGH' أسهمه}. بترجع جملة تتكتب للزائر
  async function enable(pr){
    try{
      var p=await Notification.requestPermission();
      if(p!=='granted')return 'الإشعارات مقفولة من المتصفح. افتحها من إعدادات الموقع في المتصفح وجرّب تاني.';
      var reg=await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
      if(!window.firebase){await ld('https://www.gstatic.com/firebasejs/'+V+'/firebase-app-compat.js');await ld('https://www.gstatic.com/firebasejs/'+V+'/firebase-messaging-compat.js');}
      if(!firebase.apps.length)firebase.initializeApp(CFG);
      var tok=await firebase.messaging().getToken({vapidKey:VAPID,serviceWorkerRegistration:reg});
      if(!tok)throw new Error('no token');
      var r=await fetch('/api/subscribe',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:tok,ua:navigator.userAgent.slice(0,120),prefs:pr||undefined})});
      if(!r.ok)throw new Error('save '+r.status);
      try{localStorage.setItem('rayl_push','1');if(pr)localStorage.setItem('rayl_pp',JSON.stringify(pr))}catch(e){}
      return 'تمام، الإشعارات شغالة على الجهاز ده.';
    }catch(e){console.log('push',e);return 'حصلت مشكلة. جرّب تاني بعد شوية.'}
  }
  window.raylPush=enable;
  // لو مفعّلة قبل كده: جدّد التوكن بهدوء وبنفس اختيارات صاحبه
  if(done&&Notification.permission==='granted'){var pp=null;try{pp=JSON.parse(localStorage.getItem('rayl_pp'))}catch(e){}setTimeout(function(){enable(pp)},4000)}
})();
