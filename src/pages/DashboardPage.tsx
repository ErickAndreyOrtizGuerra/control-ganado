import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Beef, Baby, CalendarClock, Stethoscope, ChevronRight } from 'lucide-react'
import PageWrapper from '../components/layout/PageWrapper'
import { supabase } from '../lib/supabase'

interface Stats {
  vacasActivas: number
  partosEsteMes: number
  proximosPartos: number
  eventosSalud: number
}

function useDashboardStats() {
  const [stats, setStats] = useState<Stats>({ vacasActivas: 0, partosEsteMes: 0, proximosPartos: 0, eventosSalud: 0 })

  useEffect(() => {
    const hoy = new Date()
    const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString().split('T')[0]
    const finMes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).toISOString().split('T')[0]

    // Rango de partos que sugieren parto próximo (~283 días de gestación)
    // Partos de hace 220-310 días = parto esperado en los próximos ~60 días
    const hace220 = new Date(hoy); hace220.setDate(hoy.getDate() - 220)
    const hace310 = new Date(hoy); hace310.setDate(hoy.getDate() - 310)

    Promise.all([
      supabase.from('vacas').select('*', { count: 'exact', head: true }).eq('estado', 'activa'),
      supabase.from('partos').select('*', { count: 'exact', head: true }).gte('fecha_parto', inicioMes).lte('fecha_parto', finMes),
      supabase.from('partos').select('*', { count: 'exact', head: true })
        .gte('fecha_parto', hace310.toISOString().split('T')[0])
        .lte('fecha_parto', hace220.toISOString().split('T')[0]),
      supabase.from('eventos_salud').select('*', { count: 'exact', head: true }).gte('fecha', inicioMes).lte('fecha', finMes),
    ]).then(([v, p, prox, s]) => {
      setStats({
        vacasActivas: v.count ?? 0,
        partosEsteMes: p.count ?? 0,
        proximosPartos: prox.count ?? 0,
        eventosSalud: s.count ?? 0,
      })
    })
  }, [])

  return stats
}

const STAT_CARDS = [
  {
    key: 'vacasActivas' as keyof Stats,
    label: 'Vacas activas',
    Icon: Beef,
    bg: '#E6F1FB',
    color: '#042C53',
    iconBg: '#CCDFF5',
  },
  {
    key: 'partosEsteMes' as keyof Stats,
    label: 'Partos este mes',
    Icon: Baby,
    bg: '#EAF3DE',
    color: '#173404',
    iconBg: '#D2E9B8',
  },
  {
    key: 'proximosPartos' as keyof Stats,
    label: 'Próximos partos',
    Icon: CalendarClock,
    bg: '#FAEEDA',
    color: '#412402',
    iconBg: '#F3D9B0',
  },
  {
    key: 'eventosSalud' as keyof Stats,
    label: 'Eventos salud',
    Icon: Stethoscope,
    bg: '#EEEDFE',
    color: '#26215C',
    iconBg: '#D9D8FC',
  },
]

export default function DashboardPage() {
  const navigate = useNavigate()
  const stats = useDashboardStats()

  const hora = new Date().getHours()
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches'

  return (
    <PageWrapper>
      {/* Header saludo */}
      <div className="bg-white px-4 pt-10 pb-5 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-400 font-medium">{saludo} 👋</p>
            <h1 className="text-2xl font-bold text-gray-900 mt-0.5">Finca El Paraíso</h1>
          </div>
          <div
            className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0"
            style={{ backgroundColor: '#2D5016' }}
          >
            F
          </div>
        </div>
      </div>

      <div className="px-4 pt-5 space-y-5">
        {/* Grid 2×2 de estadísticas */}
        <div className="grid grid-cols-2 gap-3">
          {STAT_CARDS.map(({ key, label, Icon, bg, color, iconBg }) => (
            <div key={key} className="rounded-xl p-4" style={{ backgroundColor: bg }}>
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center mb-3"
                style={{ backgroundColor: iconBg }}
              >
                <Icon size={18} color={color} strokeWidth={2} />
              </div>
              <p className="text-2xl font-bold" style={{ color }}>{stats[key]}</p>
              <p className="text-xs font-medium mt-0.5" style={{ color, opacity: 0.75 }}>{label}</p>
            </div>
          ))}
        </div>

        {/* Acciones rápidas */}
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/agregar')}
            className="flex-1 py-3.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.97] transition-transform"
            style={{ backgroundColor: '#2D5016' }}
          >
            + Nueva vaca
          </button>
          <button
            onClick={() => navigate('/parto/nuevo')}
            className="flex-1 py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 active:scale-[0.97] transition-transform"
          >
            🍼 Registrar parto
          </button>
        </div>

        {/* Actividad reciente */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-800">Actividad reciente</h2>
            <button
              onClick={() => navigate('/ganado')}
              className="text-xs font-medium flex items-center gap-0.5"
              style={{ color: '#2D5016' }}
            >
              Ver todo <ChevronRight size={13} />
            </button>
          </div>

          <RecentActivity />
        </div>
      </div>
    </PageWrapper>
  )
}

function RecentActivity() {
  const [items, setItems] = useState<{ tipo: string; vaca: string; fecha: string; descripcion: string }[]>([])

  useEffect(() => {
    Promise.all([
      supabase
        .from('partos')
        .select('id, fecha_parto, vacas(nombre, numero_arete)')
        .order('fecha_parto', { ascending: false })
        .limit(3),
      supabase
        .from('eventos_salud')
        .select('id, fecha, tipo, vacas(nombre, numero_arete)')
        .order('fecha', { ascending: false })
        .limit(3),
      supabase
        .from('vacas')
        .select('id, nombre, numero_arete, created_at')
        .order('created_at', { ascending: false })
        .limit(3),
    ]).then(([partos, eventos, vacas]) => {
      const list: typeof items = []

      for (const p of partos.data ?? []) {
        const v = p.vacas as unknown as { nombre: string | null; numero_arete: string } | null
        list.push({
          tipo: 'parto',
          vaca: v?.nombre ?? v?.numero_arete ?? '—',
          fecha: p.fecha_parto,
          descripcion: 'Parto registrado',
        })
      }
      for (const e of eventos.data ?? []) {
        const v = e.vacas as unknown as { nombre: string | null; numero_arete: string } | null
        list.push({
          tipo: e.tipo,
          vaca: v?.nombre ?? v?.numero_arete ?? '—',
          fecha: e.fecha,
          descripcion: e.tipo.charAt(0).toUpperCase() + e.tipo.slice(1),
        })
      }
      for (const vc of vacas.data ?? []) {
        list.push({
          tipo: 'vaca_nueva',
          vaca: vc.nombre ?? vc.numero_arete,
          fecha: vc.created_at.split('T')[0],
          descripcion: 'Vaca registrada',
        })
      }

      list.sort((a, b) => b.fecha.localeCompare(a.fecha))
      setItems(list.slice(0, 5))
    })
  }, [])

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 p-6 text-center">
        <p className="text-gray-400 text-sm">Sin actividad reciente</p>
        <p className="text-gray-300 text-xs mt-1">Los registros aparecerán aquí</p>
      </div>
    )
  }

  const TIPO_CONFIG: Record<string, { bg: string; color: string; emoji: string }> = {
    parto:           { bg: '#FAEEDA', color: '#412402', emoji: '🍼' },
    vacunacion:      { bg: '#EAF3DE', color: '#173404', emoji: '💉' },
    desparasitacion: { bg: '#EAF3DE', color: '#173404', emoji: '🐛' },
    tratamiento:     { bg: '#EEEDFE', color: '#26215C', emoji: '💊' },
    revision:        { bg: '#E6F1FB', color: '#042C53', emoji: '🔍' },
    vaca_nueva:      { bg: '#E6F1FB', color: '#042C53', emoji: '🐄' },
    otro:            { bg: '#F1EFE8', color: '#5F5E5A', emoji: '📋' },
  }

  return (
    <div className="space-y-2">
      {items.map((item, i) => {
        const cfg = TIPO_CONFIG[item.tipo] ?? TIPO_CONFIG.otro
        const fecha = new Date(item.fecha + 'T00:00:00')
        const hoy = new Date()
        const diff = Math.floor((hoy.getTime() - fecha.getTime()) / 86400000)
        const label = diff === 0 ? 'Hoy' : diff === 1 ? 'Ayer' : `Hace ${diff} días`

        return (
          <div key={i} className="bg-white rounded-xl border border-gray-100 px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0" style={{ backgroundColor: cfg.bg }}>
              {cfg.emoji}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{item.descripcion}</p>
              <p className="text-xs text-gray-400 truncate">{item.vaca}</p>
            </div>
            <span className="text-xs text-gray-300 flex-shrink-0">{label}</span>
          </div>
        )
      })}
    </div>
  )
}
