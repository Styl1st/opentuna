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

<p class="title" aria-live="polite">{title}</p>
<p class="detail">{detail}</p>

<style>
  .title {
    font-size: clamp(1.625rem, 7.5vw, 2.75rem);
    font-weight: 800;
    font-stretch: 120%;
    line-height: 1.1;
  }

  .detail {
    margin-top: 0.25rem;
  }

  @media (orientation: landscape) and (max-height: 500px) {
    .title {
      font-size: 1.375rem;
    }
  }
</style>
