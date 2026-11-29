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

const ALL_PLATFORMS = ['bluesky', 'mastodon', 'threads', 'instagram', 'linkedin', 'x']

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

interface Query {
  id: string
  keyword: string
  platforms: string[]
}

interface Hit {
  id: string
  queryId: string
  authorHandle: string
  content: string
  platform: string
  createdAt: string
}

interface Props {
  accounts: any[]
}

export function Listening({ accounts }: Props) {
  const [queries, setQueries] = useState<Query[]>([])
  const [hits, setHits] = useState<Hit[]>([])
  const [selectedQuery, setSelectedQuery] = useState<Query | null>(null)
  const [loading, setLoading] = useState(true)
  const [hitsLoading, setHitsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Add form state
  const [showAddForm, setShowAddForm] = useState(false)
  const [newKeyword, setNewKeyword] = useState('')
  const [newPlatforms, setNewPlatforms] = useState<Set<string>>(new Set(['bluesky', 'mastodon']))
  const [saving, setSaving] = useState(false)

  // Reply state per hit
  const [replyHitId, setReplyHitId] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')
  const [replying, setReplying] = useState(false)

  // Deleting
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchQueries = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await workerApi.listening.queries()
      setQueries(data ?? [])
      if (data?.length > 0 && !selectedQuery) {
        setSelectedQuery(data[0])
      }
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load queries')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchQueries() }, [fetchQueries])

  const fetchHits = useCallback(async (queryId: string) => {
    setHitsLoading(true)
    try {
      const data = await workerApi.listening.hits(queryId)
      setHits(data ?? [])
    } catch {
      setHits([])
    } finally {
      setHitsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedQuery) fetchHits(selectedQuery.id)
  }, [selectedQuery, fetchHits])

  const handleSaveQuery = async () => {
    if (!newKeyword.trim() || newPlatforms.size === 0) return
    setSaving(true)
    try {
      const q = await workerApi.listening.createQuery({
        keyword: newKeyword.trim(),
        platforms: Array.from(newPlatforms),
      })
      setQueries(prev => [...prev, q])
      setNewKeyword('')
      setNewPlatforms(new Set(['bluesky', 'mastodon']))
      setShowAddForm(false)
    } catch {
      // ignore
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteQuery = async (id: string) => {
    setDeletingId(id)
    try {
      await workerApi.listening.deleteQuery(id)
      setQueries(prev => prev.filter(q => q.id !== id))
      if (selectedQuery?.id === id) {
        const remaining = queries.filter(q => q.id !== id)
        setSelectedQuery(remaining[0] ?? null)
      }
    } catch {
      // ignore
    } finally {
      setDeletingId(null)
    }
  }

  const handleReply = async (hit: Hit) => {
    if (!replyText.trim()) return
    setReplying(true)
    try {
      await workerApi.inbox.reply(hit.id, { text: replyText.trim() })
      setReplyText('')
      setReplyHitId(null)
    } catch {
      // ignore
    } finally {
      setReplying(false)
    }
  }

  const toggleNewPlatform = (p: string) => {
    setNewPlatforms(prev => {
      const next = new Set(prev)
      if (next.has(p)) next.delete(p)
      else next.add(p)
      return next
    })
  }

  return (
    <div className="h-full flex overflow-hidden bg-slate-900">
      {/* Left: queries */}
      <div className="w-64 flex-shrink-0 border-r border-slate-700 flex flex-col bg-slate-800">
        <div className="px-4 py-4 border-b border-slate-700 flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Keywords</h2>
          <button
            onClick={() => setShowAddForm(v => !v)}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
          >
            + Add
          </button>
        </div>

        {/* Add form */}
        {showAddForm && (
          <div className="px-4 py-3 border-b border-slate-700 space-y-3 bg-slate-900/50">
            <input
              type="text"
              value={newKeyword}
              onChange={e => setNewKeyword(e.target.value)}
              placeholder="Keyword or phrase"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex flex-wrap gap-1">
              {ALL_PLATFORMS.map(p => (
                <button
                  key={p}
                  onClick={() => toggleNewPlatform(p)}
                  className={[
                    'text-xs px-2 py-0.5 rounded-full border font-medium transition-colors',
                    newPlatforms.has(p)
                      ? 'text-white border-transparent'
                      : 'text-slate-400 border-slate-600 bg-transparent',
                  ].join(' ')}
                  style={newPlatforms.has(p) ? { backgroundColor: PLATFORM_COLORS[p] } : {}}
                >
                  {PLATFORM_LABELS[p]}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="primary" size="sm" loading={saving} onClick={handleSaveQuery} disabled={!newKeyword.trim()}>
                Save
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Query list */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-4 border-slate-600 border-t-indigo-500 rounded-full animate-spin" />
            </div>
          ) : error ? (
            <p className="text-red-400 text-xs p-4">{error}</p>
          ) : queries.length === 0 ? (
            <p className="text-slate-500 text-xs p-4">No keywords yet. Add one above.</p>
          ) : (
            queries.map(q => (
              <div
                key={q.id}
                className={[
                  'group flex items-start gap-2 px-4 py-3 cursor-pointer border-b border-slate-700/50 transition-colors',
                  selectedQuery?.id === q.id ? 'bg-slate-700' : 'hover:bg-slate-700/50',
                ].join(' ')}
                onClick={() => setSelectedQuery(q)}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-200 truncate">{q.keyword}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {q.platforms.map(p => (
                      <span
                        key={p}
                        className="text-white font-bold rounded"
                        style={{ backgroundColor: PLATFORM_COLORS[p] ?? '#64748b', fontSize: '8px', padding: '1px 4px' }}
                      >
                        {PLATFORM_LABELS[p] ?? p}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  onClick={e => { e.stopPropagation(); handleDeleteQuery(q.id) }}
                  disabled={deletingId === q.id}
                  className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all flex-shrink-0 mt-0.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right: hits */}
      <div className="flex-1 flex flex-col">
        {selectedQuery ? (
          <>
            <div className="px-6 py-4 border-b border-slate-700">
              <h2 className="text-base font-bold text-white">"{selectedQuery.keyword}"</h2>
              <p className="text-xs text-slate-500 mt-0.5">Results from {selectedQuery.platforms.map(p => PLATFORM_LABELS[p] ?? p).join(', ')}</p>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {hitsLoading ? (
                <div className="flex justify-center py-12">
                  <div className="w-8 h-8 border-4 border-slate-600 border-t-indigo-500 rounded-full animate-spin" />
                </div>
              ) : hits.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-12">No hits yet.</p>
              ) : (
                hits.map(hit => (
                  <div key={hit.id} className="bg-slate-800 rounded-xl border border-slate-700 p-4">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
                          {hit.authorHandle.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-300">{hit.authorHandle}</p>
                          <p className="text-xs text-slate-600">{relativeTime(hit.createdAt)}</p>
                        </div>
                      </div>
                      <span
                        className="text-xs font-bold px-2 py-0.5 rounded text-white flex-shrink-0"
                        style={{ backgroundColor: PLATFORM_COLORS[hit.platform] ?? '#64748b' }}
                      >
                        {PLATFORM_LABELS[hit.platform] ?? hit.platform}
                      </span>
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed mb-3">{hit.content}</p>

                    {replyHitId === hit.id ? (
                      <div className="space-y-2">
                        <textarea
                          value={replyText}
                          onChange={e => setReplyText(e.target.value)}
                          placeholder="Write a reply…"
                          rows={2}
                          className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <div className="flex gap-2">
                          <Button variant="primary" size="sm" loading={replying} onClick={() => handleReply(hit)} disabled={!replyText.trim()}>
                            Send
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => { setReplyHitId(null); setReplyText('') }}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setReplyHitId(hit.id)}
                        className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
                      >
                        Reply
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-slate-600 text-sm">Select a keyword to see results</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Listening
