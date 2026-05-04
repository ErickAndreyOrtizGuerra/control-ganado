import { BrowserRouter, Routes, Route } from 'react-router-dom'
import BottomNav from './components/layout/BottomNav'
import DashboardPage from './pages/DashboardPage'
import VacasListPage from './pages/VacasListPage'
import VacaDetailPage from './pages/VacaDetailPage'
import AddVacaPage from './pages/AddVacaPage'
import AddPartoPage from './pages/AddPartoPage'
import SaludPage from './pages/SaludPage'
import AddEventoSaludPage from './pages/AddEventoSaludPage'

export default function App() {
  return (
    <BrowserRouter>
      <div className="max-w-lg mx-auto relative min-h-screen bg-gray-100">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/ganado" element={<VacasListPage />} />
          <Route path="/ganado/:id" element={<VacaDetailPage />} />
          <Route path="/agregar" element={<AddVacaPage />} />
          <Route path="/parto/nuevo" element={<AddPartoPage />} />
          <Route path="/salud" element={<SaludPage />} />
          <Route path="/salud/nuevo" element={<AddEventoSaludPage />} />
        </Routes>
        <BottomNav />
      </div>
    </BrowserRouter>
  )
}
