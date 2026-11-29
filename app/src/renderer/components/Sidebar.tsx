import React from 'react'

type View = 'compose' | 'calendar' | 'inbox' | 'analytics' | 'listening' | 'settings'

interface Account {
  id: string
  platform: string
  handle: string
}

interface Props {
  activeView: View
  onNavigate: (view: View) => void
  accounts: Account[]
  inboxUnread: number
}

const PLATFORM_COLORS: Record<string, string> = {
  bluesky: '#0285FF',
  mastodon: '#6364FF',
  threads: '#000000',
  instagram: '#E1306C',
  linkedin: '#0077B5',
  x: '#000000',
}

const PLATFORM_ABBR: Record<string, string> = {
  bluesky: 'B',
  mastodon: 'M',
  threads: 'T',
  instagram: 'IG',
  linkedin: 'Li',
  x: 'X',
}

function PlatformIcon({ platform }: { platform: string }) {
  const color = PLATFORM_COLORS[platform] ?? '#64748b'
  const abbr = PLATFORM_ABBR[platform] ?? platform.slice(0, 1).toUpperCase()
  return (
    <span
      className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-white font-bold"
      style={{ backgroundColor: color, fontSize: '9px' }}
    >
      {abbr}
    </span>
  )
}

function ComposeIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    </svg>
  )
}

function CalendarIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  )
}

function InboxIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
    </svg>
  )
}

function AnalyticsIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  )
}

function ListeningIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

interface NavItem {
  view: View
  label: string
  icon: React.ReactNode
}

export function Sidebar({ activeView, onNavigate, accounts, inboxUnread }: Props) {
  const navItems: NavItem[] = [
    { view: 'compose', label: 'Compose', icon: <ComposeIcon /> },
    { view: 'calendar', label: 'Calendar', icon: <CalendarIcon /> },
    { view: 'inbox', label: 'Inbox', icon: <InboxIcon /> },
    { view: 'analytics', label: 'Analytics', icon: <AnalyticsIcon /> },
    { view: 'listening', label: 'Listening', icon: <ListeningIcon /> },
    { view: 'settings', label: 'Settings', icon: <SettingsIcon /> },
  ]

  return (
    <div className="w-56 flex-shrink-0 bg-slate-800 border-r border-slate-700 flex flex-col select-none">
      {/* macOS traffic light spacer */}
      <div className="pt-8" />

      {/* Logo */}
      <div className="px-4 pb-4 flex items-center gap-2">
        <span className="text-lg">🦔</span>
        <span className="text-sm font-black text-white tracking-widest uppercase">Starling</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 space-y-0.5">
        {navItems.map(item => {
          const isActive = activeView === item.view
          return (
            <button
              key={item.view}
              onClick={() => onNavigate(item.view)}
              className={[
                'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors relative group',
                isActive
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50',
              ].join(' ')}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-indigo-500 rounded-r-full" />
              )}
              <span className={isActive ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'}>
                {item.icon}
              </span>
              <span className="flex-1 text-left">{item.label}</span>
              {item.view === 'inbox' && inboxUnread > 0 && (
                <span className="bg-indigo-500 text-white text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                  {inboxUnread > 99 ? '99+' : inboxUnread}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Connected accounts */}
      {accounts.length > 0 && (
        <div className="border-t border-slate-700 px-4 py-3">
          <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-2">Accounts</p>
          <ul className="space-y-2">
            {accounts.map(acc => (
              <li key={acc.id} className="flex items-center gap-2">
                <PlatformIcon platform={acc.platform} />
                <span className="text-xs text-slate-400 truncate">{acc.handle}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default Sidebar
