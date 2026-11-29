import React, { useState, useEffect, useCallback } from 'react'
import { workerApi } from '../../lib/worker-api'

const PLATFORM_LABELS: Record<string, string> = {
  bluesky: 'Bluesky',
  mastodon: 'Mastodon',
  threads: 'Threads',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  x: 'X',
}

const PLATFORM_COLORS: Record<string, string> = {
  bluesky: '#0285FF',
  mastodon: '#6364FF',
  threads: '#94a3b8',
  instagram: '#E1306C',
  linkedin: '#0077B5',
  x: '#94a3b8',
}

interface Post {
  id: string
  text: string
  platform: string
  likes: number
  reposts: number
  replies: number
  publishedAt: string
}

interface DayEngagement {
  date: string
  total: number
}

interface Props {
  accounts: any[]
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 p-5 flex flex-col gap-1">
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
      <p className="text-3xl font-black text-white">{value.toLocaleString()}</p>
      <p className="text-xs text-slate-500">Last 30 days</p>
    </div>
  )
}

export function Analytics({ accounts }: Props) {
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all')
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAnalytics = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await workerApi.analytics.posts({
        accountId: selectedAccountId === 'all' ? undefined : selectedAccountId,
      })
      setPosts(data ?? [])
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load analytics')
    } finally {
      setLoading(false)
    }
  }, [selectedAccountId])

  useEffect(() => { fetchAnalytics() }, [fetchAnalytics])

  // Compute totals
  const totalLikes = posts.reduce((s, p) => s + (p.likes ?? 0), 0)
  const totalReposts = posts.reduce((s, p) => s + (p.reposts ?? 0), 0)
  const totalReplies = posts.reduce((s, p) => s + (p.replies ?? 0), 0)

  // Build last-7-days engagement
  const last7: DayEngagement[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    const dateStr = d.toISOString().slice(0, 10)
    const total = posts
      .filter(p => p.publishedAt?.slice(0, 10) === dateStr)
      .reduce((s, p) => s + (p.likes ?? 0) + (p.reposts ?? 0) + (p.replies ?? 0), 0)
    return { date: dateStr, total }
  })

  const maxEngagement = Math.max(...last7.map(d => d.total), 1)

  const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

  return (
    <div className="h-full overflow-y-auto bg-slate-900 p-6 space-y-6">
      {/* Header + Account selector */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">Analytics</h1>
        <select
          value={selectedAccountId}
          onChange={e => setSelectedAccountId(e.target.value)}
          className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-1.5 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">All accounts</option>
          {accounts.map(acc => (
            <option key={acc.id} value={acc.id}>
              {acc.handle} ({PLATFORM_LABELS[acc.platform] ?? acc.platform})
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-slate-600 border-t-indigo-500 rounded-full animate-spin" />
        </div>
      ) : error ? (
        <p className="text-red-400 text-sm">{error}</p>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-3 gap-4">
            <StatCard label="Total Likes" value={totalLikes} />
            <StatCard label="Total Reposts" value={totalReposts} />
            <StatCard label="Total Replies" value={totalReplies} />
          </div>

          {/* Bar chart — last 7 days */}
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-5">
            <h2 className="text-sm font-semibold text-slate-300 mb-4">Engagement — last 7 days</h2>
            <div className="flex items-end gap-2 h-32">
              {last7.map((day, i) => {
                const pct = (day.total / maxEngagement) * 100
                const d = new Date(day.date + 'T12:00:00')
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-xs text-slate-500">{day.total > 0 ? day.total : ''}</span>
                    <div className="w-full bg-slate-700 rounded-t-sm" style={{ height: '100px' }}>
                      <div
                        className="w-full bg-indigo-500 rounded-t-sm transition-all duration-500"
                        style={{ height: `${pct}%`, marginTop: `${100 - pct}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-500">{DAY_LABELS[d.getDay()]}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Posts table */}
          <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-700">
              <h2 className="text-sm font-semibold text-slate-300">Posts</h2>
            </div>
            {posts.length === 0 ? (
              <p className="text-slate-500 text-sm p-5">No posts found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Post</th>
                      <th className="text-left px-3 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Platform</th>
                      <th className="text-right px-3 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Likes</th>
                      <th className="text-right px-3 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Reposts</th>
                      <th className="text-right px-3 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Replies</th>
                      <th className="text-right px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {posts.map(post => (
                      <tr key={post.id} className="border-b border-slate-700/50 hover:bg-slate-700/20 transition-colors">
                        <td className="px-5 py-3 text-slate-300 max-w-xs">
                          <p className="truncate">{post.text}</p>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className="text-xs font-bold px-2 py-0.5 rounded text-white"
                            style={{ backgroundColor: PLATFORM_COLORS[post.platform] ?? '#64748b' }}
                          >
                            {PLATFORM_LABELS[post.platform] ?? post.platform}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right text-slate-300 font-mono">{post.likes ?? 0}</td>
                        <td className="px-3 py-3 text-right text-slate-300 font-mono">{post.reposts ?? 0}</td>
                        <td className="px-3 py-3 text-right text-slate-300 font-mono">{post.replies ?? 0}</td>
                        <td className="px-5 py-3 text-right text-slate-500 text-xs">
                          {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default Analytics
