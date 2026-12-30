import type { ButtonHTMLAttributes } from 'react'

const VARIANTS = {
  primary:
    'brushed-gold text-ink font-semibold shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_2px_6px_rgb(0_0_0/0.4)] hover:brightness-110',
  secondary: 'border border-gold/60 bg-onyx-deep/60 text-gold-light hover:bg-onyx-raised',
  danger: 'border border-[#ff9b8a]/60 bg-[#5a1a16]/70 text-[#ffd9d1] hover:bg-[#74231d]',
} as const

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS
}

export function Button({ variant = 'secondary', className = '', ...props }: Props) {
  return (
    <button
      type="button"
      className={`min-h-9 rounded-md px-3 py-1.5 text-sm leading-tight transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:brightness-100 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}
