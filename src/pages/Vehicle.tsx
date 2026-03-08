import { useState, useEffect, useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { Camera, Save, Moon, Sun, Gauge } from 'lucide-react'
import { db } from '../db'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { useTheme } from '../store/theme'
import type { Vehicle, FuelType } from '../types'

const FUEL_OPTIONS: { value: FuelType; label: string }[] = [
  { value: 'gasolina', label: 'Gasolina' },
  { value: 'diesel', label: 'Diésel' },
  { value: 'eléctrico', label: 'Eléctrico' },
  { value: 'híbrido', label: 'Híbrido' },
]

export default function VehiclePage() {
  const existing = useLiveQuery(() => db.vehicle.toCollection().first())
  const { isDark, toggle } = useTheme()
  const fileRef = useRef<HTMLInputElement>(null)
  const [photoUrl, setPhotoUrl] = useState<string>()
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    make: '', model: '', year: new Date().getFullYear(), licensePlate: '',
    vin: '', fuelType: 'gasolina' as FuelType, currentOdometer: 0, color: '',
    photo: undefined as Blob | undefined,
  })

  useEffect(() => {
    if (existing) {
      setForm({
        make: existing.make, model: existing.model, year: existing.year,
        licensePlate: existing.licensePlate, vin: existing.vin ?? '',
        fuelType: existing.fuelType, currentOdometer: existing.currentOdometer,
        color: existing.color ?? '', photo: existing.photo,
      })
      if (existing.photo) setPhotoUrl(URL.createObjectURL(existing.photo))
    }
    return () => { if (photoUrl) URL.revokeObjectURL(photoUrl) }
  }, [existing])

  function set(key: string, value: unknown) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (photoUrl) URL.revokeObjectURL(photoUrl)
    setPhotoUrl(URL.createObjectURL(file))
    set('photo', file)
  }

  async function save() {
    if (!form.make || !form.model || !form.licensePlate) {
      toast.error('Completa los campos obligatorios')
      return
    }
    setSaving(true)
    try {
      const now = new Date()
      const data: Vehicle = { ...form, createdAt: existing?.createdAt ?? now, updatedAt: now }
      if (existing?.id != null) {
        await db.vehicle.update(existing.id, data)
      } else {
        await db.vehicle.add(data)
      }
      toast.success('Vehículo guardado')
    } catch {
      toast.error('Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="px-4 py-5 max-w-lg mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Mi Vehículo</h1>
        <button onClick={toggle} className="p-2 rounded-xl bg-[var(--surface-2)] text-[var(--text-2)] transition-colors hover:text-[var(--text)]">
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      {/* Foto */}
      <Card className="overflow-hidden">
        <div
          className="relative h-40 bg-gradient-to-br from-[var(--accent)]/10 to-[var(--surface-2)] flex items-center justify-center cursor-pointer group"
          onClick={() => fileRef.current?.click()}
        >
          {photoUrl ? (
            <img src={photoUrl} alt="Vehículo" className="w-full h-full object-cover" />
          ) : (
            <div className="flex flex-col items-center gap-2 text-[var(--text-3)]">
              <Camera size={28} />
              <span className="text-sm">Añadir foto</span>
            </div>
          )}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Camera size={24} className="text-white" />
          </div>
        </div>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhoto} />
      </Card>

      {/* Campos */}
      <Card className="p-5 space-y-4">
        <h2 className="font-semibold text-sm text-[var(--text-2)] uppercase tracking-wider">Datos del vehículo</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Marca *</label>
            <input value={form.make} onChange={(e) => set('make', e.target.value)} placeholder="Toyota" />
          </div>
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Modelo *</label>
            <input value={form.model} onChange={(e) => set('model', e.target.value)} placeholder="Corolla" />
          </div>
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Año</label>
            <input type="number" value={form.year} onChange={(e) => set('year', +e.target.value)} min={1970} max={2030} />
          </div>
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Matrícula *</label>
            <input value={form.licensePlate} onChange={(e) => set('licensePlate', e.target.value.toUpperCase())} placeholder="1234 ABC" className="uppercase" />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-[var(--text-3)] block mb-1">Combustible</label>
            <select value={form.fuelType} onChange={(e) => set('fuelType', e.target.value)}>
              {FUEL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Color</label>
            <input value={form.color} onChange={(e) => set('color', e.target.value)} placeholder="Blanco" />
          </div>
          <div>
            <label className="text-xs text-[var(--text-3)] block mb-1">Bastidor (VIN)</label>
            <input value={form.vin} onChange={(e) => set('vin', e.target.value.toUpperCase())} placeholder="VIN17CHAR" className="uppercase" />
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Gauge size={16} className="text-[var(--accent)]" />
          <h2 className="font-semibold text-sm text-[var(--text-2)] uppercase tracking-wider">Odómetro actual</h2>
        </div>
        <input
          type="number"
          value={form.currentOdometer}
          onChange={(e) => set('currentOdometer', +e.target.value)}
          min={0}
          placeholder="0"
        />
        <p className="text-xs text-[var(--text-3)]">Kilómetros actuales del cuentakilómetros físico del vehículo.</p>
      </Card>

      <Button onClick={save} loading={saving} size="lg" className="w-full">
        <Save size={18} />
        Guardar cambios
      </Button>
    </div>
  )
}
