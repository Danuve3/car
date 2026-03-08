import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Wrench, Gauge, Fuel, BarChart3, Car, Settings } from 'lucide-react'

const links = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/mantenimiento', icon: Wrench, label: 'Mantenimiento' },
  { to: '/kilometraje', icon: Gauge, label: 'Kilometraje' },
  { to: '/combustible', icon: Fuel, label: 'Combustible' },
  { to: '/estadisticas', icon: BarChart3, label: 'Estadísticas' },
  { to: '/vehiculo', icon: Car, label: 'Mi Vehículo' },
  { to: '/ajustes', icon: Settings, label: 'Ajustes' },
]

export function Sidebar() {
  return (
    <aside className="hidden sm:flex flex-col w-56 min-h-screen border-r border-[var(--border)] bg-[var(--surface)] sticky top-0 py-6 shrink-0">
      <div className="px-5 mb-8">
        <span className="text-lg font-bold tracking-tight text-[var(--text)]">Car</span>
      </div>
      <nav className="flex-1 px-3 flex flex-col gap-0.5">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-[var(--accent-muted)] text-[var(--accent)]'
                  : 'text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]'
              }`
            }
          >
            <Icon size={18} strokeWidth={1.75} />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
