import React, { useState, useRef, useEffect } from 'react'
import { workerApi } from '../../lib/worker-api'
import { Button } from '../ui/Button'

const MAX_CHARS = 300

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

interface Account {
  id: string
  platform: string
  handle: string
}

interface Props {
  accounts: Account[]
  onPublished: () => void
}

function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3000)
    return () => clearTimeout(t)
  }, [onDone])
  return (
    <div className="fixed bottom-6 right-6 z-50 bg-indigo-600 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 text-sm font-medium">
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
      {message}
    </div>
  )
}

export function Composer({ accounts, onPublished }: Props) {
  const [text, setText] = useState('')
  const [selectedAccounts, setSelectedAccounts] = useState<Set<string>>(new Set())
  const [scheduleMode, setScheduleMode] = useState<'now' | 'schedule'>('now')
  const [scheduledAt, setScheduledAt] = useState('')
  const [images, setImages] = useState<File[]>([])
  const [overrides, setOverrides] = useState<Record<string, string>>({})
  const [showOverrides, setShowOverrides] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Auto-grow textarea
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [text])

  const toggleAccount = (id: string) => {
    setSelectedAccounts(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleImageAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImages(prev => [...prev, ...Array.from(e.target.files!)])
    }
  }

  const removeImage = (idx: number) => {
    setImages(prev => prev.filter((_, i) => i !== idx))
  }

  const handlePublish = async () => {
    if (!text.trim() || selectedAccounts.size === 0) return
    setError(null)
    setLoading(true)
    try {
      await workerApi.posts.create({
        text: text.trim(),
        accountIds: Array.from(selectedAccounts),
        scheduledAt: scheduleMode === 'schedule' ? scheduledAt : undefined,
        overrides,
      })
      setText('')
      setSelectedAccounts(new Set())
      setScheduleMode('now')
      setScheduledAt('')
      setImages([])
      setOverrides({})
      setShowOverrides(false)
      setToast(scheduleMode === 'schedule' ? 'Post scheduled!' : 'Post published!')
      onPublished()
    } catch (e: any) {
      setError(e?.message ?? 'Publish failed')
    } finally {
      setLoading(false)
    }
  }

  // Group accounts by platform
  const byPlatform = accounts.reduce<Record<string, Account[]>>((acc, a) => {
    ;(acc[a.platform] ??= []).push(a)
    return acc
  }, {})

  const charsLeft = MAX_CHARS - text.length
  const canPublish = text.trim().length > 0 && selectedAccounts.size > 0 && text.length <= MAX_CHARS

  return (
    <div className="flex-1 flex flex-col bg-slate-900 overflow-y-auto">
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}

      <div className="max-w-2xl w-full mx-auto p-6 space-y-5">
        <h1 className="text-xl font-bold text-white">Compose</h1>

        {/* Text area */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="What's happening?"
            rows={4}
            className="w-full bg-transparent px-4 pt-4 pb-2 text-slate-100 placeholder-slate-500 resize-none focus:outline-none text-sm leading-relaxed min-h-[100px]"
          />
          <div className="flex items-center justify-between px-4 pb-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Add image
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleImageAdd} />
            <span className={`text-xs font-mono ${charsLeft < 0 ? 'text-red-400' : charsLeft < 20 ? 'text-yellow-400' : 'text-slate-500'}`}>
              {charsLeft}
            </span>
          </div>

          {/* Image previews */}
          {images.length > 0 && (
            <div className="flex gap-2 px-4 pb-3 flex-wrap">
              {images.map((f, i) => (
                <div key={i} className="relative group">
                  <img
                    src={URL.createObjectURL(f)}
                    alt={f.name}
                    className="w-16 h-16 object-cover rounded-lg border border-slate-600"
                  />
                  <button
                    onClick={() => removeImage(i)}
                    className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Account selector */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Post to</p>
          {accounts.length === 0 ? (
            <p className="text-slate-500 text-sm">No accounts connected. Add one in Settings.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(byPlatform).map(([platform, accs]) => (
                <div key={platform}>
                  <p className="text-xs text-slate-500 mb-1.5" style={{ color: PLATFORM_COLORS[platform] }}>
                    {PLATFORM_LABELS[platform] ?? platform}
                  </p>
                  <div className="space-y-1">
                    {accs.map(acc => (
                      <label key={acc.id} className="flex items-center gap-2.5 cursor-pointer group">
                        <input
                          type="checkbox"
                          checked={selectedAccounts.has(acc.id)}
                          onChange={() => toggleAccount(acc.id)}
                          className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-slate-800"
                        />
                        <span className="text-sm text-slate-300 group-hover:text-white transition-colors">
                          {acc.handle}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Schedule toggle */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="flex items-center gap-3 mb-3">
            <button
              onClick={() => setScheduleMode('now')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${scheduleMode === 'now' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Post now
            </button>
            <button
              onClick={() => setScheduleMode('schedule')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${scheduleMode === 'schedule' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Schedule
            </button>
          </div>
          {scheduleMode === 'schedule' && (
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={e => setScheduledAt(e.target.value)}
              className="bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full"
            />
          )}
        </div>

        {/* Platform overrides */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <button
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-slate-400 hover:text-slate-200 transition-colors"
            onClick={() => setShowOverrides(v => !v)}
          >
            <span>Customize per platform</span>
            <svg
              className={`w-4 h-4 transition-transform ${showOverrides ? 'rotate-180' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {showOverrides && (
            <div className="border-t border-slate-700 p-4 space-y-3">
              {Array.from(new Set(accounts.filter(a => selectedAccounts.has(a.id)).map(a => a.platform))).map(platform => (
                <div key={platform}>
                  <p className="text-xs font-medium mb-1" style={{ color: PLATFORM_COLORS[platform] }}>
                    {PLATFORM_LABELS[platform] ?? platform}
                  </p>
                  <textarea
                    value={overrides[platform] ?? ''}
                    onChange={e => setOverrides(prev => ({ ...prev, [platform]: e.target.value }))}
                    placeholder={`Override text for ${PLATFORM_LABELS[platform] ?? platform}…`}
                    rows={2}
                    className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              ))}
              {Array.from(new Set(accounts.filter(a => selectedAccounts.has(a.id)).map(a => a.platform))).length === 0 && (
                <p className="text-slate-500 text-sm">Select accounts above to customize per platform.</p>
              )}
            </div>
          )}
        </div>

        {/* Error */}
        {error && <p className="text-red-400 text-sm">{error}</p>}

        {/* Publish button */}
        <Button
          variant="primary"
          size="md"
          className="w-full"
          loading={loading}
          disabled={!canPublish}
          onClick={handlePublish}
        >
          {scheduleMode === 'schedule' ? 'Schedule Post' : 'Publish Now'}
        </Button>
      </div>
    </div>
  )
}

export default Composer
