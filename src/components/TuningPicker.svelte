<script lang="ts">
  import type { TuningFamily } from '../lib/tunings'

  interface Props {
    families: TuningFamily[]
    selected: string
    onselect: (id: string) => void
  }
  let { families, selected, onselect }: Props = $props()
</script>

<fieldset>
  <legend class="visually-hidden">Accordage</legend>
  {#each families as family}
    <div class="family">
      <span class="name" aria-hidden="true">{family.name}</span>
      <div class="options">
        {#each family.tunings as tuning}
          <label>
            <input
              class="visually-hidden"
              type="radio"
              name="tuning"
              value={tuning.id}
              checked={tuning.id === selected}
              aria-label={tuning.name}
              onchange={() => onselect(tuning.id)}
            />
            <span>{tuning.short}</span>
          </label>
        {/each}
      </div>
    </div>
  {/each}
</fieldset>

<style>
  fieldset {
    display: grid;
    padding: 0;
    border: 0;
  }

  .family {
    display: grid;
    grid-template-columns: 5rem minmax(0, 1fr);
    align-items: center;
  }

  .options {
    display: flex;
  }

  label {
    position: relative;
    display: grid;
    place-items: center;
    min-width: 2.75rem;
    min-height: 2.75rem;
    padding-inline: 0.5rem;
    border-radius: 999px;
    font-weight: 750;
    cursor: pointer;
    touch-action: manipulation;
  }

  label:has(:checked) {
    background: var(--ink);
    color: var(--on-ink);
  }

  label:has(:focus-visible) {
    outline: 3px solid currentColor;
    outline-offset: 2px;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
