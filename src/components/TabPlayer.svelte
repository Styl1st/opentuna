<script lang="ts">
  import { tick } from 'svelte'
  import { examples, type FreeTab, freeTabs, licenceUrls } from '../lib/examples'
  import { inventRiff } from '../lib/riff'
  import type { AlphaTabApi, Track } from '../lib/score'
  import type { Song } from '../lib/songs'
  import { deleteTab, listTabs, readTab, saveTab } from '../lib/tabFiles'
  import type { Tuning } from '../lib/tunings'

  interface Props {
    song: Song | null
    tuning: Tuning
    onselect: (id: string) => void
    /** La lecture démarre : le micro doit se taire. */
    onlisten: () => void
    onclose: () => void
  }
  let { song, tuning, onselect, onlisten, onclose }: Props = $props()

  let dialog: HTMLDialogElement
  let heading: HTMLHeadingElement
  let scroller: HTMLElement
  let sheet: HTMLElement | undefined = $state()

  let files: string[] = $state([])
  let opened = $state('')
  let credits: FreeTab | undefined = $state.raw()
  let error = $state('')
  let status: 'loading' | 'ready' | 'playing' = $state('loading')
  let tracks: Track[] = $state.raw([])
  let trackIndex = $state(0)
  let speed = $state(1)
  let trackTuning: Tuning | undefined = $state.raw()
  let api: AlphaTabApi | undefined
  let wakeLock: WakeLockSentinel | undefined

  async function open() {
    dialog.showModal()
    heading.focus()
    files = await listTabs().catch(() => [])
  }

  async function show(name: string, load: (api: AlphaTabApi) => unknown) {
    opened = name
    error = ''
    status = 'loading'
    await tick()
    try {
      const { createScore, tuningOf } = await import('../lib/score')
      if (opened !== name || !sheet) return
      const score = (api = createScore(sheet, scroller))
      score.error.on(() => fail())
      score.scoreLoaded.on((loaded) => (tracks = loaded.tracks))
      score.renderStarted.on(() => {
        const [track] = score.tracks
        trackIndex = track.index
        trackTuning = tuningOf(track)
      })
      // Il faut à la fois les sons et les notes, qui arrivent dans un ordre ou dans l'autre.
      const checkReady = () => {
        if (score.isReadyForPlayback && status === 'loading') status = 'ready'
      }
      score.playerReady.on(checkReady)
      score.midiLoaded.on(checkReady)
      score.playerStateChanged.on(({ state }) => {
        if (state !== 1 && status === 'loading') return
        status = state === 1 ? 'playing' : 'ready'
        void keepAwake(state === 1)
      })
      score.playbackSpeed = speed
      await load(score)
    } catch {
      if (opened === name) fail()
    }
  }

  /** On joue les mains prises : l'écran ne doit pas s'éteindre pendant la lecture. */
  async function keepAwake(playing: boolean) {
    await wakeLock?.release()
    wakeLock = playing ? await navigator.wakeLock?.request('screen').catch(() => undefined) : undefined
  }

  function fail() {
    const isFile = !credits
    back()
    error = isFile
      ? 'Ce fichier ne s’ouvre pas. Essaie un fichier Guitar Pro (.gp, .gp5, .gpx) ou MusicXML.'
      : 'Le morceau ne se charge pas. Vérifie ta connexion et réessaie.'
  }

  function openFreeTab(tab: FreeTab) {
    credits = tab
    void show(tab.name, async (score) => {
      const response = await fetch(tab.url)
      if (!response.ok) throw new Error(response.statusText)
      const tex = await response.text()
      if (api === score) score.tex(tex)
    })
  }

  const RIFF = 'Riff inventé'
  function invent() {
    back()
    void show(RIFF, (score) => {
      score.isLooping = true
      score.tex(inventRiff(tuning))
    })
  }

  async function importFile(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    const data = await file.arrayBuffer()
    input.value = ''
    await show(file.name, (score) => {
      // On ne garde que les fichiers lisibles.
      score.scoreLoaded.on(() => {
        saveTab(file.name, data).then(async () => (files = await listTabs()), () => {})
      })
      score.load(new Uint8Array(data))
    })
  }

  async function openFile(name: string) {
    const data = await readTab(name)
    if (data) await show(name, (score) => score.load(new Uint8Array(data)))
  }

  async function removeFile(name: string) {
    await deleteTab(name)
    files = await listTabs()
  }

  function playPause() {
    if (status === 'ready') onlisten()
    api?.playPause()
  }

  function back() {
    void keepAwake(false)
    api?.destroy()
    api = undefined
    opened = ''
    credits = undefined
    tracks = []
    trackTuning = undefined
  }

  function handleClose() {
    back()
    error = ''
    onclose()
  }

  function tune() {
    onselect(trackTuning!.id)
    dialog.close()
  }
</script>

<svelte:document onvisibilitychange={() => document.hidden && api?.pause()} />

<button class="open" onclick={open}>Tablatures</button>

<dialog bind:this={dialog} aria-labelledby="tabs-title" onclose={handleClose}>
  <div class="top">
    <h2 id="tabs-title" tabindex="-1" bind:this={heading}>{opened || 'Tablatures'}</h2>
    <button class="pill" onclick={() => (opened ? back() : dialog.close())}>
      {opened ? 'Retour' : 'Fermer'}
    </button>
  </div>

  <div class="content" bind:this={scroller}>
    {#if opened}
      <div bind:this={sheet}></div>
      {#if credits}
        <p class="credits">
          {credits.composer}. {credits.credit}, licence
          <a href={licenceUrls[credits.licence]} target="_blank" rel="noopener">{credits.licence}</a>.
          <a href={credits.source} target="_blank" rel="noopener">Source : Mutopia</a>
        </p>
      {/if}
    {:else}
      {#if error}<p role="alert">{error}</p>{/if}
      <button class="primary" onclick={invent}>Inventer un riff en {tuning.name}</button>
      <label class="import">
        Ouvrir un fichier Guitar Pro
        <!-- Sans filtre de type : iOS grise les .gp, qu'il ne connaît pas. -->
        <input type="file" onchange={importFile} />
      </label>
      <p>Le fichier reste sur ton appareil. Formats : .gp, .gp3, .gp4, .gp5, .gpx et MusicXML.</p>
      <a
        href={`https://www.songsterr.com/?pattern=${encodeURIComponent(song ? `${song.artist} ${song.title}` : '')}`}
        target="_blank"
        rel="noopener"
      >
        {song ? `Voir ${song.title} sur Songsterr` : 'Chercher un morceau sur Songsterr'}
      </a>

      {#if files.length}
        <h3>Tes fichiers</h3>
        <ul>
          {#each files as name (name)}
            <li>
              <button class="name" onclick={() => openFile(name)}>{name}</button>
              <button class="delete" onclick={() => removeFile(name)} aria-label={`Supprimer ${name}`}>
                Supprimer
              </button>
            </li>
          {/each}
        </ul>
      {/if}

      <h3>Morceaux libres</h3>
      <ul>
        {#each freeTabs as tab (tab.file)}
          <li>
            <button class="name" onclick={() => openFreeTab(tab)}>
              {tab.name}
              <small>{tab.composer}</small>
            </button>
          </li>
        {/each}
      </ul>

      <h3>Pour essayer</h3>
      <ul>
        {#each examples as example (example.name)}
          <li>
            <button class="name" onclick={() => show(example.name, (score) => score.tex(example.tex))}>
              {example.name}
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  {#if opened}
    <div class="player">
      <button class="play" onclick={playPause} disabled={status === 'loading'}>
        {status === 'loading' ? 'Chargement' : status === 'playing' ? 'Pause' : 'Lire'}
      </button>
      {#if tracks.length > 1}
        <select
          aria-label="Instrument affiché"
          bind:value={trackIndex}
          onchange={() => api?.renderTracks([tracks[trackIndex]])}
        >
          {#each tracks as track (track.index)}
            <option value={track.index}>{track.name || `Piste ${track.index + 1}`}</option>
          {/each}
        </select>
      {/if}
      <select
        aria-label="Vitesse"
        bind:value={speed}
        onchange={() => api && (api.playbackSpeed = speed)}
      >
        {#each [0.5, 0.75, 1] as value (value)}
          <option {value}>{value * 100} %</option>
        {/each}
      </select>
      {#if opened === RIFF}<button class="pill" onclick={invent}>Autre riff</button>{/if}
      {#if trackTuning && trackTuning.id !== tuning.id}
        <button class="pill" onclick={tune}>Accorder en {trackTuning.name}</button>
      {/if}
    </div>
  {/if}
</dialog>

<style>
  .open,
  .pill {
    min-height: 2.75rem;
    padding-inline: 1.125rem;
    border: 2px solid currentColor;
    border-radius: 999px;
    font-weight: 750;
    white-space: nowrap;
  }

  dialog {
    width: min(100%, 60rem);
    max-width: none;
    height: 100dvh;
    max-height: none;
    margin: 0 auto;
    padding: 0;
    border: 0;
    background: #0d0a14;
    color: var(--white);
  }

  dialog[open] {
    display: flex;
    flex-direction: column;
  }

  dialog::backdrop {
    background: rgb(0 0 0 / 0.7);
  }

  .top {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: calc(env(safe-area-inset-top) + 2rem) 1.5rem 0.75rem;
  }

  h2 {
    flex: 1;
    min-width: 0;
    margin: 0;
    overflow: hidden;
    font-size: 1.25rem;
    font-weight: 800;
    font-stretch: 120%;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  h2:focus {
    outline: none;
  }

  h3 {
    margin: 1.5rem 0 0;
    font-size: 1.125rem;
    font-weight: 800;
  }

  .content {
    position: relative;
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0 1.5rem calc(env(safe-area-inset-bottom) + 1rem);
  }

  .content:has(+ .player) {
    padding: 0 0.5rem 1rem;
  }

  .content p {
    margin-block: 0.75rem;
    color: #b3adc0;
  }

  .primary {
    width: 100%;
    min-height: 3.5rem;
    border-radius: 999px;
    background: linear-gradient(100deg, var(--fuchsia), var(--cyan));
    color: var(--black);
    font-weight: 750;
  }

  .import {
    display: grid;
    place-items: center;
    position: relative;
    min-height: 2.75rem;
    margin-top: 0.75rem;
    border: 2px solid currentColor;
    border-radius: 999px;
    font-weight: 750;
    cursor: pointer;
  }

  .import:focus-within {
    outline: 3px solid var(--white);
    outline-offset: 3px;
  }

  .import input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }

  a {
    display: inline-block;
    padding-block: 0.625rem;
    color: var(--cyan);
    font-weight: 750;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    gap: 0.75rem;
    border-bottom: 1px solid rgb(255 255 255 / 0.16);
  }

  .name {
    flex: 1;
    min-width: 0;
    min-height: 3.25rem;
    overflow-wrap: anywhere;
    text-align: left;
  }

  small {
    display: block;
    color: #b3adc0;
    font-size: 0.875rem;
  }

  .content .credits {
    padding-inline: 1rem;
  }

  .delete {
    color: #b3adc0;
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }

  .player {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1rem calc(env(safe-area-inset-bottom) + 0.75rem);
    border-top: 2px solid var(--fuchsia);
  }

  .play {
    min-width: 7.5rem;
    min-height: 2.75rem;
    border-radius: 999px;
    background: linear-gradient(100deg, var(--fuchsia), var(--cyan));
    color: var(--black);
    font-weight: 750;
  }

  .play:disabled {
    opacity: 0.6;
  }

  select {
    min-width: 0;
    max-width: 10rem;
    min-height: 2.75rem;
    padding-inline: 0.75rem;
    border: 2px solid currentColor;
    border-radius: 999px;
    background: var(--black);
    color: inherit;
    font: inherit;
  }

  /* Éléments créés par alphaTab : la barre qui suit la lecture et la mesure en cours. */
  .content :global(.at-cursor-bar) {
    background: rgb(107 43 255 / 0.28);
  }

  .content :global(.at-cursor-beat) {
    width: 3px;
    background: var(--cyan);
  }

  .content :global(.at-highlight *) {
    fill: var(--fuchsia);
  }

  .content :global(.at-selection div) {
    background: rgb(30 227 255 / 0.16);
  }
</style>
