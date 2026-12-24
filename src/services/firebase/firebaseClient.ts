import { initializeApp, getApps, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { getDatabase, type Database } from 'firebase/database'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { APP_CONFIG, isFirebaseConfigured } from '@/config/appConfig'

export interface FirebaseBundle {
  app: FirebaseApp
  auth: Auth
  rtdb: Database
  firestore: Firestore
}

let cachedBundle: FirebaseBundle | null = null

/**
 * Lazily initializes Firebase Web SDK ONLY when valid public env vars exist.
 * Never embeds service-account credentials in frontend code.
 */
export function getFirebaseBundle(): FirebaseBundle | null {
  if (!isFirebaseConfigured()) return null
  if (cachedBundle) return cachedBundle

  const app = getApps().length > 0 ? getApps()[0] : initializeApp(APP_CONFIG.firebase)
  cachedBundle = {
    app,
    auth: getAuth(app),
    rtdb: getDatabase(app),
    firestore: getFirestore(app),
  }
  return cachedBundle
}
