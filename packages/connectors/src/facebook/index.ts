import axios from 'axios'
import type { Connector, ConnectorConfig, Tokens, PublishResult, Metrics } from '../types'
import type { PostContent, InboxItem, ListeningHit } from '@starling/shared'

const GRAPH = 'https://graph.facebook.com/v21.0'

function pageHeaders(tokens: Tokens) {
  return { Authorization: `Bearer ${tokens.accessToken}` }
}

export const FacebookConnector: Connector = {
  platform: 'facebook',
  capabilities: {
    schedule: true,
    threads: false,
    media: true,
    mediaVideo: false,
    inbox: true,
    listening: false,
    analytics: true,
    impressions: true,
    characterLimit: 63206,
  },

  getAuthUrl(cfg: ConnectorConfig, redirectUri: string, state: string): string {
    const params = new URLSearchParams({
      client_id: cfg.clientId!,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'pages_manage_posts,pages_read_engagement,pages_show_list,pages_read_user_content',
      state,
    })
    return `https://www.facebook.com/v21.0/dialog/oauth?${params}`
  },

  async handleCallback(cfg: ConnectorConfig, code: string, redirectUri: string): Promise<Tokens> {
    // Exchange code for short-lived user token
    const tokenRes = await axios.get(`${GRAPH}/oauth/access_token`, {
      params: {
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: redirectUri,
        code,
      },
    })
    const shortToken: string = tokenRes.data.access_token

    // Exchange for long-lived user token (60 days)
    const longRes = await axios.get(`${GRAPH}/oauth/access_token`, {
      params: {
        grant_type: 'fb_exchange_token',
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        fb_exchange_token: shortToken,
      },
    })
    const userToken: string = longRes.data.access_token
    const expiresIn: number = longRes.data.expires_in ?? 5184000

    // Get managed pages — store first page's permanent access token
    const pagesRes = await axios.get(`${GRAPH}/me/accounts`, {
      params: { access_token: userToken, fields: 'id,name,access_token' },
    })
    const pages: any[] = pagesRes.data.data ?? []
    if (!pages.length) throw new Error('No Facebook Pages found for this account. Create a Page first.')

    const page = pages[0]
    return {
      accessToken: page.access_token,           // page token (never expires)
      refreshToken: userToken,                  // ponytail: stash user token for re-fetching page token if needed
      expiresAt: Date.now() + expiresIn * 1000,
      extra: { pageId: page.id, pageName: page.name },
    }
  },

  async refreshToken(cfg: ConnectorConfig, tokens: Tokens): Promise<Tokens> {
    if (!tokens.extra?.pageId || !tokens.refreshToken) return tokens
    // Re-fetch page token from stored user token
    const res = await axios.get(`${GRAPH}/${tokens.extra.pageId}`, {
      params: { access_token: tokens.refreshToken, fields: 'access_token,name' },
    })
    return { ...tokens, accessToken: res.data.access_token }
  },

  async publish(cfg: ConnectorConfig, tokens: Tokens, content: PostContent): Promise<PublishResult> {
    const pageId = tokens.extra?.pageId
    if (!pageId) throw new Error('No page ID stored — reconnect Facebook account')

    const hasPhoto = content.media?.some(m => m.mimeType?.startsWith('image/') && m.filePath)

    if (hasPhoto) {
      // Upload photo with caption
      const asset = content.media!.find(m => m.mimeType?.startsWith('image/') && m.filePath)!
      const { default: FormData } = await import('form-data')
      const { createReadStream } = await import('fs')
      const form = new FormData()
      form.append('source', createReadStream(asset.filePath!))
      form.append('message', content.text)
      form.append('access_token', tokens.accessToken)
      const res = await axios.post(`${GRAPH}/${pageId}/photos`, form, {
        headers: form.getHeaders(),
      })
      return { platformPostId: res.data.post_id ?? res.data.id }
    }

    const res = await axios.post(`${GRAPH}/${pageId}/feed`, null, {
      params: { message: content.text, access_token: tokens.accessToken },
    })
    return { platformPostId: res.data.id }
  },

  async fetchEngagement(_cfg: ConnectorConfig, tokens: Tokens, platformPostId: string): Promise<Metrics> {
    try {
      const res = await axios.get(`${GRAPH}/${platformPostId}`, {
        params: {
          fields: 'likes.summary(true),comments.summary(true),shares',
          access_token: tokens.accessToken,
        },
      })
      return {
        likes: res.data.likes?.summary?.total_count ?? 0,
        reposts: res.data.shares?.count ?? 0,
        replies: res.data.comments?.summary?.total_count ?? 0,
      }
    } catch {
      return { likes: 0, reposts: 0, replies: 0 }
    }
  },

  async fetchInbox(_cfg: ConnectorConfig, tokens: Tokens, since: number): Promise<InboxItem[]> {
    const pageId = tokens.extra?.pageId
    if (!pageId) return []
    try {
      const res = await axios.get(`${GRAPH}/${pageId}/conversations`, {
        params: { access_token: tokens.accessToken, fields: 'messages{message,from,created_time}', limit: 50 },
      })
      const convos: any[] = res.data.data ?? []
      const items: InboxItem[] = []
      for (const c of convos) {
        for (const m of c.messages?.data ?? []) {
          if (new Date(m.created_time).getTime() <= since) continue
          items.push({
            id: `fb:${m.id}`,
            accountId: '',
            platformItemId: m.id,
            type: 'mention',
            authorHandle: m.from?.name ?? '',
            authorName: m.from?.name,
            content: m.message ?? '',
            createdAt: new Date(m.created_time).getTime(),
          })
        }
      }
      return items
    } catch {
      return []
    }
  },

  // ponytail: FB Graph search is restricted; listening not supported
  async search(): Promise<ListeningHit[]> { return [] },
}
