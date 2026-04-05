import { Activity, Cpu, Bell, ClipboardList, Wifi, ShieldCheck } from 'lucide-react'
import { COLORS } from '@/styles/theme'
import SectionLabel from '@/components/ui/SectionLabel'

const FEATURES = [
  {
    icon: Activity, color: COLORS.light,
    title: 'Real-time monitoring',
    desc: 'Live soil moisture, pH, temperature and humidity from ESP32 sensors — sub-second refresh with time-series analytics and anomaly detection.',
  },
  {
    icon: Cpu, color: COLORS.amber,
    title: 'AI advisory engine',
    desc: 'Rule-based and CNN-powered analysis triggers automated irrigation decisions, crop disease detection from leaf photos, and personalised recommendations.',
  },
  {
    icon: Bell, color: COLORS.danger,
    title: 'Alerts & notifications',
    desc: 'Critical threshold breaches push WebSocket alerts to the dashboard, plus email via SMTP and SMS via Twilio — with configurable severity levels.',
  },
  {
    icon: ClipboardList, color: COLORS.info,
    title: 'Reports & analytics',
    desc: 'Daily, weekly, and monthly farm reports with aggregated moisture, pH, and irrigation event data. Export-ready CSV and JSON payloads.',
  },
  {
    icon: Wifi, color: COLORS.light,
    title: 'Edge device control',
    desc: 'Open or close irrigation valves remotely from the dashboard. The ESP32 polls for pending commands every 10 seconds. Full cron-schedule support.',
  },
  {
    icon: ShieldCheck, color: COLORS.amber,
    title: 'Secure & scalable',
    desc: 'JWT-authenticated REST API, bcrypt passwords, and CORS-controlled endpoints. SQLite for development — swap to PostgreSQL with one environment variable.',
  },
]

export default function FeaturesGrid() {
  return (
    <section style={{ padding: '100px 6%', background: COLORS.ink }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 64 }}>
          <SectionLabel style={{ justifyContent: 'center' }}>Platform features</SectionLabel>
          <h2 style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 'clamp(30px, 4vw, 50px)', fontWeight: 900, marginTop: 10, marginBottom: 14,
          }}>
            Everything your farm needs
          </h2>
          <p style={{
            fontFamily: "'Outfit', sans-serif", fontSize: 16,
            color: 'rgba(255,255,255,.45)', maxWidth: 480, margin: '0 auto', lineHeight: 1.7,
          }}>
            From raw ESP32 sensor data to AI-powered irrigation decisions — all in one cohesive platform.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 22 }}>
          {FEATURES.map((f, i) => (
            <div key={f.title} className="feature-card anim-fade-up" style={{ animationDelay: `${i * .1}s` }}>
              <div style={{
                width: 52, height: 52, borderRadius: 14,
                background: `${f.color}15`, border: `1px solid ${f.color}28`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
              }}>
                <f.icon size={23} color={f.color} />
              </div>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 19, fontWeight: 700, marginBottom: 10 }}>
                {f.title}
              </h3>
              <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 14, color: 'rgba(255,255,255,.48)', lineHeight: 1.75 }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
