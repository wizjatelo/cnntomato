import { createContext, useContext, useState, useEffect } from 'react'
import api from '@/services/api'

const AuthContext = createContext(null)

/**
 * AuthProvider — wraps the entire app.
 * Provides: { user, login, logout, loading }
 */
export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore session from localStorage token on first load
  useEffect(() => {
    if (api.isLoggedIn) {
      api.me()
        .then(me => setUser(me))
        .catch(() => api.logout())
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  // Listen for 401 → force logout
  useEffect(() => {
    const handler = () => { setUser(null) }
    window.addEventListener('farmAI:logout', handler)
    return () => window.removeEventListener('farmAI:logout', handler)
  }, [])

  async function login(username, password) {
    await api.login(username, password)
    const me = await api.me()
    setUser(me)
    return me
  }

  function logout() {
    api.logout()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

/** Hook — throws if used outside <AuthProvider> */
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
