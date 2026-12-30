// GitHub Pages lets phones keep files for ten minutes. Ask if they're new every time, and use the kept ones offline.
addEventListener('install',()=>skipWaiting())
addEventListener('activate',e=>e.waitUntil(clients.claim()))
addEventListener('fetch',e=>{
  if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(()=>fetch(e.request,{cache:'force-cache'})))
})
