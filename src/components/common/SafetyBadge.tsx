import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react'
import type { SafetyLevel } from '@/types/navigation'
import { cn } from '@/utils/cn'
import { safetyLevelMeta } from '@/utils/formatters'

export function SafetyIcon({
  level,
  className = 'h-5 w-5',
}: {
  level: SafetyLevel
  className?: string
}) {
  switch (level) {
    case 'SAFE':
      return <CheckCircle2 className={className} aria-hidden="true" />
    case 'CAUTION':
      return <AlertTriangle className={className} aria-hidden="true" />
    case 'DANGER':
      return <ShieldAlert className={className} aria-hidden="true" />
    case 'UNKNOWN':
    default:
      return <HelpCircle className={className} aria-hidden="true" />
  }
}

export function SafetyBadge({
  level,
  labelOverride,
  className,
}: {
  level: SafetyLevel
  labelOverride?: string
  className?: string
}) {
  const meta = safetyLevelMeta(level)
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wide shadow-xs',
        meta.pillClass,
        className
      )}
    >
      <SafetyIcon level={level} className="h-3.5 w-3.5" />
      {labelOverride ?? meta.shortLabel}
    </span>
  )
}
