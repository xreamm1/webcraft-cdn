'use strict'
const get = id => document.getElementById(id)
const pick = get('pick'), folder = get('folder'), meter = get('boot'), play = get('play')
const tell = msg => { get('status').textContent = msg }
const base = new URL('./play/', location.href).href
const types = {html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',
  wasm:'application/wasm',css:'text/css',json:'application/json',png:'image/png',
  ogg:'audio/ogg',gz:'application/gzip',svg:'image/svg+xml',webp:'image/webp'}
async function init() {
  if (!navigator.serviceWorker || !window.caches) throw Error('WebCraft requires HTTPS, service workers and browser storage.')
  await navigator.serviceWorker.register('./sw.js')
  await navigator.serviceWorker.ready
  const config = await caches.open('webcraft-config')
  const info = await config.match(base)
  if (info && await (await caches.open(await info.text())).match(base+'index.html')) {
    play.hidden = false
    pick.textContent = 'Update build'
    tell('Build saved on this device')
  } else tell('Ready to import')
  pick.disabled = false
  pick.onclick = () => folder.click()
  folder.onchange = async () => {
    if (!folder.files.length) return
    pick.disabled = true
    try { await install(config); location.replace(base) }
    catch (e) { tell('Import failed · '+e.message) }
    finally { pick.disabled = false; folder.value = ''; meter.hidden = true }
  }
}
async function install(config) {
  const files = new Map()
  for (const f of folder.files) {
    const path = f.webkitRelativePath.split('/').slice(1).map(encodeURIComponent).join('/')
    if (!path || /\.(br|zst|teadbg)$/.test(path)) continue
    files.set(path,f)
  }
  for (const path of ['index.html','shard_meta.json','assets.bin.gz','wasm-gc/classes263.wasm','wasm-gc/classes263.wasm-runtime.js']) {
    if (!files.has(path)) throw Error('Missing file in site folder · '+path)
  }
  const bytes = new Uint8Array(await files.get('wasm-gc/classes263.wasm').slice(0,4).arrayBuffer())
  if (bytes.join() !== '0,97,115,109') throw Error('Invalid WebAssembly header')
  const prev = await config.match(base)
  const name = 'webcraft-site-'+crypto.randomUUID()
  const cache = await caches.open(name)
  const entries = Array.from(files)
  const total = entries.reduce((sum,[,f])=>sum+f.size,0)
  const group = path => path.endsWith('.wasm') ? 0 : path.startsWith('objects/') ? 3 :
    /\.(js|html|css)$/.test(path) ? 1 : 2
  const sums = [0,0,0,0,1], received = [0,0,0,0,0]
  for (const [path,file] of entries) sums[group(path)] += file.size
  function report() {
    const mb = n => (n/1048576).toFixed(1)
    window.webcraftLoading(['module','scripts','archives','objects','host boot'],
      received.map((n,i)=>sums[i]? n/sums[i] : 1),
      received.map((n,i)=> i===4?'':mb(n)+' / '+mb(sums[i])+' MB'),
      'Local import · 16 parallel reads')
  }
  get('stage').textContent = 'loading'
  report()
  let done = 0
  meter.setAttribute('aria-valuenow','0')
  get('fill').style.width = '0%'
  meter.hidden = false
  get('boot').querySelector('.boot-log').replaceChildren()
  window.webcraftLog('Importing · '+entries.length+' files')
  let milestone = 0
  try {
    for (let i=0;i<entries.length;i+=16) {
      await Promise.all(entries.slice(i,i+16).map(async ([path,f])=>{
        const type = types[path.split('.').pop()] || f.type || 'application/octet-stream'
        await cache.put(base+path,new Response(f,{headers:{'Content-Type':type,'Content-Length':String(f.size)}}))
        received[group(path)] += f.size
      }))
      done += entries.slice(i,i+16).reduce((sum,[,f])=>sum+f.size,0)
      const pct = Math.floor(done*100/total)
      meter.setAttribute('aria-valuenow',String(pct))
      get('fill').style.width = pct+'%'
      if (pct>=milestone+5) {
        milestone=pct
        window.webcraftLog('Saved '+Math.min(entries.length,i+16)+' / '+entries.length+' files · '+Math.floor(done/1048576)+' MB')
      }
      report()
    }
    await config.put(base,new Response(name))
  } catch(e) { await caches.delete(name); throw e }
  play.hidden = false
  pick.textContent = 'Update build'
  tell('Done · '+entries.length+' files')
  if (prev) await caches.delete(await prev.text())
}
async function start() {
  if (new URLSearchParams(location.search).has('setup')) {
    get('startup').hidden = true
    document.querySelector('main').hidden = false
    return init().catch(e=>tell(e.message))
  }
  const message = get('message')
  message.textContent = 'Checking browser storage…'
  const hint = setTimeout(() => { get('help').hidden = false }, 1500)
  // Prefer existing browser worlds. Never send local files to Pages.
  try {
    const info = await (await caches.open('webcraft-config')).match(base)
    if (info) {
      const cache = await caches.open(await info.text())
      if (await cache.match(base+'index.html') && await cache.match(base+'wasm-gc/classes263.wasm')) {
        message.textContent = 'Opening saved game…'
        if (!navigator.serviceWorker.controller) {
          const registration = await navigator.serviceWorker.register('./sw.js')
          if (!registration.active) await navigator.serviceWorker.ready
        }
        clearTimeout(hint)
        location.replace(base)
        return
      }
    }
  } catch (e) { console.warn('Browser storage unavailable', e.name) }
  const local = get('local')
  const fallback = () => {
    get('message').textContent = 'WebCraft could not start automatically'
    get('help').hidden = local.hidden = false
  }
  message.textContent = 'Connecting to local WebCraft…'
  try {
    const status = await fetch(local.href+'api/webcraft-ready', {
      credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
      signal:AbortSignal.timeout(20000)
    })
    if (status.ok && await status.text()==='webcraft-ready') location.replace(local.href)
    else fallback()
  } catch { fallback() }
  finally { clearTimeout(hint) }
}
start()
