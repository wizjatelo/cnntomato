import { ChevronRight, LogIn } from 'lucide-react'
import { COLORS, IMAGES } from '@/styles/theme'
import SectionLabel from '@/components/ui/SectionLabel'
import Button from '@/components/ui/Button'

const LIVE_BADGES = [
  { label: 'Soil moisture', val: '68%',  color: COLORS.light },
  { label: 'pH level',      val: '6.4',  color: COLORS.amber },
  { label: 'Valve status',  val: 'Auto', color: COLORS.success },
]

export default function HeroSection({ onSignIn }) {
  return (
    <section style={{
      minHeight: '100vh', position: 'relative',
      display: 'flex', alignItems: 'center', overflow: 'hidden',
    }}>
      {/* Background photo */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `url('${IMAGES.heroPrimary}')`,
        backgroundSize: 'cover', backgroundPosition: 'center 35%',
        filter: 'brightness(.28) saturate(1.4)',
      }} />

      {/* Gradient overlay */}
      <div style={{
        position: 'absolute', inset: 0,
        background: `linear-gradient(130deg, ${COLORS.ink}f5 42%, ${COLORS.dark}80 72%, transparent 100%)`,
      }} />

      {/* Decorative orb */}
      <div className="anim-float" style={{
        position: 'absolute', right: '8%', top: '15%',
        width: 460, height: 460, borderRadius: '50%',
        background: `radial-gradient(circle, ${COLORS.mid}1a 0%, transparent 70%)`,
        border: `1px solid ${COLORS.light}12`,
        pointerEvents: 'none',
      }} />

      <div style={{
        position: 'relative', zIndex: 2, maxWidth: 1200,
        margin: '0 auto', padding: '120px 6% 80px', width: '100%',
      }}>
        <div style={{ maxWidth: 680 }}>
          <div className="anim-fade-up" style={{ animationDelay: '.1s', marginBottom: 22 }}>
            <SectionLabel>ESP32 · FastAPI · TensorFlow CNN</SectionLabel>
          </div>

          <h1 className="anim-fade-up" style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 'clamp(44px, 6.5vw, 84px)',
            fontWeight: 900, lineHeight: 1.03, letterSpacing: '-.025em',
            animationDelay: '.2s', marginBottom: 28,
          }}>
            Grow smarter,<br />
            <em style={{ color: COLORS.amber, fontStyle: 'italic' }}>waste less</em><br />
            water.
          </h1>

          <p className="anim-fade-up" style={{
            fontFamily: "'Outfit', sans-serif", fontSize: 18,
            color: 'rgba(255,255,255,.58)', lineHeight: 1.8,
            maxWidth: 520, animationDelay: '.35s', marginBottom: 44,
          }}>
            Real-time soil monitoring meets AI-powered irrigation control. FarmAI connects your
            ESP32 sensors to a FastAPI backend that keeps your tomato crops thriving — automatically.
          </p>

          <div className="anim-fade-up" style={{
            display: 'flex', gap: 14, flexWrap: 'wrap', animationDelay: '.5s',
          }}>
            <Button icon={<LogIn size={16} />} onClick={onSignIn}
              style={{ fontSize: 16, padding: '15px 34px' }}>
              Open dashboard
            </Button>
            <Button variant="outline" style={{ fontSize: 15, padding: '14px 28px' }}>
              View on GitHub
            </Button>
          </div>
        </div>
      </div>

      {/* Live sensor badges (bottom-right) */}
      <div style={{
        position: 'absolute', right: '5%', bottom: '20%', zIndex: 2,
        display: 'flex', flexDirection: 'column', gap: 10,
      }}>
        {LIVE_BADGES.map((b, i) => (
          <div key={b.label} className="anim-fade-in" style={{
            animationDelay: `${.7 + i * .15}s`,
            background: 'rgba(13,43,38,.82)', backdropFilter: 'blur(12px)',
            border: `1px solid ${b.color}28`, borderRadius: 12,
            padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 12, minWidth: 190,
          }}>
            <span className="anim-pulse-dot" style={{
              width: 8, height: 8, borderRadius: '50%',
              background: b.color, display: 'block', flexShrink: 0,
            }} />
            <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 12, color: 'rgba(255,255,255,.45)', fontWeight: 500 }}>
              {b.label}
            </span>
            <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 15, fontWeight: 700, color: b.color, marginLeft: 'auto' }}>
              {b.val}
            </span>
          </div>
        ))}
      </div>

      {/* Scroll indicator */}
      <div style={{ position: 'absolute', bottom: 32, left: '50%', transform: 'translateX(-50%)', zIndex: 3 }}>
        <div className="scroll-indicator"><div className="scroll-dot" /></div>
      </div>
    </section>
  )
}
