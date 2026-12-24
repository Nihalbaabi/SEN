export type DataMode = 'MOCK' | 'API' | 'FIREBASE'

const rawMode = (import.meta.env.VITE_DATA_MODE || 'MOCK').toUpperCase()
const resolvedMode: DataMode =
  rawMode === 'FIREBASE' ? 'FIREBASE' : rawMode === 'API' ? 'API' : 'MOCK'

export const APP_CONFIG = {
  appName: 'NaviQ',
  subtitle: 'HydroTwin · Fisherman Interface',
  boatId: import.meta.env.VITE_BOAT_ID || 'SEN-07',
  harbourName: import.meta.env.VITE_HARBOUR_NAME || 'Muthalappozhi Harbour',
  harbourRegion: 'Perumathura, Kerala, India',
  dataMode: resolvedMode,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000',
  wsBaseUrl: import.meta.env.VITE_WS_BASE_URL || 'ws://127.0.0.1:8000',
  mapStyleUrl: import.meta.env.VITE_MAP_STYLE_URL || '',
  mapTilerKey: import.meta.env.VITE_MAPTILER_KEY || '',
  mapboxToken: import.meta.env.VITE_MAPBOX_TOKEN || '',
  googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
  preferredMapEngine: (
    (import.meta.env.VITE_MAP_ENGINE || 'auto').toLowerCase() as 'auto' | 'google' | 'maplibre'
  ),
  mapAttribution: '© OpenFreeMap © OpenMapTiles Data from OpenStreetMap',
  // Approximate Muthalappozhi Harbour mouth coordinates (used for initial demo centering only)
  harbourCenter: {
    lng: 76.7825,
    lat: 8.6345,
    zoom: 14.0,
  },
  harbourEntrance: {
    lng: 76.7876,
    lat: 8.6335,
  },
  firebase: {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
    databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  },
  simulationIntervalMs: 3000,
} as const

export function isFirebaseConfigured(): boolean {
  const { apiKey, projectId, databaseURL } = APP_CONFIG.firebase
  return Boolean(apiKey && projectId && databaseURL)
}

export function isGoogleMapsConfigured(): boolean {
  return Boolean(APP_CONFIG.googleMapsApiKey && APP_CONFIG.googleMapsApiKey.trim().length > 10)
}
