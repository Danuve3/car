import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, Upload, Scan, X, ArrowLeft, Save, FileText } from 'lucide-react'
import { v4 as uuid } from 'uuid'
import { db } from '../db'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { MAINTENANCE_LABELS, type MaintenanceType, type Attachment } from '../types'
import { ocrDocument } from '../lib/ocr'

const TYPES = Object.entries(MAINTENANCE_LABELS) as [MaintenanceType, string][]

export default function MaintenanceForm() {
  const navigate = useNavigate()
  const vehicle = useLiveQuery(() => db.vehicle.toCollection().first())
  const cameraRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState({
    type: 'cambio_aceite' as MaintenanceType,
    date: new Date().toISOString().slice(0, 10),
    odometer: vehicle?.currentOdometer ?? 0,
    cost: '',
    provider: '',
    notes: '',
    nextDueDate: '',
    nextDueOdometer: '',
  })
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [ocrText, setOcrText] = useState('')
  const [ocrLoading, setOcrLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  function set(key: string, value: unknown) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function addFile(file: File) {
    const isImage = file.type.startsWith('image/')
    const isPDF = file.type === 'application/pdf'
    if (!isImage && !isPDF) { toast.error('Formato no soportado'); return }
    const att: Attachment = {
      id: uuid(), name: file.name,
      type: isImage ? 'image' : 'pdf',
      data: file, size: file.size, createdAt: new Date(),
    }
    setAttachments((a) => [...a, att])
  }

  async function runOCR(att: Attachment) {
    if (att.type !== 'image') { toast.error('El OCR solo funciona con imágenes'); return }
    setOcrLoading(true)
    try {
      const file = new File([att.data], att.name, { type: att.data.type })
      const text = await ocrDocument(file)
      setOcrText(text)
      toast.success('Texto reconocido. Revisa y copia lo que necesites.')
    } catch {
      toast.error('Error en el reconocimiento')
    } finally {
      setOcrLoading(false)
    }
  }

  async function save() {
    if (!form.type || !form.date || !form.odometer) {
      toast.error('Completa los campos obligatorios')
      return
    }
    setSaving(true)
    try {
      const now = new Date()
      await db.maintenanceRecords.add({
        type: form.type,
        date: new Date(form.date),
        odometer: +form.odometer,
        cost: form.cost ? +form.cost : undefined,
        provider: form.provider || undefined,
        notes: form.notes || undefined,
        nextDueDate: form.nextDueDate ? new Date(form.nextDueDate) : undefined,
        nextDueOdometer: form.nextDueOdometer ? +form.nextDueOdometer : undefined,
        attachments,
        createdAt: now,
        updatedAt: now,
      })
      // Actualizar odómetro si es mayor
      if (vehicle && +form.odometer > vehicle.currentOdometer) {
        await db.vehicle.update(vehicle.id!, { currentOdometer: +form.odometer, updatedAt: now })
      }
      toast.success('Registro guardado')
      navigate('/mantenimiento')
    } catch {
      toast.error('Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="px-4 py-5 max-w-lg mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl bg-[var(--surface-2)] text-[var(--text-2)]">
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-xl font-bold">Nuevo registro</h1>
      </div>

      <Card className="p-5 space-y-4">
        <div>
          <label className="text-xs text-[var(--text-3)] block mb-1">Tipo *</label>
          <select value={form.type} onChange={(e) => set('type', e.target.value)}>
            {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Fecha *</label>
            <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Kilómetros *</label>
            <input type="number" value={form.odometer} onChange={(e) => set('odometer', e.target.value)} min={0} />
          </div>
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Coste (€)</label>
            <input type="number" value={form.cost} onChange={(e) => set('cost', e.target.value)} min={0} step="0.01" placeholder="0.00" />
          </div>
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Taller / Proveedor</label>
            <input value={form.provider} onChange={(e) => set('provider', e.target.value)} placeholder="Nombre del taller" />
          </div>
        </div>
        <div>
          <label className="text-xs text-[var(--text-3)] block mb-1">Notas</label>
          <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={3} placeholder="Anotaciones adicionales..." className="resize-none" />
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="text-xs font-semibold text-[var(--text-2)] uppercase tracking-wider">Próxima revisión</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Fecha</label>
            <input type="date" value={form.nextDueDate} onChange={(e) => set('nextDueDate', e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Kilómetros</label>
            <input type="number" value={form.nextDueOdometer} onChange={(e) => set('nextDueOdometer', e.target.value)} min={0} placeholder="km" />
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="text-xs font-semibold text-[var(--text-2)] uppercase tracking-wider">Adjuntos</h2>
        <div className="flex gap-2">
          <button onClick={() => cameraRef.current?.click()} className="flex-1 py-3 border border-dashed border-[var(--border-2)] rounded-xl flex flex-col items-center gap-1 text-[var(--text-3)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors text-sm">
            <Camera size={20} />
            Foto
          </button>
          <button onClick={() => fileRef.current?.click()} className="flex-1 py-3 border border-dashed border-[var(--border-2)] rounded-xl flex flex-col items-center gap-1 text-[var(--text-3)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors text-sm">
            <Upload size={20} />
            Archivo
          </button>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => e.target.files?.[0] && addFile(e.target.files[0])} />
          <input ref={fileRef} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => e.target.files?.[0] && addFile(e.target.files[0])} />
        </div>

        {attachments.length > 0 && (
          <div className="space-y-2">
            {attachments.map((att) => (
              <div key={att.id} className="flex items-center gap-3 p-3 bg-[var(--surface-2)] rounded-xl">
                {att.type === 'image' ? (
                  <img src={URL.createObjectURL(att.data)} alt={att.name} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-[var(--danger-muted)] flex items-center justify-center shrink-0">
                    <FileText size={18} className="text-[var(--danger)]" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{att.name}</p>
                  <p className="text-xs text-[var(--text-3)]">{(att.size / 1024).toFixed(0)} KB</p>
                </div>
                <div className="flex gap-1">
                  {att.type === 'image' && (
                    <button onClick={() => runOCR(att)} disabled={ocrLoading} className="p-1.5 rounded-lg text-[var(--text-3)] hover:text-[var(--accent)] hover:bg-[var(--accent-muted)] transition-colors">
                      <Scan size={15} />
                    </button>
                  )}
                  <button onClick={() => setAttachments((a) => a.filter((x) => x.id !== att.id))} className="p-1.5 rounded-lg text-[var(--text-3)] hover:text-[var(--danger)] hover:bg-[var(--danger-muted)] transition-colors">
                    <X size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {ocrText && (
          <div className="p-3 bg-[var(--accent-muted)] rounded-xl space-y-2">
            <p className="text-xs font-semibold text-[var(--accent)] flex items-center gap-1"><Scan size={12} /> Texto reconocido</p>
            <textarea value={ocrText} onChange={(e) => setOcrText(e.target.value)} rows={4} className="text-xs resize-none bg-transparent border-none p-0 text-[var(--text)]" />
          </div>
        )}
      </Card>

      <Button onClick={save} loading={saving} size="lg" className="w-full">
        <Save size={18} />
        Guardar registro
      </Button>
    </div>
  )
}
