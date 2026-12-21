var V='brotes-v2',SHELL=['./','index.html','config.js','shim.js','standalone.js','mapa.js','video.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(V).then(function(c){return c.addAll(SHELL)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!=V}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){var r=e.request,u=new URL(r.url);if(r.method!='GET'||u.origin!=location.origin||/\.mp4$/.test(u.pathname))return;
if(u.pathname.indexOf('/img/')>-1){e.respondWith(caches.open(V).then(function(c){return c.match(r).then(function(m){return m||fetch(r).then(function(n){if(n.ok)c.put(r,n.clone());return n})})}));return}
e.respondWith(fetch(r).then(function(n){if(n.ok){var cp=n.clone();caches.open(V).then(function(c){c.put(r,cp)})}return n}).catch(function(){return caches.match(r).then(function(m){return m||caches.match('index.html')})}))});
