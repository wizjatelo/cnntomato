import Toast from './Toast'

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts?.length) return null

  return (
    <div style={{
      position: 'fixed',
      top: 20,
      right: 20,
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
      maxWidth: 400
    }}>
      {toasts.map(t => (
        <Toast
          key={t.id}
          type={t.type}
          message={t.message}
          onClose={() => onDismiss?.(t.id)}
        />
      ))}
    </div>
  )
}
