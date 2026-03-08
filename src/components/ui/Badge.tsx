type Color = 'accent' | 'amber' | 'success' | 'danger' | 'neutral'

interface Props {
  color?: Color
  children: React.ReactNode
  className?: string
}

const colors: Record<Color, string> = {
  accent: 'bg-[var(--accent-muted)] text-[var(--accent)]',
  amber: 'bg-[var(--amber-muted)] text-[var(--amber)]',
  success: 'bg-[var(--success-muted)] text-[var(--success)]',
  danger: 'bg-[var(--danger-muted)] text-[var(--danger)]',
  neutral: 'bg-[var(--surface-2)] text-[var(--text-2)]',
}

export function Badge({ color = 'neutral', children, className = '' }: Props) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[color]} ${className}`}>
      {children}
    </span>
  )
}
