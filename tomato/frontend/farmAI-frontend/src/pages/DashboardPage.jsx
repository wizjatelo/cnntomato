import { Server, Bell, Droplets, Activity, TrendingUp, Gauge, LayoutDashboard } from 'lucide-react'
import { COLORS, IMAGES } from '@/styles/theme'
import { useApi } from '@/hooks/useApi'
import { useDevice } from '@/context/DeviceContext'
import api from '@/services/api'

import PageHero          from '@/components/ui/PageHero'
import StatCard          from '@/components/dashboard/StatCard'
import SensorReadings    from '@/components/dashboard/SensorReadings'
import ValveControl      from '@/components/dashboard/ValveControl'
import AlertsFeed        from '@/components/dashboard/AlertsFeed'
import RecommendationsList from '@/components/dashboard/RecommendationsList'

export default function DashboardPage({ toast }) {
  const { deviceId } = useDevice()

  const { data: dash,   loading: dashLoading }   = useApi(() => api.dashboard(),          [], 12000)
  const { data: summary }                         = useApi(() => api.summary(deviceId),    [deviceId], 15000)
  const { data: alertList, refetch: refAlerts }   = useApi(() => api.alerts(false, 20),   [], 8000)
  const { data: recs, refetch: refRecs }          = useApi(() => api.recommendations(deviceId), [deviceId], 20000)
  const { data: valve, refetch: refValve }        = useApi(() => api.valveState(deviceId), [deviceId], 8000)

  // Grab the latest reading for the current device from dashboard
  const latest = dash?.latest_readings?.find(r => r.device_id === deviceId) ?? dash?.latest_readings?.[0]

  return (
    <div style={{ padding: '28px 0' }}>
      <PageHero
        icon={LayoutDashboard}
        title="Dashboard"
        subtitle="Real-time overview of your smart irrigation system"
        gradient="success"
        backgroundImage={IMAGES.field}
      />
      {/* ── KPI Row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard icon={Server}    label="Active devices"     value={dash?.active_devices}    color={COLORS.light} sub={`of ${dash?.total_devices ?? 0}`}  loading={dashLoading} />
        <StatCard icon={Bell}      label="Unread alerts"      value={dash?.unread_alerts}     color={COLORS.danger}                                          loading={dashLoading} />
        <StatCard icon={Droplets}  label="Valves open"        value={dash?.open_valves}       color={COLORS.amber}                                           loading={dashLoading} />
        <StatCard icon={Activity}  label="Avg moisture"       value={summary?.avg_moisture != null ? `${summary.avg_moisture}%` : null} color={COLORS.light} sub="24 h" />
        <StatCard icon={Gauge}     label="Avg pH"             value={summary?.avg_ph}         color={COLORS.amber}  sub="24 h" />
        <StatCard icon={TrendingUp} label="Irrigation events" value={summary?.irrigation_events} color={COLORS.info} sub="24 h" />
      </div>

      {/* ── Main 2-col ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Sensors + Valve */}
        <div className="farm-card-flat">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700 }}>Live sensors</h3>
            <span className="anim-pulse-dot" style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS.success, display: 'block' }} />
          </div>
          <SensorReadings latest={latest} loading={dashLoading} />
          <ValveControl valve={valve} deviceId={deviceId} onChanged={refValve} toast={toast} />
        </div>

        {/* Alerts */}
        <div className="farm-card-flat">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700 }}>Recent alerts</h3>
            {alertList?.filter(a => !a.is_read).length > 0 && (
              <span style={{
                background: COLORS.danger, color: '#fff',
                fontSize: 11, fontWeight: 700, padding: '2px 9px', borderRadius: 50,
                fontFamily: "'Outfit', sans-serif",
              }}>
                {alertList.filter(a => !a.is_read).length} unread
              </span>
            )}
          </div>
          <AlertsFeed alerts={alertList} onRefresh={refAlerts} compact />
        </div>
      </div>

      {/* ── Recommendations full-width ── */}
      <div className="farm-card-flat">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700 }}>AI recommendations</h3>
          <span className="farm-tag">Advisory engine</span>
        </div>
        <RecommendationsList recs={recs} onRefresh={refRecs} />
      </div>
    </div>
  )
}
