import { useState, useEffect, useCallback, useRef } from 'react'

/**
 * useApi — generic data-fetching hook with auto-refresh.
 *
 * @param {() => Promise<any>} fetcher  async function that returns data
 * @param {any[]}              deps     re-fetch when any dep changes
 * @param {number|null}        interval auto-refresh interval in ms (null = no auto-refresh)
 *
 * @returns {{ data, loading, error, refetch }}
 *
 * Example:
 *   const { data, loading, refetch } = useApi(() => api.dashboard(), [], 10_000)
 */
export function useApi(fetcher, deps = [], interval = null) {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const run = useCallback(async () => {
    setError(null)
    try {
      const result = await fetcher()
      if (mountedRef.current) setData(result)
    } catch (e) {
      if (mountedRef.current) setError(e.message ?? 'Unknown error')
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    run()
    if (!interval) return
    const id = setInterval(run, interval)
    return () => clearInterval(id)
  }, [run, interval])

  return { data, loading, error, refetch: run }
}

/**
 * useMutation — for imperative API calls (POST, PATCH, DELETE).
 *
 * @param {(...args) => Promise<any>} mutFn  async mutation function
 * @returns {{ mutate, loading, error, data }}
 *
 * Example:
 *   const { mutate, loading } = useMutation((id) => api.markAlertRead(id))
 *   await mutate(alertId)
 */
export function useMutation(mutFn) {
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)
  const [data,    setData]    = useState(null)

  const mutate = useCallback(async (...args) => {
    setLoading(true)
    setError(null)
    try {
      const result = await mutFn(...args)
      setData(result)
      return result
    } catch (e) {
      setError(e.message ?? 'Unknown error')
      throw e
    } finally {
      setLoading(false)
    }
  }, [mutFn])

  return { mutate, loading, error, data }
}
