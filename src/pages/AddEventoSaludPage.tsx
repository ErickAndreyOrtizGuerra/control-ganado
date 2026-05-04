import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ChevronDown, Search, X } from 'lucide-react'
import PageWrapper from '../components/layout/PageWrapper'
import { crearEventoSalud } from '../hooks/useEventosSalud'
import { supabase } from '../lib/supabase'
import type { TipoEventoSalud } from '../lib/types'

const INPUT_CLASS = 'w-full bg-gray-50 border border-gray-100 rounded-lg px-4 py-3 text-base text-gray-900 focus:outline-none focus:border-gray-300 placeholder:text-gray-300'
const LABEL_CLASS = 'block text-[13px] font-medium text-gray-500 mb-1.5'

const TIPOS: { valor: TipoEventoSalud; label: string; emoji: string; bg: string; color: string }[] = [
  { valor: 'vacunacion',      label: 'Vacunación',      emoji: '💉', bg: '#EAF3DE', color: '#173404' },
  { valor: 'desparasitacion', label: 'Desparasitación', emoji: '🐛', bg: '#EAF3DE', color: '#173404' },
  { valor: 'tratamiento',     label: 'Tratamiento',     emoji: '💊', bg: '#EEEDFE', color: '#26215C' },
  { valor: 'revision',        label: 'Revisión',        emoji: '🔍', bg: '#E6F1FB', color: '#042C53' },
  { valor: 'otro',            label: 'Otro',            emoji: '📋', bg: '#F1EFE8', color: '#5F5E5A' },
]

interface VacaOpcion {
  id: string
  nombre: string | null
  numero_arete: string
  raza: string | null
}

export default function AddEventoSaludPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [vacaSeleccionada, setVacaSeleccionada] = useState<VacaOpcion | null>(null)
  const [tipo, setTipo] = useState<TipoEventoSalud>('vacunacion')
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0])
  const [producto, setProducto] = useState('')
  const [notas, setNotas] = useState('')

  const [vacasOpciones, setVacasOpciones] = useState<VacaOpcion[]>([])
  const [busquedaVaca, setBusquedaVaca] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const [guardando, setGuardando] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    supabase
      .from('vacas')
      .select('id, nombre, numero_arete, raza')
      .eq('estado', 'activa')
      .order('nombre', { ascending: true })
      .then(({ data }) => {
        const lista = data ?? []
        setVacasOpciones(lista)
        const vacaId = searchParams.get('vaca')
        if (vacaId) {
          const vaca = lista.find(v => v.id === vacaId)
          if (vaca) setVacaSeleccionada(vaca)
        }
      })
  }, [searchParams])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const vacasFiltradas = vacasOpciones.filter(v => {
    const q = busquedaVaca.toLowerCase()
    return (
      v.numero_arete.toLowerCase().includes(q) ||
      (v.nombre?.toLowerCase().includes(q) ?? false)
    )
  })

  function seleccionarVaca(v: VacaOpcion) {
    setVacaSeleccionada(v)
    setBusquedaVaca('')
    setShowDropdown(false)
  }

  async function handleGuardar() {
    if (!vacaSeleccionada) { setErrorMsg('Selecciona la vaca'); return }
    if (!fecha) { setErrorMsg('La fecha es obligatoria'); return }

    setGuardando(true)
    setErrorMsg(null)

    const result = await crearEventoSalud({
      vaca_id: vacaSeleccionada.id,
      tipo,
      fecha,
      producto: producto.trim() || null,
      notas: notas.trim() || null,
    })

    setGuardando(false)
    if (!result.ok) { setErrorMsg(result.error ?? 'Error guardando'); return }
    navigate(-1)
  }

  const labelVaca = vacaSeleccionada
    ? `${vacaSeleccionada.nombre ?? 'Sin nombre'} — ${vacaSeleccionada.numero_arete}`
    : 'Seleccionar vaca'

  return (
    <PageWrapper>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 pt-10 pb-4 flex items-center justify-between sticky top-0 z-40">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-gray-500 min-h-[44px]">
          <ArrowLeft size={18} />
          <span className="text-sm font-medium">Cancelar</span>
        </button>
        <h1 className="text-base font-bold text-gray-900">Evento de salud</h1>
        <div className="w-20" />
      </div>

      <div className="px-4 pt-5 space-y-4 pb-10">
        <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">

          {/* Vaca */}
          <div className="px-4 py-3.5" ref={dropdownRef}>
            <label className={LABEL_CLASS}>Vaca <span className="text-red-400">*</span></label>
            <button
              type="button"
              onClick={() => setShowDropdown(s => !s)}
              className="w-full bg-gray-50 border border-gray-100 rounded-lg px-4 py-3 text-base text-left flex items-center justify-between focus:outline-none"
            >
              <span className={vacaSeleccionada ? 'text-gray-900' : 'text-gray-300'}>{labelVaca}</span>
              <ChevronDown size={18} className={`text-gray-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
            </button>

            {showDropdown && (
              <div className="mt-1 bg-white border border-gray-100 rounded-xl shadow-lg overflow-hidden z-50">
                <div className="p-2 border-b border-gray-50 relative">
                  <Search size={15} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300" />
                  <input
                    autoFocus
                    type="text"
                    value={busquedaVaca}
                    onChange={e => setBusquedaVaca(e.target.value)}
                    placeholder="Buscar por nombre o arete..."
                    className="w-full bg-gray-50 rounded-lg pl-8 pr-3 py-2 text-sm focus:outline-none"
                  />
                  {busquedaVaca && (
                    <button onClick={() => setBusquedaVaca('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300">
                      <X size={14} />
                    </button>
                  )}
                </div>
                <div className="max-h-48 overflow-y-auto">
                  {vacasFiltradas.length === 0 ? (
                    <p className="text-sm text-gray-300 text-center py-4">Sin coincidencias</p>
                  ) : (
                    vacasFiltradas.map(v => (
                      <button
                        key={v.id}
                        onClick={() => seleccionarVaca(v)}
                        className="w-full px-4 py-3 text-left flex items-center gap-3 active:bg-gray-50 transition-colors border-b border-gray-50 last:border-0"
                      >
                        <span className="text-xl">🐄</span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-800 truncate">{v.nombre ?? 'Sin nombre'}</p>
                          <p className="text-xs text-gray-400">{[v.numero_arete, v.raza].filter(Boolean).join(' · ')}</p>
                        </div>
                        {vacaSeleccionada?.id === v.id && (
                          <span className="ml-auto text-[#2D5016] font-bold text-lg">✓</span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Tipo */}
          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Tipo de evento</label>
            <div className="grid grid-cols-2 gap-2">
              {TIPOS.map(t => (
                <button
                  key={t.valor}
                  type="button"
                  onClick={() => setTipo(t.valor)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 text-sm font-semibold transition-colors text-left"
                  style={
                    tipo === t.valor
                      ? { backgroundColor: t.bg, borderColor: t.color, color: t.color }
                      : { backgroundColor: '#F9FAFB', borderColor: '#F3F4F6', color: '#9CA3AF' }
                  }
                >
                  <span>{t.emoji}</span>
                  <span className="truncate">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Fecha */}
          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Fecha <span className="text-red-400">*</span></label>
            <input
              type="date"
              value={fecha}
              onChange={e => setFecha(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
              className={INPUT_CLASS}
            />
          </div>

          {/* Producto */}
          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Producto / Medicamento</label>
            <input
              type="text"
              value={producto}
              onChange={e => setProducto(e.target.value)}
              className={INPUT_CLASS}
              placeholder="Ej: Ivermectina 1%..."
            />
          </div>

          {/* Notas */}
          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Notas</label>
            <textarea
              value={notas}
              onChange={e => setNotas(e.target.value)}
              rows={3}
              className={INPUT_CLASS + ' resize-none'}
              placeholder="Observaciones adicionales..."
            />
          </div>
        </div>

        {errorMsg && (
          <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-sm text-red-600">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          onClick={handleGuardar}
          disabled={guardando}
          className="w-full py-4 rounded-2xl text-white font-bold text-base active:scale-[0.98] transition-all disabled:opacity-60"
          style={{ backgroundColor: '#2D5016' }}
        >
          {guardando ? 'Guardando...' : 'Guardar evento'}
        </button>
      </div>
    </PageWrapper>
  )
}
