// Makes the site open offline. Code and data always try the network first, so a deploy
// rarely leaves someone with an old script on a new page. If the network takes too long, the saved copy is used.
const CACHE = "ts-archive-v1"
const SLOW = 3000 // ms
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
  event.respondWith(/\/assets\//.test(url.pathname) ? cacheFirst(request) : networkFirst(event))
})

// Pages opened from the saved copy. Their files come from it too, without waiting again.
const savedPages = new Set()

async function networkFirst(event) {
  const { request, clientId, resultingClientId } = event
  const cache = await caches.open(CACHE)
  // Every "?era=..." address is the same page
  const key = request.mode === "navigate" ? "./" : request
  const network = fetch(request).then(async (response) => {
    if (response.ok) await cache.put(key, response.clone())
    return response
  })
  // Goes on after a saved answer, so the next visit is up to date
  event.waitUntil(network.catch(() => {}))

  const saved = await cache.match(key)
  if (!saved) return network
  const wait = savedPages.has(clientId) ? 0 : SLOW
  const late = new Promise((resolve) => setTimeout(resolve, wait))
  const response = await Promise.race([network.catch(() => null), late])
  if (response) return response
  if (request.mode === "navigate") savedPages.add(resultingClientId)
  return saved
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE)
  const saved = await cache.match(request)
  if (saved) return saved
  const response = await fetch(request)
  if (response.ok) await cache.put(request, response.clone())
  return response
}
