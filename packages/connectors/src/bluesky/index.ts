import { BskyAgent, RichText } from '@atproto/api'
import { readFile } from 'fs/promises'
import type { Connector, ConnectorConfig, Tokens, PublishResult, Metrics } from '../types'
import type { PostContent, InboxItem, ListeningHit } from '@starling/shared'

function makeAgent(cfg: ConnectorConfig): BskyAgent {
  return new BskyAgent({ service: 'https://bsky.social' })
}

async function login(cfg: ConnectorConfig): Promise<BskyAgent> {
  if (!cfg.identifier || !cfg.appPassword) throw new Error('Bluesky requires identifier and appPassword')
  const agent = makeAgent(cfg)
  await agent.login({ identifier: cfg.identifier, password: cfg.appPassword })
  return agent
}

export const BlueskyConnector: Connector = {
  platform: 'bluesky',
  capabilities: {
    schedule: true,
    threads: true,
    media: true,
    mediaVideo: false,
    inbox: true,
    listening: true,
    analytics: true,
    impressions: false,
    characterLimit: 300,
  },

  // Bluesky uses app passwords, not OAuth
  getAuthUrl: () => null,
  handleCallback: async () => ({ accessToken: 'noop' }),
  refreshToken: async (_, tokens) => tokens,

  async publish(cfg, _tokens, content): Promise<PublishResult> {
    const agent = await login(cfg)
    const rt = new RichText({ text: content.text })
    await rt.detectFacets(agent)

    const images: Array<{ image: { ref: { $link: string }; mimeType: string; size: number }; alt: string }> = []
    if (content.media?.length) {
      for (const asset of content.media.slice(0, 4)) {
        if (!asset.filePath) continue
        const data = await readFile(asset.filePath)
        const uploadRes = await agent.uploadBlob(data, { encoding: asset.mimeType || 'image/jpeg' })
        images.push({ image: uploadRes.data.blob as any, alt: asset.altText || '' })
      }
    }

    const record: Record<string, unknown> = {
      $type: 'app.bsky.feed.post',
      text: rt.text,
      facets: rt.facets,
      createdAt: new Date().toISOString(),
    }

    if (images.length) {
      record.embed = { $type: 'app.bsky.embed.images', images }
    }

    const res = await agent.post(record as any)
    const postId = res.uri.split('/').pop()!
    return {
      platformPostId: res.uri,
      url: `https://bsky.app/profile/${cfg.identifier}/post/${postId}`,
    }
  },

  async fetchEngagement(cfg, _tokens, platformPostId): Promise<Metrics> {
    const agent = await login(cfg)
    try {
      const res = await agent.getPostThread({ uri: platformPostId, depth: 0 })
      const post = (res.data.thread as any).post
      return {
        likes: post.likeCount ?? 0,
        reposts: post.repostCount ?? 0,
        replies: post.replyCount ?? 0,
      }
    } catch {
      return { likes: 0, reposts: 0, replies: 0 }
    }
  },

  async fetchInbox(cfg, _tokens, since): Promise<InboxItem[]> {
    const agent = await login(cfg)
    const res = await agent.listNotifications({ limit: 50 })
    const sinceDate = new Date(since)

    return res.data.notifications
      .filter(n => ['mention', 'reply', 'quote'].includes(n.reason))
      .filter(n => new Date(n.indexedAt) > sinceDate)
      .map(n => ({
        id: `bsky:${n.uri}`,
        accountId: '',        // filled by worker
        platformItemId: n.uri,
        type: n.reason === 'reply' ? 'reply' as const : 'mention' as const,
        authorHandle: n.author.handle,
        authorName: n.author.displayName,
        authorAvatar: n.author.avatar,
        content: (n.record as any)?.text ?? '',
        url: `https://bsky.app/profile/${n.author.handle}/post/${n.uri.split('/').pop()}`,
        createdAt: new Date(n.indexedAt).getTime(),
      }))
  },

  async search(cfg, _tokens, query, since): Promise<ListeningHit[]> {
    const agent = await login(cfg)
    const res = await agent.app.bsky.feed.searchPosts({ q: query, limit: 25 })
    const sinceDate = new Date(since)

    return (res.data.posts ?? [])
      .filter(p => new Date(p.indexedAt ?? '') > sinceDate)
      .map(p => ({
        id: `bsky:${p.uri}`,
        queryId: '',      // filled by worker
        accountId: '',    // filled by worker
        platformItemId: p.uri,
        authorHandle: p.author.handle,
        authorName: p.author.displayName,
        content: (p.record as any)?.text ?? '',
        url: `https://bsky.app/profile/${p.author.handle}/post/${p.uri.split('/').pop()}`,
        actioned: false,
        createdAt: new Date(p.indexedAt ?? '').getTime(),
      }))
  },
}
