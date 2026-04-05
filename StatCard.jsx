import { COLORS } from '@/styles/theme'
import Spinner from '@/components/ui/Spinner'

/**
 * StatCard — KPI tile for the top of the dashboard.
 */
export default function StatCard({ icon: Icon, label, value, color, sub, loading }) {
  return (
    <div className="farm-card" style={{ padding: '22px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 13,
          background: `${color}18`, border: `1px solid ${color}28`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={20} color={color} />
        </div>
        {sub && (
          <span style={{
            fontFamily: "'Outfit', sans-serif", fontSize: 11,
            color: 'rgba(255,255,255,.3)', background: 'rgba(255,255,255,.05)',
            padding: '3px 10px', borderRadius: 50,
          }}>{sub}</span>
        )}
      </div>

      {loading ? (
        <Spinner size={20} style={{ margin: '4px 0 8px' }} />
      ) : (
        <div style={{
          fontFamily: "'Playfair Display', serif", fontSize: 30,
          fontWeight: 900, color: COLORS.white, marginBottom: 4,
        }}>
          {value ?? '—'}
        </div>
      )}

      <div style={{
        fontFamily: "'Outfit', sans-serif", fontSize: 13,
        color: 'rgba(255,255,255,.4)', fontWeight: 500,
      }}>
        {label}
      </div>
    </div>
  )
}
