import axios from 'axios'
import { createReadStream } from 'fs'
import FormData from 'form-data'
import type { Connector, ConnectorConfig, Tokens, PublishResult, Metrics } from '../types'
import type { PostContent, InboxItem, ListeningHit } from '@starling/shared'

function base(cfg: ConnectorConfig): string {
  return cfg.instanceUrl?.replace(/\/$/, '') ?? 'https://mastodon.social'
}

function headers(tokens: Tokens) {
  return { Authorization: `Bearer ${tokens.accessToken}` }
}

export const MastodonConnector: Connector = {
  platform: 'mastodon',
  capabilities: {
    schedule: true,
    threads: true,
    media: true,
    mediaVideo: true,
    inbox: true,
    listening: true,
    analytics: true,
    impressions: false,
    characterLimit: 500,
  },

  getAuthUrl(cfg, redirectUri, state): string {
    const b = base(cfg)
    const params = new URLSearchParams({
      client_id: cfg.clientId!,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'read write',
      state,
    })
    return `${b}/oauth/authorize?${params}`
  },

  async handleCallback(cfg, code, redirectUri): Promise<Tokens> {
    const b = base(cfg)
    const res = await axios.post(`${b}/oauth/token`, {
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
      code,
      scope: 'read write',
    })
    return {
      accessToken: res.data.access_token,
      refreshToken: res.data.refresh_token,
      expiresAt: res.data.expires_in ? Date.now() + res.data.expires_in * 1000 : undefined,
    }
  },

  // Mastodon tokens don't expire by default
  async refreshToken(_, tokens) { return tokens },

  async publish(cfg, tokens, content): Promise<PublishResult> {
    const b = base(cfg)
    const mediaIds: string[] = []

    if (content.media?.length) {
      for (const asset of content.media.slice(0, 4)) {
        if (!asset.filePath) continue
        const form = new FormData()
        form.append('file', createReadStream(asset.filePath))
        if (asset.altText) form.append('description', asset.altText)
        const res = await axios.post(`${b}/api/v2/media`, form, {
          headers: { ...headers(tokens), ...form.getHeaders() },
        })
        mediaIds.push(res.data.id)
      }
    }

    const res = await axios.post(
      `${b}/api/v1/statuses`,
      { status: content.text, media_ids: mediaIds.length ? mediaIds : undefined },
      { headers: headers(tokens) }
    )

    return {
      platformPostId: res.data.id,
      url: res.data.url,
    }
  },

  async fetchEngagement(cfg, tokens, platformPostId): Promise<Metrics> {
    const b = base(cfg)
    try {
      const res = await axios.get(`${b}/api/v1/statuses/${platformPostId}`, { headers: headers(tokens) })
      return {
        likes: res.data.favourites_count ?? 0,
        reposts: res.data.reblogs_count ?? 0,
        replies: res.data.replies_count ?? 0,
      }
    } catch {
      return { likes: 0, reposts: 0, replies: 0 }
    }
  },

  async fetchInbox(cfg, tokens, since): Promise<InboxItem[]> {
    const b = base(cfg)
    const res = await axios.get(`${b}/api/v1/notifications`, {
      headers: headers(tokens),
      params: { types: ['mention'], limit: 50 },
    })
    const sinceTs = since

    return (res.data as any[])
      .filter(n => new Date(n.created_at).getTime() > sinceTs)
      .map(n => ({
        id: `masto:${n.id}`,
        accountId: '',
        platformItemId: n.id,
        type: 'mention' as const,
        authorHandle: n.account?.acct,
        authorName: n.account?.display_name,
        authorAvatar: n.account?.avatar,
        content: n.status?.text ?? n.status?.content?.replace(/<[^>]+>/g, '') ?? '',
        url: n.status?.url,
        createdAt: new Date(n.created_at).getTime(),
      }))
  },

  async search(cfg, tokens, query, since): Promise<ListeningHit[]> {
    const b = base(cfg)
    const res = await axios.get(`${b}/api/v2/search`, {
      headers: headers(tokens),
      params: { q: query, type: 'statuses', limit: 20 },
    })
    const sinceTs = since

    return (res.data.statuses as any[])
      .filter(s => new Date(s.created_at).getTime() > sinceTs)
      .map(s => ({
        id: `masto:${s.id}`,
        queryId: '',
        accountId: '',
        platformItemId: s.id,
        authorHandle: s.account?.acct,
        authorName: s.account?.display_name,
        content: s.content?.replace(/<[^>]+>/g, '') ?? '',
        url: s.url,
        actioned: false,
        createdAt: new Date(s.created_at).getTime(),
      }))
  },
}
