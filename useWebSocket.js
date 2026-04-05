import { useEffect, useRef, useState, useCallback } from 'react'

const BASE_WS = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000')
  .replace(/^http/, 'ws')

/**
 * useWebSocket — connects to the FastAPI alerts WebSocket.
 * Auto-reconnects every 5 s on disconnect.
 *
 * @param {(msg: object) => void} onMessage  callback for parsed JSON messages
 * @returns {{ connected: boolean, lastMessage: object|null }}
 *
 * Server sends:
 *   { type: 'ping' }
 *   { type: 'new_alert', id, title, message, severity, device_id, created_at }
 */
export function useWebSocket(onMessage) {
  const [connected,   setConnected]   = useState(false)
  const [lastMessage, setLastMessage] = useState(null)
  const wsRef      = useRef(null)
  const retryTimer = useRef(null)
  const onMsgRef   = useRef(onMessage)
  onMsgRef.current = onMessage

  const connect = useCallback(() => {
    try {
      const ws = new WebSocket(`${BASE_WS}/alerts/ws`)
      wsRef.current = ws

      ws.onopen = () => setConnected(true)

      ws.onmessage = (e) => {
        try {
          const parsed = JSON.parse(e.data)
          if (parsed.type !== 'ping') {
            setLastMessage(parsed)
            onMsgRef.current?.(parsed)
          }
        } catch (_) { /* non-JSON frame, ignore */ }
      }

      ws.onclose = () => {
        setConnected(false)
        retryTimer.current = setTimeout(connect, 5000)
      }

      ws.onerror = () => ws.close()
    } catch (_) {
      retryTimer.current = setTimeout(connect, 5000)
    }
  }, [])

  useEffect(() => {
    connect()
    return () => {
      clearTimeout(retryTimer.current)
      wsRef.current?.close()
    }
  }, [connect])

  return { connected, lastMessage }
}
