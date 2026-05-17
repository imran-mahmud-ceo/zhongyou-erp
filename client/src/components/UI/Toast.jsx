import { useEffect, useState } from 'react'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'

const CONFIG = {
  success: { icon: CheckCircle, color: 'var(--success)', bg: 'var(--success-light)', label: 'Success' },
  error:   { icon: XCircle,     color: 'var(--danger)',  bg: 'var(--danger-light)',  label: 'Error'   },
  warning: { icon: AlertTriangle,color: 'var(--warning)', bg: 'var(--warning-light)',label: 'Warning' },
  info:    { icon: Info,         color: 'var(--blue)',    bg: 'var(--blue-light)',    label: 'Info'    },
}

export default function Toast({ message, type = 'info', onClose }) {
  const [visible, setVisible] = useState(true)
  const cfg = CONFIG[type] || CONFIG.info
  const Icon = cfg.icon

  useEffect(() => {
    const t = setTimeout(() => { setVisible(false); setTimeout(onClose, 300) }, 3800)
    return () => clearTimeout(t)
  }, [onClose])

  return (
    <div style={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: '12px',
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-xl)',
      padding: '14px 16px',
      minWidth: '300px',
      maxWidth: '380px',
      boxShadow: 'var(--shadow-lg)',
      pointerEvents: 'all',
      animation: visible ? 'toastIn 0.35s var(--ease) both' : 'fadeIn 0.3s var(--ease) reverse both',
      borderLeft: `3px solid ${cfg.color}`,
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: 'var(--r-sm)',
        background: cfg.bg, display: 'flex', alignItems: 'center',
        justifyContent: 'center', flexShrink: 0,
      }}>
        <Icon size={16} color={cfg.color} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '12px', fontWeight: 600, color: cfg.color, marginBottom: '2px' }}>
          {cfg.label}
        </div>
        <div style={{ fontSize: '13.5px', color: 'var(--text-primary)', lineHeight: 1.4 }}>
          {message}
        </div>
      </div>
      <button onClick={() => { setVisible(false); setTimeout(onClose, 300) }}
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)',
          padding: '2px', borderRadius: '6px', flexShrink: 0, marginTop: '-2px' }}>
        <X size={14} />
      </button>
    </div>
  )
}
