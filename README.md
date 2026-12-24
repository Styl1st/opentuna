# OpenTuna

Un accordeur de guitare libre et gratuit, dans le navigateur. Il écoute la guitare au micro, reconnaît la corde jouée et dit s'il faut la tendre ou la détendre. Le son reste sur l'appareil.

**L'utiliser : https://styl1st.github.io/opentuna/**

Sur iPhone : ouvrir le lien dans Safari, puis Partager, « Sur l'écran d'accueil ». Il marche ensuite comme une app, même hors ligne.

## Accordages

- Standard : E, E♭, D, C♯, C, B
- Drop : D, C♯, C, B, A♯, A
- Open : C, D, E, G, et DADGAD

Pour en ajouter un, ajouter une ligne dans `src/lib/tunings.ts`.

## Morceaux

Choisir un morceau met directement son accordage. La liste est dans `src/lib/songs.ts`. Un morceau y entre si son accordage est donné par le jeu Rocksmith ([liste sur Wikipédia](https://en.wikipedia.org/wiki/List_of_downloadable_songs_for_Rocksmith)) ou par deux sources concordantes.

Les pochettes viennent de [Cover Art Archive](https://coverartarchive.org) : le navigateur les charge depuis ce site au démarrage, puis les garde pour les visites suivantes. Après avoir ajouté un morceau, `npm run covers` cherche la sienne et complète `src/lib/covers.json`. Les pochettes restent la propriété de leurs auteurs.

Les extraits de 30 secondes sont fournis par l'iTunes Store et lus en direct, jamais enregistrés. `npm run previews` les cherche et complète `src/lib/previews.json`. [Les conditions d'Apple](https://performance-partners.apple.com/search-api) demandent de les accompagner d'un lien vers la boutique et de les réserver à la promotion du morceau.

## Tablatures

Le bouton « Tablatures » affiche et joue des fichiers Guitar Pro (.gp, .gp3, .gp4, .gp5, .gpx) et MusicXML : tablature, partition, instruments de synthèse et barre qui suit la lecture. Les fichiers restent sur l'appareil. OpenTuna ne fournit pas de tablatures de morceaux protégés : il propose un lien vers Songsterr, des morceaux libres, des airs du domaine public (`src/lib/examples.ts`) et des riffs inventés dans l'accordage choisi (`src/lib/riff.ts`).

Les morceaux libres (`src/tabs/`) sont des œuvres du domaine public, transcrites par les contributeurs de [Mutopia](https://www.mutopiaproject.org) puis converties en tablatures par `scripts/mutopia/convert.py`. Ces fichiers gardent leur propre licence, CC0 1.0 ou CC BY-SA 4.0, écrite en tête de chacun avec l'auteur et la source. L'Été, le Caprice n° 24 et Dans l'antre du roi de la montagne ont été adaptés à la guitare. Quand la partition ne donne pas de doigté, il est calculé.

L'affichage et le son viennent d'[alphaTab](https://alphatab.net) (MPL 2.0), avec la police Bravura (OFL) et la banque de sons Sonivox (Apache 2.0).

## Développement

Il faut Node.js 22.

```sh
npm install
npm run dev     # serveur local
npm test        # tests de la détection et des accordages
npm run check   # types
npm run build   # site construit dans dist/
```

Le projet utilise [Svelte](https://svelte.dev), TypeScript et Vite. La hauteur du son est mesurée par [pitchy](https://github.com/ianprime0509/pitchy).

| Fichier | Rôle |
| --- | --- |
| `src/lib/microphone.ts` | Accès au micro |
| `src/lib/pitch.ts` | Du son à la fréquence, sans rien savoir de la guitare |
| `src/lib/tunings.ts` | Les accordages |
| `src/lib/songs.ts` | Les morceaux et la recherche |
| `src/lib/virtualGuitar.ts` | Le son de la guitare de démonstration |
| `src/lib/tuner.svelte.ts` | Quelle corde, et de combien elle est fausse |
| `src/components/` | L'interface |

Chaque envoi sur `main` lance les tests puis publie le site.

## Licence

[AGPL-3.0-or-later](LICENSE). Chacun peut utiliser, modifier et partager OpenTuna ; toute version publiée ou mise en ligne doit rester sous la même licence, avec son code source.
