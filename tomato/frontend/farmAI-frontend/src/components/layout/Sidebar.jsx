import { Droplets, LayoutDashboard, Bell, FileText, Leaf, Settings, LogOut, Activity } from 'lucide-react'
import { COLORS } from '@/styles/theme'
import { useAuth } from '@/context/AuthContext'

const NAV_ITEMS = [
  { key: 'dashboard', icon: LayoutDashboard, label: 'Dashboard'   },
  { key: 'monitoring',icon: Activity,        label: 'Monitoring'  },
  { key: 'alerts',    icon: Bell,            label: 'Alerts'      },
  { key: 'reports',   icon: FileText,        label: 'Reports'     },
  { key: 'disease',   icon: Leaf,            label: 'Disease AI'  },
  { key: 'settings',  icon: Settings,        label: 'Settings'    },
]

export default function Sidebar({ page, setPage, open, wsConnected, unreadCount }) {
  const { user, logout } = useAuth()

  return (
    <aside style={{
      width: open ? 224 : 68,
      flexShrink: 0,
      background: `linear-gradient(180deg, ${COLORS.dark}d0 0%, ${COLORS.ink} 100%)`,
      borderRight: '1px solid rgba(157,200,141,.1)',
      display: 'flex', flexDirection: 'column',
      transition: 'width .25s ease',
      overflow: 'hidden',
      padding: '0 10px',
    }}>
      {/* Logo */}
      <div style={{
        height: 68, display: 'flex', alignItems: 'center', gap: 10,
        padding: '0 4px', borderBottom: '1px solid rgba(255,255,255,.06)',
        marginBottom: 12, flexShrink: 0,
      }}>
        <div style={{
          width: 38, height: 38, borderRadius: 12, flexShrink: 0,
          background: `linear-gradient(135deg, ${COLORS.mid}, ${COLORS.dark})`,
          border: `1.5px solid ${COLORS.amber}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Droplets size={19} color={COLORS.amber} />
        </div>
        {open && (
          <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 900, whiteSpace: 'nowrap' }}>
            Farm<span style={{ color: COLORS.amber }}>AI</span>
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV_ITEMS.map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            className={`sidebar-item ${page === key ? 'active' : ''}`}
            onClick={() => setPage(key)}
            title={!open ? label : undefined}
          >
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <Icon size={18} />
              {key === 'alerts' && unreadCount > 0 && !open && (
                <span style={{
                  position: 'absolute', top: -4, right: -4,
                  width: 8, height: 8, borderRadius: '50%',
                  background: COLORS.danger, border: `1.5px solid ${COLORS.ink}`,
                }} />
              )}
            </div>
            {open && <span style={{ whiteSpace: 'nowrap' }}>{label}</span>}
            {open && key === 'alerts' && unreadCount > 0 && (
              <span style={{
                marginLeft: 'auto', background: COLORS.danger, color: '#fff',
                fontSize: 10, fontWeight: 700, padding: '1px 7px',
                borderRadius: 50, flexShrink: 0,
              }}>{unreadCount}</span>
            )}
          </button>
        ))}
      </nav>

      {/* Bottom section */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,.06)', padding: '12px 4px' }}>
        {/* WS status */}
        {open && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '6px 10px', marginBottom: 6,
            fontFamily: "'Outfit', sans-serif", fontSize: 11, fontWeight: 600,
            color: wsConnected ? COLORS.success : 'rgba(255,255,255,.3)',
          }}>
            <span className={wsConnected ? 'anim-pulse-dot' : ''} style={{
              width: 7, height: 7, borderRadius: '50%',
              background: wsConnected ? COLORS.success : 'rgba(255,255,255,.2)',
              display: 'inline-block', flexShrink: 0,
            }} />
            {wsConnected ? 'Live · Connected' : 'Offline'}
          </div>
        )}

        {/* User row */}
        {open && user && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px',
            marginBottom: 4,
          }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
              background: `linear-gradient(135deg, ${COLORS.mid}, ${COLORS.dark})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700, color: COLORS.amber,
            }}>
              {user.username?.[0]?.toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, fontWeight: 600,
                color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user.username}
              </div>
              <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11,
                color: 'rgba(255,255,255,.3)' }}>
                {user.is_admin ? 'Admin' : 'Farmer'}
              </div>
            </div>
          </div>
        )}

        <button className="sidebar-item" onClick={logout} title={!open ? 'Sign out' : undefined}>
          <LogOut size={18} style={{ flexShrink: 0 }} />
          {open && <span>Sign out</span>}
        </button>
      </div>
    </aside>
  )
}
