import React, { useState, useEffect, useCallback } from 'react'
import { workerApi } from '../../lib/worker-api'
import { Button } from '../ui/Button'

const PLATFORM_COLORS: Record<string, string> = {
  bluesky: '#0285FF',
  mastodon: '#6364FF',
  threads: '#000000',
  instagram: '#E1306C',
  linkedin: '#0077B5',
  x: '#000000',
}

const PLATFORM_LABELS: Record<string, string> = {
  bluesky: 'Bluesky',
  mastodon: 'Mastodon',
  threads: 'Threads',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  x: 'X',
}

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const s = Math.round(diff / 1000)
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.round(h / 24)}d ago`
}

interface InboxItem {
  id: string
  type: 'mention' | 'comment' | 'dm'
  platform: string
  authorHandle: string
  authorAvatar?: string
  content: string
  createdAt: string
  read: boolean
}

interface Props {
  accounts: any[]
}

type Filter = 'all' | 'unread' | string

export function Inbox({ accounts }: Props) {
  const [items, setItems] = useState<InboxItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<InboxItem | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [replyText, setReplyText] = useState('')
  const [sending, setSending] = useState(false)

  const fetchItems = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await workerApi.inbox.list()
      setItems(data ?? [])
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load inbox')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchItems() }, [fetchItems])

  const markRead = (item: InboxItem) => {
    setItems(prev => prev.map(i => i.id === item.id ? { ...i, read: true } : i))
    setSelected({ ...item, read: true })
  }

  const handleSelect = (item: InboxItem) => {
    markRead(item)
  }

  const handleSend = async () => {
    if (!replyText.trim() || !selected) return
    setSending(true)
    try {
      await workerApi.inbox.reply(selected.id, { text: replyText.trim() })
      setReplyText('')
    } catch {
      // ignore
    } finally {
      setSending(false)
    }
  }

  const platforms = Array.from(new Set(items.map(i => i.platform)))

  const filtered = items.filter(item => {
    if (filter === 'unread') return !item.read
    if (filter === 'all') return true
    return item.platform === filter
  })

  return (
    <div className="h-full flex overflow-hidden bg-slate-900">
      {/* Left list */}
      <div className="w-80 flex-shrink-0 border-r border-slate-700 flex flex-col">
        {/* Filter bar */}
        <div className="px-3 py-3 border-b border-slate-700 flex gap-1 flex-wrap">
          {['all', 'unread', ...platforms].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={[
                'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors capitalize',
                filter === f
                  ? 'bg-indigo-500 text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700',
              ].join(' ')}
            >
              {PLATFORM_LABELS[f] ?? f}
            </button>
          ))}
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-slate-600 border-t-indigo-500 rounded-full animate-spin" />
            </div>
          ) : error ? (
            <p className="text-red-400 text-sm p-4">{error}</p>
          ) : filtered.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-12">No messages</p>
          ) : (
            filtered.map(item => (
              <button
                key={item.id}
                onClick={() => handleSelect(item)}
                className={[
                  'w-full text-left px-4 py-3 border-b border-slate-800 transition-colors',
                  selected?.id === item.id ? 'bg-slate-700' : 'hover:bg-slate-800',
                  !item.read ? 'border-l-2 border-l-indigo-500' : '',
                ].join(' ')}
              >
                <div className="flex items-start gap-2.5">
                  {/* Avatar */}
                  <div className="w-8 h-8 flex-shrink-0 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
                    {item.authorHandle.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-xs font-semibold text-slate-200 truncate">{item.authorHandle}</span>
                      <span
                        className="text-xs font-bold px-1.5 py-0.5 rounded text-white flex-shrink-0"
                        style={{ backgroundColor: PLATFORM_COLORS[item.platform] ?? '#64748b', fontSize: '9px' }}
                      >
                        {PLATFORM_LABELS[item.platform] ?? item.platform}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2">{item.content}</p>
                    <p className="text-xs text-slate-600 mt-1">{relativeTime(item.createdAt)}</p>
                  </div>
                  {!item.read && (
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0 mt-1" />
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right panel */}
      {selected ? (
        <div className="flex-1 flex flex-col">
          {/* Detail header */}
          <div className="px-6 py-4 border-b border-slate-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-sm font-bold text-slate-300">
                {selected.authorHandle.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{selected.authorHandle}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded text-white"
                    style={{ backgroundColor: PLATFORM_COLORS[selected.platform] ?? '#64748b' }}
                  >
                    {PLATFORM_LABELS[selected.platform] ?? selected.platform}
                  </span>
                  <span className="text-xs text-slate-500">{relativeTime(selected.createdAt)}</span>
                  <span className="text-xs text-slate-600 capitalize">{selected.type}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 px-6 py-5 overflow-y-auto">
            <p className="text-slate-100 text-sm leading-relaxed whitespace-pre-wrap">{selected.content}</p>
          </div>

          {/* Reply */}
          <div className="border-t border-slate-700 px-6 py-4">
            <textarea
              value={replyText}
              onChange={e => setReplyText(e.target.value)}
              placeholder={`Reply to ${selected.authorHandle}…`}
              rows={3}
              className="w-full bg-slate-800 border border-slate-600 rounded-xl px-4 py-3 text-slate-100 placeholder-slate-500 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-3"
            />
            <div className="flex justify-end">
              <Button
                variant="primary"
                size="sm"
                loading={sending}
                disabled={!replyText.trim()}
                onClick={handleSend}
              >
                Send reply
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-600 text-sm">Select a message to read</p>
        </div>
      )}
    </div>
  )
}

export default Inbox
