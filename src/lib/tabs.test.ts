import { importer, type model } from '@coderline/alphatab'
import { expect, it } from 'vitest'
import { examples, freeTabs, licenceUrls } from './examples'
import { inventRiff } from './riff'
import { guitarTunings } from './tunings'

const WHOLE_NOTE_TICKS = 3840
const sources = import.meta.glob<string>('../tabs/*.atex', { query: '?raw', import: 'default', eager: true })
const tunings = guitarTunings.flatMap((family) => family.tunings)

/** Mesures dont la durée ne correspond pas au chiffrage. */
function wrongBars(score: model.Score): string[] {
  return score.tracks.flatMap((track) =>
    track.staves[0].bars
      .filter((bar) => {
        const { timeSignatureNumerator, timeSignatureDenominator } = bar.masterBar
        const expected = (WHOLE_NOTE_TICKS * timeSignatureNumerator) / timeSignatureDenominator
        // Les petites notes prennent leur temps à leurs voisines : elles ne comptent pas.
        return bar.voices
          .filter((voice) => !voice.isEmpty)
          .some(({ beats }) => {
            const written = beats.filter((beat) => beat.graceType === 0)
            return written.reduce((sum, beat) => sum + beat.displayDuration, 0) !== expected
          })
      })
      .map((bar) => `${track.name} ${bar.index + 1}`),
  )
}

it.each(examples)('joue $name avec des mesures justes', ({ tex }) => {
  expect(wrongBars(importer.ScoreLoader.loadAlphaTex(tex))).toEqual([])
})

it.each(freeTabs)('joue $name avec des mesures justes et sa licence', ({ file, licence, url }) => {
  const score = importer.ScoreLoader.loadAlphaTex(sources[`../tabs/${file}.atex`])
  expect(wrongBars(score)).toEqual([])
  expect(new Set(score.tracks.map((track) => track.staves[0].bars.length)).size).toBe(1)
  expect(licenceUrls[licence]).toBeDefined()
  expect(url).toBeDefined()
})

it.each(tunings)('invente un riff jouable en $name', (tuning) => {
  for (let i = 0; i < 20; i++) {
    const score = importer.ScoreLoader.loadAlphaTex(inventRiff(tuning))
    expect(score.tracks.map((track) => track.staves[0].bars.length)).toEqual([8, 8, 8])
    expect(wrongBars(score)).toEqual([])
  }
})
