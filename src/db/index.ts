import Dexie, { type Table } from 'dexie'
import type { Vehicle, MaintenanceRecord, OdometerReading, FuelRecord } from '../types'

class CarDB extends Dexie {
  vehicle!: Table<Vehicle>
  maintenanceRecords!: Table<MaintenanceRecord>
  odometerReadings!: Table<OdometerReading>
  fuelRecords!: Table<FuelRecord>

  constructor() {
    super('CarDB')
    this.version(1).stores({
      vehicle: '++id',
      maintenanceRecords: '++id, type, date, odometer',
      odometerReadings: '++id, date, value',
      fuelRecords: '++id, date, odometer',
    })
  }
}

export const db = new CarDB()
