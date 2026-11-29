import React, { useState, useEffect, useCallback } from 'react'
import { workerApi } from './lib/worker-api'

// Lazy imports — loaded only when needed
const SetupWizard = React.lazy(() => import('./components/settings/SetupWizard'))
const Sidebar = React.lazy(() => import('./components/Sidebar'))
const Composer = React.lazy(() => import('./components/composer/Composer'))
const Calendar = React.lazy(() => import('./components/calendar/Calendar'))
const Inbox = React.lazy(() => import('./components/inbox/Inbox'))
const Analytics = React.lazy(() => import('./components/analytics/Analytics'))
const Listening = React.lazy(() => import('./components/listening/Listening'))
const Settings = React.lazy(() => import('./components/settings/Settings'))

type View = 'compose' | 'calendar' | 'inbox' | 'analytics' | 'listening' | 'settings'

function Spinner() {
  return (
    <div className="flex items-center justify-center h-screen bg-slate-900">
      <div className="w-10 h-10 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin" />
    </div>
  )
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [configured, setConfigured] = useState(false)
  const [activeView, setActiveView] = useState<View>('compose')
  const [accounts, setAccounts] = useState<any[]>([])
  const [inboxUnread, setInboxUnread] = useState(0)

  const loadAccounts = useCallback(async () => {
    try {
      const list = await workerApi.accounts.list()
      setAccounts(list)
    } catch { setAccounts([]) }
  }, [])

  const loadInboxCount = useCallback(async () => {
    try {
      const items = await workerApi.inbox.list({ unread: true, limit: 99 })
      setInboxUnread(items.length)
    } catch { setInboxUnread(0) }
  }, [])

  useEffect(() => {
    async function init() {
      const cfg = await window.starling.config.get()
      if (cfg.workerUrl && cfg.apiKey) {
        try {
          await workerApi.status()
          setConfigured(true)
          await Promise.all([loadAccounts(), loadInboxCount()])
        } catch {
          setConfigured(false)
        }
      }
      setReady(true)
    }
    init()
  }, [loadAccounts, loadInboxCount])

  // Refresh inbox count every 60s
  useEffect(() => {
    if (!configured) return
    const t = setInterval(loadInboxCount, 60_000)
    return () => clearInterval(t)
  }, [configured, loadInboxCount])

  if (!ready) return <Spinner />

  if (!configured) {
    return (
      <React.Suspense fallback={<Spinner />}>
        <SetupWizard onConnected={() => {
          setConfigured(true)
          loadAccounts()
        }} />
      </React.Suspense>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-900 text-slate-100">
      <React.Suspense fallback={null}>
        <Sidebar
          activeView={activeView}
          onNavigate={v => setActiveView(v as View)}
          accounts={accounts}
          inboxUnread={inboxUnread}
        />
      </React.Suspense>

      <main className="flex-1 overflow-hidden">
        <React.Suspense fallback={<Spinner />}>
          {activeView === 'compose' && (
            <Composer accounts={accounts} onPublished={() => {
              loadInboxCount()
              setActiveView('calendar')
            }} />
          )}
          {activeView === 'calendar' && (
            <Calendar
              posts={[]}
              accounts={accounts}
              onNewPost={() => setActiveView('compose')}
              onEditPost={() => setActiveView('compose')}
            />
          )}
          {activeView === 'inbox' && (
            <Inbox accounts={accounts} />
          )}
          {activeView === 'analytics' && (
            <Analytics accounts={accounts} />
          )}
          {activeView === 'listening' && (
            <Listening accounts={accounts} />
          )}
          {activeView === 'settings' && (
            <Settings accounts={accounts} onAccountsChange={loadAccounts} />
          )}
        </React.Suspense>
      </main>
    </div>
  )
}
