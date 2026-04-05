import { ClipboardList, CheckCircle } from 'lucide-react'
import { COLORS } from '@/styles/theme'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Spinner from '@/components/ui/Spinner'
import EmptyState from '@/components/ui/EmptyState'
import { useMutation } from '@/hooks/useApi'
import api from '@/services/api'

function RecCard({ rec, onApplied }) {
  const { mutate, loading } = useMutation(() => api.applyRecommendation(rec.id))

  async function apply() {
    await mutate()
    onApplied?.()
  }

  const confColor = rec.confidence > 0.85 ? COLORS.success : rec.confidence > 0.65 ? COLORS.amber : COLORS.danger

  return (
    <div style={{
      background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.08)',
      borderRadius: 14, padding: '18px 20px',
      opacity: rec.is_applied ? .55 : 1, transition: 'opacity .3s',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
        <h4 style={{
          fontFamily: "'Outfit', sans-serif", fontSize: 14, fontWeight: 600,
          color: 'rgba(255,255,255,.85)', lineHeight: 1.4, flex: 1,
        }}>{rec.title}</h4>
        {rec.confidence != null && (
          <span style={{
            fontFamily: "'Outfit', sans-serif", fontSize: 12, fontWeight: 700,
            color: confColor, background: `${confColor}15`,
            padding: '2px 9px', borderRadius: 50, flexShrink: 0,
          }}>
            {Math.round(rec.confidence * 100)}%
          </span>
        )}
      </div>

      {rec.detail && (
        <p style={{
          fontFamily: "'Outfit', sans-serif", fontSize: 12,
          color: 'rgba(255,255,255,.4)', lineHeight: 1.65, marginBottom: 14,
        }}>{rec.detail}</p>
      )}

      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        {rec.category && <Badge type="category" value={rec.category} />}
        <span style={{
          fontFamily: "'Outfit', sans-serif", fontSize: 11, color: 'rgba(255,255,255,.25)',
        }}>
          {new Date(rec.created_at).toLocaleDateString()}
        </span>
        {rec.is_applied ? (
          <span style={{
            marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4,
            fontFamily: "'Outfit', sans-serif", fontSize: 12, color: COLORS.success,
          }}>
            <CheckCircle size={13} /> Applied
          </span>
        ) : (
          <Button variant="ghost" size="sm" loading={loading}
            onClick={apply} style={{ marginLeft: 'auto', fontSize: 12, padding: '5px 14px' }}>
            Mark applied
          </Button>
        )}
      </div>
    </div>
  )
}

export default function RecommendationsList({ recs, loading, onRefresh }) {
  return (
    <div>
      {loading ? <Spinner style={{ display: 'block', margin: '24px auto' }} /> :
       !recs?.length ? (
         <EmptyState icon={ClipboardList} title="No recommendations yet"
           description="Trigger an advisory analysis or wait for the next sensor reading." />
       ) : (
         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
           {recs.map(r => <RecCard key={r.id} rec={r} onApplied={onRefresh} />)}
         </div>
       )
      }
    </div>
  )
}
