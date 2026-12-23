import '@fontsource-variable/anybody/wdth.css'
import './app.css'
import { mount } from 'svelte'
import App from './App.svelte'

mount(App, { target: document.getElementById('app')! })

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // Sans service worker, l'accordeur marche quand même, mais pas hors ligne.
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}
