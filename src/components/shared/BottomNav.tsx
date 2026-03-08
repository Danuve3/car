import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Wrench, Gauge, Fuel, BarChart3 } from 'lucide-react'

const links = [
  { to: '/', icon: LayoutDashboard, label: 'Inicio' },
  { to: '/mantenimiento', icon: Wrench, label: 'Mantenimiento' },
  { to: '/kilometraje', icon: Gauge, label: 'Km' },
  { to: '/combustible', icon: Fuel, label: 'Combustible' },
  { to: '/estadisticas', icon: BarChart3, label: 'Análisis' },
]

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-[var(--surface)]/90 backdrop-blur-lg border-t border-[var(--border)] flex sm:hidden pb-safe">
      {links.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium transition-colors ${
              isActive ? 'text-[var(--accent)]' : 'text-[var(--text-3)]'
            }`
          }
        >
          <Icon size={22} strokeWidth={1.75} />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
