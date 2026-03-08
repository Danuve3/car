import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { db } from '../db'
import { Card } from '../components/ui/Card'
import { MAINTENANCE_LABELS, type MaintenanceType } from '../types'

type Period = 'month' | 'year' | 'all'

function formatCurrency(n: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n)
}

const COLORS = ['#3b82f6', '#f59e0b', '#22c55e', '#ef4444', '#a855f7', '#06b6d4', '#f97316', '#ec4899']

export default function Stats() {
  const [period, setPeriod] = useState<Period>('year')
  const maintenance = useLiveQuery(() => db.maintenanceRecords.toArray())
  const fuel = useLiveQuery(() => db.fuelRecords.toArray())

  const now = new Date()
  function inPeriod(d: Date | string) {
    const date = new Date(d)
    if (period === 'month') return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
    if (period === 'year') return date.getFullYear() === now.getFullYear()
    return true
  }

  const filteredMaint = (maintenance ?? []).filter((r) => inPeriod(r.date))
  const filteredFuel = (fuel ?? []).filter((r) => inPeriod(r.date))

  const totalMaint = filteredMaint.reduce((a, r) => a + (r.cost ?? 0), 0)
  const totalFuel = filteredFuel.reduce((a, r) => a + r.totalCost, 0)
  const total = totalMaint + totalFuel

  // Por categoría
  const byType = filteredMaint.reduce<Record<MaintenanceType, number>>((acc, r) => {
    if (r.cost) acc[r.type] = (acc[r.type] ?? 0) + r.cost
    return acc
  }, {} as Record<MaintenanceType, number>)
  const pieData = Object.entries(byType).map(([type, value]) => ({
    name: MAINTENANCE_LABELS[type as MaintenanceType],
    value: +value.toFixed(2),
  }))

  // Gasto mensual
  const monthlyMap: Record<string, number> = {}
  for (const r of filteredMaint) {
    const key = new Date(r.date).toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })
    monthlyMap[key] = (monthlyMap[key] ?? 0) + (r.cost ?? 0)
  }
  for (const r of filteredFuel) {
    const key = new Date(r.date).toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })
    monthlyMap[key] = (monthlyMap[key] ?? 0) + r.totalCost
  }
  const monthlyData = Object.entries(monthlyMap).map(([date, total]) => ({ date, total: +total.toFixed(2) }))

  return (
    <div className="px-4 py-5 max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Estadísticas</h1>
        <div className="flex gap-1 bg-[var(--surface-2)] p-1 rounded-xl">
          {(['month', 'year', 'all'] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${period === p ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-3)]'}`}
            >
              {p === 'month' ? 'Mes' : p === 'year' ? 'Año' : 'Todo'}
            </button>
          ))}
        </div>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4 col-span-1">
          <p className="text-[10px] text-[var(--text-3)] mb-1">Mantenimiento</p>
          <p className="text-sm font-bold">{formatCurrency(totalMaint)}</p>
        </Card>
        <Card className="p-4 col-span-1">
          <p className="text-[10px] text-[var(--text-3)] mb-1">Combustible</p>
          <p className="text-sm font-bold">{formatCurrency(totalFuel)}</p>
        </Card>
        <Card className="p-4 col-span-1">
          <p className="text-[10px] text-[var(--text-3)] mb-1">Total</p>
          <p className="text-sm font-bold">{formatCurrency(total)}</p>
        </Card>
      </div>

      {/* Gasto mensual */}
      {monthlyData.length > 0 && (
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--text-2)] uppercase tracking-wider mb-3">Gasto mensual</p>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={monthlyData} barSize={24}>
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-3)' }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                formatter={(v) => [formatCurrency(Number(v)), 'Total']}
              />
              <Bar dataKey="total" fill="var(--accent)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Por categoría */}
      {pieData.length > 0 && (
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--text-2)] uppercase tracking-wider mb-3">Por categoría</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2} dataKey="value">
                {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Legend iconSize={8} formatter={(v) => <span style={{ fontSize: 11, color: 'var(--text-2)' }}>{v}</span>} />
              <Tooltip
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                formatter={(v) => [formatCurrency(Number(v))]}
              />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      )}

      {total === 0 && (
        <div className="py-16 text-center text-[var(--text-3)]">
          <p className="text-sm">Sin datos para el período seleccionado</p>
        </div>
      )}
    </div>
  )
}
