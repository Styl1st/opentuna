import { WINDOW_SIZE, createPitchDetector } from './pitch'

export const READ_INTERVAL_MS = 40

const CHIME_SECONDS = 0.6

export interface Listener {
  stop: () => void
  /** Joue deux notes montantes, sans que l'accordeur les prenne pour une corde. */
  chime: () => void
}

/**
 * Écoute le micro et appelle `onPitch` à intervalle régulier.
 * À lancer depuis un clic : iOS bloque l'audio sinon. Rejette si le micro est refusé.
 */
export async function listen(
  onPitch: (frequency: number | null) => void,
  onEnded: () => void,
): Promise<Listener> {
  const context = new AudioContext()
  let stream: MediaStream
  try {
    // Ces traitements sont faits pour la voix et déforment le son d'une corde.
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    })
  } catch (error) {
    void context.close()
    throw error
  }

  // Sans clic, certains navigateurs laissent l'audio en pause : mieux vaut un échec qu'un accordeur sourd.
  const running = await Promise.race([
    context.resume().then(() => true),
    new Promise<false>((resolve) => setTimeout(resolve, 1500, false)),
  ])
  if (!running) {
    stream.getTracks().forEach((track) => track.stop())
    void context.close()
    throw new Error('Audio en pause')
  }

  const listener = analyse(context, context.createMediaStreamSource(stream), onPitch)
  const [track] = stream.getAudioTracks()
  track.addEventListener('ended', onEnded)
  return {
    ...listener,
    stop: () => {
      track.stop()
      listener.stop()
    },
  }
}

/** Mesure la hauteur d'une source audio à intervalle régulier. L'arrêt ferme le contexte. */
export function analyse(
  context: AudioContext,
  source: AudioNode,
  onPitch: (frequency: number | null) => void,
): Listener {
  const analyser = new AnalyserNode(context, { fftSize: WINDOW_SIZE })
  source.connect(analyser)

  const samples = new Float32Array(WINDOW_SIZE)
  const detect = createPitchDetector()
  let deafUntil = 0
  const timer = setInterval(() => {
    // iOS suspend l'audio lors d'un appel ou d'un changement d'app.
    if (context.state !== 'running') {
      context.resume().catch(() => {})
      return onPitch(null)
    }
    if (context.currentTime < deafUntil) return
    analyser.getFloatTimeDomainData(samples)
    onPitch(detect(samples, context.sampleRate))
  }, READ_INTERVAL_MS)

  const chime = () => {
    const now = context.currentTime
    // La fenêtre d'analyse doit aussi se vider du son joué.
    deafUntil = now + CHIME_SECONDS + WINDOW_SIZE / context.sampleRate
    ;[1318.5, 1975.5].forEach((frequency, i) => {
      const start = now + i * 0.12
      const volume = new GainNode(context, { gain: 0 })
      volume.gain.setValueAtTime(0, start)
      volume.gain.linearRampToValueAtTime(0.35, start + 0.01)
      volume.gain.exponentialRampToValueAtTime(0.001, now + CHIME_SECONDS)
      const tone = new OscillatorNode(context, { frequency })
      tone.connect(volume).connect(context.destination)
      tone.start(start)
      tone.stop(now + CHIME_SECONDS)
    })
  }

  return {
    chime,
    stop: () => {
      clearInterval(timer)
      void context.close()
    },
  }
}

export function microphoneErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError')
    return 'Le micro est bloqué. Autorise-le pour ce site dans les réglages du navigateur, puis réessaie.'
  if (name === 'NotFoundError') return 'Aucun micro trouvé. Branche-en un, puis réessaie.'
  if (name === 'NotReadableError')
    return 'Le micro est déjà utilisé par une autre application. Ferme-la, puis réessaie.'
  return "Ce navigateur ne donne pas accès au micro. Ouvre la page dans Safari, Chrome ou Firefox, avec une adresse en https."
}
