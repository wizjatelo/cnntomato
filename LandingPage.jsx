import { Droplets, ChevronRight } from 'lucide-react'
import { COLORS, IMAGES } from '@/styles/theme'
import LandingNav    from '@/components/landing/LandingNav'
import HeroSection   from '@/components/landing/HeroSection'
import FeaturesGrid  from '@/components/landing/FeaturesGrid'
import HowItWorks    from '@/components/landing/HowItWorks'
import Button        from '@/components/ui/Button'
import SectionLabel  from '@/components/ui/SectionLabel'

const STATS = [
  { num: '94%', label: 'Water saved' },
  { num: '< 2s', label: 'Alert latency' },
  { num: '10+',  label: 'Disease classes' },
  { num: '24/7', label: 'Live monitoring' },
]

export default function LandingPage({ onSignIn }) {
  return (
    <div style={{ background: COLORS.ink, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>
      <LandingNav onSignIn={onSignIn} />
      <HeroSection onSignIn={onSignIn} />

      {/* Stats bar */}
      <section style={{
        background: COLORS.dark,
        borderTop: `1px solid ${COLORS.mid}25`, borderBottom: `1px solid ${COLORS.mid}25`,
        padding: '32px 6%',
      }}>
        <div style={{
          maxWidth: 1200, margin: '0 auto',
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 20,
        }}>
          {STATS.map(s => (
            <div key={s.label} style={{ textAlign: 'center', padding: '6px 0' }}>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 30, fontWeight: 900 }}>{s.num}</div>
              <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.4)', fontWeight: 500, marginTop: 3 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      <FeaturesGrid />
      <HowItWorks />

      {/* Disease detection callout */}
      <section style={{ padding: '80px 6%', background: COLORS.ink }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{
            background: `linear-gradient(135deg, ${COLORS.dark}cc, ${COLORS.mid}44)`,
            border: `1px solid ${COLORS.light}22`, borderRadius: 28, padding: '60px 6%',
            display: 'grid', gridTemplateColumns: '1fr auto', gap: 40, alignItems: 'center',
            position: 'relative', overflow: 'hidden',
          }}>
            <div style={{
              position: 'absolute', right: -60, top: -60,
              width: 280, height: 280, borderRadius: '50%',
              border: `40px solid ${COLORS.light}08`, pointerEvents: 'none',
            }} />
            <div>
              <SectionLabel>AI disease detection</SectionLabel>
              <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(22px,3vw,40px)', fontWeight: 900, margin: '14px 0 14px', lineHeight: 1.1 }}>
                Upload a leaf photo.<br />Get an instant diagnosis.
              </h2>
              <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 15, color: 'rgba(255,255,255,.5)', lineHeight: 1.8, maxWidth: 440, marginBottom: 28 }}>
                The CNN model detects early blight, late blight, bacterial spot and more — with
                confidence scores and treatment recommendations generated in seconds.
              </p>
              <Button icon={<ChevronRight size={16} />} onClick={onSignIn}>
                Try disease detection
              </Button>
            </div>

            {/* Mock confidence bars */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 220 }}>
              {[
                { label: 'Early blight', pct: 92, color: COLORS.amber },
                { label: 'Late blight',  pct: 87, color: COLORS.danger },
                { label: 'Leaf Mold',    pct: 78, color: COLORS.light  },
              ].map(d => (
                <div key={d.label} style={{
                  background: 'rgba(0,0,0,.25)', border: `1px solid ${d.color}28`,
                  borderRadius: 12, padding: '12px 16px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 12, color: 'rgba(255,255,255,.55)' }}>{d.label}</span>
                    <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 12, fontWeight: 700, color: d.color }}>{d.pct}%</span>
                  </div>
                  <div style={{ height: 4, background: 'rgba(255,255,255,.08)', borderRadius: 2 }}>
                    <div style={{ height: '100%', width: `${d.pct}%`, background: d.color, borderRadius: 2 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Second hero / CTA */}
      <section style={{ position: 'relative', minHeight: 480, overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: `url('${IMAGES.heroSecondary}')`,
          backgroundSize: 'cover', backgroundPosition: 'center',
          filter: 'brightness(.22) saturate(1.4)',
        }} />
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${COLORS.ink}f0 50%, transparent 100%)` }} />
        <div style={{ position: 'relative', zIndex: 2, maxWidth: 1200, margin: '0 auto', padding: '80px 6%', width: '100%' }}>
          <div style={{ maxWidth: 520 }}>
            <SectionLabel>Open dashboard</SectionLabel>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(26px,4vw,50px)', fontWeight: 900, margin: '14px 0 16px', lineHeight: 1.1 }}>
              Ready to irrigate smarter?
            </h2>
            <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 15, color: 'rgba(255,255,255,.48)', lineHeight: 1.8, marginBottom: 32 }}>
              Spin up the FastAPI backend, connect your ESP32, and watch FarmAI take over within minutes.
            </p>
            <Button icon={<ChevronRight size={17} />} onClick={onSignIn} style={{ fontSize: 16, padding: '15px 34px' }}>
              Get started
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ background: COLORS.ink, borderTop: '1px solid rgba(157,200,141,.08)', padding: '48px 6%' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 40 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: `linear-gradient(135deg,${COLORS.mid},${COLORS.dark})`, border: `1px solid ${COLORS.light}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Droplets size={14} color={COLORS.amber} />
              </div>
              <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 700 }}>
                Farm<span style={{ color: COLORS.amber }}>AI</span>
              </span>
            </div>
            <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.28)', lineHeight: 1.7, maxWidth: 220 }}>
              Precision irrigation powered by ESP32, FastAPI, and TensorFlow CNN.
            </p>
          </div>
          {[
            { title: 'Product',    links: ['Dashboard', 'Monitoring', 'AI Engine', 'Alerts'] },
            { title: 'Developers', links: ['API docs', 'predict.py', 'Backend', 'GitHub'] },
            { title: 'Company',    links: ['About', 'Blog', 'Contact', 'Privacy'] },
          ].map(col => (
            <div key={col.title}>
              <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,.25)', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 14 }}>{col.title}</div>
              {col.links.map(l => (
                <a key={l} href="#" style={{ display: 'block', color: 'rgba(255,255,255,.4)', fontSize: 14, textDecoration: 'none', marginBottom: 9, transition: 'color .2s' }}
                  onMouseEnter={e => e.target.style.color = COLORS.amber}
                  onMouseLeave={e => e.target.style.color = 'rgba(255,255,255,.4)'}>{l}</a>
              ))}
            </div>
          ))}
        </div>
        <div style={{ maxWidth: 1200, margin: '32px auto 0', paddingTop: 20, borderTop: '1px solid rgba(255,255,255,.05)', display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 12, color: 'rgba(255,255,255,.2)' }}>
            © 2025 FarmAI · Purity Kerubo & Boaz Argut
          </span>
          <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11, color: 'rgba(255,255,255,.15)' }}>
            FastAPI · TensorFlow · ESP32 · React
          </span>
        </div>
      </footer>
    </div>
  )
}
