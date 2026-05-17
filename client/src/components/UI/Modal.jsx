import { useEffect } from 'react'
import { X } from 'lucide-react'

export default function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  const maxW = { sm: '400px', md: '520px', lg: '680px', xl: '820px' }[size] || '520px'

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box anim-scale-in" style={{ maxWidth: maxW }}>
        <div className="modal-header">
          <h3 style={{ color: 'var(--text-primary)' }}>{title}</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}
            style={{ color: 'var(--text-tertiary)', borderRadius: 'var(--r-sm)' }}>
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  )
}
