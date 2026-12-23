<script lang="ts">
  import type { Tuner } from '../lib/tuner.svelte'

  let { tuner }: { tuner: Tuner } = $props()

  const lockedNote = $derived(tuner.locked === null ? null : tuner.strings[tuner.locked])
</script>

<section aria-label="Cordes, de la plus grave à la plus aiguë">
  <div class="strings">
    {#each tuner.strings as note, i}
      <button
        class={{ active: tuner.reading?.string === i || tuner.locked === i }}
        aria-pressed={tuner.locked === i}
        aria-label={`${note.french}, corde ${tuner.strings.length - i}${tuner.tuned[i] ? ', accordée' : ''}`}
        onclick={() => tuner.toggleLock(i)}
      >
        <span class="label">{note.label}</span>
        <span class="french">{note.french}</span>
        <svg viewBox="0 0 24 24" class={{ tuned: tuner.tuned[i] }} aria-hidden="true">
          <path d="M5 13l5 5L19 7" />
        </svg>
      </button>
    {/each}
  </div>
  <p>
    {#if lockedNote}
      Corde fixée sur {lockedNote.label}. Touche-la pour revenir en auto.
    {:else}
      Détection auto. Touche une corde pour la fixer.
    {/if}
  </p>
</section>

<style>
  .strings {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 0.375rem;
  }

  button {
    display: grid;
    justify-items: center;
    padding-block: 0.5rem 0.25rem;
    border: 2px solid color-mix(in srgb, currentColor 45%, transparent);
    border-radius: 0.75rem;
  }

  .active {
    border-color: var(--ink);
    background: var(--ink);
    color: var(--on-ink);
  }

  .label {
    font-size: 1.375rem;
    font-weight: 800;
    line-height: 1.1;
  }

  .french {
    font-size: 0.8125rem;
  }

  svg {
    width: 1.125rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 3.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    visibility: hidden;
  }

  .tuned {
    visibility: visible;
  }

  p {
    margin-top: 0.5rem;
    font-size: 0.875rem;
  }
</style>
