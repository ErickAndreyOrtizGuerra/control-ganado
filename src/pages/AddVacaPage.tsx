import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Camera } from 'lucide-react'
import PageWrapper from '../components/layout/PageWrapper'
import PhotoPickerSheet from '../components/PhotoPickerSheet'
import { crearVaca } from '../hooks/useVacas'

type Sexo = 'hembra' | 'macho'

const INPUT_CLASS = 'w-full bg-gray-50 border border-gray-100 rounded-lg px-4 py-3 text-base text-gray-900 focus:outline-none focus:border-gray-300 placeholder:text-gray-300'
const LABEL_CLASS = 'block text-[13px] font-medium text-gray-500 mb-1.5'

export default function AddVacaPage() {
  const navigate = useNavigate()

  const [arete, setArete] = useState('')
  const [nombre, setNombre] = useState('')
  const [raza, setRaza] = useState('')
  const [sexo, setSexo] = useState<Sexo>('hembra')
  const [fechaNacimiento, setFechaNacimiento] = useState('')
  const [notas, setNotas] = useState('')
  const [foto, setFoto] = useState<File | null>(null)
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [showPhotoPicker, setShowPhotoPicker] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  function handleFotoSeleccionada(file: File) {
    setFoto(file)
    setFotoPreview(URL.createObjectURL(file))
  }

  async function handleGuardar() {
    if (!arete.trim()) {
      setErrorMsg('El número de arete es obligatorio')
      return
    }
    setGuardando(true)
    setErrorMsg(null)
    const result = await crearVaca(
      { numero_arete: arete.trim(), nombre: nombre.trim() || null, raza: raza.trim() || null, sexo, fecha_nacimiento: fechaNacimiento || null, notas: notas.trim() || null },
      foto ?? undefined
    )
    setGuardando(false)
    if (!result.ok) { setErrorMsg(result.error ?? 'Error guardando'); return }
    navigate('/ganado', { replace: true })
  }

  return (
    <PageWrapper>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 pt-10 pb-4 flex items-center justify-between sticky top-0 z-40">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-gray-500 min-h-[44px]">
          <ArrowLeft size={18} />
          <span className="text-sm font-medium">Cancelar</span>
        </button>
        <h1 className="text-base font-bold text-gray-900">Nueva vaca</h1>
        <div className="w-20" />
      </div>

      <div className="px-4 pt-5 space-y-4 pb-10">

        {/* Zona de foto */}
        <button
          type="button"
          onClick={() => setShowPhotoPicker(true)}
          className="w-full border-2 border-dashed border-gray-200 rounded-2xl overflow-hidden active:scale-[0.99] transition-transform"
          style={{ height: 160 }}
        >
          {fotoPreview ? (
            <img src={fotoPreview} alt="Preview" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: '#EAF3DE' }}>
                <Camera size={22} color="#2D5016" />
              </div>
              <p className="text-sm text-gray-400 font-medium">Tomar foto o elegir de galería</p>
            </div>
          )}
        </button>

        <PhotoPickerSheet
          visible={showPhotoPicker}
          onClose={() => setShowPhotoPicker(false)}
          onFile={handleFotoSeleccionada}
        />

        {/* Formulario */}
        <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">

          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Número de arete <span className="text-red-400">*</span></label>
            <input type="text" value={arete} onChange={e => setArete(e.target.value)}
              className={INPUT_CLASS} placeholder="Ej: GT-001" autoCapitalize="characters" />
          </div>

          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Nombre</label>
            <input type="text" value={nombre} onChange={e => setNombre(e.target.value)}
              className={INPUT_CLASS} placeholder="Ej: La Güera" />
          </div>

          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Raza</label>
            <input type="text" value={raza} onChange={e => setRaza(e.target.value)}
              className={INPUT_CLASS} placeholder="Ej: Holstein, Brahman..." />
          </div>

          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Sexo</label>
            <div className="flex gap-2">
              {(['hembra', 'macho'] as Sexo[]).map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSexo(s)}
                  className="flex-1 py-2.5 rounded-lg text-sm font-semibold border-2 transition-colors"
                  style={
                    sexo === s
                      ? { backgroundColor: '#2D5016', borderColor: '#2D5016', color: '#fff' }
                      : { backgroundColor: '#F9FAFB', borderColor: '#F3F4F6', color: '#9CA3AF' }
                  }
                >
                  {s === 'hembra' ? '♀ Hembra' : '♂ Macho'}
                </button>
              ))}
            </div>
          </div>

          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Fecha de nacimiento</label>
            <input type="date" value={fechaNacimiento} onChange={e => setFechaNacimiento(e.target.value)}
              max={new Date().toISOString().split('T')[0]} className={INPUT_CLASS} />
          </div>

          <div className="px-4 py-3.5">
            <label className={LABEL_CLASS}>Notas</label>
            <textarea value={notas} onChange={e => setNotas(e.target.value)}
              rows={3} className={INPUT_CLASS + ' resize-none'}
              placeholder="Observaciones adicionales..." />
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
          {guardando ? 'Guardando...' : 'Guardar vaca'}
        </button>
      </div>
    </PageWrapper>
  )
}