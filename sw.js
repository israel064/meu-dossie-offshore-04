const prefix='dossie-'+self.registration.scope+'-',cacheName=prefix+'4.0.1'
const files=['index.html','app.js','style.css','rig.svg','icons.js','pdf.js','zip.js','app.webmanifest','icon.png','small.png']
const urls=files.map(n=>new URL(n,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(cacheName)
 await Promise.all(urls.map(async url=>{
 const res=await fetch(url,{cache:'reload'})
 if(!res.ok||res.redirected||(!url.endsWith('index.html')&&res.headers.get('content-type')?.includes('text/html')))throw Error('Recurso indisponível')
 await c.put(url,res)
 }))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 let u=new URL(e.request.url);u.search='';u.hash=''
 let url=u.href===self.registration.scope?urls[0]:u.href
 if(urls.includes(url))e.respondWith(caches.open(cacheName).then(c=>c.match(url)).then(r=>r||fetch(e.request)))
})
