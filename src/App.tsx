import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Layout } from './components/shared/Layout'
import Dashboard from './pages/Dashboard'
import Maintenance from './pages/Maintenance'
import MaintenanceForm from './pages/MaintenanceForm'
import OdometerPage from './pages/Odometer'
import FuelPage from './pages/Fuel'
import Stats from './pages/Stats'
import VehiclePage from './pages/Vehicle'
import Settings from './pages/Settings'
import { initTheme } from './store/theme'

initTheme()

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/mantenimiento" element={<Maintenance />} />
          <Route path="/mantenimiento/nuevo" element={<MaintenanceForm />} />
          <Route path="/kilometraje" element={<OdometerPage />} />
          <Route path="/combustible" element={<FuelPage />} />
          <Route path="/estadisticas" element={<Stats />} />
          <Route path="/vehiculo" element={<VehiclePage />} />
          <Route path="/ajustes" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
