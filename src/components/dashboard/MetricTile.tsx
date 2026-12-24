import type { LucideIcon } from 'lucide-react'
import { cn } from '@/utils/cn'

export function MetricTile({
  icon: Icon,
  label,
  value,
  sublabel,
  tone = 'default',
}: {
  icon: LucideIcon
  label: string
  value: string
  sublabel?: string
  tone?: 'default' | 'safe' | 'caution' | 'danger' | 'ocean'
}) {
  const iconTone: Record<typeof tone, string> = {
    default: 'bg-slate-100 text-slate-700',
    ocean: 'bg-ocean-100 text-ocean-700',
    safe: 'bg-safe-100 text-safe-700',
    caution: 'bg-caution-100 text-caution-700',
    danger: 'bg-danger-100 text-danger-700',
  }

  return (
    <div className="surface-card flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            iconTone[tone]
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
          {label}
        </span>
      </div>
      <p className="mt-3 text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
        {value}
      </p>
      {sublabel && <p className="mt-0.5 text-sm font-medium text-slate-600">{sublabel}</p>}
    </div>
  )
}
