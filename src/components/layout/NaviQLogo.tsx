import { cn } from '@/utils/cn'

export function NaviQLogo({
  compact = false,
  className,
}: {
  compact?: boolean
  className?: string
}) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-ocean-700 shadow-sm ring-1 ring-white/25">
        <svg
          viewBox="0 0 36 36"
          className="h-7 w-7 text-white"
          fill="none"
          aria-hidden="true"
        >
          {/* Compass ring */}
          <circle cx="18" cy="16" r="10.5" stroke="currentColor" strokeWidth="2.4" />
          {/* North pointer */}
          <path d="M18 8.5L21 17H15L18 8.5Z" fill="#38BDF8" />
          <path d="M18 23.5L15 17H21L18 23.5Z" fill="white" />
          {/* Wave accent */}
          <path
            d="M5 29C8.2 26.8 11.4 26.8 14.6 29C17.8 31.2 21 31.2 24.2 29C26.7 27.3 28.8 27.1 31 28.5"
            stroke="#7DD3FC"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold tracking-tight text-white">NaviQ</span>
            <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-200">
              HydroTwin
            </span>
          </div>
          <p className="text-[11px] font-medium text-slate-300">Fisherman Interface</p>
        </div>
      )}
    </div>
  )
}
