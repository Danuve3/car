import { db } from '../db'

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export async function exportJSON() {
  const [vehicle, maintenance, odometer, fuel] = await Promise.all([
    db.vehicle.toArray(),
    db.maintenanceRecords.toArray(),
    db.odometerReadings.toArray(),
    db.fuelRecords.toArray(),
  ])

  const data = {
    exportedAt: new Date().toISOString(),
    version: 1,
    vehicle: vehicle.map((v) => ({ ...v, photo: undefined })),
    maintenance: maintenance.map((m) => ({ ...m, attachments: m.attachments.map((a) => ({ ...a, data: undefined })) })),
    odometer,
    fuel: fuel.map((f) => ({ ...f, receipt: undefined })),
  }

  downloadFile(JSON.stringify(data, null, 2), `car-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json')
}

export async function exportMaintenanceCSV() {
  const records = await db.maintenanceRecords.orderBy('date').reverse().toArray()
  const header = 'Tipo,Fecha,Kilómetros,Coste (€),Proveedor,Notas,Próx. fecha,Próx. km'
  const rows = records.map((r) =>
    [
      r.type,
      new Date(r.date).toLocaleDateString('es-ES'),
      r.odometer,
      r.cost ?? '',
      r.provider ?? '',
      (r.notes ?? '').replace(/,/g, ';'),
      r.nextDueDate ? new Date(r.nextDueDate).toLocaleDateString('es-ES') : '',
      r.nextDueOdometer ?? '',
    ].join(',')
  )
  downloadFile([header, ...rows].join('\n'), 'car-mantenimiento.csv', 'text/csv;charset=utf-8')
}

export async function exportFuelCSV() {
  const records = await db.fuelRecords.orderBy('date').reverse().toArray()
  const header = 'Fecha,Kilómetros,Litros,Precio/L (€),Total (€),Gasolinera,Depósito lleno'
  const rows = records.map((r) =>
    [
      new Date(r.date).toLocaleDateString('es-ES'),
      r.odometer,
      r.liters,
      r.pricePerLiter,
      r.totalCost,
      r.fuelStation ?? '',
      r.fullTank ? 'Sí' : 'No',
    ].join(',')
  )
  downloadFile([header, ...rows].join('\n'), 'car-combustible.csv', 'text/csv;charset=utf-8')
}

export async function importJSON(file: File) {
  const text = await file.text()
  const data = JSON.parse(text)

  await db.transaction('rw', [db.vehicle, db.maintenanceRecords, db.odometerReadings, db.fuelRecords], async () => {
    await db.vehicle.clear()
    await db.maintenanceRecords.clear()
    await db.odometerReadings.clear()
    await db.fuelRecords.clear()

    if (data.vehicle?.length) await db.vehicle.bulkAdd(data.vehicle)
    if (data.maintenance?.length) {
      await db.maintenanceRecords.bulkAdd(
        data.maintenance.map((m: Record<string, unknown>) => ({ ...m, attachments: m.attachments ?? [] }))
      )
    }
    if (data.odometer?.length) await db.odometerReadings.bulkAdd(data.odometer)
    if (data.fuel?.length) await db.fuelRecords.bulkAdd(data.fuel)
  })
}
