import type { HTMLAttributes } from 'react'

interface Props extends HTMLAttributes<HTMLDivElement> {
  glass?: boolean
}

export function Card({ className = '', glass, children, ...props }: Props) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border)] ${glass ? 'bg-[var(--surface)]/80 backdrop-blur-sm' : 'bg-[var(--surface)]'} ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
