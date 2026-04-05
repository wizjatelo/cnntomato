import { useState } from 'react'
import { FileText, BarChart2 } from 'lucide-react'
import { COLORS, IMAGES } from '@/styles/theme'
import { useApi, useMutation } from '@/hooks/useApi'
import { useDevice } from '@/context/DeviceContext'
import api from '@/services/api'
import PageHero from '@/components/ui/PageHero'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import { PageLoader } from '@/components/ui/Spinner'

const TYPES = ['daily', 'weekly', 'monthly']

export default function ReportsPage({ toast }) {
  const { deviceId }  = useDevice()
  const [repType, setRepType] = useState('daily')
  const [expanded,    setExpanded] = useState(null)

  const { data: reports, loading, refetch } = useApi(() => api.reports(deviceId, 30), [deviceId])
  const { mutate: gen, loading: generating } = useMutation(() => api.generateReport(deviceId, repType))

  async function generate() {
    try {
      const r = await gen()
      toast?.success(`${repType.charAt(0).toUpperCase() + repType.slice(1)} report generated`)
      refetch()
    } catch (e) { toast?.error(e.message) }
  }

  return (
    <div style={{ padding: '28px 0' }}>
      <PageHero
        icon={BarChart2}
        title="Reports"
        subtitle="Generate and view daily, weekly, and monthly analytics reports"
        gradient="info"
        backgroundImage={IMAGES.heroSecondary}
      />
      {/* Generate control */}
      <div className="farm-card-flat" style={{ marginBottom: 22, padding: '20px 24px' }}>
        <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, marginBottom: 16 }}>
          Generate new report
        </h3>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {TYPES.map(t => (
              <button key={t} className={`tab-btn ${repType === t ? 'active' : ''}`}
                onClick={() => setRepType(t)} style={{ textTransform: 'capitalize' }}>{t}</button>
            ))}
          </div>
          <Button icon={<FileText size={14} />} size="sm" loading={generating} onClick={generate}
            style={{ marginLeft: 'auto' }}>
            Generate {repType} report
          </Button>
        </div>
        <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 12, color: 'rgba(255,255,255,.3)', marginTop: 10 }}>
          Aggregates moisture, pH and irrigation events for device <code style={{ color: COLORS.light }}>{deviceId}</code>
        </p>
      </div>

      {/* Reports list */}
      {loading ? <PageLoader /> : !reports?.length ? (
        <EmptyState icon={FileText} title="No reports yet"
          description="Generate your first daily, weekly or monthly report above." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {reports.map(r => (
            <div key={r.id} className="farm-card" style={{ padding: '20px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div>
                  <h4 style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 700, marginBottom: 4 }}>
                    {r.report_type?.charAt(0).toUpperCase() + r.report_type?.slice(1)} Report
                  </h4>
                  <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 12, color: 'rgba(255,255,255,.3)' }}>
                    {r.period_start && `${new Date(r.period_start).toLocaleDateString()} → `}
                    {r.period_end   && new Date(r.period_end).toLocaleDateString()}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{
                    fontFamily: "'Outfit', sans-serif", fontSize: 11, color: 'rgba(255,255,255,.3)',
                    background: 'rgba(255,255,255,.05)', padding: '3px 10px', borderRadius: 50,
                  }}>
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                  <button onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                    style={{
                      background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)',
                      borderRadius: 8, padding: '5px 12px', cursor: 'pointer',
                      fontFamily: "'Outfit', sans-serif", fontSize: 12,
                      color: 'rgba(255,255,255,.5)', transition: 'all .2s',
                    }}>
                    {expanded === r.id ? 'Collapse' : 'Details'}
                  </button>
                </div>
              </div>

              <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.5)', lineHeight: 1.7 }}>
                {r.summary}
              </p>

              {expanded === r.id && (
                <ExpandedReport id={r.id} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ExpandedReport({ id }) {
  const { data, loading } = useApi(() => api.reportDetail(id), [id])

  if (loading) return <PageLoader />
  if (!data?.data) return null

  const d = data.data
  return (
    <div style={{
      marginTop: 16, padding: '16px 20px',
      background: 'rgba(0,0,0,.2)', borderRadius: 12,
    }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12 }}>
        {[
          { label: 'Avg moisture',   value: d.avg_moisture  != null ? `${d.avg_moisture}%`  : '—', color: COLORS.light },
          { label: 'Avg pH',         value: d.avg_ph         ?? '—', color: COLORS.amber },
          { label: 'Total readings', value: d.total_readings ?? '—' },
          { label: 'Irrigation',     value: d.irrigation_events != null ? `${d.irrigation_events} events` : '—', color: COLORS.info },
        ].map(t => (
          <div key={t.label} style={{
            background: 'rgba(255,255,255,.04)', borderRadius: 10, padding: '12px 14px', textAlign: 'center',
          }}>
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, color: t.color ?? '#fff' }}>{t.value}</div>
            <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11, color: 'rgba(255,255,255,.35)', marginTop: 3 }}>{t.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
