import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ChevronDown, Search, X } from 'lucide-react'
import PageWrapper from '../components/layout/PageWrapper'
import { crearParto } from '../hooks/usePartos'
import { supabase } from '../lib/supabase'
import type { ResultadoParto } from '../lib/types'

const INPUT_CLASS = 'w-full bg-gray-50 border border-gray-100 rounded-lg px-4 py-3 text-base text-gray-900 focus:outline-none focus:border-gray-300 placeholder:text-gray-300'
const LABEL_CLASS = 'block text-[13px] font-medium text-gray-500 mb-1.5'

const RESULTADOS: { valor: ResultadoParto; label: string; emoji: string; bg: string; color: string }[] = [
  { valor: 'exitoso',        label: 'Exitoso',        emoji: '✅', bg: '#EAF3DE', color: '#27500A' },
  { valor: 'complicaciones', label: 'Complicaciones', emoji: '⚠️', bg: '#FAEEDA', color: '#633806' },
  { valor: 'muerta_cria',    label: 'Cría muerta',    emoji: '😢', bg: '#F1EFE8', color: '#5F5E5A' },
  { valor: 'aborto',         label: 'Aborto',         emoji: '❌', bg: '#FEE2E2', color: '#991B1B' },
]

interface VacaOpcion {
  id: string
  nombre: string | null
  numero_arete: string
  raza: string | null
}

export default function AddPartoPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Estado del formulario
  const [vacaSeleccionada, setVacaSeleccionada] = useState<VacaOpcion | null>(null)
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0])
  const [resultado, setResultado] = useState<ResultadoParto>('exitoso')
  const [observaciones, setObservaciones] = useState('')
  const [registrarCria, setRegistrarCria] = useState(false)
  const [criaNombre, setCriaNombre] = useState('')
  const [criaArete, setCriaArete] = useState('')

  // Dropdown de vacas
  const [vacasOpciones, setVacasOpciones] = useState<VacaOpcion[]>([])
  const [busquedaVaca, setBusquedaVaca] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const [guardando, setGuardando] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Cargar vacas activas
  useEffect(() => {
    supabase
      .from('vacas')
      .select('id, nombre, numero_arete, raza')
      .eq('estado', 'activa')
      .eq('sexo', 'hembra')
      .order('nombre', { ascending: true })
      .then(({ data }) => {
        const lista = data ?? []
        setVacasOpciones(lista)

        // Pre-seleccionar si viene ?vaca=<id>
        const vacaId = searchParams.get('vaca')
        if (vacaId) {
          const vaca = lista.find(v => v.id === vacaId)
          if (vaca) setVacaSeleccionada(vaca)
        }
      })
  }, [searchParams])

  // Cerrar dropdown al clicar afuera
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
    if (!vacaSeleccionada) { setErrorMsg('Selecciona la vaca madre'); return }
    if (!fecha)            { setErrorMsg('La fecha es obligatoria'); return }
    if (registrarCria && !criaArete.trim()) {
      setErrorMsg('El arete de la cría es obligatorio')
      return
    }

    setGuardando(true)
    setErrorMsg(null)

    const result = await crearParto(
      {
        vaca_id: vacaSeleccionada.id,
        fecha_parto: fecha,
        resultado,
        observaciones: observaciones.trim() || null,
      },
      registrarCria && criaArete.trim()
        ? { nombre: criaNombre.trim() || null, numero_arete: criaArete.trim() }
        : undefined
    )

    setGuardando(false)

    if (!result.ok) { setErrorMsg(result.error ?? 'Error guardando'); return }

    navigate(-1)
  }

  const labelVaca = vacaSeleccionada
    ? `${vacaSeleccionada.nombre ?? 'Sin nombre'} — ${vacaSeleccionada.numero_arete}`
    : 'Seleccionar vaca madre'

  return (
    <PageWrapper>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 pt-10 pb-4 flex items-center justify-between sticky top-0 z-40">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-gray-500 min-h-[44px]">
          <ArrowLeft size={18} />
          <span className="text-sm font-medium">Cancelar</span>
        </button>
        <h1 className="text-base font-bold text-gray-900">Registrar parto</h1>
        <div className="w-20" />
      </div>

      <div className="px-4 pt-5 space-y-4 pb-10">

        <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">

          {/* Vaca madre */}
          <div className="px-4 py-3.5" ref={dropdownRef}>
            <label className={LABEL_CLASS}>Vaca madre <span className="text-red-400">*</span></label>
            <button
              type="button"
              onClick={() => setShowDropdown(s => !s)}
              className="w-full bg-gray-50 border border-gray-100 rounded-lg px-4 py-3 text-base text-left flex items-center justify-between focus:outline-none"
            >
              <span className={vacaSeleccionada ? 'text-gray-900' : 'text-gray-300'}>
                {labelVaca}
              </span>
              <ChevronDown size={18} className={`text-gray-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
            </button>

            {showDropdown && (
              <div className="mt-1 bg-white border border-gray-100 rounded-xl shadow-lg overflow-hidden z-50">
                {/* Búsqueda dentro del dropdown */}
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

          {/* Fecha del parto */}
          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Fecha del parto <span className="text-red-400">*</span></label>
            <input
              type="date"
              value={fecha}
              onChange={e => setFecha(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
              className={INPUT_CLASS}
            />
          </div>

          {/* Resultado */}
          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Resultado</label>
            <div className="grid grid-cols-2 gap-2">
              {RESULTADOS.map(r => (
                <button
                  key={r.valor}
                  type="button"
                  onClick={() => setResultado(r.valor)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 text-sm font-semibold transition-colors text-left"
                  style={
                    resultado === r.valor
                      ? { backgroundColor: r.bg, borderColor: r.color, color: r.color }
                      : { backgroundColor: '#F9FAFB', borderColor: '#F3F4F6', color: '#9CA3AF' }
                  }
                >
                  <span>{r.emoji}</span>
                  <span>{r.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Observaciones */}
          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Observaciones</label>
            <textarea
              value={observaciones}
              onChange={e => setObservaciones(e.target.value)}
              rows={3}
              className={INPUT_CLASS + ' resize-none'}
              placeholder="Detalles adicionales del parto..."
            />
          </div>
        </div>

        {/* Toggle registrar cría */}
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <button
            type="button"
            onClick={() => setRegistrarCria(s => !s)}
            className="w-full flex items-center justify-between"
          >
            <div>
              <p className="text-sm font-semibold text-gray-800">Registrar cría</p>
              <p className="text-xs text-gray-400 mt-0.5">Crear una nueva vaca para la cría automáticamente</p>
            </div>
            <div
              className="w-12 h-6 rounded-full transition-colors flex-shrink-0 flex items-center px-0.5"
              style={{ backgroundColor: registrarCria ? '#2D5016' : '#E5E7EB' }}
            >
              <div
                className="w-5 h-5 rounded-full bg-white shadow-sm transition-transform"
                style={{ transform: registrarCria ? 'translateX(24px)' : 'translateX(0)' }}
              />
            </div>
          </button>

          {registrarCria && (
            <div className="mt-4 space-y-3 pt-4 border-t border-gray-50">
              <div>
                <label className={LABEL_CLASS}>Arete de la cría <span className="text-red-400">*</span></label>
                <input
                  type="text"
                  value={criaArete}
                  onChange={e => setCriaArete(e.target.value)}
                  className={INPUT_CLASS}
                  placeholder="Ej: GT-045"
                  autoCapitalize="characters"
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Nombre de la cría</label>
                <input
                  type="text"
                  value={criaNombre}
                  onChange={e => setCriaNombre(e.target.value)}
                  className={INPUT_CLASS}
                  placeholder="Opcional"
                />
              </div>
            </div>
          )}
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
          {guardando ? 'Guardando...' : 'Guardar parto'}
        </button>
      </div>
    </PageWrapper>
  )
}