import { useState, useCallback } from 'react'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { DeviceProvider }        from '@/context/DeviceContext'
import { useWebSocket }          from '@/hooks/useWebSocket'
import { useToast }              from '@/hooks/useToast'
import { useApi }                from '@/hooks/useApi'
import api                       from '@/services/api'

import ToastContainer from '@/components/ui/ToastContainer'
import Sidebar        from '@/components/layout/Sidebar'
import Topbar         from '@/components/layout/Topbar'

import LandingPage    from '@/pages/LandingPage'
import LoginPage      from '@/pages/LoginPage'
import DashboardPage  from '@/pages/DashboardPage'
import MonitoringPage from '@/pages/MonitoringPage'
import AlertsPage     from '@/pages/AlertsPage'
import ReportsPage    from '@/pages/ReportsPage'
import DiseasePage    from '@/pages/DiseasePage'
import SettingsPage   from '@/pages/SettingsPage'

// ── Inner app (shown when logged in) ──────────────────────
function AppShell() {
  const { user } = useAuth()
  const [page,      setPage]      = useState('dashboard')
  const [sideOpen,  setSideOpen]  = useState(true)
  const { toasts, toast }         = useToast()

  // Live unread count
  const { data: alertData, refetch: refAlerts } = useApi(() => api.alerts(true, 10), [], 15000)
  const unreadCount = alertData?.length ?? 0

  // Real-time WebSocket alerts
  const { connected } = useWebSocket(useCallback(msg => {
    if (msg.type === 'new_alert') {
      const sev = msg.severity ?? 'info'
      if (sev === 'critical') toast.error(`🚨 ${msg.title}`)
      else if (sev === 'warning') toast.warning(`⚠ ${msg.title}`)
      else toast.info(msg.title)
      refAlerts()
    }
  }, [toast, refAlerts]))

  const PAGE_MAP = {
    dashboard:  <DashboardPage  toast={toast} />,
    monitoring: <MonitoringPage />,
    alerts:     <AlertsPage     toast={toast} />,
    reports:    <ReportsPage    toast={toast} />,
    disease:    <DiseasePage    toast={toast} />,
    settings:   <SettingsPage   toast={toast} />,
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar
        page={page}
        setPage={setPage}
        open={sideOpen}
        wsConnected={connected}
        unreadCount={unreadCount}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
        <Topbar
          page={page}
          onToggleSidebar={() => setSideOpen(o => !o)}
          unreadCount={unreadCount}
          onAlertsClick={() => setPage('alerts')}
        />
        <main style={{ flex: 1, overflowY: 'auto', padding: '0 28px 40px' }}>
          {PAGE_MAP[page] ?? PAGE_MAP.dashboard}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={id =>
        // not needed — toasts auto-expire, but allow manual dismiss
        console.log('dismiss', id)
      } />
    </div>
  )
}

// ── Router: landing → login → app ─────────────────────────
function Router() {
  const { user, loading } = useAuth()
  const [view, setView]   = useState('landing')  // 'landing' | 'login'

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="anim-spin" style={{ width: 36, height: 36 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#9DC88D" strokeWidth="2.5">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
          </svg>
        </div>
      </div>
    )
  }

  // Already authenticated → show app
  if (user) return <AppShell />

  if (view === 'login') {
    return <LoginPage onBack={() => setView('landing')} />
  }

  return <LandingPage onSignIn={() => setView('login')} />
}

// ── Root ──────────────────────────────────────────────────
export default function App() {
  return (
    <AuthProvider>
      <DeviceProvider>
        <Router />
      </DeviceProvider>
    </AuthProvider>
  )
}
