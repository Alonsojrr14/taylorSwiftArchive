// Makes the site open offline. Code and data always try the network first, so a deploy
// never leaves someone with an old script on a new page.
const CACHE = "ts-archive-v1"
const CORE = [
  "./", "style.css", "i18n.js", "data.js", "eraArt.js", "script.js", "snapshot.json",
  "assets/fonts/sofia-sans.woff2", "assets/fonts/sofia-sans-extra-condensed.woff2",
]

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()))
})

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith("ts-archive-") && key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()))
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  const url = new URL(request.url)
  // The sheet and the YouTube thumbnails go straight to the network
  if (request.method !== "GET" || url.origin !== location.origin) return
  event.respondWith(/\/assets\//.test(url.pathname) ? cacheFirst(request) : networkFirst(request))
})

async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  // Every "?era=..." address is the same page
  const key = request.mode === "navigate" ? "./" : request
  try {
    const response = await fetch(request)
    if (response.ok) await cache.put(key, response.clone())
    return response
  } catch (error) {
    const saved = await cache.match(key)
    if (saved) return saved
    throw error
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE)
  const saved = await cache.match(request)
  if (saved) return saved
  const response = await fetch(request)
  if (response.ok) await cache.put(request, response.clone())
  return response
}
