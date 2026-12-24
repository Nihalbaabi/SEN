import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/utils/cn'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.99]',
  {
    variants: {
      variant: {
        default: 'bg-navy-900 text-white hover:bg-navy-800 shadow-sm',
        ocean: 'bg-ocean-600 text-white hover:bg-ocean-700 shadow-sm',
        safe: 'bg-safe-700 text-white hover:bg-green-800 shadow-sm',
        caution: 'bg-caution-500 text-slate-950 hover:bg-amber-600 shadow-sm',
        danger: 'bg-danger-600 text-white hover:bg-danger-700 shadow-sm',
        outline: 'border-2 border-slate-300 bg-white text-slate-900 hover:bg-slate-50',
        ghost: 'text-slate-700 hover:bg-slate-200/70',
      },
      size: {
        default: 'min-h-12 px-5 py-2.5',
        sm: 'min-h-10 px-3.5 py-1.5 text-sm rounded-lg',
        lg: 'min-h-14 px-6 py-3.5 text-lg rounded-2xl',
        icon: 'h-11 w-11 rounded-xl',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
)
Button.displayName = 'Button'
