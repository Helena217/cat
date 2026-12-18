const prefix='joui:'+self.registration.scope+':';
const version=prefix+'1.1-web20';
const files=['./','supply.js','supply.css','assets/milk.png','assets/umbrella.png','assets/pair.webp','audio.js','assets/michikusa3.mp3','assets/michikusa.mp3','assets/sakuya3.mp3','assets/shizima4.mp3','assets/elizabeth.png','triples.js','triples.css','mines.js','mines.css','games.css','games.js','assets/justaway.png','care.js','care.css','stride.js','calendar.js','scene.css','events.js','speech.js','lines.js','holidays.js','index.html','style.css','hills.svg','app.js','behavior.js','app.webmanifest',
  'icons/192.png','icons/512.png','icons/180.png','assets/together.png',
  ...['katsura','takasugi'].flatMap(cat=>['walk','held','sleep'].map(p=>'assets/'+cat+'-'+p+'.png'))];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const legacy=(await caches.keys()).includes(prefix+'0.9.2-web1');
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name);
  await self.clients.claim();
  // 旧版没有 controllerchange 监听器，仅在首次跨版本升级时主动加载一次。
  if(legacy){
    const tabs=await self.clients.matchAll({type:'window'});
    // Do not await a navigation whose fetch must wait for activation.
    for(const tab of tabs)if(tab.url.startsWith(self.registration.scope))tab.navigate(tab.url).catch(()=>{});
  }
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{
    const cache=await caches.open(version);
    return await cache.match(e.request,{ignoreSearch:true}) || fetch(e.request);
  })());
});