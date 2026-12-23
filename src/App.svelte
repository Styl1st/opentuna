<script lang="ts">
  import StringPicker from './components/StringPicker.svelte'
  import StringView from './components/StringView.svelte'
  import TuningPicker from './components/TuningPicker.svelte'
  import { listen, microphoneErrorMessage } from './lib/microphone'
  import { Tuner } from './lib/tuner.svelte'
  import { findTuning, guitarTunings } from './lib/tunings'

  const STORAGE_KEY = 'opentuna:tuning'

  function savedTuningId(): string | null {
    try {
      return localStorage.getItem(STORAGE_KEY)
    } catch {
      return null
    }
  }

  let tuning = $state.raw(findTuning(savedTuningId()))
  // svelte-ignore state_referenced_locally
  const tuner = new Tuner(tuning)

  let status: 'off' | 'starting' | 'on' = $state('off')
  let error = $state('')
  let stop = () => {}
  let wakeLock: WakeLockSentinel | undefined

  const reading = $derived(tuner.reading)
  const target = $derived(reading && tuner.strings[reading.string])

  function selectTuning(id: string) {
    tuning = findTuning(id)
    tuner.setTuning(tuning)
    try {
      localStorage.setItem(STORAGE_KEY, id)
    } catch {
      // Stockage indisponible (navigation privée) : le choix vaut pour cette visite.
    }
  }

  async function keepScreenOn() {
    if (status !== 'on' || document.visibilityState !== 'visible') return
    wakeLock = await navigator.wakeLock?.request('screen').catch(() => undefined)
  }

  async function start() {
    status = 'starting'
    error = ''
    try {
      stop = await listen((frequency) => tuner.push(frequency), turnOff)
      status = 'on'
      void keepScreenOn()
    } catch (cause) {
      status = 'off'
      error = microphoneErrorMessage(cause)
    }
  }

  function turnOff() {
    stop()
    status = 'off'
    tuner.clear()
    void wakeLock?.release()
  }

  function advice(cents: number, played: string, label: string): string {
    const rounded = Math.round(Math.abs(cents))
    if (rounded > 60) return `Tu joues ${played}, vise ${label}`
    return `${rounded} ${rounded > 1 ? 'cents' : 'cent'} trop ${cents < 0 ? 'bas' : 'haut'}`
  }
</script>

<svelte:document onvisibilitychange={keepScreenOn} />

<div class={['app', { 'in-tune': reading?.inTune }]}>
  <header>
    <h1>OpenTuna</h1>
    {#if status === 'on'}
      <button class="quiet" onclick={turnOff}>Couper le micro</button>
    {/if}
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
        cents={reading?.cents ?? 0}
        sounding={tuner.sounding}
        thickness={reading ? 9 - reading.string * 1.2 : 5}
      />

      <div class="message">
        {#if status !== 'on'}
          <button class="start" onclick={start} disabled={status === 'starting'}>
            Activer le micro
          </button>
          <p class="detail" role="alert">{error}</p>
        {:else}
          <p class="instruction" aria-live="polite">
            {#if !reading}
              Joue une corde
            {:else if reading.inTune}
              C’est juste
            {:else if reading.cents < 0}
              Tends la corde
            {:else}
              Détends la corde
            {/if}
          </p>
          <p class="detail">
            {#if reading && target && !reading.inTune}
              {advice(reading.cents, reading.played, target.label)}
            {/if}
          </p>
        {/if}
      </div>
    </section>

    <div class="controls">
      <StringPicker {tuner} />
      <TuningPicker families={guitarTunings} selected={tuning.id} onselect={selectTuning} />
    </div>
  </main>
</div>

<style>
  .app {
    --ground: var(--placid-blue);
    --ink: var(--nickel);
    --on-ink: var(--placid-blue);
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
      env(safe-area-inset-left);
    background: var(--ground);
    color: var(--ink);
    transition:
      background-color 180ms,
      color 180ms;
  }

  /* Toute la page change de couleur : ça se voit de loin, guitare en main. */
  .in-tune {
    --ground: var(--surf-green);
    --ink: var(--deep);
    --on-ink: var(--surf-green);
  }

  header,
  .controls {
    width: 100%;
    max-width: 44rem;
    margin-inline: auto;
    padding-inline: 1rem;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 3.5rem;
  }

  h1 {
    font-size: 1.25rem;
    font-weight: 800;
    font-stretch: 125%;
  }

  .quiet {
    min-height: 2.75rem;
    padding-inline: 0.5rem;
    margin-right: -0.5rem;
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
    height: clamp(4.5rem, 16dvh, 13rem);
  }

  .note,
  .tuning-name {
    font-weight: 850;
    font-stretch: 150%;
    line-height: 1;
  }

  .note {
    font-size: clamp(4.5rem, 16dvh, 13rem);
  }

  .tuning-name {
    font-size: clamp(2.5rem, 11vw, 5rem);
  }

  .message {
    min-height: 5.75rem;
    padding-inline: 1rem;
  }

  .instruction {
    font-size: clamp(1.5rem, 6vw, 2.25rem);
    font-weight: 700;
    font-stretch: 115%;
    line-height: 1.2;
  }

  .detail {
    max-width: 32rem;
    margin: 0.5rem auto 0;
    font-variant-numeric: tabular-nums;
  }

  .start {
    min-height: 3.5rem;
    padding-inline: 1.75rem;
    border-radius: 999px;
    background: var(--fiesta-red);
    color: var(--deep);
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

    .instruction {
      font-size: 1.375rem;
    }
  }
</style>
