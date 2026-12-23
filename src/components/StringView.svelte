<script lang="ts">
  import type { Reading } from '../lib/tuner.svelte'

  /** La corde et sa bulle : elles pendent sous la cible si la note est trop basse, passent au-dessus sinon. */
  interface Props {
    reading: Reading | null
    tuned: boolean
    sounding: boolean
    thickness: number
  }
  let { reading, tuned, sounding, thickness }: Props = $props()

  const CENTER = 100
  const MAX_BEND = 72
  const POINTS = 48
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

  const cents = $derived(reading?.cents ?? 0)
  const gap = $derived(Math.round(Math.abs(cents)))
  // L'exposant grossit les petits écarts, là où se joue la précision.
  const bend = $derived(-Math.sign(cents) * MAX_BEND * Math.min(Math.abs(cents) / 50, 1) ** 0.75)

  let shownBend = $state(0)
  let vibration = $state(0)
  let time = $state(0)

  $effect(() => {
    let frame = requestAnimationFrame(function animate(now) {
      time = now
      shownBend += (bend - shownBend) * 0.18
      vibration += ((sounding && !reducedMotion ? 5 : 0) - vibration) * 0.12
      frame = requestAnimationFrame(animate)
    })
    return () => cancelAnimationFrame(frame)
  })

  const path = $derived.by(() => {
    let d = ''
    for (let i = 0; i <= POINTS; i++) {
      const x = i / POINTS
      const curve = shownBend * 4 * x * (1 - x)
      const wave = vibration * Math.sin(3 * Math.PI * x) * Math.sin(time / 18)
      d += `${i ? 'L' : 'M'}${(x * 1000).toFixed(1)} ${(CENTER + curve + wave).toFixed(2)}`
    }
    return d
  })
</script>

<div class="view" aria-hidden="true">
  <svg class="string" viewBox="0 0 1000 200" preserveAspectRatio="none">
    <line x1="0" y1={CENTER} x2="1000" y2={CENTER} />
    <path d={path} stroke-width={thickness} />
  </svg>
  {#if reading}
    <div class="target"></div>
    <div
      class={['bubble', { 'in-tune': reading.inTune, high: cents > 0 }]}
      style:top={`${((CENTER + shownBend) / (2 * CENTER)) * 100}%`}
    >
      {#if reading.inTune && tuned}
        <svg class="check" viewBox="0 0 40 40"><path d="M9 21l8 8l15 -17" /></svg>
      {:else if reading.inTune}
        {gap}
      {:else}
        {#if cents < 0}<svg class="arrow" viewBox="0 0 24 12"><path d="M4 10l8 -7l8 7" /></svg>{/if}
        {gap > 99 ? '99+' : gap}
        {#if cents > 0}<svg class="arrow" viewBox="0 0 24 12"><path d="M4 2l8 7l8 -7" /></svg>{/if}
      {/if}
    </div>
  {/if}
</div>

<style>
  .view {
    position: relative;
    height: clamp(8.5rem, 22dvh, 19rem);
  }

  svg {
    display: block;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .string {
    width: 100%;
    height: 100%;
    stroke-linecap: butt;
  }

  .string * {
    vector-effect: non-scaling-stroke;
  }

  .target,
  .bubble {
    position: absolute;
    left: 50%;
    border-radius: 50%;
    transform: translate(-50%, -50%);
  }

  .target {
    top: 50%;
    width: 5.5rem;
    height: 5.5rem;
    border: 3px dashed currentColor;
  }

  .bubble {
    display: grid;
    place-content: center;
    justify-items: center;
    width: 4rem;
    height: 4rem;
    background: var(--cyan);
    color: var(--black);
    font-size: 1.375rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
  }

  .bubble.high {
    background: var(--fuchsia);
  }

  .bubble.in-tune {
    background: var(--ink);
    color: var(--on-ink);
  }

  .arrow {
    width: 1.5rem;
    stroke-width: 4;
  }

  .check {
    width: 2.75rem;
    stroke-width: 5;
    animation: pop 420ms cubic-bezier(0.3, 1.6, 0.5, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    .check {
      animation: none;
    }
  }

  @keyframes pop {
    from {
      transform: scale(0);
    }
  }

  line {
    stroke-width: 2;
    stroke-dasharray: 2 10;
    opacity: 0.6;
  }
</style>
