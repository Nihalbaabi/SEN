import { AlertCircle, Loader2, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function DataStatePanel({
  type,
  title,
  message,
  onRetry,
}: {
  type: 'loading' | 'offline' | 'error'
  title: string
  message: string
  onRetry?: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-8 text-center">
      {type === 'loading' && <Loader2 className="h-10 w-10 animate-spin text-ocean-600" />}
      {type === 'offline' && <WifiOff className="h-10 w-10 text-slate-600" />}
      {type === 'error' && <AlertCircle className="h-10 w-10 text-danger-600" />}
      <h3 className="mt-3 text-lg font-bold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600">{message}</p>
      {onRetry && (
        <Button variant="ocean" size="sm" className="mt-4" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  )
}
