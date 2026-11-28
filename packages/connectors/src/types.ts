import type {
  Platform,
  Capabilities,
  PostContent,
  InboxItem,
  ListeningHit,
  EngagementSnapshot,
} from '@starling/shared'

export interface Tokens {
  accessToken?: string
  refreshToken?: string
  expiresAt?: number
  extra?: Record<string, string> // platform-specific extras
}

export interface PublishResult {
  platformPostId: string
  url?: string
}

export interface Metrics {
  likes: number
  reposts: number
  replies: number
  impressions?: number
}

export interface ConnectorConfig {
  // BYO oauth app credentials
  clientId?: string
  clientSecret?: string
  // per-platform extras (e.g. mastodon instance URL)
  instanceUrl?: string
  // bluesky uses identifier + appPassword instead of OAuth
  identifier?: string
  appPassword?: string
}

export interface Connector {
  platform: Platform
  capabilities: Capabilities
  /** Returns the OAuth authorization URL. Null for non-OAuth platforms (e.g. Bluesky). */
  getAuthUrl(cfg: ConnectorConfig, redirectUri: string, state: string): string | null
  /** Exchange OAuth callback code for tokens. Null for non-OAuth platforms. */
  handleCallback(cfg: ConnectorConfig, code: string, redirectUri: string): Promise<Tokens>
  /** Refresh an expired access token. Return existing tokens if no refresh needed/possible. */
  refreshToken(cfg: ConnectorConfig, tokens: Tokens): Promise<Tokens>
  /** Publish a post. */
  publish(cfg: ConnectorConfig, tokens: Tokens, content: PostContent): Promise<PublishResult>
  /** Fetch latest engagement metrics for a platform post ID. */
  fetchEngagement(cfg: ConnectorConfig, tokens: Tokens, platformPostId: string): Promise<Metrics>
  /** Fetch new inbox items (mentions/comments/DMs) since a timestamp. */
  fetchInbox(cfg: ConnectorConfig, tokens: Tokens, since: number): Promise<InboxItem[]>
  /** Search for keyword hits since a timestamp. */
  search(cfg: ConnectorConfig, tokens: Tokens, query: string, since: number): Promise<ListeningHit[]>
}
