import { useNavigate } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import type { Vaca } from '../../lib/types'
import { calcularEdad } from '../../lib/utils'

const BADGE: Record<string, { bg: string; color: string }> = {
  activa:     { bg: '#EAF3DE', color: '#27500A' },
  vendida:    { bg: '#F1EFE8', color: '#5F5E5A' },
  muerta:     { bg: '#F1EFE8', color: '#5F5E5A' },
  descartada: { bg: '#F1EFE8', color: '#5F5E5A' },
}

interface Props {
  vaca: Vaca
  fotoPrincipal?: string
}

export default function VacaCard({ vaca, fotoPrincipal }: Props) {
  const navigate = useNavigate()
  const inactiva = vaca.estado !== 'activa'
  const badge = BADGE[vaca.estado] ?? BADGE.activa

  const meta = [
    vaca.numero_arete,
    vaca.raza,
    vaca.sexo === 'hembra' ? 'Hembra' : 'Macho',
  ].filter(Boolean).join(' · ')

  const sub = [
    vaca.fecha_nacimiento ? calcularEdad(vaca.fecha_nacimiento) : null,
  ].filter(Boolean).join(' · ')

  return (
    <button
      onClick={() => navigate(`/ganado/${vaca.id}`)}
      className="w-full bg-white rounded-xl border border-gray-100 flex items-center gap-3 p-3 active:scale-[0.98] transition-transform text-left"
      style={{ opacity: inactiva ? 0.65 : 1 }}
    >
      {/* Foto */}
      <div className="w-15 h-15 rounded-xl overflow-hidden flex-shrink-0 bg-gray-50 flex items-center justify-center"
           style={{ width: 60, height: 60 }}>
        {fotoPrincipal
          ? <img src={fotoPrincipal} alt={vaca.nombre ?? ''} className="w-full h-full object-cover" />
          : <span className="text-3xl">🐄</span>
        }
      </div>

      {/* Texto */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 truncate text-[15px]">
          {vaca.nombre ?? 'Sin nombre'}
        </p>
        <p className="text-xs text-gray-400 mt-0.5 truncate">{meta}</p>
        {sub && <p className="text-xs text-gray-300 mt-0.5">{sub}</p>}
      </div>

      {/* Badge + flecha */}
      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
        <span
          className="text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize"
          style={{ backgroundColor: badge.bg, color: badge.color }}
        >
          {vaca.estado}
        </span>
        <ChevronRight size={16} color="#D1D5DB" />
      </div>
    </button>
  )
}