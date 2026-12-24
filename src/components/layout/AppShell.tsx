import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  Bell,
  Compass,
  Home,
  LogOut,
  Map,
  Route,
  ShieldCheck,
  Sun,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { APP_CONFIG } from '@/config/appConfig'
import { useAuth } from '@/services/auth/authContext'
import { useNavigationData } from '@/hooks/useNavigationData'
import { cn } from '@/utils/cn'
import { NaviQLogo } from './NaviQLogo'
import { DemoModeBanner } from './DemoModeBanner'

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/map', label: 'Map', icon: Map },
  { to: '/routes', label: 'Routes', icon: Route },
  { to: '/alerts', label: 'Alerts', icon: Bell },
]

export function AppShell({ children }: { children: ReactNode }) {
  const {
    snapshot,
    outdoorContrast,
    setOutdoorContrast,
    soundAlertsEnabled,
    setSoundAlertsEnabled,
  } = useNavigationData()
  const { user, adminSession, switchRole, loginDemoAdmin, logoutActive } = useAuth()
  const location = useLocation()
  const isMapFullBleed = location.pathname === '/map'
  const unreadCount = snapshot.alerts.filter((a) => !a.read).length
  const isOnline = snapshot.boat.connection_status === 'ONLINE'

  return (
    <div className="flex min-h-dvh bg-[#F1F5F9]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-navy-900 text-white lg:flex">
        <div className="border-b border-white/10 p-5">
          <NaviQLogo />
        </div>

        <div className="mx-4 mt-4 rounded-xl bg-navy-800/90 p-3 ring-1 ring-white/10">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-200">
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>{APP_CONFIG.harbourName}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="font-bold text-white">Boat {snapshot.boat.boat_id}</span>
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold',
                isOnline ? 'bg-green-500/20 text-green-300' : 'bg-red-500/25 text-red-200'
              )}
            >
              {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>

        <nav className="mt-5 flex-1 space-y-1.5 px-3" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex min-h-12 items-center justify-between rounded-xl px-4 text-base font-semibold transition-colors',
                  isActive
                    ? 'bg-ocean-600 text-white shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                )
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {label}
              </span>
              {label === 'Alerts' && unreadCount > 0 && (
                <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-danger-600 px-1.5 py-0.5 text-xs font-extrabold text-white">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setOutdoorContrast(!outdoorContrast)}
              className={cn(
                'flex min-h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer',
                outdoorContrast
                  ? 'border-amber-300 bg-amber-400 text-slate-950'
                  : 'border-white/20 bg-white/5 text-slate-100 hover:bg-white/15'
              )}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              {outdoorContrast ? 'Sun: ON' : 'Sunlight'}
            </button>
            <button
              type="button"
              onClick={() => setSoundAlertsEnabled(!soundAlertsEnabled)}
              className={cn(
                'flex min-h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer',
                soundAlertsEnabled
                  ? 'border-sky-300 bg-ocean-600 text-white'
                  : 'border-white/20 bg-white/5 text-slate-100 hover:bg-white/15'
              )}
            >
              {soundAlertsEnabled ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
              {soundAlertsEnabled ? 'Sound ON' : 'Sound OFF'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => (adminSession ? switchRole('ADMIN') : loginDemoAdmin())}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-indigo-400/50 bg-indigo-500/20 text-xs font-bold text-indigo-100 hover:bg-indigo-500/30 cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {adminSession ? 'Switch to Admin Session' : 'Open Admin Session'}
          </button>

          {user && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2 text-xs">
              <div className="min-w-0">
                <p className="truncate font-bold text-white">{user.displayName}</p>
                <p className="truncate text-slate-300">
                  {user.isDemo ? 'Fisherman Demo' : 'Fisherman (Firebase)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => logoutActive()}
                aria-label="Sign out fisherman session"
                title="Sign out"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between bg-navy-900 px-3 py-2.5 text-white shadow-sm lg:hidden">
          <NaviQLogo />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOutdoorContrast(!outdoorContrast)}
              aria-label="Toggle high contrast sunlight mode"
              title="Sunlight Mode"
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-xl border cursor-pointer',
                outdoorContrast
                  ? 'border-amber-300 bg-amber-400 text-slate-950'
                  : 'border-white/20 bg-white/10 text-white'
              )}
            >
              <Sun className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => (adminSession ? switchRole('ADMIN') : loginDemoAdmin())}
              aria-label="Open admin session"
              title="Admin Session"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-400/50 bg-indigo-500/25 text-indigo-100 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => logoutActive()}
              aria-label="Sign out"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Persistent Demo Mode Banner & Scenario Switcher */}
        <DemoModeBanner />

        <main
          className={cn(
            'flex-1',
            isMapFullBleed
              ? 'relative pb-18 lg:pb-0'
              : 'mx-auto w-full max-w-6xl px-3.5 py-4 pb-24 sm:px-6 sm:py-6 lg:pb-8'
          )}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-300 bg-white shadow-[0_-4px_12px_rgba(10,25,47,0.08)] lg:hidden"
      >
        <div className="grid grid-cols-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors',
                  isActive ? 'text-ocean-700' : 'text-slate-600'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex h-8 w-12 items-center justify-center rounded-full',
                      isActive && 'bg-ocean-100'
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>{label}</span>
                  {label === 'Alerts' && unreadCount > 0 && (
                    <span className="absolute right-2.5 top-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-extrabold text-white">
                      {unreadCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
