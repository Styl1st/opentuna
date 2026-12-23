<script lang="ts">
  import Guidance from './components/Guidance.svelte'
  import HeadstockView from './components/HeadstockView.svelte'
  import SongPicker from './components/SongPicker.svelte'
  import StringPicker from './components/StringPicker.svelte'
  import StringView from './components/StringView.svelte'
  import TabPlayer from './components/TabPlayer.svelte'
  import TuningPicker from './components/TuningPicker.svelte'
  import { introDone } from './lib/intro'
  import { type Listener, listen, microphoneErrorMessage } from './lib/microphone'
  import type { Song } from './lib/songs'
  import { load, save } from './lib/storage'
  import { Tuner } from './lib/tuner.svelte'
  import { findTuning, guitarTunings } from './lib/tunings'
  import { type VirtualGuitar, createVirtualGuitar } from './lib/virtualGuitar'

  let tuning = $state.raw(findTuning(load('tuning')))
  // svelte-ignore state_referenced_locally
  const tuner = new Tuner(tuning, confirmTuned)

  let song: Song | null = $state.raw(null)
  let status: 'off' | 'starting' | 'on' | 'demo' = $state('off')
  let error = $state('')
  /** L'utilisateur a activé le micro et ne l'a pas coupé, y compris lors d'une visite précédente. */
  let wanted = load('microphone') === 'on'
  let listener: Listener | undefined
  let virtualGuitar: VirtualGuitar | undefined = $state.raw()
  let wakeLock: WakeLockSentinel | undefined

  const reading = $derived(tuner.reading)
  const target = $derived(reading && tuner.strings[reading.string])
  const tuned = $derived(reading !== null && tuner.tuned[reading.string])

  function selectTuning(id: string) {
    tuning = findTuning(id)
    song = null
    tuner.setTuning(tuning)
    save('tuning', id)
  }

  function selectSong(chosen: Song) {
    selectTuning(chosen.tuning.id)
    song = chosen
  }

  async function start({ silent = false } = {}) {
    if (status !== 'off') return
    status = 'starting'
    error = ''
    try {
      const started = await listen((frequency) => tuner.push(frequency), handleLostMicrophone)
      if (document.hidden) {
        started.stop()
        status = 'off'
        return
      }
      listener = started
      status = 'on'
      wanted = true
      save('microphone', 'on')
      wakeLock = await navigator.wakeLock?.request('screen').catch(() => undefined)
    } catch (cause) {
      status = 'off'
      if (!silent) error = microphoneErrorMessage(cause)
    }
  }

  function pause() {
    listener?.stop()
    listener = undefined
    virtualGuitar = undefined
    status = 'off'
    tuner.clear()
    void wakeLock?.release()
  }

  /** Pour écouter un morceau sans que l'accordeur l'entende. */
  function hush() {
    if (status === 'on') pause()
  }

  function resume() {
    if (wanted) void start({ silent: true })
  }

  function turnOff() {
    pause()
    wanted = false
    save('microphone', 'off')
  }

  function startDemo() {
    pause()
    virtualGuitar = createVirtualGuitar((frequency) => tuner.push(frequency))
    listener = virtualGuitar
    status = 'demo'
  }

  function leaveDemo() {
    pause()
    tuner.setTuning(tuning)
    if (wanted) void start({ silent: true })
  }

  // iOS coupe le micro quand on quitte l'app : on le relâche en sortant et on le reprend au retour.
  function handleVisibility() {
    if (document.hidden) {
      if (status === 'on') pause()
    } else if (wanted) void start({ silent: true })
  }

  function handleLostMicrophone() {
    pause()
    if (!document.hidden) void start()
  }

  // Après l'intro : la demande d'accès au micro la cacherait.
  void introDone.then(() => {
    if (wanted) void start({ silent: true })
  })

  function confirmTuned() {
    listener?.chime()
    // Safari sur iPhone n'a pas cette fonction : le son et la coche suffisent.
    navigator.vibrate?.([60, 60, 120])
  }
</script>

<svelte:document onvisibilitychange={handleVisibility} />

<div
  class={[
    'app',
    reading && (reading.inTune ? 'in-tune' : reading.cents < 0 ? 'low' : 'high'),
  ]}
>
  <div class="lights" aria-hidden="true">
    <div class="fuchsia"></div>
    <div class="cyan"></div>
    <div class="flood"></div>
  </div>

  <header>
    <h1>OpenTuna</h1>
    <div class="actions">
      {#if status === 'demo'}
        <button class="quiet" onclick={leaveDemo}>Quitter la démo</button>
      {:else}
        <button class="quiet" onclick={startDemo} disabled={status === 'starting'}>Démo</button>
        {#if status === 'on'}
          <button class="quiet" onclick={turnOff}>Couper le micro</button>
        {/if}
      {/if}
    </div>
  </header>

  <main>
    <section class="stage" aria-label="Accordeur">
      <div class="readout">
        {#if reading && target}
          <p class="note">{target.label}</p>
        {:else}
          <p class="tuning-name">{tuning.name}</p>
        {/if}
      </div>

      <StringView
        {reading}
        {tuned}
        sounding={tuner.sounding}
        thickness={reading ? 9 - reading.string * 1.2 : 5}
      />

      <div class="message">
        {#if status === 'off' || status === 'starting'}
          <button class="start" onclick={() => start()} disabled={status === 'starting'}>
            {status === 'starting' ? 'Le micro démarre' : 'Activer le micro'}
          </button>
          <p class="detail" role="alert">{error}</p>
        {:else}
          <Guidance
            {reading}
            target={target?.label ?? ''}
            {tuned}
            allTuned={tuner.tuned.every(Boolean)}
          />
        {/if}
      </div>
    </section>

    <div class="controls">
      {#if virtualGuitar}
        <HeadstockView {tuner} play={virtualGuitar.play} />
      {:else}
        <StringPicker {tuner} />
      {/if}
      <div class="music">
        <SongPicker current={song} onselect={selectSong} onlisten={hush} onclose={resume} />
        <TabPlayer {song} {tuning} onselect={selectTuning} onlisten={hush} onclose={resume} />
      </div>
      <TuningPicker families={guitarTunings} selected={tuning.id} onselect={selectTuning} />
    </div>
  </main>
</div>

<style>
  .app {
    --ink: var(--white);
    --on-ink: var(--black);
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
      env(safe-area-inset-left);
    color: var(--ink);
    transition: color 180ms;
  }

  .in-tune {
    --ink: var(--black);
    --on-ink: var(--mint);
  }

  .lights,
  .lights > * {
    position: fixed;
    inset: 0;
    z-index: -1;
  }

  .lights > * {
    transition:
      opacity 400ms,
      transform 600ms cubic-bezier(0.2, 0.8, 0.3, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    .lights > * {
      transition: none;
    }
  }

  .fuchsia {
    background:
      radial-gradient(75vmax 42vmax at 100% 24%, rgb(255 61 212 / 0.98), transparent 70%),
      radial-gradient(60vmax 40vmax at 62% 0%, rgb(107 43 255 / 0.6), transparent 72%);
    opacity: 0.92;
  }

  .cyan {
    background:
      radial-gradient(70vmax 40vmax at 0% 46%, rgb(30 227 255 / 0.9), transparent 70%),
      radial-gradient(60vmax 36vmax at 30% 66%, rgb(107 43 255 / 0.5), transparent 72%);
    opacity: 0.92;
  }

  /* La lumière du côté où se trouve la note prend le dessus. */
  .low .cyan,
  .high .fuchsia {
    opacity: 1;
    transform: scale(1.15);
  }

  .low .fuchsia,
  .high .cyan {
    opacity: 0.3;
  }

  /* Toute la page s'allume : ça se voit de loin, guitare en main. */
  .flood {
    background: linear-gradient(160deg, var(--mint) 35%, var(--cyan));
    opacity: 0;
  }

  .in-tune .flood {
    opacity: 1;
    transition-duration: 180ms;
  }

  header,
  .controls {
    width: 100%;
    max-width: 44rem;
    margin-inline: auto;
    padding-inline: 1.25rem;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 0.5rem;
    min-height: 3.5rem;
  }

  h1 {
    font-size: 1.25rem;
    font-weight: 800;
    font-stretch: 125%;
  }

  .actions {
    display: flex;
    margin-right: -0.5rem;
  }

  .quiet {
    min-height: 2.75rem;
    padding-inline: 0.5rem;
    font-size: 0.9375rem;
    white-space: nowrap;
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }

  main,
  .stage {
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  .stage {
    justify-content: center;
    text-align: center;
  }

  .readout {
    display: grid;
    place-items: end center;
    height: clamp(4rem, 13dvh, 11rem);
  }

  .note,
  .tuning-name {
    font-weight: 850;
    font-stretch: 150%;
    line-height: 1;
  }

  .note {
    font-size: clamp(4rem, 13dvh, 11rem);
  }

  .tuning-name {
    font-size: clamp(2.5rem, 11vw, 5rem);
  }

  .message {
    min-height: 4.75rem;
    padding-inline: 1rem;
  }

  .detail {
    max-width: 32rem;
    margin: 0.5rem auto 0;
  }

  .start {
    min-height: 3.5rem;
    padding-inline: 1.75rem;
    border-radius: 999px;
    background: linear-gradient(100deg, var(--fuchsia), var(--cyan));
    color: var(--black);
    font-size: 1.125rem;
    font-weight: 750;
  }

  .start:disabled {
    opacity: 0.6;
  }

  .controls {
    display: grid;
    gap: 0.75rem;
    padding-block: 0.25rem 0.75rem;
  }

  .music {
    display: flex;
    gap: 0.5rem;
  }

  /* Téléphone à l'horizontale : la corde à gauche, les réglages à droite. */
  @media (orientation: landscape) and (max-height: 500px) {
    header {
      max-width: none;
      min-height: 2.75rem;
    }

    main {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 23.5rem;
      align-items: center;
    }

    .tuning-name {
      font-size: 2rem;
    }
  }
</style>
