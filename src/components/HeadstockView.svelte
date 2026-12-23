<script lang="ts">
  import { onDestroy, untrack } from 'svelte'
  import type { Tuner } from '../lib/tuner.svelte'

  /** Guitare dessinée : on touche une corde pour la jouer, puis on tourne sa mécanique. */
  interface Props {
    tuner: Tuner
    play: (frequency: number) => void
  }
  let { tuner, play }: Props = $props()

  const TICK_MS = 40
  const HEIGHT = 176
  const WIDTH = 360

  let selected = $state(0)
  /** Écart de chaque corde avec sa note, en cents. */
  let offsets: number[] = $state([])
  let timer: ReturnType<typeof setInterval> | undefined

  // Un nouvel accordage donne une guitare à nouveau désaccordée.
  $effect.pre(() => {
    offsets = tuner.strings.map(() => (Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 60))
    selected = 0
    untrack(release)
  })

  const pegs = $derived(
    tuner.strings.map((note, i) => {
      const x = 104 + i * 46
      const edge = 42 + i * 8.7
      return {
        note,
        x,
        edge,
        y: 68 + i * 9,
        // La clé paraît plus ou moins large selon son angle.
        width: 5 + 8 * Math.abs(Math.cos(offsets[i] / 12)),
      }
    }),
  )

  function pluck(i: number) {
    selected = i
    // La corde jouée est connue : on évite toute confusion avec sa voisine.
    if (tuner.locked !== i) tuner.toggleLock(i)
    sound()
  }

  function sound() {
    play(tuner.strings[selected].frequency * 2 ** (offsets[selected] / 1200))
  }

  function turn(cents: number) {
    if (tuner.locked !== selected) tuner.toggleLock(selected)
    offsets[selected] = Math.max(-300, Math.min(300, offsets[selected] + cents))
    sound()
  }

  function hold(direction: number) {
    release()
    const start = Date.now()
    turn(direction)
    // Un toucher bref règle finement, un appui long accélère.
    timer = setInterval(() => turn(direction * Math.min(2, 0.4 + (Date.now() - start) / 1000)), TICK_MS)
  }

  function release() {
    clearInterval(timer)
  }

  onDestroy(release)
</script>

{#snippet turnButton(direction: number, label: string)}
  <button
    class="turn"
    onpointerdown={() => hold(direction)}
    onpointerup={release}
    onpointerleave={release}
    onpointercancel={release}
    oncontextmenu={(event) => event.preventDefault()}
    onclick={(event) => event.detail === 0 && turn(direction * 3)}
  >
    {label}
  </button>
{/snippet}

<section aria-label="Guitare de démonstration">
  <div class="guitar">
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
      <defs>
        <linearGradient id="varnish">
          <stop offset="0" stop-color="var(--fuchsia)" />
          <stop offset="1" stop-color="var(--cyan)" />
        </linearGradient>
      </defs>
      <rect class="neck" x="0" y="62" width="74" height="57" />
      <path
        class="head"
        d="M74 60L96 38L342 85Q362 96 352 122Q336 152 286 142Q204 122 134 126Q92 129 74 121Z"
      />
      <rect class="nut" x="70" y="60" width="7" height="61" rx="2" />
      {#each pegs as peg, i}
        <path class="shaft" d={`M${peg.x} ${peg.edge}v-14`} />
        <ellipse
          class={['key', { selected: selected === i }]}
          cx={peg.x}
          cy={peg.edge - 20}
          rx={peg.width}
          ry="11"
        />
        <path
          class={['string', { selected: selected === i }]}
          d={`M0 ${peg.y}H${peg.x}`}
          stroke-width={3.4 - i * 0.45}
        />
        <circle class="post" cx={peg.x} cy={peg.y} r="7" />
      {/each}
    </svg>
    {#each pegs as peg, i}
      <button
        class={['pluck', { selected: selected === i }]}
        style:left={`${((peg.x - 23) / WIDTH) * 100}%`}
        style:width={`${(46 / WIDTH) * 100}%`}
        aria-pressed={selected === i}
        aria-label={`Jouer la corde ${tuner.strings.length - i}, ${peg.note.french}${tuner.tuned[i] ? ', accordée' : ''}`}
        onclick={() => pluck(i)}
      >
        {peg.note.label}{tuner.tuned[i] ? ' ✓' : ''}
      </button>
    {/each}
  </div>

  <div class="turns">
    {@render turnButton(-1, 'Desserrer')}
    {@render turnButton(1, 'Resserrer')}
  </div>
  <p>Touche une corde pour la jouer, puis garde le doigt sur un bouton pour tourner sa mécanique.</p>
</section>

<style>
  .guitar {
    position: relative;
    max-width: 30rem;
    margin-inline: auto;
  }

  svg {
    display: block;
    width: 100%;
  }

  .neck {
    fill: #2a2433;
  }

  .head {
    fill: url(#varnish);
  }

  .nut,
  .post,
  .key {
    fill: var(--white);
    stroke: var(--black);
    stroke-width: 1.5;
  }

  .shaft {
    stroke: #a9a3b5;
    stroke-width: 5;
  }

  .string {
    stroke: #a9a3b5;
  }

  .string.selected {
    stroke: var(--white);
  }

  .key.selected {
    fill: var(--fuchsia);
  }

  .pluck {
    position: absolute;
    inset-block: 0;
    display: grid;
    align-content: end;
    justify-items: center;
    font-size: 0.9375rem;
    font-weight: 800;
    white-space: nowrap;
  }

  .pluck.selected {
    text-decoration: underline;
    text-decoration-thickness: 3px;
    text-underline-offset: 3px;
  }

  .turns {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
    margin-top: 0.75rem;
  }

  .turn {
    min-height: 3.25rem;
    border-radius: 999px;
    background: var(--ink);
    color: var(--on-ink);
    font-weight: 800;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }

  p {
    margin-top: 0.5rem;
    font-size: 0.875rem;
  }
</style>
