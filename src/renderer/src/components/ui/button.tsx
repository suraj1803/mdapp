import type { ButtonHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-45 cursor-pointer select-none',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--accent-blue)] text-white shadow-xs hover:opacity-90 active:opacity-95',
        secondary:
          'bg-[var(--surface-elevated)] text-[var(--on-surface)] border border-[var(--border-pill)] hover:bg-[var(--surface-hover)]',
        outline:
          'border border-[var(--border-hairline)] bg-transparent text-[var(--on-surface-body)] hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]',
        ghost:
          'text-[var(--on-surface-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]',
        destructive:
          'text-[var(--on-surface-muted)] hover:bg-[var(--accent-red)]/15 hover:text-[var(--accent-red)]'
      },
      size: {
        default: 'h-8 px-3.5 py-1.5',
        sm: 'h-7 px-2.5 text-xs',
        icon: 'h-8 w-8 p-0'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
)

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
