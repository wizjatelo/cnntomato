import { CheckCircle, AlertTriangle, Info, X } from 'lucide-react'
import { COLORS } from '@/styles/theme'

const TYPE_MAP = {
  success: { color: COLORS.success, icon: CheckCircle    },
  error:   { color: COLORS.danger,  icon: AlertTriangle  },
  warning: { color: COLORS.amber,   icon: AlertTriangle  },
  info:    { color: COLORS.info,    icon: Info           },
}

function Toast({ id, message, type, onDismiss }) {
  const { color, icon: Icon } = TYPE_MAP[type] ?? TYPE_MAP.info

  return (
    <div className="anim-slide-right" style={{
      display: 'flex', alignItems: 'center', gap: 10,
      background: 'rgba(22,74,65,.97)',
      border: `1px solid ${color}35`,
      borderLeft: `3px solid ${color}`,
      borderRadius: 12, padding: '13px 16px',
      boxShadow: '0 8px 32px rgba(0,0,0,.5)',
      backdropFilter: 'blur(16px)',
      minWidth: 280, maxWidth: 380,
      fontFamily: "'Outfit', sans-serif",
    }}>
      <Icon size={16} color={color} style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, fontSize: 14, color: 'rgba(255,255,255,.85)', lineHeight: 1.4 }}>
        {message}
      </span>
      <button onClick={() => onDismiss(id)} style={{
        background: 'none', border: 'none', cursor: 'pointer',
        color: 'rgba(255,255,255,.3)', padding: 0, flexShrink: 0,
      }}>
        <X size={14} />
      </button>
    </div>
  )
}

/**
 * ToastContainer — fixed overlay for toast messages.
 * Place once at the root of your app.
 *
 * @param {{ toasts: {id,message,type}[], onDismiss: (id) => void }} props
 */
export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || !toasts.length) return null
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
      display: 'flex', flexDirection: 'column', gap: 10, pointerEvents: 'none',
    }}>
      {toasts.map(t => (
        <div key={t.id} style={{ pointerEvents: 'all' }}>
          <Toast {...t} onDismiss={onDismiss} />
        </div>
      ))}
    </div>
  )
}
