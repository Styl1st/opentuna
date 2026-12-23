/**
 * Cherche la pochette de chaque morceau et remplit src/lib/covers.json : `npm run covers`.
 * MusicBrainz donne l'album d'origine, Cover Art Archive dit si sa pochette existe.
 * Seuls les morceaux absents du fichier sont cherchés : supprimer une ligne pour la refaire.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { runnerImport } from 'vite'

interface ReleaseGroup {
  id: string
  'primary-type'?: string
  'secondary-types'?: string[]
}
interface Release {
  title: string
  date?: string
  status?: string
  'release-group': ReleaseGroup
}
interface Recording {
  title: string
  'artist-credit': { name: string; artist: { name: string } }[]
  releases?: Release[]
}

const FILE = 'src/lib/covers.json'
const TYPES = ['Album', 'EP', 'Single']

const { module } = await runnerImport<typeof import('../src/lib/songs')>('./src/lib/songs.ts')
const covers: Record<string, string> = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const plain = (text: string) =>
  text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{N}]/gu, '')
const quote = (text: string) => `"${text.replace(/["\\]/g, '\\$&')}"`

async function request(url: string, options: RequestInit = {}): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    // Une connexion coupée se retente comme un serveur occupé.
    const response = await fetch(url, {
      ...options,
      headers: { 'User-Agent': 'cover-lookup/1.0', Accept: 'application/json' },
    }).catch(() => null)
    if (response && response.status < 500 && response.status !== 429) return response
    // MusicBrainz refuse souvent quelques demandes d'affilée quand il est chargé.
    if (attempt === 40) throw new Error(`${response?.status ?? 'réseau'} ${url}`)
    await wait(1500)
  }
}

async function albums(artist: string, title: string): Promise<Release[]> {
  const query = `recording:${quote(title)} AND artist:${quote(artist)} AND status:official`
  const response = await request(
    `https://musicbrainz.org/ws/2/recording?fmt=json&limit=100&query=${encodeURIComponent(query)}`,
  )
  const { recordings } = (await response.json()) as { recordings: Recording[] }
  const rank = (release: Release) => TYPES.indexOf(release['release-group']['primary-type'] ?? '')
  return recordings
    .filter((recording) => plain(recording.title).startsWith(plain(title)))
    .filter((recording) =>
      recording['artist-credit'].some((credit) =>
        [credit.name, credit.artist.name].some((name) => plain(name) === plain(artist)),
      ),
    )
    .flatMap((recording) => recording.releases ?? [])
    .filter((release) => rank(release) >= 0 && !release['release-group']['secondary-types']?.length)
    .sort((a, b) => rank(a) - rank(b) || (a.date || '9999').localeCompare(b.date || '9999'))
}

async function hasCover(id: string): Promise<boolean> {
  const url = `https://coverartarchive.org/release-group/${id}/front-250`
  return (await request(url, { method: 'HEAD', redirect: 'manual' })).status === 307
}

for (const { artist, title } of module.songs) {
  const key = `${artist}, ${title}`
  if (covers[key]) continue
  // MusicBrainz accepte une demande par seconde.
  const [releases] = await Promise.all([albums(artist, title), wait(1100)])
  const byId = new Map(releases.map((release) => [release['release-group'].id, release.title]))
  for (const [id, album] of [...byId].slice(0, 5)) {
    if (!(await hasCover(id))) continue
    covers[key] = id
    console.log(`${key} → ${album}`)
    break
  }
  if (!covers[key]) console.log(`INTROUVABLE ${key}`)
  writeFileSync(FILE, `${JSON.stringify(covers, null, 2)}\n`)
}
