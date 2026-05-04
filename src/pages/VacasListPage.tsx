import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, Plus } from 'lucide-react'
import PageWrapper from '../components/layout/PageWrapper'
import VacaCard from '../components/vacas/VacaCard'
import { useVacas } from '../hooks/useVacas'
import { supabase } from '../lib/supabase'
import type { Vaca } from '../lib/types'

type Filtro = 'todas' | 'hembras' | 'machos' | 'vendidas'

export default function VacasListPage() {
  const navigate = useNavigate()
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [busquedaDebounced, setBusquedaDebounced] = useState('')
  const [fotos, setFotos] = useState<Record<string, string>>({})

  useEffect(() => {
    const t = setTimeout(() => setBusquedaDebounced(busqueda), 300)
    return () => clearTimeout(t)
  }, [busqueda])

  const { vacas: todasVacas, cargando, error, recargar } = useVacas(busquedaDebounced, 'todas')

  // Filtrado client-side para poder mostrar conteos
  const vacasFiltradas = useMemo<Vaca[]>(() => {
    if (filtro === 'hembras') return todasVacas.filter(v => v.sexo === 'hembra' && v.estado === 'activa')
    if (filtro === 'machos')  return todasVacas.filter(v => v.sexo === 'macho'  && v.estado === 'activa')
    if (filtro === 'vendidas') return todasVacas.filter(v => ['vendida', 'muerta', 'descartada'].includes(v.estado))
    return todasVacas
  }, [todasVacas, filtro])

  const conteos = useMemo(() => ({
    todas:   todasVacas.length,
    hembras: todasVacas.filter(v => v.sexo === 'hembra' && v.estado === 'activa').length,
    machos:  todasVacas.filter(v => v.sexo === 'macho'  && v.estado === 'activa').length,
    vendidas: todasVacas.filter(v => ['vendida', 'muerta', 'descartada'].includes(v.estado)).length,
  }), [todasVacas])

  // Fotos principales
  useEffect(() => {
    if (todasVacas.length === 0) return
    supabase
      .from('fotos')
      .select('vaca_id, url_foto')
      .in('vaca_id', todasVacas.map(v => v.id))
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (!data) return
        const mapa: Record<string, string> = {}
        for (const f of data) {
          if (!mapa[f.vaca_id]) mapa[f.vaca_id] = f.url_foto
        }
        setFotos(mapa)
      })
  }, [todasVacas])

  const PILLS: { key: Filtro; label: string }[] = [
    { key: 'todas',   label: `Todas${conteos.todas   > 0 ? ` (${conteos.todas})`   : ''}` },
    { key: 'hembras', label: `Hembras${conteos.hembras > 0 ? ` (${conteos.hembras})` : ''}` },
    { key: 'machos',  label: `Machos${conteos.machos  > 0 ? ` (${conteos.machos})`  : ''}` },
    { key: 'vendidas',label: `Vendidas${conteos.vendidas > 0 ? ` (${conteos.vendidas})` : ''}` },
  ]

  return (
    <PageWrapper>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 pt-10 pb-4 sticky top-0 z-40">
        <h1 className="text-xl font-bold text-gray-900 mb-3">Ganado</h1>

        {/* Búsqueda */}
        <div className="relative">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o arete..."
            className="w-full bg-gray-50 rounded-xl pl-10 pr-10 py-2.5 text-sm border border-gray-100 focus:outline-none focus:border-gray-300"
          />
          {busqueda && (
            <button onClick={() => setBusqueda('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
              <X size={16} />
            </button>
          )}
        </div>

        {/* Pills */}
        <div className="flex gap-2 mt-3 overflow-x-auto pb-0.5">
          {PILLS.map(p => (
            <button
              key={p.key}
              onClick={() => setFiltro(p.key)}
              className="flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors"
              style={
                filtro === p.key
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
          [1, 2, 3, 4].map(i => (
            <div key={i} className="bg-white rounded-xl h-[76px] animate-pulse border border-gray-100" />
          ))
        ) : error ? (
          <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-sm text-red-600">
            <p className="font-medium">Error al cargar</p>
            <p className="mt-1 text-red-400">{error}</p>
            <button onClick={recargar} className="mt-2 underline font-medium">Reintentar</button>
          </div>
        ) : vacasFiltradas.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-300">
            <span className="text-6xl mb-4">🐄</span>
            <p className="text-base font-medium text-gray-400">
              {busquedaDebounced ? 'Sin resultados' : 'Sin vacas registradas'}
            </p>
            <p className="text-sm mt-1">
              {busquedaDebounced ? 'Prueba con otro término' : 'Usa + para agregar una'}
            </p>
          </div>
        ) : (
          vacasFiltradas.map(v => (
            <VacaCard key={v.id} vaca={v} fotoPrincipal={fotos[v.id]} />
          ))
        )}
      </div>

      {/* FAB */}
      <button
        onClick={() => navigate('/agregar')}
        className="fixed bottom-20 right-4 w-14 h-14 rounded-full shadow-lg flex items-center justify-center active:scale-95 transition-transform z-40"
        style={{ backgroundColor: '#2D5016' }}
      >
        <Plus size={26} color="white" strokeWidth={2.5} />
      </button>
    </PageWrapper>
  )
}