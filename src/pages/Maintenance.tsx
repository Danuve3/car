import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { Plus, Wrench, Search, Trash2 } from 'lucide-react'
import { db } from '../db'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { MAINTENANCE_LABELS, type MaintenanceType } from '../types'

const ALL_TYPES: MaintenanceType[] = [
  'cambio_aceite', 'revision_general', 'filtro_aire', 'filtro_combustible',
  'pastillas_freno', 'neumaticos', 'bateria', 'distribucion', 'itv', 'seguro', 'averia', 'otro',
]

function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n)
}

export default function Maintenance() {
  const [filter, setFilter] = useState<MaintenanceType | 'all'>('all')
  const [search, setSearch] = useState('')
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const records = useLiveQuery(() =>
    db.maintenanceRecords.orderBy('date').reverse().toArray()
  )

  const filtered = records?.filter((r) => {
    const matchType = filter === 'all' || r.type === filter
    const matchSearch = !search || MAINTENANCE_LABELS[r.type].toLowerCase().includes(search.toLowerCase()) ||
      (r.provider ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (r.notes ?? '').toLowerCase().includes(search.toLowerCase())
    return matchType && matchSearch
  })

  async function handleDelete() {
    if (deleteId == null) return
    await db.maintenanceRecords.delete(deleteId)
    toast.success('Registro eliminado')
  }

  return (
    <div className="px-4 py-5 max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Mantenimiento</h1>
        <Link to="/mantenimiento/nuevo">
          <Button size="sm"><Plus size={16} /> Añadir</Button>
        </Link>
      </div>

      {/* Buscador */}
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-3)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar registros..."
          className="pl-9"
        />
      </div>

      {/* Filtros */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
        <button
          onClick={() => setFilter('all')}
          className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${filter === 'all' ? 'bg-[var(--accent)] text-white' : 'bg-[var(--surface-2)] text-[var(--text-2)]'}`}
        >
          Todos
        </button>
        {ALL_TYPES.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${filter === t ? 'bg-[var(--accent)] text-white' : 'bg-[var(--surface-2)] text-[var(--text-2)]'}`}
          >
            {MAINTENANCE_LABELS[t]}
          </button>
        ))}
      </div>

      {/* Lista */}
      {!filtered || filtered.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="Sin registros"
          description="Añade tu primer registro de mantenimiento"
          action={{ label: 'Añadir registro', onClick: () => {} }}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((r) => (
            <Card key={r.id} className="px-4 py-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--accent-muted)] flex items-center justify-center shrink-0">
                <Wrench size={16} className="text-[var(--accent)]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold truncate">{MAINTENANCE_LABELS[r.type]}</p>
                  {r.nextDueDate && new Date(r.nextDueDate) <= new Date(Date.now() + 30 * 86400000) && (
                    <Badge color="amber" className="shrink-0">Próximo</Badge>
                  )}
                </div>
                <p className="text-xs text-[var(--text-3)]">
                  {formatDate(r.date)} · {r.odometer.toLocaleString()} km
                  {r.provider && ` · ${r.provider}`}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {r.cost != null && <span className="text-sm font-semibold">{formatCurrency(r.cost)}</span>}
                <button onClick={() => setDeleteId(r.id!)} className="p-1.5 rounded-lg text-[var(--text-3)] hover:text-[var(--danger)] hover:bg-[var(--danger-muted)] transition-colors">
                  <Trash2 size={15} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Link
        to="/mantenimiento/nuevo"
        className="fixed right-4 bottom-20 sm:bottom-6 z-30 flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-3.5 rounded-2xl shadow-lg shadow-[var(--accent)]/25 font-medium transition-all active:scale-95"
      >
        <Plus size={20} />
        <span className="text-sm">Añadir</span>
      </Link>

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
