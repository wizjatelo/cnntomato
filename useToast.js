import { useState, useCallback } from 'react'

let _id = 0

/**
 * useToast — lightweight toast notification manager.
 *
 * @returns {{ toasts, toast }}
 *
 * Usage:
 *   const { toasts, toast } = useToast()
 *   toast.success('Valve opened!')
 *   toast.error('Something went wrong')
 *   toast.info('Analysis triggered')
 *
 * Render <ToastContainer toasts={toasts} /> somewhere in your tree.
 */
export function useToast() {
  const [toasts, setToasts] = useState([])

  const add = useCallback((message, type = 'info', duration = 3500) => {
    const id = ++_id
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, duration)
  }, [])

  const toast = {
    success: (msg) => add(msg, 'success'),
    error:   (msg) => add(msg, 'error'),
    info:    (msg) => add(msg, 'info'),
    warning: (msg) => add(msg, 'warning'),
  }

  return { toasts, toast }
}
