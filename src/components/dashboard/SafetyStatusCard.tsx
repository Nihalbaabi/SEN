import { Link } from 'react-router-dom'
import { ArrowRight, Info } from 'lucide-react'
import type { RiskAssessment } from '@/types/navigation'
import { SafetyIcon } from '@/components/common/SafetyBadge'
import { cn } from '@/utils/cn'
import { safetyLevelMeta } from '@/utils/formatters'

export function SafetyStatusCard({ risk }: { risk: RiskAssessment }) {
  const meta = safetyLevelMeta(risk.overall_status)

  const parts = [
    { title: 'Water Depth', comp: risk.depth_risk },
    { title: 'Boat Motion', comp: risk.motion_risk },
    { title: 'Sensor Quality', comp: risk.data_quality },
  ]

  return (
    <section
      aria-label="Current safety status"
      className={cn(
        'surface-card rounded-3xl border-2 p-5 shadow-sm sm:p-6',
        meta.bgClass,
        meta.borderClass
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div
            className={cn(
              'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-sm',
              meta.pillClass
            )}
          >
            <SafetyIcon level={risk.overall_status} className="h-8 w-8" />
          </div>
          <div>
            <p className={cn('text-xs font-extrabold uppercase tracking-wider', meta.textClass)}>
              Safety Check (Calculated)
            </p>
            <h2 className={cn('mt-0.5 text-2xl font-black leading-tight sm:text-3xl', meta.textClass)}>
              {risk.headline}
            </h2>
            <p className="mt-1.5 max-w-2xl text-base font-medium text-slate-900">
              {risk.summary}
            </p>
          </div>
        </div>

        <Link
          to="/alerts"
          className={cn(
            'inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-extrabold transition-opacity hover:opacity-90',
            meta.pillClass
          )}
        >
          Check Alerts
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Sub-checks — clear symbols + text, never color alone */}
      <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
        {parts.map(({ title, comp }) => {
          const pMeta = safetyLevelMeta(comp.level)
          return (
            <div
              key={title}
              className="flex items-start gap-2.5 rounded-2xl border border-slate-300/80 bg-white/90 p-3"
            >
              <span
                className={cn(
                  'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                  pMeta.pillClass
                )}
              >
                <SafetyIcon level={comp.level} className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  {title}
                </p>
                <p className="text-base font-extrabold text-slate-900">{comp.valueLabel}</p>
                <p className="text-xs font-medium text-slate-600">{comp.label}</p>
              </div>
            </div>
          )
        })}
      </div>

      {risk.using_unvalidated_demo_thresholds && (
        <p className="mt-3.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Info className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
          Uses unvalidated demo safety limits for testing only. Always check real sea conditions.
        </p>
      )}
    </section>
  )
}
