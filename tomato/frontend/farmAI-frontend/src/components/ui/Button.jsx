import { COLORS, SHADOWS } from '@/styles/theme'

/**
 * Button — three visual variants: primary, outline, ghost.
 *
 * Props:
 *   variant  'primary' | 'outline' | 'ghost'  (default: 'primary')
 *   size     'sm' | 'md' | 'lg'               (default: 'md')
 *   loading  boolean                           shows spinner
 *   danger   boolean                           red-tinted primary
 *   full     boolean                           width: 100%
 *   icon     JSX element prepended
 */
export default function Button({
  children, variant = 'primary', size = 'md',
  loading = false, danger = false, full = false,
  icon, style = {}, ...props
}) {
  const pad  = { sm: '8px 18px', md: '12px 26px', lg: '15px 36px' }[size]
  const font = { sm: 13, md: 14, lg: 16 }[size]

  const base = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    gap: 8, borderRadius: 50, border: 'none', cursor: props.disabled ? 'not-allowed' : 'pointer',
    fontFamily: "'Outfit', sans-serif", fontWeight: 600, fontSize: font,
    padding: pad, transition: 'transform .2s, box-shadow .2s, opacity .2s',
    width: full ? '100%' : undefined,
    opacity: props.disabled ? .5 : 1,
    ...style,
  }

  const variants = {
    primary: {
      background: danger ? COLORS.danger : COLORS.amber,
      color: danger ? '#fff' : COLORS.dark,
      boxShadow: 'none',
    },
    outline: {
      background: 'transparent',
      color: '#fff',
      border: `1.5px solid rgba(255,255,255,.3)`,
    },
    ghost: {
      background: 'rgba(255,255,255,.06)',
      color: 'rgba(255,255,255,.7)',
      border: '1px solid rgba(255,255,255,.1)',
      borderRadius: 10,
    },
  }

  function handleMouseEnter(e) {
    if (props.disabled) return
    if (variant === 'primary') {
      e.currentTarget.style.transform = 'translateY(-2px)'
      e.currentTarget.style.boxShadow = danger ? '0 8px 24px rgba(248,113,113,.4)' : SHADOWS.amber
    } else if (variant === 'outline') {
      e.currentTarget.style.borderColor = COLORS.amber
      e.currentTarget.style.color = COLORS.amber
    } else {
      e.currentTarget.style.background = 'rgba(255,255,255,.1)'
      e.currentTarget.style.color = '#fff'
    }
  }

  function handleMouseLeave(e) {
    e.currentTarget.style.transform = ''
    e.currentTarget.style.boxShadow = ''
    e.currentTarget.style.borderColor = ''
    e.currentTarget.style.color = variants[variant].color
    e.currentTarget.style.background = variants[variant].background
  }

  return (
    <button
      style={{ ...base, ...variants[variant] }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      {loading
        ? <span className="anim-spin" style={{ display:'inline-flex' }}>
            <svg width={font+2} height={font+2} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
            </svg>
          </span>
        : icon
      }
      {children}
    </button>
  )
}
