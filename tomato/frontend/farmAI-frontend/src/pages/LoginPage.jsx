import { useState } from 'react'
import { Droplets, LogIn, Eye, EyeOff, ArrowLeft } from 'lucide-react'
import { COLORS, IMAGES } from '@/styles/theme'
import { useAuth } from '@/context/AuthContext'
import Button from '@/components/ui/Button'

export default function LoginPage({ onBack }) {
  const { login }   = useAuth()
  const [tab,       setTab]     = useState('login')   // 'login' | 'register'
  const [username,  setUsername]= useState('')
  const [email,     setEmail]   = useState('')
  const [password,  setPassword]= useState('')
  const [showPw,    setShowPw]  = useState(false)
  const [loading,   setLoading] = useState(false)
  const [error,     setError]   = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true); setError(null)
    try {
      if (tab === 'login') {
        await login(username, password)
      } else {
        const { default: api } = await import('@/services/api')
        await api.register(username, email, password)
        await login(username, password)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundImage: `url('${IMAGES.heroPrimary}')`,
      backgroundSize: 'cover', backgroundPosition: 'center',
      position: 'relative',
    }}>
      {/* Overlay */}
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(13,43,38,.9)', backdropFilter: 'blur(4px)' }} />

      {/* Back link */}
      <button onClick={onBack} style={{
        position: 'absolute', top: 24, left: 24, zIndex: 10,
        display: 'flex', alignItems: 'center', gap: 6,
        background: 'none', border: 'none', cursor: 'pointer',
        color: 'rgba(255,255,255,.5)', fontFamily: "'Outfit', sans-serif", fontSize: 14,
        transition: 'color .2s',
      }}
      onMouseEnter={e => e.currentTarget.style.color = '#fff'}
      onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,.5)'}
      >
        <ArrowLeft size={16} /> Back to site
      </button>

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 420, padding: '0 20px' }}>
        <div className="anim-fade-up" style={{
          background: 'rgba(255,255,255,.05)', border: '1px solid rgba(157,200,141,.18)',
          borderRadius: 24, padding: '40px 36px', backdropFilter: 'blur(20px)',
        }}>
          {/* Logo */}
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 18,
              background: `linear-gradient(135deg, ${COLORS.mid}, ${COLORS.dark})`,
              border: `2px solid ${COLORS.amber}30`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 14px',
            }}>
              <Droplets size={26} color={COLORS.amber} />
            </div>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 28, fontWeight: 900, marginBottom: 4 }}>
              Farm<span style={{ color: COLORS.amber }}>AI</span>
            </h1>
            <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.35)' }}>
              Smart irrigation management
            </p>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', background: 'rgba(255,255,255,.05)', borderRadius: 12, padding: 4, marginBottom: 26 }}>
            {['login', 'register'].map(t => (
              <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`}
                onClick={() => { setTab(t); setError(null) }}
                style={{ flex: 1, textTransform: 'capitalize', borderRadius: 9 }}>
                {t === 'login' ? 'Sign in' : 'Register'}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div style={{
              background: 'rgba(248,113,113,.1)', border: '1px solid rgba(248,113,113,.3)',
              borderRadius: 10, padding: '11px 14px', marginBottom: 20,
              fontFamily: "'Outfit', sans-serif", fontSize: 13, color: '#f87171',
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Username */}
            <div style={{ marginBottom: 14 }}>
              <label style={{
                fontFamily: "'Outfit', sans-serif", fontSize: 11, fontWeight: 700,
                color: 'rgba(255,255,255,.4)', display: 'block', marginBottom: 6, letterSpacing: '.06em',
              }}>USERNAME</label>
              <input className="farm-input" value={username} required
                onChange={e => setUsername(e.target.value)} placeholder="e.g. purity_farm" />
            </div>

            {/* Email (register only) */}
            {tab === 'register' && (
              <div style={{ marginBottom: 14 }}>
                <label style={{
                  fontFamily: "'Outfit', sans-serif", fontSize: 11, fontWeight: 700,
                  color: 'rgba(255,255,255,.4)', display: 'block', marginBottom: 6, letterSpacing: '.06em',
                }}>EMAIL</label>
                <input className="farm-input" type="email" value={email} required
                  onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
            )}

            {/* Password */}
            <div style={{ marginBottom: 26 }}>
              <label style={{
                fontFamily: "'Outfit', sans-serif", fontSize: 11, fontWeight: 700,
                color: 'rgba(255,255,255,.4)', display: 'block', marginBottom: 6, letterSpacing: '.06em',
              }}>PASSWORD</label>
              <div style={{ position: 'relative' }}>
                <input className="farm-input" type={showPw ? 'text' : 'password'}
                  value={password} required onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" style={{ paddingRight: 44 }} />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{
                  position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'rgba(255,255,255,.35)', display: 'flex',
                }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <Button full loading={loading} icon={<LogIn size={15} />}
              style={{ fontSize: 15, padding: '14px' }}>
              {tab === 'login' ? 'Sign in' : 'Create account'}
            </Button>
          </form>

          <p style={{
            fontFamily: "'Outfit', sans-serif", fontSize: 12, color: 'rgba(255,255,255,.22)',
            textAlign: 'center', marginTop: 20, lineHeight: 1.6,
          }}>
            Backend: <code style={{ color: COLORS.light, fontSize: 11 }}>
              {import.meta.env.VITE_API_URL ?? 'http://localhost:8000'}
            </code>
          </p>
        </div>
      </div>
    </div>
  )
}
