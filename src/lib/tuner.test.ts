import { expect, it } from 'vitest'
import { parseNote } from './notes'
import { Tuner } from './tuner.svelte'
import { findTuning, guitarTunings } from './tunings'

const play = (tuner: Tuner, frequency: number | null, times = 10) => {
  for (let i = 0; i < times; i++) tuner.push(frequency)
}

it('calcule les fréquences de référence', () => {
  expect(parseNote('A4').frequency).toBe(440)
  expect(parseNote('E2').frequency).toBeCloseTo(82.41, 2)
  expect(parseNote('C#2').frequency).toBeCloseTo(69.3, 2)
  expect(parseNote('Eb2').frequency).toBe(parseNote('D#2').frequency)
})

it('décrit des accordages valides, à six cordes, du grave à l’aigu, sans doublon', () => {
  const tunings = guitarTunings.flatMap((family) => family.tunings)
  expect(new Set(tunings.map((t) => t.id)).size).toBe(tunings.length)
  for (const tuning of tunings) {
    const frequencies = tuning.strings.map((s) => parseNote(s).frequency)
    expect(frequencies).toHaveLength(6)
    expect(frequencies).toEqual([...frequencies].sort((a, b) => a - b))
  }
})

it('prévient une seule fois par corde accordée', () => {
  let count = 0
  const tuner = new Tuner(findTuning('standard-e'), () => count++)
  play(tuner, 110, 5)
  expect(count).toBe(0)
  play(tuner, 110, 30)
  play(tuner, null, 50)
  play(tuner, 110, 30)
  expect(count).toBe(1)
  play(tuner, 146.83, 30)
  expect(count).toBe(2)
})

it('coche chaque corde du drop C♯ une fois juste', () => {
  const tuning = findTuning('drop-c-sharp')
  const tuner = new Tuner(tuning)
  tuning.strings.forEach((name, i) => {
    play(tuner, parseNote(name).frequency)
    expect(tuner.reading).toMatchObject({ string: i, inTune: true })
  })
  expect(tuner.tuned).toEqual(Array(6).fill(true))
})

it('dit de détendre un Mi standard pour aller vers Do♯, puis décoche une corde qui a bougé', () => {
  const tuner = new Tuner(findTuning('drop-c-sharp'))
  play(tuner, parseNote('E2').frequency)
  expect(tuner.reading).toMatchObject({ string: 0, played: 'E', inTune: false })
  expect(tuner.reading!.cents).toBeCloseTo(300)

  play(tuner, parseNote('C#2').frequency)
  expect(tuner.tuned[0]).toBe(true)
  play(tuner, parseNote('C#2').frequency * 0.99)
  expect(tuner.tuned[0]).toBe(false)
})

it('ignore une erreur isolée et respecte la corde choisie', () => {
  const tuner = new Tuner(findTuning('standard-e'))
  play(tuner, 110)
  tuner.push(220)
  expect(tuner.reading).toMatchObject({ string: 1, inTune: true })

  tuner.toggleLock(0)
  play(tuner, 110)
  expect(tuner.reading!.string).toBe(0)
})

it('garde la mesure un moment après la note, puis l’efface', () => {
  const tuner = new Tuner(findTuning('standard-e'))
  play(tuner, 110)
  play(tuner, null, 10)
  expect(tuner.reading).not.toBeNull()
  expect(tuner.sounding).toBe(false)
  play(tuner, null, 40)
  expect(tuner.reading).toBeNull()
})
