// All API calls proxy through the Electron main process so the API key
// never touches the renderer's JS context.

declare global {
  interface Window {
    starling: {
      config: {
        get(): Promise<{ workerUrl: string; apiKey: string }>
        set(cfg: { workerUrl: string; apiKey: string }): Promise<void>
      }
      worker: {
        fetch(path: string, options?: RequestInit): Promise<{ ok: boolean; status: number; body: string }>
      }
      shell: {
        openExternal(url: string): Promise<void>
      }
    }
  }
}

async function api<T = unknown>(path: string, options?: RequestInit): Promise<T> {
  const res = await window.starling.worker.fetch(path, options)
  if (!res.ok) throw new Error(`API error ${res.status}: ${res.body}`)
  return JSON.parse(res.body) as T
}

function post<T>(path: string, body: unknown) {
  return api<T>(path, { method: 'POST', body: JSON.stringify(body) })
}

function patch<T>(path: string, body: unknown) {
  return api<T>(path, { method: 'PATCH', body: JSON.stringify(body) })
}

function del(path: string) {
  return api(path, { method: 'DELETE' })
}

export const workerApi = {
  status: () => api<{ ok: boolean; version: string; uptime: number }>('/api/status'),

  accounts: {
    list: () => api<any[]>('/api/accounts'),
    create: (platform: string, cfg: Record<string, string>, tokens: Record<string, string>) =>
      post<any>('/api/accounts', { platform, cfg, tokens }),
    delete: (id: string) => del(`/api/accounts/${id}`),
    getAuthUrl: (id: string, redirectUri: string, state: string) =>
      api<{ url: string }>(`/api/accounts/${id}/auth-url?redirectUri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(state)}`),
  },

  posts: {
    list: (params?: { status?: string; workspaceId?: string }) => {
      const q = new URLSearchParams(params as any).toString()
      return api<any[]>(`/api/posts${q ? '?' + q : ''}`)
    },
    create: (body: { content: any; scheduledAt?: number; accountIds: string[] }) =>
      post<any>('/api/posts', body),
    update: (id: string, body: Partial<{ content: any; scheduledAt: number; status: string }>) =>
      patch<any>(`/api/posts/${id}`, body),
    delete: (id: string) => del(`/api/posts/${id}`),
  },

  inbox: {
    list: (params?: { unread?: boolean; platform?: string; limit?: number }) => {
      const q = new URLSearchParams(params as any).toString()
      return api<any[]>(`/api/inbox${q ? '?' + q : ''}`)
    },
    markRead: (id: string) => post<any>(`/api/inbox/${id}/read`, {}),
    reply: (id: string, text: string) => post<any>(`/api/inbox/${id}/reply`, { text }),
  },

  analytics: {
    posts: (params?: { accountId?: string; days?: number }) => {
      const q = new URLSearchParams(params as any).toString()
      return api<any[]>(`/api/analytics/posts${q ? '?' + q : ''}`)
    },
    accountSummary: (id: string, days = 30) =>
      api<any>(`/api/analytics/accounts/${id}/summary?days=${days}`),
  },

  listening: {
    queries: () => api<any[]>('/api/listening/queries'),
    createQuery: (query: string, platforms: string[]) =>
      post<any>('/api/listening/queries', { query, platforms }),
    deleteQuery: (id: string) => del(`/api/listening/queries/${id}`),
    hits: (params?: { queryId?: string; actioned?: boolean; limit?: number }) => {
      const q = new URLSearchParams(params as any).toString()
      return api<any[]>(`/api/listening/hits${q ? '?' + q : ''}`)
    },
    actionHit: (id: string) => post<any>(`/api/listening/hits/${id}/action`, {}),
  },
}
