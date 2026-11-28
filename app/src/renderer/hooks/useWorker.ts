import { useState, useEffect, useCallback } from 'react'
import { workerApi } from '../../lib/worker-api'

interface UseWorkerResult {
  configured: boolean
  connected: boolean
  loading: boolean
  refetch: () => void
}

export function useWorker(): UseWorkerResult {
  const [configured, setConfigured] = useState(false)
  const [connected, setConnected] = useState(false)
  const [loading, setLoading] = useState(true)

  const check = useCallback(async () => {
    setLoading(true)
    try {
      const cfg = await window.starling.config.get()
      const isCfg = !!(cfg?.workerUrl && cfg?.apiKey)
      setConfigured(isCfg)
      if (isCfg) {
        try {
          await workerApi.status()
          setConnected(true)
        } catch {
          setConnected(false)
        }
      } else {
        setConnected(false)
      }
    } catch {
      setConfigured(false)
      setConnected(false)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    check()
  }, [check])

  return { configured, connected, loading, refetch: check }
}
