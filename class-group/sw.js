/* 반편성 — 서비스 워커 (/class-group/ 전용)
   앱 껍데기(HTML·CSS·JS·벤더 라이브러리·아이콘)만 캐시합니다.
   학생 자료·얼굴 사진은 전부 브라우저 IndexedDB 안에만 있고 서버로 보내지 않습니다. */
var CACHE = 'class-group-pwa-v11';
var SHELL = [
  './',
  './index.html',
  './styles.css',
  './hwpx.js',
  './js/app.js',
  './vendor/xlsx.full.min.js',
  './vendor/jszip.min.js',
  './manifest.webmanifest',
  './icon.svg',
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
        return (k !== CACHE && k.indexOf('class-group-pwa-') === 0) ? caches.delete(k) : Promise.resolve();
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch(err){ return; }
  if(url.origin !== self.location.origin) return;             // 다른 곳 요청은 그대로.
  if(url.pathname.indexOf('/class-group/') !== 0) return;     // /class-group/ 밖은 건드리지 않습니다.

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
