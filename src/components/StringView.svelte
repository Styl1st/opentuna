<script lang="ts">
  /** La corde : elle pend quand elle est trop basse, se cambre quand elle est trop haute. */
  interface Props {
    cents: number
    sounding: boolean
    thickness: number
  }
  let { cents, sounding, thickness }: Props = $props()

  const CENTER = 100
  const MAX_BEND = 80
  const POINTS = 48
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

  // La racine carrée grossit les petits écarts, là où se joue la précision.
  const bend = $derived(-Math.sign(cents) * MAX_BEND * Math.sqrt(Math.min(Math.abs(cents) / 50, 1)))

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

<svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
  <line x1="0" y1={CENTER} x2="1000" y2={CENTER} />
  <path d={path} stroke-width={thickness} />
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: clamp(5rem, 18dvh, 14rem);
    fill: none;
    stroke: currentColor;
  }

  line,
  path {
    vector-effect: non-scaling-stroke;
  }

  line {
    stroke-width: 2;
    stroke-dasharray: 2 10;
    opacity: 0.6;
  }
</style>
