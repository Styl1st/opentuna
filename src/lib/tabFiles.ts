/** Les tablatures ouvertes restent sur l'appareil, dans le cache du navigateur. Rien n'est envoyé. */
const STORE = 'tablatures'
const urlOf = (name: string) => `./tablatures/${encodeURIComponent(name)}`

export async function listTabs(): Promise<string[]> {
  const requests = await (await caches.open(STORE)).keys()
  return requests
    .map(({ url }) => decodeURIComponent(url.slice(url.lastIndexOf('/') + 1)))
    .sort((a, b) => a.localeCompare(b))
}

export async function saveTab(name: string, data: ArrayBuffer) {
  await (await caches.open(STORE)).put(urlOf(name), new Response(data))
}

export async function readTab(name: string): Promise<ArrayBuffer | undefined> {
  return (await (await caches.open(STORE)).match(urlOf(name)))?.arrayBuffer()
}

export async function deleteTab(name: string) {
  await (await caches.open(STORE)).delete(urlOf(name))
}
