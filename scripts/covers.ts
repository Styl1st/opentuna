/**
 * Cherche la pochette de chaque morceau et remplit src/lib/covers.json : `npm run covers`.
 * MusicBrainz donne l'album d'origine, Cover Art Archive dit si sa pochette existe.
 * Seuls les morceaux absents du fichier sont cherchés : supprimer une ligne pour la refaire.
 */
import { complete, plain, request, sameArtist, wait } from './lookup.ts'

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

const TYPES = ['Album', 'EP', 'Single']
const quote = (text: string) => `"${text.replace(/["\\]/g, '\\$&')}"`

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
        [credit.name, credit.artist.name].some((name) => sameArtist(name, artist)),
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

await complete('src/lib/covers.json', async (artist, title) => {
  // MusicBrainz accepte une demande par seconde.
  const [releases] = await Promise.all([albums(artist, title), wait(1100)])
  const byId = new Map(releases.map((release) => [release['release-group'].id, release.title]))
  for (const [id, album] of [...byId].slice(0, 5)) {
    if (!(await hasCover(id))) continue
    console.log(`${artist}, ${title} → ${album}`)
    return id
  }
})
