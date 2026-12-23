// La version et la liste des fichiers sont remplies à la construction (vite.config.ts).
const CACHE = 'opentuna-__VERSION__'
const FILES = ['__FILES__']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('opentuna-') && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      ),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const { origin } = new URL(request.url)
  if (origin === 'https://coverartarchive.org') return event.respondWith(cover(request))
  // Les extraits ne doivent pas être gardés : ce sont les conditions d'Apple.
  if (origin !== location.origin) return
  // La page vient du réseau quand il est là, pour recevoir les mises à jour.
  event.respondWith(
    request.mode === 'navigate'
      ? fetch(request.url, { cache: 'no-cache' }).catch(() => caches.match('./'))
      : caches.match(request, { ignoreVary: true }).then((hit) => hit ?? fetchAndKeep(request)),
  )
})

/** Les pochettes restent d'une visite et d'une version à l'autre : elles ne changent pas. */
async function cover(request) {
  const cache = await caches.open('pochettes')
  const hit = await cache.match(request.url, { ignoreVary: true })
  if (hit) return hit
  try {
    const response = await fetch(request.url)
    if (response.ok) await cache.put(request.url, response.clone())
    return response
  } catch {
    // Un serveur d'images sans CORS : on affiche sans garder.
    return fetch(request)
  }
}

/** Le lecteur de tablatures est lourd : il n'est gardé qu'après une première utilisation. */
async function fetchAndKeep(request) {
  const response = await fetch(request)
  if (response.status === 200 && request.url.includes('/assets/')) {
    const copy = response.clone()
    void caches.open(CACHE).then((cache) => cache.put(request, copy))
  }
  return response
}
