import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Stethoscope } from 'lucide-react'
import PageWrapper from '../components/layout/PageWrapper'
import { supabase } from '../lib/supabase'
import { formatFecha } from '../lib/utils'

const TIPO_CONFIG: Record<string, { bg: string; color: string; emoji: string; label: string }> = {
  vacunacion:      { bg: '#EAF3DE', color: '#173404', emoji: '💉', label: 'Vacunación' },
  desparasitacion: { bg: '#EAF3DE', color: '#173404', emoji: '🐛', label: 'Desparasitación' },
  tratamiento:     { bg: '#EEEDFE', color: '#26215C', emoji: '💊', label: 'Tratamiento' },
  revision:        { bg: '#E6F1FB', color: '#042C53', emoji: '🔍', label: 'Revisión' },
  otro:            { bg: '#F1EFE8', color: '#5F5E5A', emoji: '📋', label: 'Otro' },
}

interface Evento {
  id: string
  tipo: string
  fecha: string
  producto: string | null
  notas: string | null
  vaca_nombre: string
  vaca_arete: string
}

interface Stats {
  esteMes: number
  vacunas: number
  tratamientos: number
}

export default function SaludPage() {
  const navigate = useNavigate()
  const [eventos, setEventos] = useState<Evento[]>([])
  const [stats, setStats] = useState<Stats>({ esteMes: 0, vacunas: 0, tratamientos: 0 })
  const [cargando, setCargando] = useState(true)
  const [filtroTipo, setFiltroTipo] = useState<string>('todos')

  useEffect(() => {
    const hoy = new Date()
    const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString().split('T')[0]
    const finMes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).toISOString().split('T')[0]

    Promise.all([
      supabase
        .from('eventos_salud')
        .select('id, tipo, fecha, producto, notas, vacas(nombre, numero_arete)')
        .order('fecha', { ascending: false })
        .limit(30),
      supabase.from('eventos_salud').select('*', { count: 'exact', head: true }).gte('fecha', inicioMes).lte('fecha', finMes),
      supabase.from('eventos_salud').select('*', { count: 'exact', head: true }).eq('tipo', 'vacunacion').gte('fecha', inicioMes),
      supabase.from('eventos_salud').select('*', { count: 'exact', head: true }).eq('tipo', 'tratamiento').gte('fecha', inicioMes),
    ]).then(([evRes, mesRes, vacRes, tratRes]) => {
      const evList: Evento[] = (evRes.data ?? []).map(e => {
        const v = e.vacas as unknown as { nombre: string | null; numero_arete: string } | null
        return {
          id: e.id,
          tipo: e.tipo,
          fecha: e.fecha,
          producto: e.producto,
          notas: e.notas,
          vaca_nombre: v?.nombre ?? '—',
          vaca_arete: v?.numero_arete ?? '',
        }
      })
      setEventos(evList)
      setStats({ esteMes: mesRes.count ?? 0, vacunas: vacRes.count ?? 0, tratamientos: tratRes.count ?? 0 })
      setCargando(false)
    })
  }, [])

  const eventosFiltrados = filtroTipo === 'todos' ? eventos : eventos.filter(e => e.tipo === filtroTipo)

  const PILLS = [
    { key: 'todos',           label: 'Todos' },
    { key: 'vacunacion',      label: 'Vacunas' },
    { key: 'desparasitacion', label: 'Desparasitación' },
    { key: 'tratamiento',     label: 'Tratamientos' },
    { key: 'revision',        label: 'Revisiones' },
  ]

  return (
    <PageWrapper>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 pt-10 pb-4 sticky top-0 z-40">
        <h1 className="text-xl font-bold text-gray-900 mb-4">Salud</h1>

        {/* Stats mini */}
        <div className="flex gap-2 mb-3">
          <MiniStat label="Este mes" value={stats.esteMes} bg="#EAF3DE" color="#173404" />
          <MiniStat label="Vacunas" value={stats.vacunas} bg="#E6F1FB" color="#042C53" />
          <MiniStat label="Tratamientos" value={stats.tratamientos} bg="#EEEDFE" color="#26215C" />
        </div>

        {/* Pills */}
        <div className="flex gap-2 overflow-x-auto pb-0.5">
          {PILLS.map(p => (
            <button
              key={p.key}
              onClick={() => setFiltroTipo(p.key)}
              className="flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors"
              style={
                filtroTipo === p.key
                  ? { backgroundColor: '#2D5016', color: '#fff' }
                  : { backgroundColor: '#fff', color: '#6B7280', border: '1px solid #E5E7EB' }
              }
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pt-4 space-y-2">
        {cargando ? (
          [1, 2, 3].map(i => (
            <div key={i} className="bg-white rounded-xl h-20 animate-pulse border border-gray-100" />
          ))
        ) : eventosFiltrados.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-300">
            <Stethoscope size={48} className="mb-3 opacity-30" />
            <p className="text-sm text-gray-400 font-medium">Sin eventos de salud</p>
            <p className="text-xs mt-1">Los registros aparecerán aquí</p>
          </div>
        ) : (
          eventosFiltrados.map(ev => {
            const cfg = TIPO_CONFIG[ev.tipo] ?? TIPO_CONFIG.otro
            return (
              <div key={ev.id} className="bg-white rounded-xl border border-gray-100 flex items-center gap-3 p-3">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                  style={{ backgroundColor: cfg.bg }}
                >
                  {cfg.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900">{cfg.label}</p>
                  <p className="text-xs text-gray-400 truncate">{ev.vaca_nombre}</p>
                  {ev.producto && <p className="text-xs text-gray-300 truncate">{ev.producto}</p>}
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <span className="text-xs text-gray-300">{formatFecha(ev.fecha)}</span>
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: cfg.bg, color: cfg.color }}
                  >
                    {cfg.label}
                  </span>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* FAB */}
      <button
        onClick={() => navigate('/salud/nuevo')}
        className="fixed bottom-20 right-4 w-14 h-14 rounded-full shadow-lg flex items-center justify-center active:scale-95 transition-transform z-40"
        style={{ backgroundColor: '#2D5016' }}
      >
        <Plus size={26} color="white" strokeWidth={2.5} />
      </button>
    </PageWrapper>
  )
}

function MiniStat({ label, value, bg, color }: { label: string; value: number; bg: string; color: string }) {
  return (
    <div className="flex-1 rounded-xl px-3 py-2.5 text-center" style={{ backgroundColor: bg }}>
      <p className="text-lg font-bold" style={{ color }}>{value}</p>
      <p className="text-[10px] font-medium mt-0.5" style={{ color, opacity: 0.8 }}>{label}</p>
    </div>
  )
}