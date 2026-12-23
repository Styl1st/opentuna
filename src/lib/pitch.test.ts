import { describe, expect, it } from 'vitest'
import { centsBetween, parseNote } from './notes'
import { WINDOW_SIZE, createPitchDetector } from './pitch'
import { pluck } from './testing'
import { guitarTunings } from './tunings'

const notes = [
  ...new Set(guitarTunings.flatMap((f) => f.tunings).flatMap((tuning) => tuning.strings)),
]

describe.each([44100, 48000])('détection à %i Hz', (sampleRate) => {
  it.each(notes)('%s, juste ou désaccordée, à 3 cents près', (name) => {
    const detect = createPitchDetector()
    for (const offset of [-40, -7, 0, 12, 45]) {
      const frequency = parseNote(name).frequency * 2 ** (offset / 1200)
      const sound = pluck(frequency, sampleRate, 1)
      const start = Math.round(sampleRate * 0.3)
      const heard = detect(sound.subarray(start, start + WINDOW_SIZE), sampleRate)
      expect(heard).not.toBeNull()
      expect(Math.abs(centsBetween(heard!, frequency))).toBeLessThan(3)
    }
  })
})

it('ignore le silence et le bruit', () => {
  const detect = createPitchDetector()
  expect(detect(new Float32Array(WINDOW_SIZE), 48000)).toBeNull()
  let seed = 1
  const noise = Float32Array.from({ length: WINDOW_SIZE }, () => {
    seed = (seed * 16807) % 2147483647
    return (seed / 2147483647 - 0.5) * 0.5
  })
  expect(detect(noise, 48000)).toBeNull()
})
