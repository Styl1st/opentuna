import index from '../tabs/index.json'

/** Airs du domaine public et exercice écrit pour OpenTuna, au format alphaTex (https://alphatab.net). */
export const examples = [
  {
    name: 'Ode à la joie',
    tex: `\\title "Ode à la joie" \\music "L. van Beethoven" \\tempo 108
\\track "Guitare" \\staff {score tabs} \\instrument 25 \\tuning (E4 B3 G3 D3 A2 E2)
\\ts (4 4) :4 0.1 0.1 1.1 3.1 | 3.1 1.1 0.1 3.2 | 1.2 1.2 3.2 0.1 | 0.1.4 {d} 3.2.8 3.2.2 |
:4 0.1 0.1 1.1 3.1 | 3.1 1.1 0.1 3.2 | 1.2 1.2 3.2 0.1 | 3.2.4 {d} 1.2.8 1.2.2 |
:4 3.2 3.2 0.1 1.2 | 3.2 0.1.8 1.1.8 0.1.4 1.2 | 3.2 0.1.8 1.1.8 0.1.4 3.2 | 1.2 3.2 0.3.2 |
:4 0.1 0.1 1.1 3.1 | 3.1 1.1 0.1 3.2 | 1.2 1.2 3.2 0.1 | 3.2.4 {d} 1.2.8 1.2.2`,
  },
  {
    name: 'Greensleeves',
    tex: `\\title "Greensleeves" \\subtitle "Traditionnel" \\tempo 100
\\track "Guitare" \\staff {score tabs} \\instrument 25 \\tuning (E4 B3 G3 D3 A2 E2)
\\ts (6 8) r.2 r.8 2.3.8 | 1.2.4 3.2.8 0.1.8 {d} 1.1.16 0.1.8 | 3.2.4 0.2.8 0.3.8 {d} 2.3.16 0.2.8 |
1.2.4 2.3.8 2.3.8 {d} 1.3.16 2.3.8 | 0.2.4 1.3.8 2.4.4 2.3.8 |
1.2.4 3.2.8 0.1.8 {d} 1.1.16 0.1.8 | 3.2.4 0.2.8 0.3.8 {d} 2.3.16 0.2.8 |
1.2.8 {d} 0.2.16 2.3.8 1.3.8 {d} 4.4.16 1.3.8 | 2.3.4 {d} 2.3.4 {d}`,
  },
  {
    name: 'Exercice en drop C♯',
    tex: `\\title "Exercice en drop C♯" \\subtitle "OpenTuna" \\tempo 100
\\track "Guitare" \\staff {score tabs} \\instrument 30 \\tuning (D#4 A#3 F#3 C#3 G#2 C#2)
\\ts (4 4) :8 0.6 {pm} 0.6 {pm} (0.6 0.5 0.4) 0.6 {pm} 0.6 {pm} (3.6 3.5 3.4) 0.6 {pm} (5.6 5.5 5.4) |
0.6 {pm} 0.6 {pm} (0.6 0.5 0.4) 0.6 {pm} (6.6 6.5 6.4).4 (5.6 5.5 5.4).4 |
:8 0.6 {pm} 0.6 {pm} (0.6 0.5 0.4) 0.6 {pm} 0.6 {pm} (3.6 3.5 3.4) 0.6 {pm} (5.6 5.5 5.4) |
(8.6 8.5 8.4).4 (7.6 7.5 7.4).4 (3.6 3.5 3.4).2 | (0.6 0.5 0.4).1`,
  },
]

export interface FreeTab {
  file: string
  name: string
  composer: string
  credit: string
  licence: string
  source: string
  url: string
}

const urls = import.meta.glob<string>('../tabs/*.atex', { query: '?url', import: 'default', eager: true })

/** Morceaux du domaine public transcrits sous licence libre, produits par scripts/mutopia/convert.py. */
export const freeTabs: FreeTab[] = index.map((tab) => ({ ...tab, url: urls[`../tabs/${tab.file}.atex`] }))

export const licenceUrls: Record<string, string> = {
  'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/deed.fr',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/deed.fr',
}
