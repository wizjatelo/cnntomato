import { COLORS } from '@/styles/theme'

export default function PageHero({ icon: Icon, title, subtitle, actions, gradient = 'default', backgroundImage }) {
  const gradients = {
    default: `linear-gradient(135deg, ${COLORS.dark}95 0%, ${COLORS.mid}85 100%)`,
    success: `linear-gradient(135deg, ${COLORS.success}15 0%, ${COLORS.light}10 100%)`,
    warning: `linear-gradient(135deg, ${COLORS.amber}15 0%, ${COLORS.warning}10 100%)`,
    danger: `linear-gradient(135deg, ${COLORS.danger}15 0%, ${COLORS.error}10 100%)`,
    info: `linear-gradient(135deg, ${COLORS.info}15 0%, ${COLORS.light}10 100%)`,
  }

  return (
    <div style={{
      position: 'relative',
      background: gradients[gradient] || gradients.default,
      border: `1px solid ${COLORS.primary}20`,
      borderRadius: 16,
      padding: '32px 28px',
      marginBottom: 28,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 20,
      flexWrap: 'wrap',
      overflow: 'hidden',
    }}>
      {backgroundImage && (
        <>
          <div style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url('${backgroundImage}')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.15,
            zIndex: 0,
          }} />
          <div style={{
            position: 'absolute',
            inset: 0,
            background: gradients[gradient] || gradients.default,
            opacity: 0.85,
            zIndex: 1,
          }} />
        </>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, flex: 1, minWidth: 280, position: 'relative', zIndex: 2 }}>
        {Icon && (
          <div style={{
            width: 56,
            height: 56,
            borderRadius: 14,
            background: `${COLORS.dark}90`,
            border: `1px solid ${COLORS.light}40`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            backdropFilter: 'blur(10px)',
          }}>
            <Icon size={28} color={COLORS.light} strokeWidth={2.5} />
          </div>
        )}
        <div style={{ flex: 1 }}>
          <h1 style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 28,
            fontWeight: 900,
            color: COLORS.white,
            marginBottom: subtitle ? 6 : 0,
            lineHeight: 1.2,
            textShadow: '0 2px 8px rgba(0,0,0,0.3)',
          }}>
            {title}
          </h1>
          {subtitle && (
            <p style={{
              fontFamily: "'Outfit', sans-serif",
              fontSize: 14,
              color: 'rgba(255,255,255,.75)',
              lineHeight: 1.5,
              textShadow: '0 1px 4px rgba(0,0,0,0.3)',
            }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {actions && (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', position: 'relative', zIndex: 2 }}>
          {actions}
        </div>
      )}
    </div>
  )
}
