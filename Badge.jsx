import { COLORS } from '@/styles/theme'

const SEVERITY_MAP = {
  critical: { text: COLORS.danger,  bg: 'rgba(248,113,113,.12)', border: 'rgba(248,113,113,.3)' },
  warning:  { text: COLORS.amber,   bg: 'rgba(241,178,74,.12)',  border: 'rgba(241,178,74,.3)'  },
  info:     { text: COLORS.info,    bg: 'rgba(125,211,252,.1)',  border: 'rgba(125,211,252,.25)'},
  success:  { text: COLORS.success, bg: 'rgba(134,239,172,.1)',  border: 'rgba(134,239,172,.25)'},
}

const CATEGORY_MAP = {
  irrigation: { text: COLORS.light, bg: 'rgba(157,200,141,.1)', border: 'rgba(157,200,141,.25)' },
  ph:         { text: COLORS.amber, bg: 'rgba(241,178,74,.1)',  border: 'rgba(241,178,74,.25)'  },
  disease:    { text: '#f87171',    bg: 'rgba(248,113,113,.1)', border: 'rgba(248,113,113,.25)' },
  general:    { text: '#c4b5fd',    bg: 'rgba(196,181,253,.1)', border: 'rgba(196,181,253,.25)' },
}

/**
 * Badge — inline label chip.
 * @param {'severity'|'category'|'custom'} type
 * @param {string} value   e.g. 'critical', 'irrigation', 'monthly'
 */
export default function Badge({ type = 'severity', value = 'info', style = {} }) {
  const map = type === 'category' ? CATEGORY_MAP : SEVERITY_MAP
  const c   = map[value] ?? { text: 'rgba(255,255,255,.5)', bg: 'rgba(255,255,255,.06)', border: 'rgba(255,255,255,.12)' }

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      background: c.bg, border: `1px solid ${c.border}`,
      color: c.text, fontSize: 11, fontWeight: 700,
      letterSpacing: '.07em', padding: '3px 10px',
      borderRadius: 50, textTransform: 'capitalize',
      fontFamily: "'Outfit', sans-serif",
      ...style,
    }}>
      {value}
    </span>
  )
}
