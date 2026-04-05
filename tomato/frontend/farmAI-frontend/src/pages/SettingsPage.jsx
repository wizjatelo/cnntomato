import { useState } from 'react'
import { Cpu, Send, Plus, Trash2, Server, Settings } from 'lucide-react'
import { COLORS, IMAGES } from '@/styles/theme'
import { useDevice } from '@/context/DeviceContext'
import { useApi, useMutation } from '@/hooks/useApi'
import api from '@/services/api'
import PageHero from '@/components/ui/PageHero'
import Button from '@/components/ui/Button'
import { PageLoader } from '@/components/ui/Spinner'

function Section({ title, children }) {
  return (
    <div className="farm-card-flat" style={{ marginBottom: 20 }}>
      <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 700, marginBottom: 16 }}>
        {title}
      </h3>
      {children}
    </div>
  )
}

function InfoRow({ label, value, mono }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,.05)' }}>
      <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.4)' }}>{label}</span>
      <code style={{ fontFamily: mono ? "'Fira Code', monospace" : "'Outfit', sans-serif",
        fontSize: 13, color: COLORS.light, background: 'rgba(157,200,141,.08)',
        padding: '2px 10px', borderRadius: 6 }}>{value}</code>
    </div>
  )
}

export default function SettingsPage({ toast }) {
  const { deviceId } = useDevice()

  // Advisory analysis
  const { mutate: triggerAnalysis, loading: analysing } = useMutation(() => api.triggerAnalysis(deviceId))

  // Sensor test
  const [moisture, setMoisture] = useState(65)
  const [ph,       setPh]       = useState(6.5)
  const { mutate: ingest, loading: ingesting } = useMutation(
    () => api.ingestSensor(deviceId, Number(moisture), Number(ph))
  )

  // Schedules
  const { data: schedules, loading: schLoading, refetch: refSch } = useApi(() => api.schedules(deviceId), [deviceId])
  const { mutate: delSch } = useMutation((id) => api.deleteSchedule(id))
  const [cronExpr, setCronExpr] = useState('0 6 * * *')
  const [duration, setDuration] = useState(30)
  const { mutate: addSch, loading: addingS } = useMutation(
    () => api.createSchedule(deviceId, cronExpr, Number(duration))
  )

  async function handleAnalysis() {
    try {
      await triggerAnalysis()
      toast?.success('Analysis triggered — check recommendations')
    } catch (e) { toast?.error(e.message) }
  }

  async function handleIngest() {
    try {
      await ingest()
      toast?.success(`Test reading posted (moisture ${moisture}%, pH ${ph})`)
    } catch (e) { toast?.error(e.message) }
  }

  async function handleAddSchedule() {
    try {
      await addSch()
      toast?.success('Schedule created')
      refSch()
    } catch (e) { toast?.error(e.message) }
  }

  async function handleDeleteSchedule(id) {
    try {
      await delSch(id)
      toast?.success('Schedule removed')
      refSch()
    } catch (e) { toast?.error(e.message) }
  }

  return (
    <div style={{ padding: '28px 0', maxWidth: 700 }}>
      <PageHero
        icon={Settings}
        title="Settings"
        subtitle="Configure system parameters, test sensors, and manage schedules"
        gradient="default"
        backgroundImage={IMAGES.tomatoes}
      />

      {/* Backend info */}
      <Section title="Connection">
        <InfoRow label="Backend URL" value={import.meta.env.VITE_API_URL ?? 'http://localhost:8000'} mono />
        <InfoRow label="Active device" value={deviceId} mono />
        <InfoRow label="WebSocket" value={`${(import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/^http/, 'ws')}/alerts/ws`} mono />
      </Section>

      {/* Advisory engine */}
      <Section title="AI advisory engine">
        <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.4)', lineHeight: 1.7, marginBottom: 16 }}>
          Manually trigger the advisory engine against the latest sensor reading for device{' '}
          <code style={{ color: COLORS.amber }}>{deviceId}</code>. This runs moisture, pH, trend
          and CNN-based disease rules and saves any new recommendations.
        </p>
        <Button icon={<Cpu size={15} />} loading={analysing} onClick={handleAnalysis}>
          Trigger analysis
        </Button>
      </Section>

      {/* Sensor simulator */}
      <Section title="Send test sensor reading">
        <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.4)', lineHeight: 1.7, marginBottom: 16 }}>
          POST a fake reading to <code style={{ color: COLORS.light }}>/ingest/sensor</code> to test
          the advisory engine and alert thresholds without an ESP32.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
          <div>
            <label style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11, fontWeight: 700,
              color: 'rgba(255,255,255,.35)', display: 'block', marginBottom: 6, letterSpacing: '.06em' }}>
              SOIL MOISTURE %
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="range" min={0} max={100} value={moisture} onChange={e => setMoisture(e.target.value)}
                style={{ flex: 1, accentColor: COLORS.light }} />
              <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 14, fontWeight: 700,
                color: COLORS.light, minWidth: 40, textAlign: 'right' }}>{moisture}%</span>
            </div>
          </div>
          <div>
            <label style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11, fontWeight: 700,
              color: 'rgba(255,255,255,.35)', display: 'block', marginBottom: 6, letterSpacing: '.06em' }}>
              PH LEVEL
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="range" min={4} max={9} step={0.1} value={ph} onChange={e => setPh(e.target.value)}
                style={{ flex: 1, accentColor: COLORS.amber }} />
              <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 14, fontWeight: 700,
                color: COLORS.amber, minWidth: 40, textAlign: 'right' }}>{ph}</span>
            </div>
          </div>
        </div>
        <Button icon={<Send size={14} />} loading={ingesting} onClick={handleIngest} variant="outline">
          Post test reading
        </Button>
      </Section>

      {/* Irrigation schedules */}
      <Section title="Irrigation schedules">
        <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.4)', lineHeight: 1.7, marginBottom: 16 }}>
          Cron-based irrigation schedules. The ESP32 polls for valve commands every 10 s.
        </p>

        {/* Add schedule */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 10, marginBottom: 20, alignItems: 'end' }}>
          <div>
            <label style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11, fontWeight: 700,
              color: 'rgba(255,255,255,.35)', display: 'block', marginBottom: 6, letterSpacing: '.06em' }}>
              CRON EXPRESSION
            </label>
            <input className="farm-input" value={cronExpr} onChange={e => setCronExpr(e.target.value)}
              placeholder="0 6 * * *" style={{ fontFamily: "'Fira Code', monospace", fontSize: 13 }} />
          </div>
          <div style={{ minWidth: 90 }}>
            <label style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11, fontWeight: 700,
              color: 'rgba(255,255,255,.35)', display: 'block', marginBottom: 6, letterSpacing: '.06em' }}>
              DURATION (MIN)
            </label>
            <input className="farm-input" type="number" min={1} max={240} value={duration}
              onChange={e => setDuration(e.target.value)} />
          </div>
          <Button icon={<Plus size={14} />} size="sm" loading={addingS} onClick={handleAddSchedule}>
            Add
          </Button>
        </div>

        {/* Existing schedules */}
        {schLoading ? <PageLoader /> : !schedules?.length ? (
          <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.3)', textAlign: 'center', padding: '16px 0' }}>
            No schedules yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {schedules.map(s => (
              <div key={s.id} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.07)',
                borderRadius: 10, padding: '12px 16px',
              }}>
                <code style={{ flex: 1, fontFamily: "'Fira Code', monospace", fontSize: 13, color: COLORS.light }}>
                  {s.cron_expr}
                </code>
                <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 12, color: 'rgba(255,255,255,.4)' }}>
                  {s.duration_mins} min
                </span>
                <span style={{
                  fontFamily: "'Outfit', sans-serif", fontSize: 11, fontWeight: 600,
                  color: s.is_active ? COLORS.success : 'rgba(255,255,255,.3)',
                  background: s.is_active ? 'rgba(134,239,172,.1)' : 'transparent',
                  padding: '2px 8px', borderRadius: 50,
                }}>
                  {s.is_active ? 'Active' : 'Inactive'}
                </span>
                <button onClick={() => handleDeleteSchedule(s.id)} style={{
                  background: 'rgba(248,113,113,.08)', border: '1px solid rgba(248,113,113,.2)',
                  borderRadius: 8, padding: '5px 8px', cursor: 'pointer', display: 'flex',
                  color: '#f87171', transition: 'background .2s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(248,113,113,.18)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(248,113,113,.08)'}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  )
}
