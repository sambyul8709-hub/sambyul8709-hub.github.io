/* 학급 은행 — 서비스 워커(/bank/ 전용)
   앱 껍데기(HTML·아이콘·매니페스트)만 캐시하고,
   구글 시트(Apps Script)로 가는 요청은 그대로 네트워크로 보냅니다. */
var CACHE = 'bank-pwa-v1';
var SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(SHELL.map(function(u){
        return c.add(new Request(u, { cache: 'reload' })).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        return (k !== CACHE) ? caches.delete(k) : Promise.resolve();
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch(err){ return; }
  if(url.origin !== self.location.origin) return;   // 시트 API 등은 손대지 않습니다.
  if(url.pathname.indexOf('/bank/') !== 0) return;  // /bank/ 밖 요청도 그대로 통과.
  if(url.search && req.mode !== 'navigate') return; // 자료 요청(?token=…)은 캐시하지 않습니다.

  e.respondWith(
    fetch(req).then(function(res){
      if(res && res.status === 200 && res.type === 'basic'){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); }).catch(function(){});
      }
      return res;
    }).catch(function(){
      return caches.match(req, { ignoreSearch: true }).then(function(hit){
        if(hit) return hit;
        if(req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504, statusText: 'offline' });
      });
    })
  );
});
