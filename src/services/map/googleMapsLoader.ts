import { APP_CONFIG, isGoogleMapsConfigured } from '@/config/appConfig'

declare global {
  interface Window {
    gm_authFailure?: () => void
    __naviqGoogleMapsCallback?: () => void
  }
}

let loadPromise: Promise<typeof google.maps> | null = null
let authFailed = false
const authFailureListeners = new Set<(message: string) => void>()

export function onGoogleMapsAuthFailure(cb: (message: string) => void): () => void {
  authFailureListeners.add(cb)
  if (authFailed) {
    cb('Google Maps API key authentication failed. Check billing and HTTP referrer restrictions.')
  }
  return () => authFailureListeners.delete(cb)
}

export function hasGoogleMapsAuthFailed(): boolean {
  return authFailed
}

/**
 * Dynamically loads the Google Maps JavaScript API once per session using
 * the modern v3 dynamic library loader (`google.maps.importLibrary`).
 * Uses `v=beta` so the official `maps3d` (Photorealistic 3D Maps) library is available.
 * Never embeds API keys in source code.
 */
export function loadGoogleMapsApi(): Promise<typeof google.maps> {
  if (!isGoogleMapsConfigured()) {
    return Promise.reject(
      new Error('VITE_GOOGLE_MAPS_API_KEY is not configured. Using MapLibre fallback.')
    )
  }

  if (authFailed) {
    return Promise.reject(
      new Error('Google Maps API authentication failed. Check your API key and billing.')
    )
  }

  if (typeof window.google?.maps?.importLibrary === 'function') {
    return Promise.resolve(window.google.maps)
  }

  if (loadPromise) return loadPromise

  loadPromise = new Promise<typeof google.maps>((resolve, reject) => {
    window.gm_authFailure = () => {
      authFailed = true
      const msg =
        'Google Maps API key was rejected. Verify billing is enabled, required APIs are active, and this domain is allowed in key restrictions.'
      authFailureListeners.forEach((fn) => fn(msg))
    }

    const existing = document.getElementById('naviq-google-maps-script')
    if (existing) {
      window.__naviqGoogleMapsCallback = () => {
        if (window.google?.maps) resolve(window.google.maps)
        else reject(new Error('Google Maps script loaded but API namespace is missing.'))
      }
      return
    }

    window.__naviqGoogleMapsCallback = () => {
      if (window.google?.maps) resolve(window.google.maps)
      else reject(new Error('Google Maps script loaded but API namespace is missing.'))
    }

    const script = document.createElement('script')
    script.id = 'naviq-google-maps-script'
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      APP_CONFIG.googleMapsApiKey.trim()
    )}&v=beta&loading=async&callback=__naviqGoogleMapsCallback&libraries=maps,places,marker`
    script.async = true
    script.defer = true
    script.onerror = () => {
      loadPromise = null
      reject(
        new Error('Failed to load Google Maps JavaScript API. Check network connectivity.')
      )
    }

    document.head.appendChild(script)
  })

  return loadPromise
}
