import { Trash2 } from 'lucide-react'

export interface ModalAction {
  label: string
  onClick: () => void
  variant?: 'danger' | 'warning' | 'ghost'
  isLoading?: boolean
}

export default function ConfirmModal({
  visible,
  title,
  message,
  actions,
  onClose,
  errorMsg,
}: {
  visible: boolean
  title: string
  message: string
  actions: ModalAction[]
  onClose: () => void
  errorMsg?: string | null
}) {
  if (!visible) return null

  const hasDanger = actions.some(a => a.variant === 'danger')

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        colorScheme: 'light',
      }}
    >
      {/* Overlay */}
      <div
        onClick={onClose}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
        }}
      />

      {/* Modal */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '320px',
          backgroundColor: '#FFFFFF',
          borderRadius: '20px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          overflow: 'hidden',
          colorScheme: 'light',
        }}
      >
        {/* Icono */}
        {hasDanger && (
          <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '24px', paddingBottom: '4px' }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: '#FCEBEB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Trash2 size={24} color="#E24B4A" />
            </div>
          </div>
        )}

        {/* Contenido */}
        <div style={{ padding: '20px 20px 12px', textAlign: 'center' }}>
          <h3 style={{ color: '#111827', fontSize: '18px', fontWeight: '700', margin: 0, lineHeight: 1.3 }}>
            {title}
          </h3>
          <p style={{ color: '#6B7280', fontSize: '14px', marginTop: '8px', lineHeight: 1.5, margin: '8px 0 0' }}>
            {message}
          </p>
        </div>

        {/* Error */}
        {errorMsg && (
          <div style={{ margin: '0 16px', padding: '10px 12px', backgroundColor: '#FEE2E2', borderRadius: '10px' }}>
            <p style={{ color: '#991B1B', fontSize: '13px', margin: 0 }}>{errorMsg}</p>
          </div>
        )}

        {/* Botones */}
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {actions.map((action, i) => (
            <button
              key={i}
              onClick={action.onClick}
              disabled={action.isLoading}
              style={{
                width: '100%',
                padding: '14px',
                borderRadius: '12px',
                fontWeight: '600',
                fontSize: '14px',
                border: 'none',
                cursor: action.isLoading ? 'not-allowed' : 'pointer',
                opacity: action.isLoading ? 0.6 : 1,
                transition: 'opacity 0.15s',
                ...(action.variant === 'danger'
                  ? { backgroundColor: '#E24B4A', color: '#FFFFFF' }
                  : action.variant === 'warning'
                  ? { backgroundColor: '#FAEEDA', color: '#633806' }
                  : { backgroundColor: '#F3F4F6', color: '#374151' }),
              }}
            >
              {action.isLoading ? 'Eliminando...' : action.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
