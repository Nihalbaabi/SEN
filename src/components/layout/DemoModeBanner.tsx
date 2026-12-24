import { FlaskConical } from 'lucide-react'
import { useNavigationData } from '@/hooks/useNavigationData'
import { DemoScenarioPicker } from '@/components/common/DemoScenarioPicker'

export function DemoModeBanner() {
  const { snapshot } = useNavigationData()
  if (!snapshot.isSimulated) return null

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/40 bg-[#13223D] px-3 py-1 text-amber-100 sm:px-5"
    >
      <div className="flex items-center gap-2 text-xs font-semibold">
        <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950">
          <FlaskConical className="h-3 w-3" aria-hidden="true" />
          Demo
        </span>
        <span className="hidden text-slate-200 sm:inline">
          Simulated data · Not for real navigation
        </span>
      </div>
      <DemoScenarioPicker compact />
    </div>
  )
}
