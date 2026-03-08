import { useState, useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { Plus, Gauge, Camera, Scan, Trash2, TrendingUp } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { db } from '../db'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { ocrOdometer } from '../lib/ocr'

function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function OdometerPage() {
  const readings = useLiveQuery(() => db.odometerReadings.orderBy('date').reverse().toArray())
  const vehicle = useLiveQuery(() => db.vehicle.toCollection().first())
  const cameraRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [form, setForm] = useState({ value: '', date: new Date().toISOString().slice(0, 10), notes: '' })
  const [capturedPhoto, setCapturedPhoto] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string>()
  const [ocrLoading, setOcrLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  async function handleCamera(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setCapturedPhoto(file)
    setPreviewUrl(URL.createObjectURL(file))
    setOcrLoading(true)
    try {
      const detected = await ocrOdometer(file)
      if (detected) {
        setForm((f) => ({ ...f, value: detected }))
        toast.success(`Detectado: ${detected} km`)
      } else {
        toast.error('No se detectaron números. Introduce los km manualmente.')
      }
    } catch {
      toast.error('Error en el reconocimiento')
    } finally {
      setOcrLoading(false)
    }
  }

  async function save() {
    if (!form.value) { toast.error('Introduce los kilómetros'); return }
    setSaving(true)
    try {
      const now = new Date()
      await db.odometerReadings.add({
        value: +form.value,
        date: new Date(form.date),
        notes: form.notes || undefined,
        photo: capturedPhoto ?? undefined,
      })
      // Actualizar odómetro del vehículo si es mayor
      if (vehicle && +form.value > vehicle.currentOdometer) {
        await db.vehicle.update(vehicle.id!, { currentOdometer: +form.value, updatedAt: now })
      }
      toast.success('Lectura guardada')
      setOpen(false)
      setForm({ value: '', date: new Date().toISOString().slice(0, 10), notes: '' })
      setCapturedPhoto(null)
      setPreviewUrl(undefined)
    } catch {
      toast.error('Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (deleteId == null) return
    await db.odometerReadings.delete(deleteId)
    toast.success('Lectura eliminada')
  }

  // Estadísticas
  const sorted = readings ? [...readings].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()) : []
  let kmPerMonth = 0
  if (sorted.length >= 2) {
    const first = sorted[0], last = sorted[sorted.length - 1]
    const months = (new Date(last.date).getTime() - new Date(first.date).getTime()) / (1000 * 60 * 60 * 24 * 30)
    kmPerMonth = months > 0 ? Math.round((last.value - first.value) / months) : 0
  }

  const chartData = sorted.slice(-12).map((r) => ({
    date: new Date(r.date).toLocaleDateString('es-ES', { month: 'short', year: '2-digit' }),
    km: r.value,
  }))

  return (
    <div className="px-4 py-5 max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Kilometraje</h1>
        <Button size="sm" onClick={() => setOpen(true)}><Plus size={16} /> Añadir</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4">
          <p className="text-xs text-[var(--text-3)] mb-1">Odómetro actual</p>
          <p className="text-lg font-bold">{(vehicle?.currentOdometer ?? 0).toLocaleString()} km</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-3)] mb-1">Media mensual</p>
          <p className="text-lg font-bold">{kmPerMonth.toLocaleString()} km</p>
        </Card>
      </div>

      {/* Gráfica */}
      {chartData.length >= 2 && (
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--text-2)] uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <TrendingUp size={12} /> Evolución
          </p>
          <ResponsiveContainer width="100%" height={140}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="kmGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-3)' }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: 'var(--text-2)' }}
                itemStyle={{ color: 'var(--accent)' }}
              />
              <Area type="monotone" dataKey="km" stroke="var(--accent)" strokeWidth={2} fill="url(#kmGrad)" dot={false} name="km" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Historial */}
      {!readings || readings.length === 0 ? (
        <EmptyState icon={Gauge} title="Sin lecturas" description="Registra la primera lectura de tu odómetro" action={{ label: 'Añadir lectura', onClick: () => setOpen(true) }} />
      ) : (
        <div className="space-y-2">
          {readings.map((r, i) => (
            <Card key={r.id} className="px-4 py-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--accent-muted)] flex items-center justify-center shrink-0">
                <Gauge size={16} className="text-[var(--accent)]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm">{r.value.toLocaleString()} km</p>
                <p className="text-xs text-[var(--text-3)]">
                  {formatDate(r.date)}
                  {i < readings.length - 1 && ` · +${(r.value - readings[i + 1].value).toLocaleString()} km`}
                </p>
              </div>
              <button onClick={() => setDeleteId(r.id!)} className="p-1.5 text-[var(--text-3)] hover:text-[var(--danger)] transition-colors">
                <Trash2 size={15} />
              </button>
            </Card>
          ))}
        </div>
      )}

      {/* Modal añadir */}
      <Modal open={open} onClose={() => setOpen(false)} title="Nueva lectura">
        <div className="space-y-4">
          {/* OCR camera */}
          <button
            onClick={() => cameraRef.current?.click()}
            disabled={ocrLoading}
            className="w-full py-3 border border-dashed border-[var(--border-2)] rounded-xl flex items-center justify-center gap-2 text-sm text-[var(--text-3)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
          >
            {ocrLoading ? <><Scan size={18} className="animate-pulse" /> Reconociendo...</> : <><Camera size={18} /> Fotografiar cuentakilómetros</>}
          </button>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleCamera} />

          {previewUrl && (
            <div className="relative">
              <img src={previewUrl} alt="Cuentakilómetros" className="w-full h-32 object-cover rounded-xl" />
              {ocrLoading && (
                <div className="absolute inset-0 bg-black/60 rounded-xl flex items-center justify-center">
                  <Scan size={24} className="text-white animate-pulse" />
                </div>
              )}
            </div>
          )}

          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Kilómetros *</label>
            <input type="number" value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} placeholder="0" min={0} />
          </div>
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Fecha</label>
            <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Notas</label>
            <input value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Opcional" />
          </div>
          <Button onClick={save} loading={saving} className="w-full">Guardar</Button>
        </div>
      </Modal>

      <ConfirmDialog open={deleteId !== null} onClose={() => setDeleteId(null)} onConfirm={handleDelete} />
    </div>
  )
}
