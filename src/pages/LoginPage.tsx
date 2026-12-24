import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Anchor,
  ArrowRight,
  FlaskConical,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { APP_CONFIG } from '@/config/appConfig'
import { useAuth } from '@/services/auth/authContext'
import type { UserRole } from '@/types/navigation'
import { NaviQLogo } from '@/components/layout/NaviQLogo'
import { Button } from '@/components/ui/button'
import { cn } from '@/utils/cn'

export function LoginPage() {
  const {
    fishermanSession,
    adminSession,
    loginDemoFisherman,
    loginDemoAdmin,
    loginWithEmail,
    switchRole,
    firebaseAvailable,
  } = useAuth()
  const navigate = useNavigate()
  const [selectedRole, setSelectedRole] = useState<UserRole>('FISHERMAN')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleDemoFisherman = () => {
    if (fishermanSession) switchRole('FISHERMAN')
    else loginDemoFisherman('Fisherman (SEN-07)')
    navigate('/', { replace: true })
  }

  const handleDemoAdmin = () => {
    if (adminSession) switchRole('ADMIN')
    else loginDemoAdmin('Harbour Admin')
    navigate('/admin', { replace: true })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await loginWithEmail(email, password, selectedRole)
      navigate(selectedRole === 'ADMIN' ? '/admin' : '/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-navy-900 via-[#0F2A4D] to-ocean-700 p-4">
      <div className="w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="bg-navy-900 px-6 py-6 text-white">
          <NaviQLogo />
          <p className="mt-3 text-sm font-medium text-sky-200">
            {APP_CONFIG.harbourName} · Vessel {APP_CONFIG.boatId}
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight">
            Choose your session to continue
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Fisherman and Admin sessions are stored and managed separately.
          </p>
        </div>

        <div className="space-y-5 p-6">
          {/* Two Distinct Session Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border-2 border-ocean-500 bg-sky-50 p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-ocean-700">
                <Anchor className="h-4 w-4" aria-hidden="true" />
                Fisherman Session
              </div>
              <p className="mt-1.5 text-sm font-medium text-slate-700">
                View live sea safety status, satellite navigation map, safe routes, and alerts.
              </p>
              <Button variant="ocean" className="mt-3 w-full" onClick={handleDemoFisherman}>
                {fishermanSession ? 'Resume Fisherman' : 'Fisherman Demo'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="rounded-2xl border-2 border-indigo-400 bg-indigo-50/80 p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-800">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin Session
              </div>
              <p className="mt-1.5 text-sm font-medium text-slate-700">
                Control <strong>{APP_CONFIG.boatId}</strong> navigation via Firebase, tune
                thresholds, and broadcast alerts.
              </p>
              <Button
                variant="default"
                className="mt-3 w-full bg-indigo-700 hover:bg-indigo-800"
                onClick={handleDemoAdmin}
              >
                {adminSession ? 'Resume Admin' : 'Admin Demo'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
            <FlaskConical className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              Demo Mode uses separate local sessions for testing. Live Firebase mode requires
              verified Email/Password login and server-side custom claims.
            </span>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs font-bold uppercase text-slate-500">
              <span className="bg-white px-3">
                {firebaseAvailable
                  ? 'Or sign in with Firebase'
                  : 'Firebase Login (Not configured)'}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {(['FISHERMAN', 'ADMIN'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedRole(r)}
                  className={cn(
                    'min-h-10 rounded-xl border-2 text-xs font-extrabold cursor-pointer',
                    selectedRole === r
                      ? 'border-navy-900 bg-navy-900 text-white'
                      : 'border-slate-300 bg-white text-slate-700'
                  )}
                >
                  {r === 'FISHERMAN' ? 'Fisherman Account' : 'Admin Account'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3.5 h-5 w-5 text-slate-400" />
                <input
                  type="email"
                  required
                  disabled={!firebaseAvailable}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="min-h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-500/30 disabled:bg-slate-100"
                />
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3.5 h-5 w-5 text-slate-400" />
                <input
                  type="password"
                  required
                  disabled={!firebaseAvailable}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="min-h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-500/30 disabled:bg-slate-100"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
                {error}
              </p>
            )}

            <Button
              type="submit"
              variant="outline"
              className="w-full"
              disabled={!firebaseAvailable || submitting}
            >
              {submitting ? 'Signing in...' : `Sign In as ${selectedRole}`}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
