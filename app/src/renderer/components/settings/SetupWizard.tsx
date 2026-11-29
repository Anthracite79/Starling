import React, { useState } from 'react'
import { workerApi } from '../../lib/worker-api'
import { Button } from '../ui/Button'

interface Props {
  onConnected: () => void
}

export function SetupWizard({ onConnected }: Props) {
  const [workerUrl, setWorkerUrl] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleConnect = async () => {
    setError(null)
    setLoading(true)
    try {
      await window.starling.config.set({ workerUrl: workerUrl.trim(), apiKey: apiKey.trim() })
      await workerApi.status()
      onConnected()
    } catch (err: any) {
      setError(err?.message ?? 'Could not reach the worker. Check the URL and API key.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-800 rounded-2xl border border-slate-700 shadow-2xl p-8">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-5xl font-black text-indigo-500 tracking-tight mb-2">
            Starling
          </div>
          <p className="text-slate-400 text-sm">Your social media, your server.</p>
        </div>

        {/* Inputs */}
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Worker URL
            </label>
            <input
              type="url"
              value={workerUrl}
              onChange={e => setWorkerUrl(e.target.value)}
              placeholder="https://starling.yourdomain.com"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              API Key
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="sk-..."
                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 pr-10 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
              />
              <button
                type="button"
                onClick={() => setShowKey(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                {showKey ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-700/50 rounded-lg">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {/* Connect button */}
        <Button
          variant="primary"
          size="md"
          className="w-full"
          loading={loading}
          disabled={!workerUrl || !apiKey}
          onClick={handleConnect}
        >
          Connect to Worker
        </Button>

        {/* Help text */}
        <div className="mt-6 p-4 bg-slate-900/50 rounded-lg border border-slate-700">
          <p className="text-slate-400 text-xs leading-relaxed">
            Run the worker on your own server with{' '}
            <code className="bg-slate-800 text-indigo-400 px-1.5 py-0.5 rounded text-xs">
              docker compose up -d
            </code>
            . Then paste the URL and your API key above.
          </p>
        </div>
      </div>
    </div>
  )
}

export default SetupWizard
