import { Bell, AlertTriangle, Info } from 'lucide-react'
import { COLORS } from '@/styles/theme'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Spinner from '@/components/ui/Spinner'
import EmptyState from '@/components/ui/EmptyState'
import api from '@/services/api'
import { useMutation } from '@/hooks/useApi'

function AlertItem({ alert, onRead }) {
  const { mutate, loading } = useMutation(() => api.markAlertRead(alert.id))

  const icons = {
    critical: <AlertTriangle size={15} color={COLORS.danger} />,
    warning:  <AlertTriangle size={15} color={COLORS.amber} />,
    info:     <Info size={15} color={COLORS.info} />,
  }

  async function handleRead() {
    await mutate()
    onRead?.()
  }

  return (
    <div
      onClick={!alert.is_read ? handleRead : undefined}
      style={{
        display: 'flex', gap: 12, padding: '12px 14px', borderRadius: 11,
        marginBottom: 8, cursor: alert.is_read ? 'default' : 'pointer',
        background: alert.is_read ? 'rgba(255,255,255,.02)' : 'rgba(255,255,255,.06)',
        border: '1px solid rgba(255,255,255,.06)',
        opacity: loading ? .6 : 1, transition: 'opacity .2s, background .2s',
      }}
    >
      <div style={{ paddingTop: 2, flexShrink: 0 }}>
        {icons[alert.severity] ?? icons.info}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontFamily: "'Outfit', sans-serif", fontSize: 13, fontWeight: 600,
          color: alert.is_read ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.85)',
          marginBottom: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          {alert.title}
        </div>
        <div style={{
          fontFamily: "'Outfit', sans-serif", fontSize: 12,
          color: 'rgba(255,255,255,.35)', lineHeight: 1.5,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>
          {alert.message}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
          <Badge type="severity" value={alert.severity} />
          <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11, color: 'rgba(255,255,255,.2)' }}>
            {new Date(alert.created_at).toLocaleString()}
          </span>
          {!alert.is_read && (
            <span style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%',
              background: COLORS.danger, display: 'inline-block' }} />
          )}
        </div>
      </div>
    </div>
  )
}

export default function AlertsFeed({ alerts, loading, onRefresh, compact = false }) {
  const { mutate: markAll, loading: markingAll } = useMutation(() => api.markAllRead())

  async function handleMarkAll() {
    await markAll()
    onRefresh?.()
  }

  return (
    <div>
      {!compact && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
          <Button variant="ghost" size="sm" loading={markingAll} onClick={handleMarkAll}>
            Mark all read
          </Button>
        </div>
      )}

      {loading ? <Spinner style={{ display: 'block', margin: '24px auto' }} /> :
       !alerts?.length ? <EmptyState icon={Bell} title="All clear" description="No alerts at the moment." /> :
       <div style={{ maxHeight: compact ? 340 : 'none', overflowY: compact ? 'auto' : 'visible' }}>
         {alerts.map(a => <AlertItem key={a.id} alert={a} onRead={onRefresh} />)}
       </div>
      }
    </div>
  )
}
