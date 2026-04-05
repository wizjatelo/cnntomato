import { useState } from 'react'
import { Bell, BellRing } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import api from '@/services/api'
import { IMAGES } from '@/styles/theme'
import PageHero from '@/components/ui/PageHero'
import AlertsFeed from '@/components/dashboard/AlertsFeed'
import Button from '@/components/ui/Button'

export default function AlertsPage({ toast }) {
  const [filter, setFilter] = useState('all')
  const { data, loading, refetch } = useApi(
    () => api.alerts(filter === 'unread', 80),
    [filter], 8000
  )

  async function markAll() {
    try {
      await api.markAllRead()
      toast?.success('All alerts marked as read')
      refetch()
    } catch (e) { toast?.error(e.message) }
  }

  const unread = data?.filter(a => !a.is_read).length ?? 0

  return (
    <div style={{ padding: '28px 0', maxWidth: 760 }}>
      <PageHero
        icon={BellRing}
        title="Alerts"
        subtitle="Stay informed about critical system events and notifications"
        gradient="warning"
        backgroundImage={IMAGES.heroThird}
        actions={
          <Button variant="ghost" size="sm" onClick={markAll}>
            <Bell size={14} /> Mark all read
          </Button>
        }
      />
      {/* Controls */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 22, alignItems: 'center', flexWrap: 'wrap' }}>
        {['all', 'unread'].map(f => (
          <button key={f} className={`tab-btn ${filter === f ? 'active' : ''}`}
            onClick={() => setFilter(f)} style={{ textTransform: 'capitalize' }}>
            {f}
            {f === 'unread' && unread > 0 && (
              <span style={{
                marginLeft: 6, background: '#f87171', color: '#fff',
                fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 50,
              }}>{unread}</span>
            )}
          </button>
        ))}
        <Button variant="ghost" size="sm" onClick={markAll} style={{ marginLeft: 'auto' }}>
          <Bell size={14} /> Mark all read
        </Button>
      </div>

      <div className="farm-card-flat">
        <AlertsFeed alerts={data} loading={loading} onRefresh={refetch} compact={false} />
      </div>
    </div>
  )
}
