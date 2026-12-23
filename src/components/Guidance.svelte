<script lang="ts">
  import type { Reading } from '../lib/tuner.svelte'

  interface Props {
    reading: Reading | null
    target: string
    tuned: boolean
    allTuned: boolean
  }
  let { reading, target, tuned, allTuned }: Props = $props()

  const FAR_CENTS = 60
  const CLOSE_CENTS = 15

  const gap = $derived(Math.abs(reading?.cents ?? 0))
  const tooLow = $derived((reading?.cents ?? 0) < 0)
  /** Plus la corde est loin, plus il y a de flèches. */
  const arrows = $derived(gap > FAR_CENTS ? 3 : gap > CLOSE_CENTS ? 2 : 1)

  const title = $derived.by(() => {
    if (!reading) return allTuned ? 'Guitare accordée' : 'Joue une corde'
    if (!reading.inTune) return tooLow ? 'Resserre' : 'Desserre'
    if (!tuned) return 'Laisse sonner'
    return 'Accordée'
  })

  const detail = $derived.by(() => {
    if (!reading) return ''
    if (reading.inTune) {
      if (!tuned) return ''
      return allTuned ? 'Toute la guitare est prête' : 'Passe à une autre corde'
    }
    if (gap > FAR_CENTS) return `Tu joues ${reading.played}, il faut ${tooLow ? 'monter' : 'descendre'} à ${target}`
    if (gap > CLOSE_CENTS) return `La corde est trop ${tooLow ? 'grave' : 'aiguë'}`
    return 'Presque, encore un tout petit peu'
  })
</script>

{#snippet chevrons()}
  <svg class={{ down: !tooLow }} viewBox="0 0 40 60" aria-hidden="true">
    {#each { length: arrows } as _, i}
      <path style:animation-delay={`${i * 130}ms`} d={`M6 ${29 + arrows * 8 - i * 16}l14 -14l14 14`} />
    {/each}
  </svg>
{/snippet}

<div class="guidance">
  {#if reading && !reading.inTune}{@render chevrons()}{/if}
  {#if reading?.inTune && tuned}
    <svg class="check" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="20" />
      <path d="M11 21l6 6l12 -13" />
    </svg>
  {/if}
  <p class="title" aria-live="polite">{title}</p>
  {#if reading && !reading.inTune}{@render chevrons()}{/if}
</div>
<p class="detail">{detail}</p>

<style>
  .guidance {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.875rem;
    min-height: 3.75rem;
  }

  .title {
    font-size: clamp(1.625rem, 7.5vw, 2.75rem);
    font-weight: 800;
    font-stretch: 120%;
    line-height: 1.1;
  }

  .detail {
    margin-top: 0.25rem;
  }

  svg {
    flex: none;
    width: 2.5rem;
    fill: none;
    stroke: var(--fiesta-red);
    stroke-width: 7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .down {
    transform: scaleY(-1);
  }

  .check {
    width: 3rem;
    stroke: var(--on-ink);
    stroke-width: 5;
    animation: pop 420ms cubic-bezier(0.3, 1.6, 0.5, 1);
  }

  .check circle {
    fill: var(--ink);
    stroke: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    .guidance svg:not(.check) path {
      animation: climb 900ms ease-in-out infinite;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .check {
      animation: none;
    }
  }

  @media (orientation: landscape) and (max-height: 500px) {
    .title {
      font-size: 1.375rem;
    }
  }

  @keyframes climb {
    50% {
      opacity: 0.35;
    }
  }

  @keyframes pop {
    from {
      transform: scale(0);
    }
  }
</style>
