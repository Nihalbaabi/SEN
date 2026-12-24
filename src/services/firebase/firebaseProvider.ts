import { onValue, push, ref, set, type Unsubscribe } from 'firebase/database'
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore'
import { APP_CONFIG } from '@/config/appConfig'
import { evaluateSafetyStatus } from '@/services/safety/safetyEngine'
import type {
  BoatCommandPacket,
  BoatStatus,
  NavigationRoute,
  SafetyAlert,
  SensorMap,
  SensorReading,
} from '@/types/navigation'
import { getFirebaseBundle } from './firebaseClient'

/**
 * Expected Realtime Database paths:
 *   boat/{boatId}/latest                       (telemetry read)
 *   sensors/{boatId}/{GPS-01|DEP-01|IMU-01}/latest (read)
 *   risk/{boatId}/latest                       (read)
 *   commands/{boatId}/latest                   (ADMIN write -> ESP32 SEN-07 reads continuously)
 *   commands/{boatId}/history                  (ADMIN audit log)
 *
 * Expected Firestore collections:
 *   users | alerts | routes | sensor_history | configurations
 *
 * Security note: Only authenticated ADMIN accounts (custom claim admin == true)
 * should be permitted to write to commands/{boatId}/* in Firebase Security Rules.
 */
export const RTDB_PATHS = {
  boat: (boatId = APP_CONFIG.boatId) => `boat/${boatId}/latest`,
  sensor: (sensorId: 'GPS-01' | 'DEP-01' | 'IMU-01', boatId = APP_CONFIG.boatId) =>
    `sensors/${boatId}/${sensorId}/latest`,
  risk: (boatId = APP_CONFIG.boatId) => `risk/${boatId}/latest`,
  commandLatest: (boatId = APP_CONFIG.boatId) => `commands/${boatId}/latest`,
  commandHistory: (boatId = APP_CONFIG.boatId) => `commands/${boatId}/history`,
}

export const FIRESTORE_COLLECTIONS = {
  users: 'users',
  alerts: 'alerts',
  routes: 'routes',
  sensorHistory: 'sensor_history',
  configurations: 'configurations',
} as const

export interface FirebaseLiveCallbacks {
  onBoat: (boat: BoatStatus) => void
  onSensors: (sensors: Partial<SensorMap>) => void
  onAlerts: (alerts: SafetyAlert[]) => void
  onRoutes: (routes: NavigationRoute[]) => void
  onError: (err: Error) => void
}

export function subscribeFirebaseNavigation(
  boatId: string,
  callbacks: FirebaseLiveCallbacks
): () => void {
  const bundle = getFirebaseBundle()
  if (!bundle) {
    callbacks.onError(
      new Error('Firebase is not configured. Set VITE_FIREBASE_* env vars or use MOCK mode.')
    )
    return () => {}
  }

  const unsubscribers: Array<Unsubscribe | (() => void)> = []
  const latestSensors: Partial<SensorMap> = {}

  const boatRef = ref(bundle.rtdb, RTDB_PATHS.boat(boatId))
  unsubscribers.push(
    onValue(
      boatRef,
      (snap) => {
        const val = snap.val() as BoatStatus | null
        if (val) callbacks.onBoat({ ...val, is_simulated: false })
      },
      (err) => callbacks.onError(err)
    )
  )

  ;(['GPS-01', 'DEP-01', 'IMU-01'] as const).forEach((sensorId) => {
    const sRef = ref(bundle.rtdb, RTDB_PATHS.sensor(sensorId, boatId))
    unsubscribers.push(
      onValue(
        sRef,
        (snap) => {
          const val = snap.val() as SensorReading | null
          if (val) {
            latestSensors[sensorId] = { ...val, sensor_id: sensorId, is_simulated: false }
            callbacks.onSensors({ ...latestSensors })
          }
        },
        (err) => callbacks.onError(err)
      )
    )
  })

  const alertsQ = query(
    collection(bundle.firestore, FIRESTORE_COLLECTIONS.alerts),
    orderBy('timestamp', 'desc'),
    limit(25)
  )
  unsubscribers.push(
    onSnapshot(
      alertsQ,
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ ...(d.data() as SafetyAlert), id: d.id, is_simulated: false }))
          .filter((a) => a.boat_id === boatId)
        callbacks.onAlerts(rows)
      },
      (err) => callbacks.onError(err)
    )
  )

  const routesQ = query(collection(bundle.firestore, FIRESTORE_COLLECTIONS.routes), limit(10))
  unsubscribers.push(
    onSnapshot(
      routesQ,
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ ...(d.data() as NavigationRoute), id: d.id, is_simulated: false }))
          .filter((r) => r.boat_id === boatId)
        callbacks.onRoutes(rows)
      },
      (err) => callbacks.onError(err)
    )
  )

  return () => {
    unsubscribers.forEach((unsub) => {
      try {
        unsub()
      } catch {
        // ignore teardown errors
      }
    })
  }
}

export async function markFirebaseAlertRead(alertId: string): Promise<void> {
  const bundle = getFirebaseBundle()
  if (!bundle) return
  await updateDoc(doc(bundle.firestore, FIRESTORE_COLLECTIONS.alerts, alertId), { read: true })
}

/**
 * Writes a navigation control command packet from the Admin session to Firebase RTDB.
 * The ESP32 onboard SEN-07 continuously listens to `commands/{boatId}/latest`
 * and executes throttle, steering, mode, and E-stop actions.
 */
export async function sendFirebaseBoatCommand(
  packet: Omit<BoatCommandPacket, 'delivery_status'>
): Promise<boolean> {
  const bundle = getFirebaseBundle()
  if (!bundle) return false

  const latestRef = ref(bundle.rtdb, RTDB_PATHS.commandLatest(packet.boat_id))
  const historyRef = ref(bundle.rtdb, RTDB_PATHS.commandHistory(packet.boat_id))

  await set(latestRef, packet)
  await push(historyRef, packet)
  return true
}

export { evaluateSafetyStatus }
