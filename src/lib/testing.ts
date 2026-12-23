/** Imite une corde pincée : harmoniques un peu fausses, son qui s'éteint, fondamentale faible. */
export function pluck(frequency: number, sampleRate: number, seconds: number): Float32Array<ArrayBuffer> {
  const INHARMONICITY = 0.00005
  const samples = new Float32Array(Math.round(sampleRate * seconds))
  for (let n = 1; n <= 12; n++) {
    const partial = n * frequency * Math.sqrt(1 + INHARMONICITY * n * n)
    if (partial > sampleRate / 2) break
    // Le micro d'un téléphone capte mal les graves.
    const level = (n === 1 && frequency < 150 ? 0.15 : 1 / n) * 0.2
    for (let i = 0; i < samples.length; i++) {
      const t = i / sampleRate
      samples[i] += level * Math.exp(-t * (0.6 + 0.25 * n)) * Math.sin(2 * Math.PI * partial * t + n)
    }
  }
  return samples
}
