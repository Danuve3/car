import type { LucideIcon } from 'lucide-react'
import { Button } from './Button'

interface Props {
  icon: LucideIcon
  title: string
  description?: string
  action?: { label: string; onClick: () => void }
}

export function EmptyState({ icon: Icon, title, description, action }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center gap-4">
      <div className="w-16 h-16 rounded-2xl bg-[var(--surface-2)] flex items-center justify-center">
        <Icon size={28} className="text-[var(--text-3)]" />
      </div>
      <div>
        <p className="font-semibold text-[var(--text)] mb-1">{title}</p>
        {description && <p className="text-sm text-[var(--text-3)]">{description}</p>}
      </div>
      {action && <Button onClick={action.onClick}>{action.label}</Button>}
    </div>
  )
}
