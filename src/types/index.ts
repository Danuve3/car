export type FuelType = 'gasolina' | 'diesel' | 'eléctrico' | 'híbrido'

export type MaintenanceType =
  | 'cambio_aceite'
  | 'revision_general'
  | 'filtro_aire'
  | 'filtro_combustible'
  | 'pastillas_freno'
  | 'neumaticos'
  | 'bateria'
  | 'distribucion'
  | 'itv'
  | 'seguro'
  | 'averia'
  | 'otro'

export interface Attachment {
  id: string
  name: string
  type: 'image' | 'pdf'
  data: Blob
  size: number
  createdAt: Date
}

export interface Vehicle {
  id?: number
  make: string
  model: string
  year: number
  licensePlate: string
  vin?: string
  fuelType: FuelType
  currentOdometer: number
  color?: string
  photo?: Blob
  createdAt: Date
  updatedAt: Date
}

export interface MaintenanceRecord {
  id?: number
  type: MaintenanceType
  date: Date
  odometer: number
  cost?: number
  provider?: string
  notes?: string
  nextDueDate?: Date
  nextDueOdometer?: number
  attachments: Attachment[]
  createdAt: Date
  updatedAt: Date
}

export interface OdometerReading {
  id?: number
  value: number
  date: Date
  notes?: string
  photo?: Blob
}

export interface FuelRecord {
  id?: number
  date: Date
  odometer: number
  liters: number
  pricePerLiter: number
  totalCost: number
  fuelStation?: string
  fullTank: boolean
  receipt?: Blob
}

export const MAINTENANCE_LABELS: Record<MaintenanceType, string> = {
  cambio_aceite: 'Cambio de aceite',
  revision_general: 'Revisión general',
  filtro_aire: 'Filtro de aire',
  filtro_combustible: 'Filtro de combustible',
  pastillas_freno: 'Pastillas de freno',
  neumaticos: 'Neumáticos',
  bateria: 'Batería',
  distribucion: 'Distribución',
  itv: 'ITV',
  seguro: 'Seguro',
  averia: 'Avería',
  otro: 'Otro',
}
