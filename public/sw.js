// Cache versioned assets for instant repeat visits while keeping HTML fresh.
const CACHE='__STRADA_CACHE__'.startsWith('__')?'strada-dev':'__STRADA_CACHE__'
const STATIC_PART=/\/(?:assets|models|surface|plates)\//

self.addEventListener('install',()=>self.skipWaiting())

self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(k=>k.startsWith('strada-')&&k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  )
})

self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET')return
  const url=new URL(req.url)
  if(url.origin!==self.location.origin||url.pathname.includes('/api/'))return

  const isNav=req.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('.html')
  if(isNav){
    event.respondWith(
      fetch(req)
        .then(res=>{
          if(res.ok){
            const copy=res.clone()
            caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{})
          }
          return res
        })
        .catch(()=>caches.match(req))
    )
    return
  }

  if(STATIC_PART.test(url.pathname)||url.pathname.endsWith('.webmanifest')){
    event.respondWith(
      caches.open(CACHE).then(async cache=>{
        const hit=await cache.match(req)
        if(hit)return hit
        const res=await fetch(req)
        if(res.ok)cache.put(req,res.clone()).catch(()=>{})
        return res
      })
    )
  }
})
