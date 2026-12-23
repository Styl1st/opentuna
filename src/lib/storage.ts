/** Préférences gardées sur l'appareil. Sans stockage (navigation privée), elles valent pour la visite. */

export function load(key: string): string | null {
  try {
    return localStorage.getItem(`opentuna:${key}`)
  } catch {
    return null
  }
}

export function save(key: string, value: string) {
  try {
    localStorage.setItem(`opentuna:${key}`, value)
  } catch {
    // Rien à faire : le choix reste actif jusqu'à la fermeture.
  }
}
