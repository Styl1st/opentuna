import { PitchDetector } from 'pitchy'

/** Environ 85 ms de son : assez pour cinq périodes du La grave (55 Hz) d'un drop A. */
export const WINDOW_SIZE = 4096

const MIN_CLARITY = 0.9
const MIN_VOLUME_DB = -55
const MIN_FREQUENCY = 45
const MAX_FREQUENCY = 1000

/** Renvoie une fonction qui donne la fréquence jouée, ou null s'il n'y a pas de note nette. */
export function createPitchDetector() {
  const detector = PitchDetector.forFloat32Array(WINDOW_SIZE)
  detector.minVolumeDecibels = MIN_VOLUME_DB
  return (samples: Float32Array, sampleRate: number): number | null => {
    const [frequency, clarity] = detector.findPitch(samples, sampleRate)
    const isNote =
      clarity >= MIN_CLARITY && frequency >= MIN_FREQUENCY && frequency <= MAX_FREQUENCY
    return isNote ? frequency : null
  }
}
