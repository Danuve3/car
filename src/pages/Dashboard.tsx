import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle, Gauge, Wrench, Plus, ChevronRight, Car } from 'lucide-react'
import { db } from '../db'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { MAINTENANCE_LABELS } from '../types'
import { checkAndNotifyAlerts } from '../lib/notifications'

function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n)
}

interface Alert {
  label: string
  detail: string
  type: 'date' | 'km'
  urgent: boolean
}

export default function Dashboard() {
  const vehicle = useLiveQuery(() => db.vehicle.toCollection().first())
  const maintenance = useLiveQuery(() => db.maintenanceRecords.orderBy('date').reverse().toArray())
  const fuel = useLiveQuery(() => db.fuelRecords.orderBy('date').reverse().toArray())
  const [alerts, setAlerts] = useState<Alert[]>([])

  useEffect(() => { checkAndNotifyAlerts() }, [])

  useEffect(() => {
    if (!maintenance || !vehicle) return
    const now = new Date()
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
    const currentKm = vehicle.currentOdometer ?? 0
    const found: Alert[] = []

    for (const r of maintenance) {
      if (r.nextDueDate) {
        const due = new Date(r.nextDueDate)
        if (due <= in30Days) {
          const daysLeft = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
          found.push({
            label: MAINTENANCE_LABELS[r.type],
            detail: daysLeft <= 0 ? 'Vencido' : `en ${daysLeft} días`,
            type: 'date',
            urgent: daysLeft <= 7,
          })
        }
      }
      if (r.nextDueOdometer && currentKm > 0) {
        const kmLeft = r.nextDueOdometer - currentKm
        if (kmLeft <= 500) {
          found.push({
            label: MAINTENANCE_LABELS[r.type],
            detail: kmLeft <= 0 ? 'Vencido' : `en ${kmLeft.toLocaleString()} km`,
            type: 'km',
            urgent: kmLeft <= 100,
          })
        }
      }
    }
    setAlerts(found)
  }, [maintenance, vehicle])

  const lastOilChange = maintenance?.find((r) => r.type === 'cambio_aceite')
  const nextITV = maintenance?.find((r) => r.type === 'itv' && r.nextDueDate)

  const now = new Date()
  const thisMonth = maintenance?.filter((r) => {
    const d = new Date(r.date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const thisMonthFuel = fuel?.filter((r) => {
    const d = new Date(r.date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })

  const monthCost = [
    ...(thisMonth ?? []).map((r) => r.cost ?? 0),
    ...(thisMonthFuel ?? []).map((r) => r.totalCost),
  ].reduce((a, b) => a + b, 0)

  const recentRecords = [
    ...(maintenance ?? []).slice(0, 5).map((r) => ({ ...r, _source: 'maint' as const })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 3)

  if (!vehicle) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh gap-6 px-6">
        <div className="w-20 h-20 rounded-3xl bg-[var(--accent-muted)] flex items-center justify-center">
          <Car size={36} className="text-[var(--accent)]" />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Bienvenido a Car</h1>
          <p className="text-[var(--text-2)]">Configura tu vehículo para empezar</p>
        </div>
        <Link to="/vehiculo">
          <Button size="lg">Configurar mi vehículo</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="px-4 py-5 max-w-2xl mx-auto space-y-4">
      {/* Header vehículo */}
      <Card className="overflow-hidden">
        <div className="relative h-28 bg-gradient-to-br from-[var(--accent)]/20 to-[var(--accent)]/5 flex items-end p-4">
          {vehicle.photo && (
            <img
              src={URL.createObjectURL(vehicle.photo)}
              alt="Vehículo"
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
          )}
          <div className="relative">
            <p className="text-xs text-[var(--text-2)] uppercase tracking-widest mb-0.5">Mi vehículo</p>
            <h1 className="text-xl font-bold">{vehicle.make} {vehicle.model}</h1>
          </div>
          <div className="relative ml-auto text-right">
            <p className="text-xs text-[var(--text-2)]">Matrícula</p>
            <p className="font-mono font-semibold text-[var(--accent)]">{vehicle.licensePlate}</p>
          </div>
        </div>
        <div className="px-4 py-3 flex items-center justify-between border-t border-[var(--border)]">
          <div className="flex items-center gap-2 text-[var(--text-2)]">
            <Gauge size={16} />
            <span className="text-sm">Odómetro actual</span>
          </div>
          <span className="font-semibold text-[var(--accent)]">{vehicle.currentOdometer.toLocaleString()} km</span>
        </div>
      </Card>

      {/* Alertas */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a, i) => (
            <Card key={i} className={`px-4 py-3 flex items-center gap-3 border-l-2 ${a.urgent ? 'border-l-[var(--danger)]' : 'border-l-[var(--amber)]'}`}>
              <AlertTriangle size={16} className={a.urgent ? 'text-[var(--danger)]' : 'text-[var(--amber)]'} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{a.label}</p>
                <p className="text-xs text-[var(--text-2)]">{a.detail}</p>
              </div>
              <Badge color={a.urgent ? 'danger' : 'amber'}>{a.type === 'date' ? 'Fecha' : 'Km'}</Badge>
            </Card>
          ))}
        </div>
      )}

      {/* Stats rápidas */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4">
          <p className="text-xs text-[var(--text-3)] mb-1">Gasto este mes</p>
          <p className="text-lg font-bold">{formatCurrency(monthCost)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-3)] mb-1">Próxima ITV</p>
          <p className="text-sm font-semibold truncate">
            {nextITV?.nextDueDate ? formatDate(nextITV.nextDueDate) : <span className="text-[var(--text-3)]">No registrada</span>}
          </p>
        </Card>
        {lastOilChange && (
          <Card className="p-4 col-span-2">
            <div className="flex items-center gap-2 mb-1">
              <Wrench size={14} className="text-[var(--text-3)]" />
              <p className="text-xs text-[var(--text-3)]">Último cambio de aceite</p>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">{formatDate(lastOilChange.date)} — {lastOilChange.odometer.toLocaleString()} km</p>
              {lastOilChange.nextDueOdometer && (
                <Badge color="accent">
                  {(lastOilChange.nextDueOdometer - vehicle.currentOdometer).toLocaleString()} km restantes
                </Badge>
              )}
            </div>
          </Card>
        )}
      </div>

      {/* Actividad reciente */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm text-[var(--text-2)] uppercase tracking-wider">Actividad reciente</h2>
          <Link to="/mantenimiento" className="text-xs text-[var(--accent)] flex items-center gap-1">
            Ver todo <ChevronRight size={12} />
          </Link>
        </div>
        {recentRecords.length === 0 ? (
          <Card className="p-6 text-center">
            <p className="text-[var(--text-3)] text-sm">Sin registros todavía</p>
          </Card>
        ) : (
          <div className="space-y-2">
            {recentRecords.map((r) => (
              <Card key={r.id} className="px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[var(--accent-muted)] flex items-center justify-center shrink-0">
                  <Wrench size={14} className="text-[var(--accent)]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{MAINTENANCE_LABELS[r.type]}</p>
                  <p className="text-xs text-[var(--text-3)]">{formatDate(r.date)} · {r.odometer.toLocaleString()} km</p>
                </div>
                {r.cost != null && (
                  <span className="text-sm font-semibold text-[var(--text-2)]">{formatCurrency(r.cost)}</span>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <Link
        to="/mantenimiento/nuevo"
        className="fixed right-4 bottom-20 sm:bottom-6 z-30 flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-3.5 rounded-2xl shadow-lg shadow-[var(--accent)]/25 font-medium transition-all active:scale-95"
      >
        <Plus size={20} />
        <span className="text-sm">Añadir</span>
      </Link>
    </div>
  )
}
