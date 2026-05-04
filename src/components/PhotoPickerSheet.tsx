import { useRef } from 'react'
import { Camera, Images } from 'lucide-react'

interface Props {
  visible: boolean
  onClose: () => void
  onFile: (file: File) => void
}

export default function PhotoPickerSheet({ visible, onClose, onFile }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      onFile(file)
      onClose()
    }
    e.target.value = ''
  }

  if (!visible) return null

  const optionStyle: React.CSSProperties = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '14px 16px',
    backgroundColor: '#FFFFFF',
    border: 'none',
    cursor: 'pointer',
    textAlign: 'left',
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'flex-end',
        colorScheme: 'light',
      }}
    >
      {/* Overlay */}
      <div
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)' }}
      />

      {/* Sheet */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          backgroundColor: '#FFFFFF',
          borderRadius: '20px 20px 0 0',
          overflow: 'hidden',
          paddingBottom: 'env(safe-area-inset-bottom)',
          colorScheme: 'light',
        }}
      >
        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '12px', paddingBottom: '4px' }}>
          <div style={{ width: '36px', height: '4px', borderRadius: '2px', backgroundColor: '#E5E7EB' }} />
        </div>

        {/* Título */}
        <p style={{ textAlign: 'center', fontSize: '13px', fontWeight: '600', color: '#9CA3AF', padding: '8px 16px 4px' }}>
          Agregar foto
        </p>

        {/* Opciones */}
        <div style={{ margin: '8px 16px', backgroundColor: '#F9FAFB', borderRadius: '16px', overflow: 'hidden' }}>
          <button style={optionStyle} onClick={() => cameraRef.current?.click()}>
            <div style={{
              width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
              backgroundColor: '#EAF3DE', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Camera size={20} color="#2D5016" />
            </div>
            <div>
              <p style={{ fontSize: '15px', fontWeight: '600', color: '#111827', margin: 0 }}>Tomar foto</p>
              <p style={{ fontSize: '12px', color: '#9CA3AF', margin: '1px 0 0' }}>Usar la cámara</p>
            </div>
          </button>

          <div style={{ height: '1px', backgroundColor: '#F3F4F6', margin: '0 16px' }} />

          <button style={optionStyle} onClick={() => galleryRef.current?.click()}>
            <div style={{
              width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
              backgroundColor: '#E6F1FB', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Images size={20} color="#1D6FA8" />
            </div>
            <div>
              <p style={{ fontSize: '15px', fontWeight: '600', color: '#111827', margin: 0 }}>Elegir de galería</p>
              <p style={{ fontSize: '12px', color: '#9CA3AF', margin: '1px 0 0' }}>Seleccionar una imagen guardada</p>
            </div>
          </button>
        </div>

        {/* Cancelar */}
        <div style={{ padding: '8px 16px 16px' }}>
          <button
            onClick={onClose}
            style={{
              width: '100%',
              padding: '15px',
              borderRadius: '14px',
              fontSize: '15px',
              fontWeight: '600',
              color: '#374151',
              backgroundColor: '#F3F4F6',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Cancelar
          </button>
        </div>
      </div>

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={handleChange} />
      <input ref={galleryRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleChange} />
    </div>
  )
}
