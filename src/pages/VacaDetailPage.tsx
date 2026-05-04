import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, MoreVertical, Camera, Loader2, ChevronRight, Trash2 } from 'lucide-react'
import PageWrapper from '../components/layout/PageWrapper'
import { useVaca, actualizarVaca, agregarFotoAVaca, eliminarVaca, eliminarFoto } from '../hooks/useVacas'
import { usePartosPorVaca, eliminarParto } from '../hooks/usePartos'
import { useEventosSaludPorVaca, eliminarEventoSalud } from '../hooks/useEventosSalud'
import { supabase } from '../lib/supabase'
import ConfirmModal from '../components/ConfirmModal'
import { formatFecha, calcularEdad } from '../lib/utils'
import type { EstadoVaca, ResultadoParto, Parto, EventoSalud, SexoVaca } from '../lib/types'

// ── Interfaces de familia ──────────────────────────────────────────────────────

interface VacaSimple {
  id: string
  nombre: string | null
  numero_arete: string
  raza: string | null
}

interface CriaInfo {
  id: string
  nombre: string | null
  numero_arete: string
  sexo: SexoVaca
  fecha_nacimiento: string | null
  estado: string
}

// ── Hook de familia ────────────────────────────────────────────────────────────

function useFamiliaVaca(vacaId: string, madreId: string | null) {
  const [madre, setMadre] = useState<VacaSimple | null>(null)
  const [crias, setCrias] = useState<CriaInfo[]>([])
  const [cargando, setCargando] = useState(true)

  const cargar = () => {
    setCargando(true)
    Promise.all([
      supabase
        .from('vacas')
        .select('id, nombre, numero_arete, sexo, fecha_nacimiento, estado')
        .eq('madre_id', vacaId)
        .order('fecha_nacimiento', { ascending: true }),
      supabase
        .from('partos')
        .select('cria_id, fecha_parto')
        .eq('vaca_id', vacaId)
        .not('cria_id', 'is', null),
      madreId
        ? supabase.from('vacas').select('id, nombre, numero_arete, raza').eq('id', madreId).single()
        : Promise.resolve({ data: null }),
    ]).then(([criasRes, partosRes, madreRes]) => {
      const partoMap = new Map<string, string>()
      for (const p of (partosRes.data ?? []) as { cria_id: string; fecha_parto: string }[]) {
        if (p.cria_id) partoMap.set(p.cria_id, p.fecha_parto)
      }
      setCrias(
        ((criasRes.data ?? []) as CriaInfo[]).map(c => ({
          ...c,
          fecha_nacimiento: c.fecha_nacimiento ?? partoMap.get(c.id) ?? null,
        }))
      )
      if (madreRes.data) setMadre(madreRes.data as unknown as VacaSimple)
      setCargando(false)
    })
  }

  useEffect(() => { cargar() }, [vacaId, madreId]) // eslint-disable-line react-hooks/exhaustive-deps

  return { madre, crias, cargando, recargar: cargar }
}

// ── Constantes ─────────────────────────────────────────────────────────────────

const ESTADO_BADGE: Record<EstadoVaca, { bg: string; color: string }> = {
  activa:     { bg: '#EAF3DE', color: '#27500A' },
  vendida:    { bg: '#F1EFE8', color: '#5F5E5A' },
  muerta:     { bg: '#F1EFE8', color: '#5F5E5A' },
  descartada: { bg: '#F1EFE8', color: '#5F5E5A' },
}

const RESULTADO_CFG: Record<ResultadoParto, { label: string; bg: string; color: string }> = {
  exitoso:        { label: 'Exitoso',        bg: '#EAF3DE', color: '#27500A' },
  aborto:         { label: 'Aborto',         bg: '#FEE2E2', color: '#991B1B' },
  muerta_cria:    { label: 'Cría muerta',    bg: '#F1EFE8', color: '#5F5E5A' },
  complicaciones: { label: 'Complicaciones', bg: '#FAEEDA', color: '#633806' },
}

const SALUD_CFG: Record<string, { bg: string; color: string; emoji: string; label: string }> = {
  vacunacion:      { bg: '#EAF3DE', color: '#173404', emoji: '💉', label: 'Vacunación' },
  desparasitacion: { bg: '#EAF3DE', color: '#173404', emoji: '🐛', label: 'Desparasitación' },
  tratamiento:     { bg: '#EEEDFE', color: '#26215C', emoji: '💊', label: 'Tratamiento' },
  revision:        { bg: '#E6F1FB', color: '#042C53', emoji: '🔍', label: 'Revisión' },
  otro:            { bg: '#F1EFE8', color: '#5F5E5A', emoji: '📋', label: 'Otro' },
}

type Tab = 'info' | 'fotos' | 'partos' | 'salud'
const TABS: Tab[] = ['info', 'fotos', 'partos', 'salud']
const TAB_LABEL: Record<Tab, string> = { info: 'Info', fotos: 'Fotos', partos: 'Partos', salud: 'Salud' }

// ── Componente principal ───────────────────────────────────────────────────────

export default function VacaDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [tab, setTab] = useState<Tab>('info')
  const [subiendoFoto, setSubiendoFoto] = useState(false)
  const [showMenu, setShowMenu] = useState(false)

  const { vaca, fotos, cargando, error, recargar } = useVaca(id!)
  const { partos, cargando: cargandoPartos, recargar: recargarPartos } = usePartosPorVaca(id!)
  const { eventos, cargando: cargandoEventos, recargar: recargarEventos } = useEventosSaludPorVaca(id!)
  const { madre, crias, cargando: cargandoFamilia, recargar: recargarFamilia } = useFamiliaVaca(id!, vaca?.madre_id ?? null)

  // ── Delete vaca ──
  const [showDeleteVaca, setShowDeleteVaca] = useState(false)
  const [deletingVaca, setDeletingVaca] = useState(false)
  const [deleteVacaError, setDeleteVacaError] = useState<string | null>(null)

  // ── Delete parto ──
  const [partoAEliminar, setPartoAEliminar] = useState<string | null>(null)
  const [deletingParto, setDeletingParto] = useState(false)

  // ── Delete evento salud ──
  const [eventoAEliminar, setEventoAEliminar] = useState<string | null>(null)
  const [deletingEvento, setDeletingEvento] = useState(false)

  // ── Acciones cría ──
  const [criaAccion, setCriaAccion] = useState<{ id: string; nombre: string | null } | null>(null)
  const [procesandoCria, setProcesandoCria] = useState(false)

  // ── Delete foto ──
  const [fotoAEliminar, setFotoAEliminar] = useState<{ id: string; url_foto: string } | null>(null)
  const [deletingFoto, setDeletingFoto] = useState(false)

  // Cerrar menú al clicar afuera
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  async function handleFotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !id) return
    setSubiendoFoto(true)
    await agregarFotoAVaca(id, file)
    setSubiendoFoto(false)
    recargar()
    e.target.value = ''
  }

  async function handleCambiarEstado(estado: EstadoVaca) {
    if (!id) return
    await actualizarVaca(id, { estado })
    recargar()
  }

  async function handleEliminarVaca() {
    if (!id) return
    setDeletingVaca(true)
    setDeleteVacaError(null)
    const result = await eliminarVaca(id)
    setDeletingVaca(false)
    if (result.ok) {
      navigate('/ganado', { replace: true })
    } else {
      setDeleteVacaError(result.error ?? 'Error desconocido. Revisa la consola.')
    }
  }

  async function handleEliminarParto() {
    if (!partoAEliminar) return
    setDeletingParto(true)
    await eliminarParto(partoAEliminar)
    setDeletingParto(false)
    setPartoAEliminar(null)
    recargarPartos()
  }

  async function handleEliminarEvento() {
    if (!eventoAEliminar) return
    setDeletingEvento(true)
    await eliminarEventoSalud(eventoAEliminar)
    setDeletingEvento(false)
    setEventoAEliminar(null)
    recargarEventos()
  }

  async function handleDesvincularCria() {
    if (!criaAccion) return
    setProcesandoCria(true)
    await actualizarVaca(criaAccion.id, { madre_id: null })
    setProcesandoCria(false)
    setCriaAccion(null)
    recargarFamilia()
  }

  async function handleEliminarCria() {
    if (!criaAccion) return
    setProcesandoCria(true)
    await eliminarVaca(criaAccion.id)
    setProcesandoCria(false)
    setCriaAccion(null)
    recargarFamilia()
  }

  async function handleEliminarFoto() {
    if (!fotoAEliminar) return
    setDeletingFoto(true)
    await eliminarFoto(fotoAEliminar.id, fotoAEliminar.url_foto)
    setDeletingFoto(false)
    setFotoAEliminar(null)
    recargar()
  }

  // ── Skeleton ───────────────────────────────────────────────────────────────
  if (cargando) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b border-gray-100 h-14 sticky top-0 z-40" />
        <div className="px-4 space-y-3 mt-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col items-center gap-3">
            <div className="w-20 h-20 rounded-full bg-gray-100 animate-pulse" />
            <div className="w-36 h-5 bg-gray-100 rounded-lg animate-pulse" />
            <div className="w-52 h-4 bg-gray-100 rounded-lg animate-pulse" />
            <div className="flex gap-2">
              {[1, 2, 3].map(i => <div key={i} className="w-16 h-5 bg-gray-100 rounded-full animate-pulse" />)}
            </div>
          </div>
          <div className="bg-gray-100 rounded-xl h-10 animate-pulse" />
          <div className="bg-white rounded-xl border border-gray-100 h-48 animate-pulse" />
        </div>
      </div>
    )
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error || !vaca) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-8 text-center">
        <p className="text-gray-500 font-medium">{error ?? 'Vaca no encontrada'}</p>
        <button onClick={() => navigate(-1)} className="mt-4 text-sm underline text-gray-400">Volver</button>
      </div>
    )
  }

  const fotoPrincipal = fotos[0]?.url_foto
  const estadoBadge = ESTADO_BADGE[vaca.estado]
  const meta = [vaca.numero_arete, vaca.raza, vaca.sexo === 'hembra' ? 'Hembra' : 'Macho']
    .filter(Boolean).join(' · ')

  return (
    <PageWrapper>
      {/* ── Barra de navegación ── */}
      <div className="sticky top-0 z-40 bg-white border-b border-gray-100 flex items-center justify-between px-4 h-14">
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 flex items-center justify-center rounded-full active:bg-gray-100 transition-colors"
        >
          <ArrowLeft size={20} color="#374151" />
        </button>

        {/* Menú ⋮ */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowMenu(s => !s)}
            className="w-10 h-10 flex items-center justify-center rounded-full active:bg-gray-100 transition-colors"
          >
            <MoreVertical size={20} color="#374151" />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-12 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden min-w-[180px] z-50">
              <button
                onClick={() => { setShowMenu(false); setShowDeleteVaca(true) }}
                className="w-full px-4 py-3 text-left text-sm font-semibold text-[#E24B4A] flex items-center gap-2.5 active:bg-red-50"
              >
                <Trash2 size={15} />
                Eliminar vaca
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Card de perfil ── */}
      <div className="mx-4 mt-4">
        <div className="bg-white rounded-2xl border border-gray-100 px-5 py-6">
          <div className="flex flex-col items-center">
            <div
              className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: '#EAF3DE' }}
            >
              {fotoPrincipal
                ? <img src={fotoPrincipal} alt={vaca.nombre ?? ''} className="w-full h-full object-cover" />
                : <span className="text-4xl leading-none select-none">🐄</span>
              }
            </div>
            <h2 className="mt-3 text-xl font-bold text-gray-900 text-center leading-tight">
              {vaca.nombre ?? 'Sin nombre'}
            </h2>
            <p className="mt-1 text-[13px] text-gray-400 text-center">{meta}</p>
            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
              <span
                className="text-[11px] font-bold px-2.5 py-0.5 rounded-full capitalize"
                style={{ backgroundColor: estadoBadge.bg, color: estadoBadge.color }}
              >
                {vaca.estado}
              </span>
              {vaca.fecha_nacimiento && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E6F1FB] text-[#0C447C]">
                  {calcularEdad(vaca.fecha_nacimiento)}
                </span>
              )}
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EEEDFE] text-[#3C3489]">
                {partos.length} parto{partos.length !== 1 ? 's' : ''}
              </span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAEEDA] text-[#633806]">
                {fotos.length} foto{fotos.length !== 1 ? 's' : ''}
              </span>
              {crias.length > 0 && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EAF3DE] text-[#173404]">
                  {crias.length} cría{crias.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="px-4 mt-3">
        <div className="bg-gray-100 rounded-xl p-1 flex gap-1">
          {TABS.map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="flex-1 py-2 rounded-lg text-xs font-semibold transition-all"
              style={
                tab === t
                  ? { backgroundColor: '#2D5016', color: '#fff' }
                  : { backgroundColor: 'transparent', color: '#9CA3AF' }
              }
            >
              {TAB_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      {/* ── Contenido de tabs ── */}
      <div className="px-4 mt-3 pb-10 space-y-3">

        {/* Info */}
        {tab === 'info' && (
          <>
            <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">
              <InfoRow label="Número de arete" value={vaca.numero_arete} />
              {vaca.nombre     && <InfoRow label="Nombre"           value={vaca.nombre} />}
              {vaca.raza       && <InfoRow label="Raza"             value={vaca.raza} />}
              <InfoRow label="Sexo" value={vaca.sexo === 'hembra' ? '♀ Hembra' : '♂ Macho'} />
              {vaca.fecha_nacimiento && (
                <>
                  <InfoRow label="Fecha nacimiento" value={formatFecha(vaca.fecha_nacimiento)} />
                  <InfoRow label="Edad"             value={calcularEdad(vaca.fecha_nacimiento)} />
                </>
              )}
              <InfoRow label="Fecha ingreso" value={formatFecha(vaca.fecha_ingreso)} />
              {vaca.notas && <InfoRow label="Notas" value={vaca.notas} />}
            </div>

            <FamiliaSection
              madre={madre}
              crias={crias}
              cargando={cargandoFamilia}
              onCriaAction={(criaId, nombre) => setCriaAccion({ id: criaId, nombre })}
            />

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">Acciones rápidas</p>
              <div className="grid grid-cols-3 gap-2">
                <ActionBtn
                  bg="#EAF3DE" color="#27500A" emoji="📷" label="Foto"
                  onClick={() => fileInputRef.current?.click()}
                  loading={subiendoFoto}
                />
                <ActionBtn bg="#EEEDFE" color="#3C3489" emoji="💉" label="Salud" onClick={() => navigate(`/salud/nuevo?vaca=${id}`)} />
                <ActionBtn bg="#FAEEDA" color="#633806" emoji="🍼" label="Parto" onClick={() => navigate(`/parto/nuevo?vaca=${id}`)} />
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">Estado</p>
              <div className="grid grid-cols-2 gap-2">
                {(['activa', 'vendida', 'muerta', 'descartada'] as EstadoVaca[]).map(e => (
                  <button
                    key={e}
                    onClick={() => handleCambiarEstado(e)}
                    className="py-2.5 rounded-xl text-xs font-semibold capitalize border transition-colors"
                    style={
                      vaca.estado === e
                        ? { backgroundColor: '#2D5016', borderColor: '#2D5016', color: '#fff' }
                        : { backgroundColor: '#fff', borderColor: '#E5E7EB', color: '#9CA3AF' }
                    }
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Fotos */}
        {tab === 'fotos' && (
          <>
            {fotos.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {fotos.map(f => (
                  <div key={f.id} className="aspect-square rounded-xl overflow-hidden bg-gray-100 relative group">
                    <img src={f.url_foto} alt={f.descripcion ?? ''} className="w-full h-full object-cover" />
                    <button
                      onClick={() => setFotoAEliminar(f)}
                      className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full bg-black/60 flex items-center justify-center active:scale-95 transition-transform"
                    >
                      <Trash2 size={13} color="white" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 bg-white rounded-xl border border-gray-100">
                <Camera size={36} className="mb-2 text-gray-200" />
                <p className="text-sm text-gray-400">Sin fotos aún</p>
              </div>
            )}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={subiendoFoto}
              className="w-full py-3.5 rounded-xl border-2 border-dashed border-gray-200 text-sm text-gray-400 font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-50"
            >
              {subiendoFoto ? <Loader2 size={15} className="animate-spin" /> : '📷'}
              {subiendoFoto ? 'Subiendo...' : 'Agregar foto'}
            </button>
          </>
        )}

        {/* Partos */}
        {tab === 'partos' && (
          <TabPartos
            partos={partos}
            cargando={cargandoPartos}
            onAgregar={() => navigate(`/parto/nuevo?vaca=${id}`)}
            onEliminar={setPartoAEliminar}
          />
        )}

        {/* Salud */}
        {tab === 'salud' && (
          <TabSalud
            eventos={eventos}
            cargando={cargandoEventos}
            onAgregar={() => navigate(`/salud/nuevo?vaca=${id}`)}
            onEliminar={setEventoAEliminar}
          />
        )}
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFotoChange} />

      {/* ── Modales de confirmación ── */}

      {/* Eliminar vaca */}
      <ConfirmModal
        visible={showDeleteVaca}
        title={`¿Eliminar a ${vaca.nombre ?? vaca.numero_arete}?`}
        message="Se eliminarán también sus partos, fotos y eventos de salud. Esta acción no se puede deshacer."
        onClose={() => { setShowDeleteVaca(false); setDeleteVacaError(null) }}
        errorMsg={deleteVacaError}
        actions={[
          { label: 'Eliminar vaca', variant: 'danger', isLoading: deletingVaca, onClick: handleEliminarVaca },
          { label: 'Cancelar', variant: 'ghost', onClick: () => { setShowDeleteVaca(false); setDeleteVacaError(null) } },
        ]}
      />

      {/* Eliminar parto */}
      <ConfirmModal
        visible={partoAEliminar !== null}
        title="¿Eliminar este parto?"
        message="Se eliminará el registro de parto. La cría vinculada no se eliminará."
        onClose={() => setPartoAEliminar(null)}
        actions={[
          { label: 'Eliminar parto', variant: 'danger', isLoading: deletingParto, onClick: handleEliminarParto },
          { label: 'Cancelar', variant: 'ghost', onClick: () => setPartoAEliminar(null) },
        ]}
      />

      {/* Eliminar evento salud */}
      <ConfirmModal
        visible={eventoAEliminar !== null}
        title="¿Eliminar este evento?"
        message="Se eliminará el registro de salud permanentemente."
        onClose={() => setEventoAEliminar(null)}
        actions={[
          { label: 'Eliminar evento', variant: 'danger', isLoading: deletingEvento, onClick: handleEliminarEvento },
          { label: 'Cancelar', variant: 'ghost', onClick: () => setEventoAEliminar(null) },
        ]}
      />

      {/* Acciones cría */}
      <ConfirmModal
        visible={criaAccion !== null}
        title={`¿Qué hacer con ${criaAccion?.nombre ?? 'esta cría'}?`}
        message="Puedes desvincular la relación madre-hija o eliminar la vaca cría por completo."
        onClose={() => setCriaAccion(null)}
        actions={[
          { label: 'Eliminar vaca cría', variant: 'danger', isLoading: procesandoCria, onClick: handleEliminarCria },
          { label: 'Desvincular (solo quitar relación)', variant: 'warning', isLoading: procesandoCria, onClick: handleDesvincularCria },
          { label: 'Cancelar', variant: 'ghost', onClick: () => setCriaAccion(null) },
        ]}
      />

      {/* Eliminar foto */}
      <ConfirmModal
        visible={fotoAEliminar !== null}
        title="¿Eliminar esta foto?"
        message="Se eliminará de la galería y del almacenamiento permanentemente."
        onClose={() => setFotoAEliminar(null)}
        actions={[
          { label: 'Eliminar foto', variant: 'danger', isLoading: deletingFoto, onClick: handleEliminarFoto },
          { label: 'Cancelar', variant: 'ghost', onClick: () => setFotoAEliminar(null) },
        ]}
      />
    </PageWrapper>
  )
}

// ── Sub-componentes ────────────────────────────────────────────────────────────

function TabPartos({
  partos, cargando, onAgregar, onEliminar,
}: {
  partos: Parto[]
  cargando: boolean
  onAgregar: () => void
  onEliminar: (id: string) => void
}) {
  if (cargando) {
    return (
      <div className="space-y-2">
        {[1, 2].map(i => <div key={i} className="bg-white rounded-xl h-16 animate-pulse border border-gray-100" />)}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {partos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 bg-white rounded-xl border border-gray-100">
          <span className="text-5xl mb-3 opacity-40">🍼</span>
          <p className="text-sm text-gray-500 font-medium">Sin partos registrados</p>
          <p className="text-xs text-gray-300 mt-1">Registra el primer parto</p>
        </div>
      ) : (
        partos.map(p => {
          const cfg = RESULTADO_CFG[p.resultado]
          return (
            <div key={p.id} className="bg-white rounded-xl border border-gray-100 px-4 py-3 flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                style={{ backgroundColor: cfg.bg }}
              >
                🍼
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900">{formatFecha(p.fecha_parto)}</p>
                {p.observaciones && (
                  <p className="text-xs text-gray-400 truncate mt-0.5">{p.observaciones}</p>
                )}
              </div>
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: cfg.bg, color: cfg.color }}
              >
                {cfg.label}
              </span>
              <button
                onClick={() => onEliminar(p.id)}
                className="w-8 h-8 flex items-center justify-center rounded-lg active:bg-red-50 transition-colors flex-shrink-0"
              >
                <Trash2 size={15} color="#E24B4A" />
              </button>
            </div>
          )
        })
      )}
      <button
        onClick={onAgregar}
        className="w-full py-3.5 rounded-xl border-2 border-dashed border-gray-200 text-sm text-gray-400 font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
      >
        🍼 Registrar parto
      </button>
    </div>
  )
}

function TabSalud({
  eventos, cargando, onAgregar, onEliminar,
}: {
  eventos: EventoSalud[]
  cargando: boolean
  onAgregar: () => void
  onEliminar: (id: string) => void
}) {
  if (cargando) {
    return (
      <div className="space-y-2">
        {[1, 2].map(i => <div key={i} className="bg-white rounded-xl h-16 animate-pulse border border-gray-100" />)}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {eventos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 bg-white rounded-xl border border-gray-100">
          <span className="text-5xl mb-3 opacity-40">💉</span>
          <p className="text-sm text-gray-500 font-medium">Sin eventos de salud</p>
          <p className="text-xs text-gray-300 mt-1">Registra el primer evento</p>
        </div>
      ) : (
        eventos.map(ev => {
          const cfg = SALUD_CFG[ev.tipo] ?? SALUD_CFG.otro
          return (
            <div key={ev.id} className="bg-white rounded-xl border border-gray-100 px-4 py-3 flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                style={{ backgroundColor: cfg.bg }}
              >
                {cfg.emoji}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900">{cfg.label}</p>
                {ev.producto && (
                  <p className="text-xs text-gray-400 truncate mt-0.5">{ev.producto}</p>
                )}
              </div>
              <span className="text-xs text-gray-300 flex-shrink-0">{formatFecha(ev.fecha)}</span>
              <button
                onClick={() => onEliminar(ev.id)}
                className="w-8 h-8 flex items-center justify-center rounded-lg active:bg-red-50 transition-colors flex-shrink-0"
              >
                <Trash2 size={15} color="#E24B4A" />
              </button>
            </div>
          )
        })
      )}
      <button
        onClick={onAgregar}
        className="w-full py-3.5 rounded-xl border-2 border-dashed border-gray-200 text-sm text-gray-400 font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
      >
        💉 Agregar evento
      </button>
    </div>
  )
}

function FamiliaSection({
  madre, crias, cargando, onCriaAction,
}: {
  madre: VacaSimple | null
  crias: CriaInfo[]
  cargando: boolean
  onCriaAction: (id: string, nombre: string | null) => void
}) {
  const navigate = useNavigate()

  if (cargando) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 p-4">
        <div className="h-3 w-14 bg-gray-100 rounded animate-pulse mb-3" />
        <div className="h-12 bg-gray-100 rounded-xl animate-pulse" />
      </div>
    )
  }

  const tieneInfo = madre !== null || crias.length > 0

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4">
      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">Familia</p>

      {!tieneInfo ? (
        <p className="text-sm text-gray-300 text-center py-2">Sin familia registrada</p>
      ) : (
        <div className="space-y-2">
          {madre && (
            <button
              onClick={() => navigate(`/ganado/${madre.id}`)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl active:scale-[0.98] transition-transform text-left"
              style={{ backgroundColor: '#FAEEDA' }}
            >
              <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#F3D9B0' }}>
                <span className="text-lg">🐄</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Madre</p>
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {madre.nombre ?? 'Sin nombre'}
                  <span className="font-normal text-gray-400"> — {madre.numero_arete}</span>
                </p>
              </div>
              <ChevronRight size={14} color="#9CA3AF" className="flex-shrink-0" />
            </button>
          )}

          {crias.length > 0 && (
            <>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider pt-1 px-1">
                Crías ({crias.length})
              </p>
              {crias.map(c => (
                <div key={c.id} className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/ganado/${c.id}`)}
                    className="flex-1 flex items-center gap-3 px-3 py-2.5 rounded-xl active:scale-[0.98] transition-transform text-left"
                    style={{ backgroundColor: '#EAF3DE' }}
                  >
                    <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#D2E9B8' }}>
                      <span className="text-lg">{c.sexo === 'hembra' ? '🐄' : '🐂'}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {c.nombre ?? 'Sin nombre'}
                        <span className="font-normal text-gray-400"> — {c.numero_arete}</span>
                      </p>
                      <p className="text-xs text-gray-400">
                        {c.fecha_nacimiento ? calcularEdad(c.fecha_nacimiento) : '—'}
                      </p>
                    </div>
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                      style={
                        c.sexo === 'hembra'
                          ? { backgroundColor: '#E6F1FB', color: '#0C447C' }
                          : { backgroundColor: '#F1EFE8', color: '#5F5E5A' }
                      }
                    >
                      {c.sexo === 'hembra' ? '♀' : '♂'}
                    </span>
                    <ChevronRight size={12} color="#9CA3AF" />
                  </button>
                  <button
                    onClick={() => onCriaAction(c.id, c.nombre)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg active:bg-red-50 transition-colors flex-shrink-0"
                  >
                    <Trash2 size={15} color="#E24B4A" />
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-start gap-4 px-4 py-3">
      <span className="text-sm text-gray-400 flex-shrink-0">{label}</span>
      <span className="text-sm font-semibold text-gray-800 text-right break-words max-w-[60%]">{value}</span>
    </div>
  )
}

function ActionBtn({ bg, color, emoji, label, onClick, loading }: {
  bg: string; color: string; emoji: string; label: string
  onClick: () => void; loading?: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="flex flex-col items-center justify-center gap-1.5 py-3.5 px-2 rounded-xl active:scale-95 transition-transform disabled:opacity-60"
      style={{ backgroundColor: bg }}
    >
      <span className="text-2xl leading-none">{loading ? '⏳' : emoji}</span>
      <span className="text-[11px] font-bold" style={{ color }}>{label}</span>
    </button>
  )
}
