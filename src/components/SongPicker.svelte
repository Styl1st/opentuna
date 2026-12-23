<script lang="ts">
  import { type Song, searchSongs, songs } from '../lib/songs'

  interface Props {
    current: Song | null
    onselect: (song: Song) => void
  }
  let { current, onselect }: Props = $props()

  let dialog: HTMLDialogElement
  let query = $state('')

  const groups = $derived.by(() => {
    const byArtist = new Map<string, Song[]>()
    for (const song of searchSongs(query)) {
      byArtist.set(song.artist, [...(byArtist.get(song.artist) ?? []), song])
    }
    return byArtist
  })

  function choose(song: Song) {
    onselect(song)
    dialog.close()
  }
</script>

<button class="open" onclick={() => dialog.showModal()}>
  {current ? `${current.title}, ${current.artist}` : 'Choisir un morceau'}
</button>

<dialog bind:this={dialog} aria-labelledby="songs-title" onclose={() => (query = '')}>
  <div class="top">
    <div class="heading">
      <h2 id="songs-title">Morceaux</h2>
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
              <button onclick={() => choose(song)}>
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
</dialog>

<style>
  .open {
    width: 100%;
    min-height: 2.75rem;
    padding-inline: 1rem;
    overflow: hidden;
    border-radius: 999px;
    background: var(--ink);
    color: var(--on-ink);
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
    background: var(--nickel);
    color: var(--deep);
  }

  dialog[open] {
    display: flex;
    flex-direction: column;
  }

  dialog::backdrop {
    background: rgb(6 36 63 / 0.7);
  }

  .top {
    padding: calc(env(safe-area-inset-top) + 0.5rem) 1rem 0.75rem;
  }

  .heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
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

  .close {
    min-height: 2.75rem;
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }

  input {
    width: 100%;
    min-height: 3rem;
    padding-inline: 1rem;
    border: 2px solid var(--deep);
    border-radius: 999px;
    background: white;
    color: inherit;
    font: inherit;
    -webkit-appearance: none;
    appearance: none;
  }

  input::placeholder {
    color: #4d6275;
  }

  .results {
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0 1rem calc(env(safe-area-inset-bottom) + 1rem);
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

  li button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    width: 100%;
    min-height: 2.75rem;
    border-bottom: 1px solid rgb(6 36 63 / 0.18);
    text-align: left;
  }

  .tuning {
    flex: none;
    color: var(--placid-blue);
    font-weight: 750;
  }

  .results p {
    padding-top: 1rem;
  }
</style>
