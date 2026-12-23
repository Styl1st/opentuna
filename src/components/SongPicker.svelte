<script lang="ts">
  import { firstCoversReady } from '../lib/intro'
  import { type Song, searchSongs, songs } from '../lib/songs'

  interface Props {
    current: Song | null
    onselect: (song: Song) => void
    /** Un extrait démarre : le micro doit se taire, sinon il accorderait la chanson. */
    onlisten: () => void
    onclose: () => void
  }
  let { current, onselect, onlisten, onclose }: Props = $props()

  let dialog: HTMLDialogElement
  let heading: HTMLHeadingElement
  let query = $state('')
  let audio: HTMLAudioElement
  let playing: Song | null = $state.raw(null)
  let failed = $state(false)
  let loading = $state(false)
  let currentTime = $state(0)
  let duration = $state(0)
  let previews = $state.raw<Record<string, { audio: string; track: string }>>({})
  let covers = $state.raw<Record<string, string>>({})

  const groups = $derived.by(() => {
    const byArtist = new Map<string, Song[]>()
    for (const song of searchSongs(query)) {
      byArtist.set(song.artist, [...(byArtist.get(song.artist) ?? []), song])
    }
    return byArtist
  })

  const keyOf = (song: Song) => `${song.artist}, ${song.title}`

  // Les pochettes se chargent d'avance, dans l'ordre de la liste et quelques-unes à la fois.
  // Celles qu'on fait défiler plus vite passent devant grâce à loading="lazy".
  const FIRST_COVERS = 10
  let settled = $state(0)
  const coverRank = $derived(
    new Map(searchSongs('').filter((song) => covers[keyOf(song)]).map((song, i) => [song, i])),
  )
  const isNext = (song: Song) => (coverRank.get(song) ?? 0) < settled + FIRST_COVERS

  function settle() {
    settled++
    if (settled === FIRST_COVERS) firstCoversReady()
  }

  void Promise.all([import('../lib/covers.json'), import('../lib/previews.json')]).then((files) => {
    covers = files[0].default
    previews = files[1].default
  }, firstCoversReady)

  function open() {
    dialog.showModal()
    // Sinon iOS encadre « Fermer », premier bouton de la fenêtre.
    heading.focus()
  }

  function listenTo(song: Song) {
    if (playing === song) return stop()
    audio.pause()
    playing = song
    failed = false
    loading = true
    // Couper le micro et lancer le son fige iOS un instant : l'animation doit être partie avant.
    // Safari accepte encore la lecture tant qu'on reste sous une seconde après le toucher.
    setTimeout(() => {
      if (playing !== song) return
      onlisten()
      audio.src = `https://audio-ssl.itunes.apple.com/itunes-assets/${previews[keyOf(song)].audio}`
      audio.play().catch((cause) => {
        // Changer d'extrait annule le précédent : seule la vraie panne compte.
        if (cause.name === 'AbortError') return
        failed = true
        loading = false
      })
    }, 60)
  }

  function stop() {
    audio.pause()
    playing = null
  }

  function handleClose() {
    stop()
    query = ''
    onclose()
  }

  function choose(song: Song) {
    onselect(song)
    dialog.close()
  }
</script>

<svelte:document onvisibilitychange={() => document.hidden && stop()} />
<audio
  bind:this={audio}
  bind:currentTime
  bind:duration
  onwaiting={() => (loading = true)}
  onplaying={() => (loading = false)}
  onended={stop}
></audio>

<button class="open" onclick={open}>
  {current ? `${current.title}, ${current.artist}` : 'Choisir un morceau'}
</button>

<dialog bind:this={dialog} aria-labelledby="songs-title" onclose={handleClose}>
  <div class="top">
    <div class="heading">
      <h2 id="songs-title" tabindex="-1" bind:this={heading}>Morceaux</h2>
      <button class="close" onclick={() => dialog.close()}>Fermer</button>
    </div>
    <input
      type="search"
      bind:value={query}
      placeholder="Groupe, titre ou accordage"
      aria-label={`Chercher parmi ${songs.length} morceaux`}
      autocomplete="off"
      enterkeyhint="search"
    />
  </div>

  <div class="results">
    {#each groups as [artist, artistSongs] (artist)}
      <section>
        <h3>{artist}</h3>
        <ul>
          {#each artistSongs as song (song.title)}
            <li>
              {#if previews[keyOf(song)]}
                <button
                  class="cover"
                  onclick={() => listenTo(song)}
                  aria-label={`${playing === song ? 'Arrêter' : 'Écouter'} l’extrait de ${song.title}`}
                >
                  {@render cover(song)}
                  <svg viewBox="0 0 24 24" class={{ playing: playing === song }} aria-hidden="true">
                    {#if playing === song && !loading}
                      <circle class="track" cx="12" cy="12" r="10.5" />
                      <circle
                        class="progress"
                        cx="12"
                        cy="12"
                        r="10.5"
                        pathLength="1"
                        stroke-dashoffset={1 - (duration ? currentTime / duration : 0)}
                      />
                    {/if}
                    {#if playing !== song || !loading}
                      <path d={playing === song ? 'M7 6h3.5v12H7zM13.5 6H17v12h-3.5z' : 'M8 5.5v13l10.5-6.5z'} />
                    {/if}
                  </svg>
                  {#if playing === song && loading}<span class="spinner"></span>{/if}
                </button>
              {:else}
                <span class="cover">{@render cover(song)}</span>
              {/if}
              <button class="choose" onclick={() => choose(song)}>
                <span>{song.title}</span>
                <span class="tuning">{song.tuning.name}</span>
              </button>
            </li>
          {/each}
        </ul>
      </section>
    {:else}
      <p>Aucun morceau trouvé. Essaie le nom du groupe, ou choisis l’accordage directement.</p>
    {/each}
  </div>

  {#if playing}
    <div class="player">
      <p role="status">
        <strong>{playing.title}</strong>
        {#if failed}
          Extrait indisponible. Vérifie ta connexion.
        {:else if loading}
          Chargement de l’extrait
        {:else}
          Extrait fourni par iTunes
        {/if}
      </p>
      <a href={`https://music.apple.com/fr/album/${previews[keyOf(playing)].track}`} target="_blank" rel="noopener">
        Voir sur iTunes
      </a>
    </div>
  {/if}
</dialog>

{#snippet cover(song: Song)}
  {#if covers[keyOf(song)]}
    <img
      src={`https://coverartarchive.org/release-group/${covers[keyOf(song)]}/front-250`}
      alt=""
      loading={isNext(song) ? 'eager' : 'lazy'}
      onload={settle}
      onerror={(event) => {
        event.currentTarget.remove()
        settle()
      }}
    />
  {/if}
{/snippet}

<style>
  .open {
    flex: 1;
    min-width: 0;
    min-height: 2.75rem;
    padding-inline: 1rem;
    overflow: hidden;
    border-radius: 999px;
    border: 2px solid currentColor;
    font-weight: 750;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  dialog {
    width: min(100%, 40rem);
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
    padding: calc(env(safe-area-inset-top) + 2rem) 1.5rem 0.75rem;
  }

  .heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.75rem;
  }

  h2,
  h3,
  ul {
    margin: 0;
  }

  h2 {
    font-size: 1.5rem;
    font-weight: 800;
    font-stretch: 120%;
  }

  h2:focus {
    outline: none;
  }

  .close {
    min-height: 2.75rem;
    padding-inline: 1.125rem;
    border: 2px solid currentColor;
    border-radius: 999px;
    font-weight: 750;
  }

  input {
    width: 100%;
    min-height: 3rem;
    padding-inline: 1rem;
    border: 2px solid var(--fuchsia);
    border-radius: 999px;
    background: var(--black);
    color: inherit;
    font: inherit;
    -webkit-appearance: none;
    appearance: none;
  }

  input::placeholder {
    color: #b3adc0;
  }

  .results {
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0 1.5rem calc(env(safe-area-inset-bottom) + 1rem);
  }

  h3 {
    padding-top: 1rem;
    font-size: 1.125rem;
    font-weight: 800;
  }

  ul {
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    border-bottom: 1px solid rgb(255 255 255 / 0.16);
  }

  /* Le dégradé reste visible hors ligne ou sans pochette. */
  .cover {
    position: relative;
    flex: none;
    width: 3rem;
    height: 3rem;
    overflow: hidden;
    border-radius: 0.375rem;
    background: linear-gradient(135deg, var(--fuchsia), var(--violet) 55%, var(--cyan));
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  svg {
    position: absolute;
    inset: 0.625rem;
    padding: 0.125rem;
    border-radius: 50%;
    background: rgb(0 0 0 / 0.7);
    fill: var(--white);
  }

  .playing {
    inset: 0.125rem;
    padding: 0;
  }

  .playing path {
    transform: scale(0.65);
    transform-origin: center;
  }

  circle {
    fill: none;
    stroke-width: 2.5;
  }

  .track {
    stroke: rgb(255 255 255 / 0.3);
  }

  .progress {
    stroke: var(--cyan);
    stroke-dasharray: 1;
    transform: rotate(-90deg);
    transform-origin: center;
  }

  /* Un élément HTML et non SVG : Safari le fait tourner même quand la page est occupée. */
  .spinner {
    position: absolute;
    inset: 0.125rem;
    border: 0.25rem solid rgb(255 255 255 / 0.3);
    border-top-color: var(--cyan);
    border-radius: 50%;
    will-change: transform;
    animation: spin 800ms linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(1turn);
    }
  }

  /* Sans tourner, l'arc clignote : on voit toujours que ça charge. */
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation: blink 1.6s ease-in-out infinite;
    }
  }

  @keyframes blink {
    50% {
      opacity: 0.2;
    }
  }

  .choose {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    min-height: 3.75rem;
    text-align: left;
  }

  .tuning {
    flex: none;
    color: var(--cyan);
    font-weight: 750;
  }

  .player {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.75rem 1.5rem calc(env(safe-area-inset-bottom) + 0.75rem);
    border-top: 2px solid var(--fuchsia);
  }

  .player p {
    margin: 0;
    font-size: 0.875rem;
  }

  .player strong {
    display: block;
    font-size: 1rem;
  }

  .player a {
    flex: none;
    padding: 0.75rem 0;
    color: var(--cyan);
    font-weight: 750;
  }

  .results p {
    padding-top: 1rem;
  }
</style>
