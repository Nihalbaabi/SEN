import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/utils/cn'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase border',
  {
    variants: {
      variant: {
        neutral: 'bg-slate-100 text-slate-800 border-slate-300',
        ocean: 'bg-ocean-100 text-ocean-700 border-sky-300',
        safe: 'bg-safe-100 text-safe-700 border-green-400',
        caution: 'bg-caution-100 text-caution-700 border-amber-400',
        danger: 'bg-danger-100 text-danger-700 border-red-400',
        navy: 'bg-navy-900 text-white border-navy-800',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
