/** Notes écrites comme « C#2 » ou « Eb3 » : lettre, altération, octave. La4 = 440 Hz. */

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const FRENCH: Record<string, string> = {
  C: 'Do', D: 'Ré', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si',
}
const CHROMATIC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export interface Note {
  /** « C♯ » */
  label: string
  /** « Do♯ » */
  french: string
  octave: number
  midi: number
  frequency: number
}

export function parseNote(text: string): Note {
  const match = /^([A-G])([#b]?)(\d)$/.exec(text)
  if (!match) throw new Error(`Note invalide : ${text}`)
  const [, letter, accidental, octave] = match
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0
  const midi = 12 * (Number(octave) + 1) + SEMITONES[letter] + shift
  const sign = accidental.replace('#', '♯').replace('b', '♭')
  return {
    label: letter + sign,
    french: FRENCH[letter] + sign,
    octave: Number(octave),
    midi,
    frequency: 440 * 2 ** ((midi - 69) / 12),
  }
}

/** Écart en cents (centièmes de demi-ton). Négatif : trop bas. */
export function centsBetween(frequency: number, target: number): number {
  return 1200 * Math.log2(frequency / target)
}

export function nearestNoteLabel(frequency: number): string {
  const midi = Math.round(69 + 12 * Math.log2(frequency / 440))
  return CHROMATIC[midi % 12].replace('#', '♯')
}
