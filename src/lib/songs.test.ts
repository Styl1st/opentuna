import { expect, it } from 'vitest'
import covers from './covers.json'
import previews from './previews.json'
import { searchSongs, songs } from './songs'

const titles = (query: string) => searchSongs(query).map((song) => song.title)

it('ne contient aucun doublon', () => {
  const keys = songs.map((song) => `${song.artist} ${song.title}`)
  expect(keys.filter((key, i) => keys.indexOf(key) !== i)).toEqual([])
})

it('relie chaque morceau à un accordage connu', () => {
  // findTuning renvoie le standard par défaut : il n'a pas de morceaux, donc il trahirait une faute.
  expect(songs.filter((song) => song.tuning.id === 'standard-e')).toEqual([])
})

it('cherche sans accents ni ponctuation, par groupe, titre ou accordage', () => {
  expect(titles('motorhead')).toEqual(['Ace of Spades', 'Killed by Death'])
  expect(titles('byob')).toEqual(['B.Y.O.B.'])
  expect(titles('deftones drop c#')).toEqual([
    'Be Quiet and Drive (Far Away)',
    'Minerva',
    'My Own Summer (Shove It)',
  ])
  expect(titles('zzz')).toEqual([])
})

it('ne garde que des pochettes et des extraits de morceaux connus', () => {
  const keys = songs.map((song) => `${song.artist}, ${song.title}`)
  expect(Object.keys({ ...covers, ...previews }).filter((key) => !keys.includes(key))).toEqual([])
})
