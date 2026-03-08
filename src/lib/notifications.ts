import { db } from '../db'

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  const result = await Notification.requestPermission()
  return result === 'granted'
}

export async function checkAndNotifyAlerts() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return

  const now = new Date()
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)

  const vehicle = await db.vehicle.toCollection().first()
  const currentKm = vehicle?.currentOdometer ?? 0

  const records = await db.maintenanceRecords.toArray()
  const alerts: string[] = []

  for (const r of records) {
    if (r.nextDueDate && new Date(r.nextDueDate) <= in30Days) {
      const label = r.type.replace(/_/g, ' ')
      const daysLeft = Math.ceil((new Date(r.nextDueDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      alerts.push(`${label}: vence en ${daysLeft} días`)
    }
    if (r.nextDueOdometer && r.nextDueOdometer - currentKm <= 500) {
      const label = r.type.replace(/_/g, ' ')
      alerts.push(`${label}: en ${r.nextDueOdometer - currentKm} km`)
    }
  }

  if (alerts.length > 0) {
    new Notification('Car — Revisiones pendientes', {
      body: alerts.slice(0, 3).join('\n'),
      icon: '/icons/icon-192.png',
    })
  }
}
