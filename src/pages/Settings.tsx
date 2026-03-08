import { useRef } from 'react'
import { toast } from 'sonner'
import { Download, Upload, Bell, BellOff, FileJson, FileText } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { exportJSON, exportMaintenanceCSV, exportFuelCSV, importJSON } from '../lib/export'
import { requestNotificationPermission } from '../lib/notifications'

export default function Settings() {
  const importRef = useRef<HTMLInputElement>(null)
  const notifGranted = typeof Notification !== 'undefined' && Notification.permission === 'granted'

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!confirm('¿Importar datos? Esto sobreescribirá todos tus registros actuales.')) return
    try {
      await importJSON(file)
      toast.success('Datos importados correctamente')
    } catch {
      toast.error('Error al importar. Verifica el formato del archivo.')
    }
  }

  async function handleNotifications() {
    const granted = await requestNotificationPermission()
    if (granted) toast.success('Notificaciones activadas')
    else toast.error('Permiso denegado. Actívalo desde los ajustes del navegador.')
  }

  return (
    <div className="px-4 py-5 max-w-lg mx-auto space-y-5">
      <h1 className="text-xl font-bold">Ajustes</h1>

      {/* Exportar */}
      <Card className="p-5 space-y-3">
        <h2 className="text-xs font-semibold text-[var(--text-2)] uppercase tracking-wider flex items-center gap-2">
          <Download size={14} /> Exportar datos
        </h2>
        <Button variant="secondary" className="w-full justify-start gap-3" onClick={exportJSON}>
          <FileJson size={16} className="text-[var(--accent)]" />
          <div className="text-left">
            <p className="text-sm">Backup completo (JSON)</p>
            <p className="text-xs text-[var(--text-3)]">Todos los registros, importable</p>
          </div>
        </Button>
        <Button variant="secondary" className="w-full justify-start gap-3" onClick={exportMaintenanceCSV}>
          <FileText size={16} className="text-[var(--success)]" />
          <div className="text-left">
            <p className="text-sm">Mantenimiento (CSV)</p>
            <p className="text-xs text-[var(--text-3)]">Para Excel o Google Sheets</p>
          </div>
        </Button>
        <Button variant="secondary" className="w-full justify-start gap-3" onClick={exportFuelCSV}>
          <FileText size={16} className="text-[var(--amber)]" />
          <div className="text-left">
            <p className="text-sm">Combustible (CSV)</p>
            <p className="text-xs text-[var(--text-3)]">Para Excel o Google Sheets</p>
          </div>
        </Button>
      </Card>

      {/* Importar */}
      <Card className="p-5 space-y-3">
        <h2 className="text-xs font-semibold text-[var(--text-2)] uppercase tracking-wider flex items-center gap-2">
          <Upload size={14} /> Importar datos
        </h2>
        <Button variant="secondary" className="w-full justify-start gap-3" onClick={() => importRef.current?.click()}>
          <FileJson size={16} className="text-[var(--accent)]" />
          <div className="text-left">
            <p className="text-sm">Restaurar desde backup (JSON)</p>
            <p className="text-xs text-[var(--text-3)] text-left">Sobreescribirá los datos actuales</p>
          </div>
        </Button>
        <input ref={importRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
      </Card>

      {/* Notificaciones */}
      <Card className="p-5 space-y-3">
        <h2 className="text-xs font-semibold text-[var(--text-2)] uppercase tracking-wider flex items-center gap-2">
          <Bell size={14} /> Notificaciones
        </h2>
        <p className="text-sm text-[var(--text-2)]">
          Recibe alertas cuando haya revisiones próximas (30 días o 500 km).
        </p>
        {notifGranted ? (
          <div className="flex items-center gap-2 text-sm text-[var(--success)]">
            <Bell size={16} />
            Notificaciones activadas
          </div>
        ) : (
          <Button variant="secondary" className="w-full" onClick={handleNotifications}>
            <BellOff size={16} />
            Activar notificaciones
          </Button>
        )}
      </Card>

      {/* Sobre la app */}
      <Card className="p-5">
        <h2 className="text-xs font-semibold text-[var(--text-2)] uppercase tracking-wider mb-3">Sobre Car</h2>
        <div className="space-y-1 text-sm text-[var(--text-2)]">
          <p>Versión 1.0.0</p>
          <p>Todos los datos se almacenan localmente en tu dispositivo.</p>
          <p className="text-xs text-[var(--text-3)] mt-2">coche.rleague.es</p>
        </div>
      </Card>
    </div>
  )
}
