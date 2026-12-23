import { READ_INTERVAL_MS } from './microphone'
import { type Note, centsBetween, nearestNoteLabel, parseNote } from './notes'
import type { Tuning } from './tunings'

export const IN_TUNE_CENTS = 5
const SMOOTHING = 5
const STABLE_READINGS = Math.round(320 / READ_INTERVAL_MS)
const HOLD_READINGS = Math.round(1600 / READ_INTERVAL_MS)

export interface Reading {
  string: number
  cents: number
  /** Note réellement jouée, qui peut être loin de la corde visée. */
  played: string
  inTune: boolean
}

/** État de l'accordeur : reçoit des fréquences, dit quelle corde est jouée et de combien elle est fausse. */
export class Tuner {
  strings: Note[] = $state.raw([])
  /** Cordes dont la dernière mesure stable était juste. */
  tuned: boolean[] = $state([])
  /** Corde choisie à la main, ou null pour la détection automatique. */
  locked: number | null = $state(null)
  reading: Reading | null = $state.raw(null)
  /** Vrai tant que la corde sonne, faux quand on garde la dernière mesure à l'écran. */
  sounding = $state(false)

  #recent: number[] = []
  #silence = 0
  #stable = 0
  #stableKey = ''

  /** `onTuned` est appelé quand une corde devient juste et le reste. */
  constructor(
    tuning: Tuning,
    private readonly onTuned: () => void = () => {},
  ) {
    this.setTuning(tuning)
  }

  setTuning(tuning: Tuning) {
    this.strings = tuning.strings.map(parseNote)
    this.tuned = this.strings.map(() => false)
    this.locked = null
    this.clear()
  }

  toggleLock(string: number) {
    this.locked = this.locked === string ? null : string
    this.clear()
  }

  clear() {
    this.reading = null
    this.sounding = false
    this.#recent = []
    this.#silence = 0
    this.#stableKey = ''
  }

  push(frequency: number | null) {
    if (frequency === null) {
      this.sounding = false
      this.#recent = []
      if (++this.#silence >= HOLD_READINGS) this.clear()
      return
    }

    this.#silence = 0
    this.#recent = [...this.#recent, frequency].slice(-SMOOTHING)
    // Une médiane écarte les erreurs isolées, comme un saut d'octave à l'attaque.
    if (this.#recent.length < 3) return
    const smooth = [...this.#recent].sort((a, b) => a - b)[Math.floor(this.#recent.length / 2)]

    const string = this.locked ?? this.#nearestString(smooth)
    const cents = centsBetween(smooth, this.strings[string].frequency)
    const inTune = Math.abs(cents) <= IN_TUNE_CENTS
    this.sounding = true
    this.reading = { string, cents, played: nearestNoteLabel(smooth), inTune }

    const key = `${string}:${inTune}`
    this.#stable = key === this.#stableKey ? this.#stable + 1 : 1
    this.#stableKey = key
    if (this.#stable === STABLE_READINGS && this.tuned[string] !== inTune) {
      this.tuned[string] = inTune
      if (inTune) this.onTuned()
    }
  }

  #nearestString(frequency: number): number {
    const distances = this.strings.map((s) => Math.abs(centsBetween(frequency, s.frequency)))
    return distances.indexOf(Math.min(...distances))
  }
}
