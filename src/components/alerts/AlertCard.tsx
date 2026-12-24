import {
  AlertTriangle,
  Check,
  Clock,
  Info,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import type { SafetyAlert } from '@/types/navigation'
import { Button } from '@/components/ui/button'
import { cn } from '@/utils/cn'
import { formatAge, formatDateTime } from '@/utils/formatters'

export function AlertCard({
  alert,
  onMarkRead,
}: {
  alert: SafetyAlert
  onMarkRead: (id: string) => void
}) {
  const styles =
    alert.severity === 'DANGER'
      ? {
          wrap: 'border-red-500 bg-red-50/70',
          iconWrap: 'bg-red-600 text-white',
          label: 'Danger',
          Icon: ShieldAlert,
        }
      : alert.severity === 'CAUTION'
        ? {
            wrap: 'border-amber-500 bg-amber-50/80',
            iconWrap: 'bg-amber-500 text-slate-950',
            label: 'Caution',
            Icon: AlertTriangle,
          }
        : {
            wrap: 'border-sky-400 bg-sky-50/70',
            iconWrap: 'bg-ocean-600 text-white',
            label: 'Info',
            Icon: Info,
          }

  const Icon = styles.Icon

  return (
    <article
      className={cn(
        'surface-card rounded-2xl border-2 p-4 shadow-xs transition-opacity sm:p-5',
        styles.wrap,
        alert.read && 'opacity-75'
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              'mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
              styles.iconWrap
            )}
          >
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider',
                  styles.iconWrap
                )}
              >
                {styles.label}
              </span>
              {alert.is_simulated && (
                <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                  Demo
                </span>
              )}
              {!alert.read && (
                <span className="rounded-full bg-navy-900 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  New
                </span>
              )}
            </div>
            <h3 className="mt-1.5 text-lg font-extrabold text-slate-900">{alert.title}</h3>
            <p className="mt-1 text-base text-slate-800">{alert.explanation}</p>
          </div>
        </div>

        {!alert.read ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onMarkRead(alert.id)}
            className="shrink-0 self-start border-slate-400"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Mark as read
          </Button>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg bg-white/80 px-2.5 py-1 text-xs font-bold text-slate-600">
            <Check className="h-3.5 w-3.5 text-green-700" aria-hidden="true" />
            Read
          </span>
        )}
      </div>

      <div className="mt-3.5 rounded-xl border border-slate-300/70 bg-white/90 p-3">
        <p className="flex items-start gap-2 text-sm font-bold text-slate-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ocean-700" aria-hidden="true" />
          <span>What to do: {alert.precaution}</span>
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-700">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {formatDateTime(alert.timestamp)} ({formatAge(alert.timestamp)})
        </span>
        {alert.location_label && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {alert.location_label}
          </span>
        )}
      </div>
    </article>
  )
}
