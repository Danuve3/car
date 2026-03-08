import { Modal } from './Modal'
import { Button } from './Button'

interface Props {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title?: string
  message?: string
  confirmLabel?: string
}

export function ConfirmDialog({ open, onClose, onConfirm, title = '¿Eliminar registro?', message = 'Esta acción no se puede deshacer.', confirmLabel = 'Eliminar' }: Props) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-[var(--text-2)] mb-6">{message}</p>
      <div className="flex gap-3 justify-end">
        <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button variant="danger" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}
