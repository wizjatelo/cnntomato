/**
 * EmptyState — centred placeholder when a list/table is empty.
 */
export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div style={{ textAlign: 'center', padding: '48px 24px' }}>
      {Icon && (
        <div style={{ marginBottom: 16 }}>
          <Icon size={36} style={{ margin: '0 auto', opacity: .25, color: '#9DC88D' }} />
        </div>
      )}
      <div style={{
        fontFamily: "'Playfair Display', serif",
        fontSize: 18, fontWeight: 700,
        color: 'rgba(255,255,255,.5)', marginBottom: 8,
      }}>
        {title ?? 'Nothing here yet'}
      </div>
      {description && (
        <p style={{
          fontFamily: "'Outfit', sans-serif",
          fontSize: 13, color: 'rgba(255,255,255,.3)', lineHeight: 1.6,
          maxWidth: 320, margin: '0 auto 20px',
        }}>
          {description}
        </p>
      )}
      {action}
    </div>
  )
}
