<script lang="ts">
  import { type Song, searchSongs, songs } from '../lib/songs'

  interface Props {
    current: Song | null
    onselect: (song: Song) => void
  }
  let { current, onselect }: Props = $props()

  let dialog: HTMLDialogElement
  let heading: HTMLHeadingElement
  let query = $state('')
  let covers = $state.raw<Record<string, string>>({})

  const groups = $derived.by(() => {
    const byArtist = new Map<string, Song[]>()
    for (const song of searchSongs(query)) {
      byArtist.set(song.artist, [...(byArtist.get(song.artist) ?? []), song])
    }
    return byArtist
  })

  async function open() {
    dialog.showModal()
    // Sinon iOS encadre « Fermer », premier bouton de la fenêtre.
    heading.focus()
    covers = (await import('../lib/covers.json')).default
  }

  function choose(song: Song) {
    onselect(song)
    dialog.close()
  }
</script>

<button class="open" onclick={open}>
  {current ? `${current.title}, ${current.artist}` : 'Choisir un morceau'}
</button>

<dialog bind:this={dialog} aria-labelledby="songs-title" onclose={() => (query = '')}>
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
              <button onclick={() => choose(song)}>
                <span class="cover">
                  {#if covers[`${artist}, ${song.title}`]}
                    <img
                      src={`https://coverartarchive.org/release-group/${covers[`${artist}, ${song.title}`]}/front-250`}
                      alt=""
                      loading="lazy"
                      onerror={(event) => event.currentTarget.remove()}
                    />
                  {/if}
                </span>
                <span class="title">{song.title}</span>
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

  li button {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    padding-block: 0.375rem;
    border-bottom: 1px solid rgb(255 255 255 / 0.16);
    text-align: left;
  }

  /* Le dégradé reste visible hors ligne ou sans pochette. */
  .cover {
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

  .title {
    flex: 1;
  }

  .tuning {
    flex: none;
    color: var(--cyan);
    font-weight: 750;
  }

  .results p {
    padding-top: 1rem;
  }
</style>
