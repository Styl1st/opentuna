/** L'animation est dans index.html, pour s'afficher avant même que ce code arrive. */
const DURATION_MS = 3200
/** Sans réseau, on n'attend pas plus longtemps : l'accordeur marche sans la liste. */
const LONGEST_WAIT_MS = 5500

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export let firstCoversReady = () => {}
const firstCovers = new Promise<void>((resolve) => (firstCoversReady = resolve))

async function play() {
  const intro = document.getElementById('intro')!
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ready = Promise.allSettled([
    // performance.now() part de l'ouverture de la page, comme l'animation.
    wait(still ? 0 : DURATION_MS - performance.now()),
    document.fonts.ready,
    firstCovers,
  ])
  const skipped = new Promise((resolve) => intro.addEventListener('pointerdown', resolve))
  await Promise.race([ready, wait(LONGEST_WAIT_MS), skipped])
  intro.classList.add('done')
  setTimeout(() => intro.remove(), 400)
}

export const introDone = play()
