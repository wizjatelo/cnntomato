import { Menu, Bell, RefreshCw } from 'lucide-react'
import { COLORS } from '@/styles/theme'
import { useDevice } from '@/context/DeviceContext'

const PAGE_TITLES = {
  dashboard:  'Dashboard',
  monitoring: 'Monitoring & Analytics',
  alerts:     'Alerts & Notifications',
  reports:    'Reports',
  disease:    'Disease AI Detection',
  settings:   'Settings',
}

export default function Topbar({ page, onToggleSidebar, unreadCount, onAlertsClick }) {
  const { deviceId, setDeviceId, DEVICES } = useDevice()

  return (
    <header style={{
      height: 68, flexShrink: 0,
      borderBottom: '1px solid rgba(157,200,141,.08)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 28px',
      background: 'rgba(13,43,38,.92)',
      backdropFilter: 'blur(16px)',
      position: 'sticky', top: 0, zIndex: 50,
    }}>
      {/* Left */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <button onClick={onToggleSidebar} style={{
          background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)',
          borderRadius: 10, padding: '8px 10px', cursor: 'pointer',
          color: 'rgba(255,255,255,.6)', display: 'flex', alignItems: 'center',
          transition: 'background .2s',
        }}>
          <Menu size={18} />
        </button>
        <div>
          <h1 style={{
            fontFamily: "'Playfair Display', serif", fontSize: 19, fontWeight: 700,
            lineHeight: 1.2,
          }}>
            {PAGE_TITLES[page] ?? page}
          </h1>
          <p style={{
            fontFamily: "'Outfit', sans-serif", fontSize: 12,
            color: 'rgba(255,255,255,.35)', marginTop: 1,
          }}>
            {deviceId}
          </p>
        </div>
      </div>

      {/* Right */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {/* Device selector */}
        <select
          className="farm-select"
          value={deviceId}
          onChange={e => setDeviceId(e.target.value)}
        >
          {DEVICES.map(d => (
            <option key={d.id} value={d.id}>{d.label}</option>
          ))}
        </select>

        {/* Alert bell */}
        <button
          onClick={onAlertsClick}
          style={{
            position: 'relative', background: 'rgba(255,255,255,.06)',
            border: '1px solid rgba(255,255,255,.1)',
            borderRadius: 10, padding: '8px 10px', cursor: 'pointer',
            color: unreadCount > 0 ? COLORS.amber : 'rgba(255,255,255,.5)',
            display: 'flex', transition: 'all .2s',
          }}
        >
          <Bell size={18} />
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute', top: -4, right: -4,
              background: COLORS.danger, color: '#fff',
              fontSize: 9, fontWeight: 700,
              width: 16, height: 16, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: `2px solid ${COLORS.ink}`,
            }}>{unreadCount > 9 ? '9+' : unreadCount}</span>
          )}
        </button>
      </div>
    </header>
  )
}
