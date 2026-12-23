import {
  AlphaTabApi,
  FontFileFormat,
  LayoutMode,
  PlayerMode,
  ScrollMode,
  Settings,
  StaveProfile,
  model,
} from '@coderline/alphatab'
import musicFont from '@coderline/alphatab/font/Bravura.woff2?url'
import soundFont from '@coderline/alphatab/soundfont/sonivox.sf3?url'
import { parseNote } from './notes'
import { type Tuning, guitarTunings } from './tunings'

export type { AlphaTabApi }
export type Track = model.Track

/** Affiche tablature et partition dans `element`, et les joue avec des instruments de synthèse. */
export function createScore(element: HTMLElement, scrollElement: HTMLElement): AlphaTabApi {
  const settings = new Settings()
  settings.core.smuflFontSources = new Map([[FontFileFormat.Woff2, musicFont]])
  settings.display.layoutMode = LayoutMode.Page
  settings.display.staveProfile = StaveProfile.ScoreTab
  settings.display.scale = innerWidth < 600 ? 0.85 : 1.1
  settings.player.playerMode = PlayerMode.EnabledSynthesizer
  settings.player.soundFont = soundFont
  settings.player.scrollElement = scrollElement
  settings.player.scrollMode = ScrollMode.OffScreen
  settings.player.scrollOffsetY = -24

  const { resources } = settings.display
  const white = new model.Color(255, 255, 255)
  const grey = new model.Color(140, 132, 158)
  resources.mainGlyphColor = white
  resources.scoreInfoColor = white
  resources.secondaryGlyphColor = grey
  resources.staffLineColor = grey
  resources.barSeparatorColor = grey
  resources.barNumberColor = new model.Color(30, 227, 255)
  return new AlphaTabApi(element, settings)
}

/** L'accordage d'OpenTuna qui correspond à la piste, s'il existe. */
export function tuningOf(track: Track): Tuning | undefined {
  const pitches = track.staves[0].tuning.toReversed().join()
  return guitarTunings
    .flatMap((family) => family.tunings)
    .find((tuning) => tuning.strings.map((note) => parseNote(note).midi).join() === pitches)
}
