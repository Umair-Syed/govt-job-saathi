const root=self.registration.scope
const asset=p=>new URL(p,root).href
const version='saathi-'+root+'-v12'
const home=asset('alerts/')
const assets=['','alerts/','deadlines/','updates/','support/','about/','pricing/','privacy-policy/','terms-and-conditions/','cancellation-refund-policy/','shipping-delivery/','contact/','alerts.json','alerts.js','reminders.js','saathi.js','account.js','preferences.js','manifest.webmanifest','icon-192.png','icon-512.png']
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version)
  await cache.addAll(assets.map(p=>new Request(asset(p),{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('saathi-'+root+'-')&&k!==version)await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||!req.url.startsWith(root)||req.headers.has('Authorization'))return
  const path=new URL(req.url).pathname.slice(new URL(root).pathname.length).replace(/index\.html$/,'')
  if(!assets.includes(path)&&!/^(?:jobs|guides)\/[a-z0-9-]+\/$/.test(path))return
  event.respondWith((async()=>{
    const cache=await caches.open(version)
    const key=asset(path)
    try{
      const r=await fetch(req,{cache:'no-cache'})
      if(r.ok&&!r.redirected&&!/private|no-store/.test(r.headers.get('cache-control')||''))await cache.put(key,r.clone())
      if(r.status===404)await cache.delete(key)
      return r
    }catch{
      return await cache.match(key)||(req.mode==='navigate'?await cache.match(home):Response.error())
    }
  })())
})
self.addEventListener('push',event=>{
  let data={}
  try{data=event.data.json()}catch{}
  event.waitUntil(self.registration.showNotification(data.title||'Govt Job Saathi',{
    icon:asset('icon-192.png'),body:data.body||'Check your latest alerts.',tag:data.tag||'jobs',
    data:{path:data.saved?'alerts/?view=saved':'alerts/'}
  }))
})
self.addEventListener('notificationclick',event=>{
  event.notification.close()
  event.waitUntil(self.clients.openWindow(asset(event.notification.data.path)))
})
