import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { Plus, Fuel, Trash2, TrendingUp, Droplets } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { db } from '../db'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'

function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n)
}

export default function FuelPage() {
  const records = useLiveQuery(() => db.fuelRecords.orderBy('date').reverse().toArray())
  const [open, setOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    odometer: '', liters: '', pricePerLiter: '', fuelStation: '', fullTank: true,
  })
  const [saving, setSaving] = useState(false)

  function set(key: string, value: unknown) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  const totalCost = form.liters && form.pricePerLiter ? (+form.liters * +form.pricePerLiter).toFixed(2) : ''

  async function save() {
    if (!form.date || !form.odometer || !form.liters || !form.pricePerLiter) {
      toast.error('Completa los campos obligatorios')
      return
    }
    setSaving(true)
    try {
      await db.fuelRecords.add({
        date: new Date(form.date),
        odometer: +form.odometer,
        liters: +form.liters,
        pricePerLiter: +form.pricePerLiter,
        totalCost: +form.liters * +form.pricePerLiter,
        fuelStation: form.fuelStation || undefined,
        fullTank: form.fullTank,
      })
      toast.success('Repostaje guardado')
      setOpen(false)
      setForm({ date: new Date().toISOString().slice(0, 10), odometer: '', liters: '', pricePerLiter: '', fuelStation: '', fullTank: true })
    } catch {
      toast.error('Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (deleteId == null) return
    await db.fuelRecords.delete(deleteId)
    toast.success('Repostaje eliminado')
  }

  // Consumo L/100km entre repostajes completos
  const sorted = records ? [...records].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()) : []
  const fullTanks = sorted.filter((r) => r.fullTank)
  let avgConsumption = 0
  if (fullTanks.length >= 2) {
    const pairs = fullTanks.slice(1).map((r, i) => {
      const prev = fullTanks[i]
      const km = r.odometer - prev.odometer
      return km > 0 ? (r.liters / km) * 100 : null
    }).filter(Boolean) as number[]
    if (pairs.length > 0) avgConsumption = pairs.reduce((a, b) => a + b, 0) / pairs.length
  }

  const totalSpent = records?.reduce((a, r) => a + r.totalCost, 0) ?? 0

  const chartData = sorted.slice(-12).map((r) => ({
    date: formatDate(r.date),
    precio: r.pricePerLiter,
  }))

  return (
    <div className="px-4 py-5 max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Combustible</h1>
        <Button size="sm" onClick={() => setOpen(true)}><Plus size={16} /> Repostar</Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4">
          <p className="text-xs text-[var(--text-3)] mb-1">Total gastado</p>
          <p className="text-lg font-bold">{formatCurrency(totalSpent)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-3)] mb-1">Consumo medio</p>
          <p className="text-lg font-bold">{avgConsumption > 0 ? `${avgConsumption.toFixed(1)} L/100` : '—'}</p>
        </Card>
      </div>

      {chartData.length >= 2 && (
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--text-2)] uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <TrendingUp size={12} /> Precio por litro
          </p>
          <ResponsiveContainer width="100%" height={130}>
            <LineChart data={chartData}>
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-3)' }} axisLine={false} tickLine={false} />
              <YAxis hide domain={['auto', 'auto']} />
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <Tooltip
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: 'var(--text-2)' }}
                formatter={(v) => [`${Number(v).toFixed(3)} €/L`, 'Precio']}
              />
              <Line type="monotone" dataKey="precio" stroke="var(--amber)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}

      {!records || records.length === 0 ? (
        <EmptyState icon={Fuel} title="Sin repostajes" description="Registra tu primer repostaje" action={{ label: 'Añadir repostaje', onClick: () => setOpen(true) }} />
      ) : (
        <div className="space-y-2">
          {records.map((r) => (
            <Card key={r.id} className="px-4 py-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--amber-muted)] flex items-center justify-center shrink-0">
                <Droplets size={16} className="text-[var(--amber)]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">{r.liters.toLocaleString()} L · {r.pricePerLiter.toFixed(3)} €/L</p>
                <p className="text-xs text-[var(--text-3)]">{formatDate(r.date)} · {r.odometer.toLocaleString()} km{r.fuelStation && ` · ${r.fuelStation}`}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">{formatCurrency(r.totalCost)}</span>
                <button onClick={() => setDeleteId(r.id!)} className="p-1.5 text-[var(--text-3)] hover:text-[var(--danger)] transition-colors">
                  <Trash2 size={15} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Nuevo repostaje">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs text-[var(--text-3)] block mb-1">Fecha *</label>
              <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-[var(--text-3)] block mb-1">Kilómetros *</label>
              <input type="number" value={form.odometer} onChange={(e) => set('odometer', e.target.value)} min={0} placeholder="0" />
            </div>
            <div>
              <label className="text-xs text-[var(--text-3)] block mb-1">Litros *</label>
              <input type="number" value={form.liters} onChange={(e) => set('liters', e.target.value)} min={0} step="0.01" placeholder="0.00" />
            </div>
            <div>
              <label className="text-xs text-[var(--text-3)] block mb-1">€ / Litro *</label>
              <input type="number" value={form.pricePerLiter} onChange={(e) => set('pricePerLiter', e.target.value)} min={0} step="0.001" placeholder="1.500" />
            </div>
            <div>
              <label className="text-xs text-[var(--text-3)] block mb-1">Total</label>
              <input value={totalCost ? `${totalCost} €` : ''} readOnly placeholder="Calculado" className="opacity-60" />
            </div>
            <div className="col-span-2">
              <label className="text-xs text-[var(--text-3)] block mb-1">Gasolinera</label>
              <input value={form.fuelStation} onChange={(e) => set('fuelStation', e.target.value)} placeholder="Nombre o ubicación" />
            </div>
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <div
              onClick={() => set('fullTank', !form.fullTank)}
              className={`w-10 h-6 rounded-full transition-colors relative ${form.fullTank ? 'bg-[var(--accent)]' : 'bg-[var(--border-2)]'}`}
            >
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${form.fullTank ? 'translate-x-5' : 'translate-x-1'}`} />
            </div>
            <span className="text-sm text-[var(--text-2)]">Depósito lleno</span>
          </label>
          <Button onClick={save} loading={saving} className="w-full">Guardar repostaje</Button>
        </div>
      </Modal>

      <ConfirmDialog open={deleteId !== null} onClose={() => setDeleteId(null)} onConfirm={handleDelete} />

      <button
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-20 sm:bottom-6 z-30 flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-3.5 rounded-2xl shadow-lg shadow-[var(--accent)]/25 font-medium transition-all active:scale-95"
      >
        <Plus size={20} />
        <span className="text-sm">Repostar</span>
      </button>
    </div>
  )
}
