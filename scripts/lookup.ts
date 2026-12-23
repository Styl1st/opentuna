/** Ce que partagent les recherches de pochettes et d'extraits. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { runnerImport } from 'vite'

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const plain = (text: string) =>
  text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{N}]/gu, '')

/** « The Jimi Hendrix Experience » vaut pour « Jimi Hendrix », mais pas un groupe hommage. */
export const sameArtist = (name: string, artist: string) =>
  !/tribute|karaoke/i.test(name) &&
  plain(name.replace(/^the /i, '')).startsWith(plain(artist.replace(/^the /i, '')))

export async function request(url: string, options: RequestInit = {}): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    // Une connexion coupée se retente comme un serveur occupé.
    const response = await fetch(url, {
      ...options,
      headers: { 'User-Agent': 'song-lookup/1.0', Accept: 'application/json' },
    }).catch(() => null)
    // MusicBrainz refuse souvent quelques demandes d'affilée quand il est chargé, Apple répond 403.
    if (response && response.status < 500 && ![403, 429].includes(response.status)) return response
    if (attempt === 40) throw new Error(`${response?.status ?? 'réseau'} ${url}`)
    await wait(response?.status === 403 ? 15_000 : 1500)
  }
}

/** Complète le fichier morceau par morceau. Ceux qui y sont déjà ne sont pas cherchés. */
export async function complete<T>(
  file: string,
  find: (artist: string, title: string) => Promise<T | undefined>,
) {
  const { module } = await runnerImport<typeof import('../src/lib/songs')>('./src/lib/songs.ts')
  const found: Record<string, T> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  for (const { artist, title } of module.songs) {
    const key = `${artist}, ${title}`
    if (found[key]) continue
    const result = await find(artist, title)
    if (!result) {
      console.log(`INTROUVABLE ${key}`)
      continue
    }
    found[key] = result
    writeFileSync(file, `${JSON.stringify(found, null, 2)}\n`)
  }
}
