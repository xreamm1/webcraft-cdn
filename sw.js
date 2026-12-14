const base = new URL('play/', self.registration.scope).href
const shell = new Set(['','index.html','progress.js','launcher.js','load.css','vista.webp']
  .map(path=>new URL(path,self.registration.scope).href))
const shellCache = 'webcraft-public-v1'
self.oninstall = event => event.waitUntil((async()=>{
  const cache = await caches.open(shellCache)
  await Promise.allSettled(Array.from(shell, url => cache.add(url)))
  await self.skipWaiting()
})())
async function launcher(request) {
  const cache = await caches.open(shellCache)
  try {
    const response = await fetch(request,{signal:AbortSignal.timeout(8000)})
    if (response.ok) {
      await cache.put(request,response.clone()).catch(()=>{})
      return response
    }
    return await cache.match(request) || response
  } catch(e) {
    return await cache.match(request) || Response.error()
  }
}
self.onactivate = event => event.waitUntil(self.clients.claim())
self.onfetch = event => {
  const request = event.request
  if (request.method==='GET' && shell.has(request.url)) {
    event.respondWith(launcher(request))
    return
  }
  if (!request.url.startsWith(base)) return
  event.respondWith(serve(request))
}
async function serve(request) {
  const path = new URL(request.url).pathname
  const key = new URL(path, base).href + (path.endsWith('/') ? 'index.html' : '')
  const info = await (await caches.open('webcraft-config')).match(base)
  if (!info) return Response.redirect(self.registration.scope)
  const cache = await caches.open(await info.text())
  const file = await cache.match(key)
  if (!file && key === base+'wasm-profiles.json')
    return Response.json({profiles:[{id:'vanilla',name:'Vanilla',clientWasm:'wasm-gc/classes263.wasm'}]})
  if (!file) return new Response('Missing local file', {status:404})
  const headers = new Headers(file.headers)
  headers.set('Cross-Origin-Opener-Policy','same-origin')
  headers.set('Cross-Origin-Embedder-Policy','require-corp')
  headers.set('Cross-Origin-Resource-Policy','same-origin')
  headers.set('Cache-Control','no-store')
  return new Response(request.method==='HEAD' ? null : file.body, {headers})
}
