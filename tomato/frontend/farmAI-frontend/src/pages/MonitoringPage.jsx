import { useState } from 'react'
import { LineChart } from 'lucide-react'
import { COLORS, IMAGES } from '@/styles/theme'
import { useApi } from '@/hooks/useApi'
import { useDevice } from '@/context/DeviceContext'
import api from '@/services/api'
import PageHero from '@/components/ui/PageHero'
import TimeSeriesChart from '@/components/charts/TimeSeriesChart'
import { PageLoader } from '@/components/ui/Spinner'

const WINDOWS = [
  { label: '6 h',   value: 6   },
  { label: '24 h',  value: 24  },
  { label: '7 d',   value: 168 },
  { label: '30 d',  value: 720 },
]

function SummaryTile({ label, value, sub, color }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,.04)', border: '1px solid rgba(157,200,141,.1)',
      borderRadius: 14, padding: '18px 20px', textAlign: 'center',
    }}>
      <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 900, color: color ?? COLORS.white }}>
        {value ?? '—'}
      </div>
      <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 12, color: 'rgba(255,255,255,.45)', marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11, color: 'rgba(255,255,255,.25)', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

export default function MonitoringPage() {
  const { deviceId } = useDevice()
  const [hours,    setHours]    = useState(24)
  const [showPh,   setShowPh]   = useState(true)
  const [showMoi,  setShowMoi]  = useState(true)

  const { data: ts,  loading: tsLoad  } = useApi(() => api.timeseries(deviceId, hours), [deviceId, hours], 30000)
  const { data: sum, loading: sumLoad } = useApi(() => api.summary(deviceId, hours),    [deviceId, hours], 30000)

  return (
    <div style={{ padding: '28px 0' }}>
      <PageHero
        icon={LineChart}
        title="Monitoring"
        subtitle="Track sensor data and analyze trends over time"
        gradient="info"
        backgroundImage={IMAGES.plant}
      />
      {/* Controls row */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {WINDOWS.map(w => (
            <button key={w.value} className={`tab-btn ${hours === w.value ? 'active' : ''}`}
              onClick={() => setHours(w.value)}>{w.label}</button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginLeft: 'auto', alignItems: 'center' }}>
          {[
            { key: 'showMoi', label: 'Moisture', color: COLORS.light, val: showMoi, set: setShowMoi },
            { key: 'showPh',  label: 'pH',       color: COLORS.amber, val: showPh,  set: setShowPh  },
          ].map(c => (
            <button key={c.key} onClick={() => c.set(!c.val)} style={{
              display: 'flex', alignItems: 'center', gap: 7,
              background: c.val ? `${c.color}18` : 'rgba(255,255,255,.04)',
              border: `1px solid ${c.val ? c.color + '40' : 'rgba(255,255,255,.1)'}`,
              borderRadius: 50, padding: '7px 14px', cursor: 'pointer',
              fontFamily: "'Outfit', sans-serif", fontSize: 13, fontWeight: 600,
              color: c.val ? c.color : 'rgba(255,255,255,.35)',
              transition: 'all .2s',
            }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: c.val ? c.color : 'rgba(255,255,255,.2)' }} />
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary tiles */}
      {sumLoad ? <PageLoader /> : sum && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14, marginBottom: 24 }}>
          <SummaryTile label="Avg moisture"  value={sum.avg_moisture  != null ? `${sum.avg_moisture}%`  : null} color={COLORS.light} />
          <SummaryTile label="Min moisture"  value={sum.min_moisture  != null ? `${sum.min_moisture}%`  : null} sub="lowest" />
          <SummaryTile label="Max moisture"  value={sum.max_moisture  != null ? `${sum.max_moisture}%`  : null} sub="highest" />
          <SummaryTile label="Avg pH"        value={sum.avg_ph}        color={COLORS.amber} />
          <SummaryTile label="Min pH"        value={sum.min_ph}        sub="lowest" />
          <SummaryTile label="Max pH"        value={sum.max_ph}        sub="highest" />
          <SummaryTile label="Readings"      value={sum.total_readings} sub={`last ${hours}h`} />
          <SummaryTile label="Irrigation"    value={sum.irrigation_events} color={COLORS.info} sub="events" />
        </div>
      )}

      {/* Time-series chart */}
      <div className="farm-card-flat" style={{ padding: '24px 20px' }}>
        <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, marginBottom: 20 }}>
          Sensor history — last {hours >= 24 ? `${hours / 24} day${hours > 24 ? 's' : ''}` : `${hours} hours`}
        </h3>
        <TimeSeriesChart data={ts} loading={tsLoad} showPh={showPh} showMoisture={showMoi} />
      </div>

      {/* Raw readings table */}
      <div className="farm-card-flat" style={{ marginTop: 20, padding: '24px 20px' }}>
        <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, marginBottom: 18 }}>
          Raw readings
        </h3>
        {tsLoad ? <PageLoader /> : !ts?.length ? (
          <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 14, color: 'rgba(255,255,255,.3)', textAlign: 'center', padding: '24px 0' }}>
            No data in this window.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: "'Outfit', sans-serif", fontSize: 13 }}>
              <thead>
                <tr>
                  {['Timestamp', 'Moisture %', 'pH', 'Temp °C', 'Humidity %'].map(h => (
                    <th key={h} style={{
                      textAlign: 'left', padding: '10px 14px',
                      color: 'rgba(255,255,255,.35)', fontWeight: 600, fontSize: 11,
                      letterSpacing: '.06em', textTransform: 'uppercase',
                      borderBottom: '1px solid rgba(255,255,255,.06)',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...ts].reverse().slice(0, 50).map((r, i) => (
                  <tr key={i} style={{
                    borderBottom: '1px solid rgba(255,255,255,.04)',
                    transition: 'background .15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.03)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '10px 14px', color: 'rgba(255,255,255,.45)' }}>
                      {new Date(r.timestamp).toLocaleString()}
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: COLORS.light }}>
                      {r.soil_moisture?.toFixed(1)}
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: COLORS.amber }}>
                      {r.ph_level?.toFixed(2)}
                    </td>
                    <td style={{ padding: '10px 14px', color: 'rgba(255,255,255,.5)' }}>
                      {r.temperature != null ? r.temperature.toFixed(1) : '—'}
                    </td>
                    <td style={{ padding: '10px 14px', color: 'rgba(255,255,255,.5)' }}>
                      {r.humidity != null ? r.humidity.toFixed(1) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
