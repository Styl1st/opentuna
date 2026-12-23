import { type Listener, analyse } from './microphone'

export interface VirtualGuitar extends Listener {
  /** Fait sonner une corde, ou change sa hauteur pendant qu'elle sonne. */
  play: (frequency: number) => void
}

/** Une corde de synthèse, écoutée par le même détecteur que le micro. À lancer depuis un clic. */
export function createVirtualGuitar(onPitch: (frequency: number | null) => void): VirtualGuitar {
  const context = new AudioContext()
  void context.resume()

  const harmonics = Float32Array.from({ length: 13 }, (_, n) => (n ? 1 / n : 0))
  const string = new OscillatorNode(context, {
    periodicWave: new PeriodicWave(context, { real: new Float32Array(13), imag: harmonics }),
  })
  const volume = new GainNode(context, { gain: 0 })
  string.connect(volume).connect(context.destination)
  string.start()

  return {
    ...analyse(context, volume, onPitch),
    play: (frequency) => {
      const now = context.currentTime
      string.frequency.setTargetAtTime(frequency, now, 0.01)
      volume.gain.cancelScheduledValues(now)
      volume.gain.setTargetAtTime(0.4, now, 0.005)
      volume.gain.setTargetAtTime(0, now + 0.05, 0.9)
    },
  }
}
