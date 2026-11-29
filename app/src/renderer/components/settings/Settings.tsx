import React, { useState, useEffect } from 'react'
import { workerApi } from '../../lib/worker-api'
import { Button } from '../ui/Button'
import { SetupWizard } from './SetupWizard'

const PLATFORM_COLORS: Record<string, string> = {
  bluesky: '#0285FF',
  mastodon: '#6364FF',
  threads: '#000000',
  instagram: '#E1306C',
  linkedin: '#0077B5',
  facebook: '#1877F2',
  x: '#000000',
}

const PLATFORM_LABELS: Record<string, string> = {
  bluesky: 'Bluesky',
  mastodon: 'Mastodon',
  threads: 'Threads',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  facebook: 'Facebook Pages',
  x: 'X (Twitter)',
}

function PlatformBadge({ platform }: { platform: string }) {
  const color = PLATFORM_COLORS[platform] ?? '#64748b'
  const label = PLATFORM_LABELS[platform] ?? platform
  return (
    <span
      className="text-xs font-bold px-2 py-0.5 rounded-full text-white"
      style={{ backgroundColor: color }}
    >
      {label}
    </span>
  )
}

interface ConnectBlueskyProps {
  onSuccess: () => void
}
function ConnectBluesky({ onSuccess }: ConnectBlueskyProps) {
  const [handle, setHandle] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleConnect = async () => {
    setError(null)
    setLoading(true)
    try {
      await workerApi.accounts.create('bluesky', { handle: handle.trim(), appPassword: password }, {})
      onSuccess()
    } catch (e: any) {
      setError(e?.message ?? 'Connection failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      <input
        type="text"
        value={handle}
        onChange={e => setHandle(e.target.value)}
        placeholder="@you.bsky.social"
        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
      />
      <input
        type="password"
        value={password}
        onChange={e => setPassword(e.target.value)}
        placeholder="App password"
        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
      />
      {error && <p className="text-red-400 text-xs">{error}</p>}
      <Button variant="primary" size="sm" loading={loading} onClick={handleConnect} disabled={!handle || !password}>
        Connect Bluesky
      </Button>
    </div>
  )
}

interface ConnectMastodonProps {
  onSuccess: () => void
}
function ConnectMastodon({ onSuccess }: ConnectMastodonProps) {
  const [instanceUrl, setInstanceUrl] = useState('')
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleConnect = async () => {
    setError(null)
    setLoading(true)
    try {
      const { authUrl } = await workerApi.accounts.getAuthUrl('mastodon', { instanceUrl: instanceUrl.trim(), clientId, clientSecret })
      await window.starling.shell.openExternal(authUrl)
      onSuccess()
    } catch (e: any) {
      setError(e?.message ?? 'Connection failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      <input
        type="url"
        value={instanceUrl}
        onChange={e => setInstanceUrl(e.target.value)}
        placeholder="https://mastodon.social"
        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
      />
      <input
        type="text"
        value={clientId}
        onChange={e => setClientId(e.target.value)}
        placeholder="Client ID"
        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
      />
      <input
        type="password"
        value={clientSecret}
        onChange={e => setClientSecret(e.target.value)}
        placeholder="Client Secret"
        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
      />
      {error && <p className="text-red-400 text-xs">{error}</p>}
      <Button variant="primary" size="sm" loading={loading} onClick={handleConnect} disabled={!instanceUrl || !clientId || !clientSecret}>
        Open OAuth Flow
      </Button>
    </div>
  )
}

interface ConnectFacebookProps {
  onSuccess: () => void
}
function ConnectFacebook({ onSuccess }: ConnectFacebookProps) {
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleConnect = async () => {
    setError(null)
    setLoading(true)
    try {
      const { authUrl } = await workerApi.accounts.getAuthUrl('facebook', { clientId, clientSecret })
      await window.starling.shell.openExternal(authUrl)
      onSuccess()
    } catch (e: any) {
      setError(e?.message ?? 'Connection failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-400">Create a Meta Developer App, add the Facebook Login product, and set the redirect URI to your worker's <code className="bg-slate-800 text-indigo-400 px-1 rounded">https://your-worker/oauth/callback</code>.</p>
      <input
        type="text"
        value={clientId}
        onChange={e => setClientId(e.target.value)}
        placeholder="App ID"
        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
      />
      <input
        type="password"
        value={clientSecret}
        onChange={e => setClientSecret(e.target.value)}
        placeholder="App Secret"
        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
      />
      {error && <p className="text-red-400 text-xs">{error}</p>}
      <Button variant="primary" size="sm" loading={loading} onClick={handleConnect} disabled={!clientId || !clientSecret}>
        Open OAuth Flow
      </Button>
    </div>
  )
}

const PLATFORMS = [
  { id: 'bluesky', label: 'Bluesky', description: 'Connect with your handle and an app password from your Bluesky account settings.' },
  { id: 'mastodon', label: 'Mastodon', description: 'Connect via OAuth using your instance URL and app credentials.' },
  { id: 'threads', label: 'Threads', description: 'Coming soon — Threads API access is rolling out.' },
  { id: 'instagram', label: 'Instagram', description: 'Coming soon — requires Meta Business account.' },
  { id: 'facebook', label: 'Facebook Pages', description: 'Connect via OAuth using your Facebook App ID and Secret.' },
  { id: 'linkedin', label: 'LinkedIn', description: 'Coming soon — requires LinkedIn developer app.' },
  { id: 'x', label: 'X (Twitter)', description: 'Coming soon — requires X developer account.' },
]

interface Props {
  accounts: any[]
  onAccountsChange: () => void
}

export function Settings({ accounts, onAccountsChange }: Props) {
  const [workerUrl, setWorkerUrl] = useState<string>('')
  const [showWizard, setShowWizard] = useState(false)
  const [expandedPlatform, setExpandedPlatform] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    window.starling.config.get().then((cfg: any) => {
      if (cfg?.workerUrl) setWorkerUrl(cfg.workerUrl)
    })
  }, [])

  const handleDelete = async (accountId: string) => {
    setDeletingId(accountId)
    try {
      await workerApi.accounts.delete(accountId)
      onAccountsChange()
    } catch {
      // ignore
    } finally {
      setDeletingId(null)
    }
  }

  if (showWizard) {
    return (
      <SetupWizard
        onConnected={() => {
          setShowWizard(false)
          window.starling.config.get().then((cfg: any) => {
            if (cfg?.workerUrl) setWorkerUrl(cfg.workerUrl)
          })
        }}
      />
    )
  }

  return (
    <div className="h-full overflow-y-auto bg-slate-900 p-6 space-y-8">
      <h1 className="text-xl font-bold text-white">Settings</h1>

      {/* Worker Connection */}
      <section className="bg-slate-800 rounded-xl border border-slate-700 p-5">
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">Worker Connection</h2>
        <div className="flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-slate-500 mb-0.5">Connected to</p>
            <p className="text-sm text-slate-200 truncate font-mono">{workerUrl || '—'}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setShowWizard(true)}>
            Reconnect
          </Button>
        </div>
      </section>

      {/* Connected Accounts */}
      <section className="bg-slate-800 rounded-xl border border-slate-700 p-5">
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">Connected Accounts</h2>
        {accounts.length === 0 ? (
          <p className="text-slate-500 text-sm">No accounts connected yet.</p>
        ) : (
          <ul className="space-y-2">
            {accounts.map((acc: any) => (
              <li key={acc.id} className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-lg">
                <PlatformBadge platform={acc.platform} />
                <span className="flex-1 text-sm text-slate-200 truncate">{acc.handle}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${acc.status === 'active' ? 'bg-indigo-900/40 text-indigo-400' : 'bg-red-900/40 text-red-400'}`}>
                  {acc.status ?? 'active'}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  loading={deletingId === acc.id}
                  onClick={() => handleDelete(acc.id)}
                  className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                >
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Connect New Account */}
      <section className="bg-slate-800 rounded-xl border border-slate-700 p-5">
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">Connect New Account</h2>
        <div className="space-y-3">
          {PLATFORMS.map(p => (
            <div key={p.id} className="bg-slate-900/50 rounded-lg border border-slate-700 overflow-hidden">
              <button
                className="w-full flex items-center gap-3 p-4 text-left hover:bg-slate-700/30 transition-colors"
                onClick={() => setExpandedPlatform(expandedPlatform === p.id ? null : p.id)}
              >
                <PlatformBadge platform={p.id} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-200">{p.label}</p>
                  <p className="text-xs text-slate-500 truncate">{p.description}</p>
                </div>
                <svg
                  className={`w-4 h-4 text-slate-400 transition-transform ${expandedPlatform === p.id ? 'rotate-180' : ''}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {expandedPlatform === p.id && (
                <div className="px-4 pb-4 border-t border-slate-700 pt-4">
                  {p.id === 'bluesky' && (
                    <ConnectBluesky onSuccess={() => { setExpandedPlatform(null); onAccountsChange() }} />
                  )}
                  {p.id === 'mastodon' && (
                    <ConnectMastodon onSuccess={() => { setExpandedPlatform(null); onAccountsChange() }} />
                  )}
                  {p.id === 'facebook' && (
                    <ConnectFacebook onSuccess={() => { setExpandedPlatform(null); onAccountsChange() }} />
                  )}
                  {p.id !== 'bluesky' && p.id !== 'mastodon' && p.id !== 'facebook' && (
                    <p className="text-slate-500 text-sm">Coming soon.</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default Settings
