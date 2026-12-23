import { WINDOW_SIZE, createPitchDetector } from './pitch'

export const READ_INTERVAL_MS = 40

/**
 * Écoute le micro et appelle `onPitch` à intervalle régulier.
 * À lancer depuis un clic : iOS bloque l'audio sinon. Renvoie la fonction d'arrêt.
 */
export async function listen(
  onPitch: (frequency: number | null) => void,
  onEnded: () => void,
): Promise<() => void> {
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

  const analyser = new AnalyserNode(context, { fftSize: WINDOW_SIZE })
  context.createMediaStreamSource(stream).connect(analyser)

  const samples = new Float32Array(WINDOW_SIZE)
  const detect = createPitchDetector()
  const timer = setInterval(() => {
    // iOS suspend l'audio lors d'un appel ou d'un changement d'app.
    if (context.state !== 'running') {
      context.resume().catch(() => {})
      return onPitch(null)
    }
    analyser.getFloatTimeDomainData(samples)
    onPitch(detect(samples, context.sampleRate))
  }, READ_INTERVAL_MS)

  const stop = () => {
    clearInterval(timer)
    stream.getTracks().forEach((track) => track.stop())
    void context.close()
  }
  stream.getAudioTracks()[0].addEventListener('ended', () => {
    stop()
    onEnded()
  })
  return stop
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
