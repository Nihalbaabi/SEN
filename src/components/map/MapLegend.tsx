import { useState } from 'react'
import { ChevronDown, ChevronUp, Info, Navigation2 } from 'lucide-react'
import { cn } from '@/utils/cn'

export function MapLegend({
  defaultOpen = true,
  className,
}: {
  defaultOpen?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div
      className={cn(
        'w-56 rounded-2xl border border-white/25 bg-[#0A192F]/90 p-2.5 text-white shadow-xl backdrop-blur-md',
        className
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-sky-200 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
          Legend (Demo Data)
        </span>
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>

      {open && (
        <ul className="mt-2 space-y-1.5 text-[11px] font-semibold text-slate-100">
          <li className="flex items-center gap-2.5">
            <span className="h-2.5 w-7 shrink-0 rounded-full bg-green-500 ring-1 ring-white/80" />
            <span>Recommended route</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="h-0 w-7 shrink-0 border-t-[3px] border-dashed border-sky-400" />
            <span>Alternative route</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="h-3.5 w-7 shrink-0 rounded border-2 border-dashed border-amber-400 bg-amber-400/35" />
            <span>Be careful (Caution)</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span
              className="h-3.5 w-7 shrink-0 rounded border-2 border-red-500"
              style={{
                background:
                  'repeating-linear-gradient(45deg, rgba(239,68,68,0.6) 0 4px, rgba(239,68,68,0.2) 4px 8px)',
              }}
            />
            <span>Danger</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span
              className="h-3.5 w-7 shrink-0 rounded border-2 border-dashed border-orange-400"
              style={{
                background:
                  'repeating-linear-gradient(-45deg, rgba(234,88,12,0.65) 0 3px, rgba(251,146,60,0.2) 3px 6px)',
              }}
            />
            <span>Restricted</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="h-3.5 w-7 shrink-0 rounded border-2 border-dashed border-slate-300 bg-slate-400/40" />
            <span>Information unavailable</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="inline-flex h-4 w-7 shrink-0 items-center justify-center">
              <Navigation2 className="h-4 w-4 fill-sky-500 text-white" />
            </span>
            <span>Your boat (SEN-07)</span>
          </li>
        </ul>
      )}
    </div>
  )
}
