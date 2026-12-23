/**
 * Cherche l'extrait officiel de chaque morceau sur l'iTunes Store et remplit
 * src/lib/previews.json : `npm run previews`. Supprimer une entrée pour la refaire.
 */
import { complete, plain, request, sameArtist, wait } from './lookup.ts'

interface Track {
  artistName: string
  trackName: string
  collectionName?: string
  collectionId: number
  trackId: number
  previewUrl?: string
}

const ASSETS = 'https://audio-ssl.itunes.apple.com/itunes-assets/'
const OTHER_VERSION =
  /\b(live|remix|mix|karaoke|tribute|instrumental|demo|acoustic|unplugged|rehearsal|sessions?|edit|edited|clean|cover)\b/i

async function search(artist: string, title: string, parameters: Record<string, string>): Promise<Track[]> {
  // Apple accepte environ vingt demandes par minute.
  const [response] = await Promise.all([
    request(`https://itunes.apple.com/search?${new URLSearchParams({ entity: 'song', limit: '200', ...parameters })}`),
    wait(3200),
  ])
  const { results } = (await response.json()) as { results: Track[] }
  return results.filter(
    (track) =>
      track.previewUrl?.startsWith(ASSETS) &&
      sameArtist(track.artistName, artist) &&
      plain(track.trackName).startsWith(plain(title)),
  )
}

await complete('src/lib/previews.json', async (artist, title) => {
  const isOther = (track: Track) =>
    OTHER_VERSION.test(`${track.trackName} ${track.collectionName}`.replace(title, ''))
  const found: Track[] = []
  // On élargit tant qu'on n'a pas la version studio.
  for (const parameters of [
    { term: `${artist} ${title}`, country: 'FR' },
    { term: artist, attribute: 'artistTerm', country: 'FR' },
    { term: title, attribute: 'songTerm', country: 'FR' },
    { term: `${artist} ${title}`, country: 'US' },
  ]) {
    found.push(...(await search(artist, title, parameters)))
    if (found.some((track) => !isOther(track))) break
  }
  const penalty = (track: Track) =>
    (isOther(track) ? 2 : 0) + (plain(track.trackName) === plain(title) ? 0 : 1)
  const track = found.sort((a, b) => penalty(a) - penalty(b))[0]
  if (!track) return
  console.log(`${artist}, ${title} → ${track.artistName}, ${track.trackName} (${track.collectionName})`)
  return {
    audio: track.previewUrl!.slice(ASSETS.length),
    track: `${track.collectionId}?i=${track.trackId}`,
  }
})
