import React, { useState, useEffect, useCallback } from 'react'
import { workerApi } from '../../lib/worker-api'
import { Button } from '../ui/Button'

const PLATFORM_DOT_COLORS: Record<string, string> = {
  bluesky: 'bg-blue-500',
  mastodon: 'bg-purple-500',
  threads: 'bg-slate-400',
  instagram: 'bg-pink-500',
  linkedin: 'bg-sky-600',
  x: 'bg-slate-300',
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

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

interface Post {
  id: string
  text: string
  platform: string
  scheduledAt: string
  status: string
}

interface Props {
  posts?: Post[]
  accounts: any[]
  onNewPost: () => void
  onEditPost: (post: Post) => void
}

export function Calendar({ accounts, onNewPost, onEditPost }: Props) {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [today] = useState(() => new Date())
  const [viewDate, setViewDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchPosts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await workerApi.posts.list({ status: 'scheduled' })
      setPosts(data ?? [])
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load posts')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchPosts() }, [fetchPosts])

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  // Build grid: leading empty cells + days
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  // Pad to full weeks
  while (cells.length % 7 !== 0) cells.push(null)

  const postsByDay: Record<string, Post[]> = {}
  posts.forEach(p => {
    const d = new Date(p.scheduledAt)
    if (d.getFullYear() === year && d.getMonth() === month) {
      const key = d.getDate().toString()
      ;(postsByDay[key] ??= []).push(p)
    }
  })

  const selectedDayPosts = selectedDay
    ? (postsByDay[selectedDay.getDate().toString()] ?? [])
    : []

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1))
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1))

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    try {
      await workerApi.posts.delete(id)
      setPosts(prev => prev.filter(p => p.id !== id))
      setSelectedDay(prev => prev) // keep selection
    } catch {
      // ignore
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="h-full flex flex-col bg-slate-900 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <button
            onClick={prevMonth}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="text-lg font-bold text-white w-44 text-center">
            {MONTHS[month]} {year}
          </h2>
          <button
            onClick={nextMonth}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        <Button variant="primary" size="sm" onClick={onNewPost}>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New post
        </Button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Calendar grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-slate-600 border-t-indigo-500 rounded-full animate-spin" />
            </div>
          ) : error ? (
            <p className="text-red-400 text-sm p-4">{error}</p>
          ) : (
            <>
              {/* Day headers */}
              <div className="grid grid-cols-7 mb-1">
                {DAYS.map(d => (
                  <div key={d} className="text-center text-xs font-semibold text-slate-500 py-2">
                    {d}
                  </div>
                ))}
              </div>

              {/* Day cells */}
              <div className="grid grid-cols-7 gap-1">
                {cells.map((day, i) => {
                  if (day === null) {
                    return <div key={`empty-${i}`} className="aspect-square" />
                  }
                  const isToday =
                    day === today.getDate() &&
                    month === today.getMonth() &&
                    year === today.getFullYear()
                  const cellDate = new Date(year, month, day)
                  const isSelected = selectedDay?.getTime() === cellDate.getTime()
                  const dayPosts = postsByDay[day.toString()] ?? []

                  return (
                    <button
                      key={day}
                      onClick={() => setSelectedDay(isSelected ? null : cellDate)}
                      className={[
                        'aspect-square flex flex-col items-center pt-1.5 rounded-lg text-sm transition-colors relative',
                        isSelected
                          ? 'bg-slate-700 ring-2 ring-indigo-500'
                          : 'hover:bg-slate-800',
                        isToday ? 'font-bold' : '',
                      ].join(' ')}
                    >
                      <span className={[
                        'w-6 h-6 flex items-center justify-center rounded-full text-xs',
                        isToday ? 'bg-indigo-500 text-white' : 'text-slate-300',
                      ].join(' ')}>
                        {day}
                      </span>
                      {dayPosts.length > 0 && (
                        <div className="flex gap-0.5 mt-1 flex-wrap justify-center">
                          {dayPosts.slice(0, 4).map((p, pi) => (
                            <span
                              key={pi}
                              className={`w-1.5 h-1.5 rounded-full ${PLATFORM_DOT_COLORS[p.platform] ?? 'bg-slate-400'}`}
                            />
                          ))}
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>

        {/* Side panel */}
        {selectedDay && (
          <div className="w-72 border-l border-slate-700 flex flex-col bg-slate-800">
            <div className="px-4 py-3 border-b border-slate-700">
              <h3 className="text-sm font-semibold text-white">
                {selectedDay.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {selectedDayPosts.length} scheduled {selectedDayPosts.length === 1 ? 'post' : 'posts'}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {selectedDayPosts.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-8">No posts scheduled</p>
              ) : (
                selectedDayPosts.map(post => (
                  <div key={post.id} className="bg-slate-900/60 rounded-lg p-3 border border-slate-700">
                    <p className="text-sm text-slate-200 line-clamp-3 mb-2">{post.text}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        {new Date(post.scheduledAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => onEditPost(post)}
                          className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-700 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(post.id)}
                          disabled={deletingId === post.id}
                          className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded hover:bg-red-900/20 transition-colors disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 border-t border-slate-700">
              <Button variant="secondary" size="sm" className="w-full" onClick={onNewPost}>
                + Add post this day
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Calendar
