/**
 * Accordages de guitare, de la corde la plus grave à la plus aiguë.
 * Pour en ajouter un, il suffit d'ajouter une ligne : l'interface suit.
 */
export interface Tuning {
  /** Identifiant stable, enregistré sur l'appareil : ne pas le renommer. */
  id: string
  name: string
  /** Texte court du bouton. */
  short: string
  strings: string[]
}

export interface TuningFamily {
  name: string
  tunings: Tuning[]
}

const tuning = (id: string, name: string, short: string, strings: string): Tuning => ({
  id,
  name,
  short,
  strings: strings.split(' '),
})

export const guitarTunings: TuningFamily[] = [
  {
    name: 'Standard',
    tunings: [
      tuning('standard-e', 'Standard', 'E', 'E2 A2 D3 G3 B3 E4'),
      tuning('standard-eb', 'Standard E♭', 'E♭', 'Eb2 Ab2 Db3 Gb3 Bb3 Eb4'),
      tuning('standard-d', 'Standard D', 'D', 'D2 G2 C3 F3 A3 D4'),
      tuning('standard-c-sharp', 'Standard C♯', 'C♯', 'C#2 F#2 B2 E3 G#3 C#4'),
      tuning('standard-c', 'Standard C', 'C', 'C2 F2 Bb2 Eb3 G3 C4'),
      tuning('standard-b', 'Standard B', 'B', 'B1 E2 A2 D3 F#3 B3'),
    ],
  },
  {
    name: 'Drop',
    tunings: [
      tuning('drop-d', 'Drop D', 'D', 'D2 A2 D3 G3 B3 E4'),
      tuning('drop-c-sharp', 'Drop C♯', 'C♯', 'C#2 G#2 C#3 F#3 A#3 D#4'),
      tuning('drop-c', 'Drop C', 'C', 'C2 G2 C3 F3 A3 D4'),
      tuning('drop-b', 'Drop B', 'B', 'B1 F#2 B2 E3 G#3 C#4'),
      tuning('drop-a-sharp', 'Drop A♯', 'A♯', 'A#1 F2 A#2 D#3 G3 C4'),
      tuning('drop-a', 'Drop A', 'A', 'A1 E2 A2 D3 F#3 B3'),
    ],
  },
  {
    name: 'Open',
    tunings: [
      tuning('open-c', 'Open C', 'C', 'C2 G2 C3 G3 C4 E4'),
      tuning('open-d', 'Open D', 'D', 'D2 A2 D3 F#3 A3 D4'),
      tuning('open-e', 'Open E', 'E', 'E2 B2 E3 G#3 B3 E4'),
      tuning('open-g', 'Open G', 'G', 'D2 G2 D3 G3 B3 D4'),
      tuning('dadgad', 'DADGAD', 'DADGAD', 'D2 A2 D3 G3 A3 D4'),
    ],
  },
]

const allTunings = guitarTunings.flatMap((family) => family.tunings)

export function findTuning(id: string | null): Tuning {
  return allTunings.find((candidate) => candidate.id === id) ?? allTunings[0]
}
