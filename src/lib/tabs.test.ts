import { importer, type model } from '@coderline/alphatab'
import { expect, it } from 'vitest'
import { examples } from './examples'
import { inventRiff } from './riff'
import { guitarTunings } from './tunings'

const WHOLE_NOTE_TICKS = 3840
const tunings = guitarTunings.flatMap((family) => family.tunings)

/** Mesures dont la durée ne correspond pas au chiffrage. */
function wrongBars(score: model.Score): string[] {
  return score.tracks.flatMap((track) =>
    track.staves[0].bars
      .filter((bar) => {
        const { timeSignatureNumerator, timeSignatureDenominator } = bar.masterBar
        const expected = (WHOLE_NOTE_TICKS * timeSignatureNumerator) / timeSignatureDenominator
        const played = bar.voices[0].beats.reduce((sum, beat) => sum + beat.playbackDuration, 0)
        return played !== expected
      })
      .map((bar) => `${track.name} ${bar.index + 1}`),
  )
}

it.each(examples)('joue $name avec des mesures justes', ({ tex }) => {
  expect(wrongBars(importer.ScoreLoader.loadAlphaTex(tex))).toEqual([])
})

it.each(tunings)('invente un riff jouable en $name', (tuning) => {
  for (let i = 0; i < 20; i++) {
    const score = importer.ScoreLoader.loadAlphaTex(inventRiff(tuning))
    expect(score.tracks.map((track) => track.staves[0].bars.length)).toEqual([8, 8, 8])
    expect(wrongBars(score)).toEqual([])
  }
})
