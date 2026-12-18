var CACHE='hayati-v1';
var FILES=['./','index.html','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES);}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(function(r){var c=r.clone();caches.open(CACHE).then(function(x){x.put(e.request,c);});return r;}).catch(function(){return caches.match(e.request).then(function(m){return m||caches.match('index.html');});}));
});
function idb(){return new Promise(function(res,rej){var r=indexedDB.open('hayati',1);r.onupgradeneeded=function(){r.result.createObjectStore('kv');};r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};});}
function idbGet(k){return idb().then(function(d){return new Promise(function(res){var q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=function(){res(q.result);};q.onerror=function(){res(null);};});});}
function idbSet(k,v){return idb().then(function(d){return new Promise(function(res){var t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=res;t.onerror=res;});});}
function dkey(d){var m=d.getMonth()+1,x=d.getDate();return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(x<10?'0':'')+x;}
function check(){
  return idbGet('reminders').then(function(list){
    if(!Array.isArray(list))return;
    var now=new Date(),k=dkey(now),mins=now.getHours()*60+now.getMinutes(),jobs=[],ch=false;
    list.forEach(function(r){
      if(!r.on||r.last===k)return;
      var p=r.t.split(':'),m=(+p[0])*60+(+p[1]);
      if(mins>=m&&mins-m<=240){
        r.last=k;ch=true;
        jobs.push(self.registration.showNotification('حياتي وأحلامي',{body:r.m,icon:'icon-192.png',badge:'icon-192.png',tag:'rm-'+r.id,dir:'rtl',lang:'ar',vibrate:[200,100,200]}));
      }
    });
    if(ch)jobs.push(idbSet('reminders',list));
    return Promise.all(jobs);
  });
}
self.addEventListener('periodicsync',function(e){if(e.tag==='check-reminders')e.waitUntil(check());});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
    for(var i=0;i<cs.length;i++){if('focus' in cs[i])return cs[i].focus();}
    return self.clients.openWindow('./');
  }));
});
