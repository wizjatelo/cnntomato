import { Thermometer, Wifi, Cpu, Droplets, Bell } from 'lucide-react'
import { COLORS } from '@/styles/theme'
import SectionLabel from '@/components/ui/SectionLabel'

const STEPS = [
  { icon: Thermometer, color: COLORS.light,   label: 'Sensor reads',   desc: 'ESP32 measures soil moisture & pH every 30 s' },
  { icon: Wifi,        color: COLORS.amber,   label: 'Data ingested',  desc: 'POST /ingest/sensor → stored in database' },
  { icon: Cpu,         color: '#c4b5fd',      label: 'AI analyses',    desc: 'Advisory engine runs moisture, pH & CNN rules' },
  { icon: Droplets,    color: COLORS.info,    label: 'Valve responds', desc: 'ESP32 polls command endpoint, opens valve' },
  { icon: Bell,        color: COLORS.danger,  label: 'You\'re notified', desc: 'Dashboard, email & SMS in under 2 seconds' },
]

export default function HowItWorks() {
  return (
    <section style={{ padding: '100px 6%', background: COLORS.dark }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', textAlign: 'center' }}>
        <SectionLabel style={{ justifyContent: 'center' }}>How it works</SectionLabel>
        <h2 style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: 'clamp(28px, 4vw, 48px)', fontWeight: 900, margin: '16px 0 60px',
        }}>
          From soil to decision in seconds
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 32 }}>
          {STEPS.map((s, i) => (
            <div key={s.label} style={{ position: 'relative' }}>
              {/* Connector line */}
              {i < STEPS.length - 1 && (
                <div style={{
                  position: 'absolute', top: 28, right: -16, width: 32, height: 1,
                  background: `linear-gradient(90deg, ${COLORS.mid}50, transparent)`,
                }} />
              )}

              <div style={{
                width: 56, height: 56, borderRadius: 18,
                background: `${s.color}15`, border: `1.5px solid ${s.color}35`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px',
              }}>
                <s.icon size={24} color={s.color} />
              </div>

              <div style={{
                fontFamily: "'Outfit', sans-serif", fontSize: 11, fontWeight: 700,
                color: s.color, letterSpacing: '.1em', marginBottom: 8,
              }}>
                STEP {String(i + 1).padStart(2, '0')}
              </div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 700, marginBottom: 8 }}>
                {s.label}
              </div>
              <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.42)', lineHeight: 1.6 }}>
                {s.desc}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
