import { parseNote } from './notes'
import type { Tuning } from './tunings'

interface Hit {
  /** 4, 8 ou 16 : noire, croche ou double croche. */
  duration: number
  fret: number
  muted: boolean
}

/** Découpages d'un temps. */
const CELLS = [[8, 8], [8, 8], [8, 16, 16], [16, 16, 8], [16, 16, 16, 16], [4]]
/** Cases du mode phrygien : le demi-ton du début donne la couleur metal. */
const FRETS = [1, 3, 3, 5, 5, 6, 7, 8, 10]

/**
 * Invente un riff de huit mesures pour cet accordage, avec basse et batterie, au format alphaTex.
 * Forme A B A C, jouée deux fois : la répétition fait le riff.
 */
export function inventRiff(tuning: Tuning, random: () => number = Math.random): string {
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)]
  const strings = tuning.strings.map((note) => parseNote(note).midi)
  // Fondamentale, quinte et octave, quel que soit l'accordage.
  const shape = [0, 7 - (strings[1] - strings[0]), 12 - (strings[2] - strings[0])]

  const bar = (): Hit[] =>
    [0, 1, 2, 3].flatMap((beat) =>
      pick(CELLS).map((duration, i) => {
        const chord = duration === 4 || (i === 0 && random() < 0.45) || (duration === 8 && random() < 0.35)
        const open = !chord || (beat === 0 && random() < 0.7)
        return { duration, fret: open ? 0 : pick(FRETS), muted: !chord }
      }),
    )
  const ending = (): Hit[] => [8, 8, 4, 2].map((duration) => ({ duration, fret: pick(FRETS), muted: false }))
  const [a, b, c] = [bar(), bar(), ending()]
  const bars = [a, b, a, c, a, b, a, c]

  const write = (toText: (hit: Hit, beat: number) => string) =>
    bars
      .map((hits) => {
        let beat = 0
        return hits
          .map((hit) => {
            const text = `${toText(hit, beat)}.${hit.duration}`
            beat += 4 / hit.duration
            return text
          })
          .join(' ')
      })
      .join(' | ')

  const guitar = write(({ fret, muted }) =>
    muted
      ? `${fret}.6{pm}`
      : // Une forme qui sortirait du manche se réduit aux cordes jouables.
        `(${shape.map((shift, i) => [fret + shift, 6 - i]).filter(([f]) => f >= 0).map(([f, s]) => `${f}.${s}`).join(' ')})`,
  )
  const bass = write(({ fret }) => `${fret}.4`)
  // La grosse caisse suit la guitare ; la caisse claire tombe sur les temps 2 et 4.
  const drums = write((_hit, beat) => {
    if (beat === 0) return '(36 49)'
    if (beat === 1 || beat === 3) return '(38 42)'
    return Number.isInteger(beat) ? '(36 42)' : '(36)'
  })
  const names = (notes: string[]) => notes.toReversed().join(' ')
  const lower = (note: string) => note.replace(/\d$/, (octave) => String(Number(octave) - 1))

  return `\\title "Riff en ${tuning.name}" \\subtitle "Inventé par OpenTuna" \\tempo ${90 + 5 * Math.floor(random() * 12)}
\\track "Guitare" \\staff {score tabs} \\instrument 30 \\tuning (${names(tuning.strings)}) \\ts (4 4) ${guitar}
\\track "Basse" \\staff {score tabs} \\instrument 34 \\tuning (${names(tuning.strings.slice(0, 4).map(lower))}) \\ts (4 4) ${bass}
\\track "Batterie" \\instrument percussion \\staff {score} \\ts (4 4) ${drums}`
}
