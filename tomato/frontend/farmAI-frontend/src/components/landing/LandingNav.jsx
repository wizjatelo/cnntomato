import { useState, useEffect } from 'react'
import { Droplets, LogIn } from 'lucide-react'
import { COLORS } from '@/styles/theme'
import Button from '@/components/ui/Button'

const LINKS = ['Features', 'How it works', 'Disease AI', 'Docs']

export default function LandingNav({ onSignIn }) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 50)
    window.addEventListener('scroll', fn)
    return () => window.removeEventListener('scroll', fn)
  }, [])

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
      background: scrolled ? 'rgba(13,43,38,.93)' : 'transparent',
      backdropFilter: scrolled ? 'blur(20px)' : 'none',
      borderBottom: scrolled ? '1px solid rgba(157,200,141,.1)' : '1px solid transparent',
      transition: 'all .3s', padding: '0 6%',
    }}>
      <div style={{
        maxWidth: 1200, margin: '0 auto', height: 68,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 10, flexShrink: 0,
            background: `linear-gradient(135deg, ${COLORS.mid}, ${COLORS.dark})`,
            border: `1.5px solid ${COLORS.amber}35`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Droplets size={17} color={COLORS.amber} />
          </div>
          <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 900 }}>
            Farm<span style={{ color: COLORS.amber }}>AI</span>
          </span>
        </div>

        {/* Links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
          {LINKS.map(l => (
            <a key={l} href="#" className="nav-link" style={{
              color: 'rgba(255,255,255,.65)', textDecoration: 'none', fontSize: 14, fontWeight: 500,
              fontFamily: "'Outfit', sans-serif", transition: 'color .2s',
            }}
            onMouseEnter={e => e.target.style.color = COLORS.amber}
            onMouseLeave={e => e.target.style.color = 'rgba(255,255,255,.65)'}
            >{l}</a>
          ))}
        </div>

        <Button icon={<LogIn size={15} />} onClick={onSignIn}
          style={{ fontSize: 14, padding: '10px 22px' }}>
          Open dashboard
        </Button>
      </div>
    </nav>
  )
}
