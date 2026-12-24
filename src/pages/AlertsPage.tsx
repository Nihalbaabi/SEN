import { useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { useNavigationData } from '@/hooks/useNavigationData'
import { AlertCard } from '@/components/alerts/AlertCard'
import { Button } from '@/components/ui/button'
import type { AlertSeverity } from '@/types/navigation'
import { cn } from '@/utils/cn'

export function AlertsPage() {
  const { snapshot, markAlertAsRead, markAllAlertsAsRead } = useNavigationData()
  const [filter, setFilter] = useState<'ALL' | AlertSeverity>('ALL')

  const filtered =
    filter === 'ALL'
      ? snapshot.alerts
      : snapshot.alerts.filter((a) => a.severity === filter)

  const unreadCount = snapshot.alerts.filter((a) => !a.read).length

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            <Bell className="h-7 w-7 text-ocean-700" aria-hidden="true" />
            Safety Alerts
          </h1>
          <p className="mt-0.5 text-sm font-medium text-slate-600">
            Clear warnings for boat {snapshot.boat.name} · {unreadCount} unread
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="outline" onClick={markAllAlertsAsRead}>
            <CheckCheck className="h-5 w-5" aria-hidden="true" />
            Mark all as read
          </Button>
        )}
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter alerts by severity">
        {(['ALL', 'DANGER', 'CAUTION', 'INFO'] as const).map((level) => {
          const active = filter === level
          return (
            <button
              key={level}
              type="button"
              onClick={() => setFilter(level)}
              className={cn(
                'min-h-11 rounded-xl border-2 px-4 text-sm font-bold transition-colors cursor-pointer',
                active
                  ? 'border-navy-900 bg-navy-900 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
              )}
            >
              {level === 'ALL'
                ? `All (${snapshot.alerts.length})`
                : level === 'DANGER'
                  ? 'Danger'
                  : level === 'CAUTION'
                    ? 'Caution'
                    : 'Info'}
            </button>
          )
        })}
      </div>

      {/* Alerts List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-lg font-bold text-slate-900">No alerts in this category</p>
            <p className="mt-1 text-sm text-slate-600">
              Try switching the Demo Scenario below to see shallow-water, sensor, or offline alerts.
            </p>
          </div>
        ) : (
          filtered.map((alert) => (
            <AlertCard key={alert.id} alert={alert} onMarkRead={markAlertAsRead} />
          ))
        )}
      </div>
    </div>
  )
}
