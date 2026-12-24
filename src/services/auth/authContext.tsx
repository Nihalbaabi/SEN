import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import { APP_CONFIG, isFirebaseConfigured } from '@/config/appConfig'
import { getFirebaseBundle } from '@/services/firebase/firebaseClient'
import type { UserProfile, UserRole } from '@/types/navigation'

interface AuthContextValue {
  /** Currently active session user (Fisherman OR Admin) */
  user: UserProfile | null
  activeRole: UserRole | null
  /** Independent persisted session slots */
  fishermanSession: UserProfile | null
  adminSession: UserProfile | null
  loading: boolean
  firebaseAvailable: boolean
  loginDemoFisherman: (name?: string) => void
  loginDemoAdmin: (name?: string) => void
  loginWithEmail: (email: string, password: string, role: UserRole) => Promise<void>
  switchRole: (role: UserRole) => void
  logoutActive: () => Promise<void>
  logoutRole: (role: UserRole) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

const FISHERMAN_STORAGE_KEY = 'naviq_session_fisherman'
const ADMIN_STORAGE_KEY = 'naviq_session_admin'
const ACTIVE_ROLE_STORAGE_KEY = 'naviq_active_role'

function readStoredSession(key: string): UserProfile | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw || raw === 'SIGNED_OUT') return null
    return JSON.parse(raw) as UserProfile
  } catch {
    return null
  }
}

function writeStoredSession(key: string, value: UserProfile | null) {
  try {
    localStorage.setItem(key, value ? JSON.stringify(value) : 'SIGNED_OUT')
  } catch {
    // ignore storage failures
  }
}

function createDemoFisherman(name?: string): UserProfile {
  return {
    uid: 'demo-fisherman-sen07',
    displayName: name?.trim() || 'Fisherman (SEN-07)',
    email: 'fisherman@naviq-harbour.local',
    boatId: APP_CONFIG.boatId,
    role: 'FISHERMAN',
    isDemo: true,
    signedInAt: new Date().toISOString(),
  }
}

function createDemoAdmin(name?: string): UserProfile {
  return {
    uid: 'demo-admin-harbour',
    displayName: name?.trim() || 'Harbour Admin',
    email: 'admin@naviq-harbour.local',
    boatId: APP_CONFIG.boatId,
    role: 'ADMIN',
    isDemo: true,
    signedInAt: new Date().toISOString(),
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [fishermanSession, setFishermanSession] = useState<UserProfile | null>(() => {
    const raw = (() => {
      try {
        return localStorage.getItem(FISHERMAN_STORAGE_KEY)
      } catch {
        return null
      }
    })()
    if (raw === 'SIGNED_OUT') return null
    return readStoredSession(FISHERMAN_STORAGE_KEY) ?? createDemoFisherman()
  })

  const [adminSession, setAdminSession] = useState<UserProfile | null>(() =>
    readStoredSession(ADMIN_STORAGE_KEY)
  )

  const [activeRole, setActiveRole] = useState<UserRole | null>(() => {
    try {
      const savedRole = localStorage.getItem(ACTIVE_ROLE_STORAGE_KEY)
      if (savedRole === 'ADMIN' && readStoredSession(ADMIN_STORAGE_KEY)) return 'ADMIN'
      if (savedRole === 'FISHERMAN' && localStorage.getItem(FISHERMAN_STORAGE_KEY) !== 'SIGNED_OUT') {
        return 'FISHERMAN'
      }
      if (localStorage.getItem(FISHERMAN_STORAGE_KEY) === 'SIGNED_OUT') return null
    } catch {
      // ignore
    }
    return 'FISHERMAN'
  })

  const [loading, setLoading] = useState(false)
  const firebaseAvailable = isFirebaseConfigured()

  const user =
    activeRole === 'ADMIN'
      ? adminSession
      : activeRole === 'FISHERMAN'
        ? fishermanSession
        : null

  // Keep active role persisted cleanly
  useEffect(() => {
    try {
      if (activeRole) localStorage.setItem(ACTIVE_ROLE_STORAGE_KEY, activeRole)
      else localStorage.removeItem(ACTIVE_ROLE_STORAGE_KEY)
    } catch {
      // ignore
    }
  }, [activeRole])

  // Firebase Auth listener (live mode only; in production use Firebase custom claims for ADMIN role)
  useEffect(() => {
    if (!firebaseAvailable || APP_CONFIG.dataMode !== 'FIREBASE') return
    const bundle = getFirebaseBundle()
    if (!bundle) return

    setLoading(true)
    const unsub = onAuthStateChanged(bundle.auth, async (fbUser) => {
      if (fbUser) {
        const token = await fbUser.getIdTokenResult()
        const role: UserRole = token.claims.admin === true ? 'ADMIN' : 'FISHERMAN'
        const profile: UserProfile = {
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || role,
          email: fbUser.email || '',
          boatId: APP_CONFIG.boatId,
          role,
          isDemo: false,
          signedInAt: new Date().toISOString(),
        }
        if (role === 'ADMIN') {
          setAdminSession(profile)
          writeStoredSession(ADMIN_STORAGE_KEY, profile)
        } else {
          setFishermanSession(profile)
          writeStoredSession(FISHERMAN_STORAGE_KEY, profile)
        }
        setActiveRole(role)
      }
      setLoading(false)
    })
    return () => unsub()
  }, [firebaseAvailable])

  const loginDemoFisherman = (name?: string) => {
    const profile = createDemoFisherman(name)
    setFishermanSession(profile)
    writeStoredSession(FISHERMAN_STORAGE_KEY, profile)
    setActiveRole('FISHERMAN')
  }

  const loginDemoAdmin = (name?: string) => {
    const profile = createDemoAdmin(name)
    setAdminSession(profile)
    writeStoredSession(ADMIN_STORAGE_KEY, profile)
    setActiveRole('ADMIN')
  }

  const loginWithEmail = async (email: string, password: string, role: UserRole) => {
    const bundle = getFirebaseBundle()
    if (!bundle) {
      throw new Error(
        `Firebase Auth is not configured yet. Use Demo ${role === 'ADMIN' ? 'Admin' : 'Fisherman'} Login instead.`
      )
    }
    const cred = await signInWithEmailAndPassword(bundle.auth, email, password)
    const token = await cred.user.getIdTokenResult()
    if (role === 'ADMIN' && token.claims.admin !== true) {
      await firebaseSignOut(bundle.auth)
      throw new Error('This account does not have Admin permission.')
    }
    const profile: UserProfile = {
      uid: cred.user.uid,
      displayName: cred.user.displayName || cred.user.email?.split('@')[0] || role,
      email: cred.user.email || email,
      boatId: APP_CONFIG.boatId,
      role,
      isDemo: false,
      signedInAt: new Date().toISOString(),
    }
    if (role === 'ADMIN') {
      setAdminSession(profile)
      writeStoredSession(ADMIN_STORAGE_KEY, profile)
    } else {
      setFishermanSession(profile)
      writeStoredSession(FISHERMAN_STORAGE_KEY, profile)
    }
    setActiveRole(role)
  }

  const switchRole = (role: UserRole) => {
    if (role === 'ADMIN' && adminSession) {
      setActiveRole('ADMIN')
    } else if (role === 'FISHERMAN' && fishermanSession) {
      setActiveRole('FISHERMAN')
    }
  }

  const logoutRole = async (role: UserRole) => {
    const target = role === 'ADMIN' ? adminSession : fishermanSession
    if (firebaseAvailable && target && !target.isDemo) {
      const bundle = getFirebaseBundle()
      if (bundle) await firebaseSignOut(bundle.auth)
    }
    if (role === 'ADMIN') {
      setAdminSession(null)
      writeStoredSession(ADMIN_STORAGE_KEY, null)
      if (activeRole === 'ADMIN') setActiveRole(null)
    } else {
      setFishermanSession(null)
      writeStoredSession(FISHERMAN_STORAGE_KEY, null)
      if (activeRole === 'FISHERMAN') setActiveRole(null)
    }
  }

  const logoutActive = async () => {
    if (!activeRole) return
    await logoutRole(activeRole)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        activeRole,
        fishermanSession,
        adminSession,
        loading,
        firebaseAvailable,
        loginDemoFisherman,
        loginDemoAdmin,
        loginWithEmail,
        switchRole,
        logoutActive,
        logoutRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
