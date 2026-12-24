import { FlaskConical } from 'lucide-react'
import { DEMO_SCENARIOS, type DemoScenarioId } from '@/types/navigation'
import { useNavigationData } from '@/hooks/useNavigationData'
import { cn } from '@/utils/cn'

export function DemoScenarioPicker({
  compact = false,
  className,
}: {
  compact?: boolean
  className?: string
}) {
  const { snapshot, setScenario } = useNavigationData()

  if (compact) {
    return (
      <label className={cn('inline-flex items-center gap-2 text-xs font-bold', className)}>
        <FlaskConical className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
        <span className="sr-only">Choose demo scenario</span>
        <select
          aria-label="Choose demo scenario"
          value={snapshot.scenario}
          onChange={(e) => setScenario(e.target.value as DemoScenarioId)}
          className="h-9 rounded-lg border border-amber-400/60 bg-navy-800 px-2.5 pr-7 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
        >
          {DEMO_SCENARIOS.map((sc) => (
            <option key={sc.id} value={sc.id}>
              {sc.label}
            </option>
          ))}
        </select>
      </label>
    )
  }

  return (
    <div className={cn('rounded-2xl border border-amber-300 bg-amber-50 p-4', className)}>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-5 w-5 text-amber-700" aria-hidden="true" />
          <h3 className="text-sm font-extrabold uppercase tracking-wide text-amber-950">
            Demo Scenario Tester
          </h3>
        </div>
        <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
          Simulated Data
        </span>
      </div>
      <p className="mb-3 text-sm text-amber-950/90">
        Switch conditions below to test how safety warnings, alerts, and map data respond.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {DEMO_SCENARIOS.map((sc) => {
          const active = snapshot.scenario === sc.id
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => setScenario(sc.id)}
              title={sc.description}
              className={cn(
                'min-h-11 rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition-colors cursor-pointer',
                active
                  ? 'border-navy-900 bg-navy-900 text-white shadow-sm'
                  : 'border-amber-300 bg-white text-slate-800 hover:bg-amber-100'
              )}
            >
              <span className="block leading-tight">{sc.shortLabel}</span>
              <span
                className={cn(
                  'mt-0.5 block text-[10px] font-semibold uppercase',
                  active ? 'text-amber-300' : 'text-slate-500'
                )}
              >
                {sc.expectedLevel === 'UNKNOWN' ? 'No Data' : sc.expectedLevel}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
