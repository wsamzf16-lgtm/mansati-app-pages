/* منصتي — service worker بسيط للعمل بدون إنترنت بعد أول زيارة
   ملاحظة مهمة: لا نتدخل أبداً في طلبات الـ API أو أي نطاق خارجي،
   حتى لا تُخزَّن ردود مثل 401 الخاصة بالزائر وتُقدَّم لاحقاً للمستخدم المسجّل. */
var CACHE = 'mansati-v5';

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE)
      .then(function(c){ return c.addAll(['./','./index.html','./manifest.json']); })
      .then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys()
      .then(function(ks){ return Promise.all(ks.filter(function(k){ return k!==CACHE; }).map(function(k){ return caches.delete(k); })); })
      .then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url;
  try{ url = new URL(req.url); }catch(err){ return; }
  if(url.origin !== self.location.origin) return;      // طلبات Supabase وغيرها تمر مباشرة للشبكة
  if(url.pathname.indexOf('/rest/') > -1) return;

  if(req.mode === 'navigate'){
    e.respondWith(fetch(req).catch(function(){ return caches.match('./index.html'); }));
    return;
  }

  e.respondWith(caches.match(req).then(function(hit){
    if(hit) return hit;
    return fetch(req).then(function(res){
      if(res && res.status === 200 && res.type === 'basic'){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ try{ c.put(req, copy); }catch(err){} });
      }
      return res;
    });
  }));
});
