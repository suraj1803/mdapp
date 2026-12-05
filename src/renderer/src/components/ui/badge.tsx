import type { HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-none transition-colors',
  {
    variants: {
      variant: {
        default: 'border-zinc-700/70 bg-zinc-800/90 text-zinc-200',
        secondary: 'border-transparent bg-zinc-800/70 text-zinc-300',
        outline: 'border-zinc-800 bg-transparent text-zinc-400'
      }
    },
    defaultVariants: {
      variant: 'secondary'
    }
  }
)

interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
