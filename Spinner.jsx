import { COLORS } from '@/styles/theme'

export default function Spinner({ size = 20, color = COLORS.light, style = {} }) {
  return (
    <svg
      className="anim-spin"
      width={size} height={size}
      viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth="2.5"
      style={{ display: 'inline-block', ...style }}
    >
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
    </svg>
  )
}

/** Full-area centred loader */
export function PageLoader() {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
      minHeight: 240, width: '100%' }}>
      <Spinner size={32} />
    </div>
  )
}
