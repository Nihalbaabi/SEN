import type { ReactNode } from 'react'
import { ArrowLeftRight, LogOut, ShieldCheck } from 'lucide-react'
import { APP_CONFIG } from '@/config/appConfig'
import { useAuth } from '@/services/auth/authContext'
import { NaviQLogo } from './NaviQLogo'

export function AdminShell({ children }: { children: ReactNode }) {
  const { user, fishermanSession, switchRole, logoutActive } = useAuth()

  return (
    <div className="min-h-dvh bg-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-700 bg-[#0B1220] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <NaviQLogo compact />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black tracking-tight">NaviQ Admin</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-indigo-200 ring-1 ring-indigo-400/40">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Admin Session
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {APP_CONFIG.harbourName} · {user?.displayName || 'Administrator'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (fishermanSession) switchRole('FISHERMAN')
                else logoutActive()
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              {fishermanSession ? 'Switch to Fisherman Session' : 'Open Fisherman Sign-In'}
            </button>
            <button
              type="button"
              onClick={() => logoutActive()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-red-600/90 px-3 text-xs font-bold text-white hover:bg-red-600 cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out Admin
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6">{children}</main>
    </div>
  )
}
