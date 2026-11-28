export type Platform =
  | 'bluesky'
  | 'mastodon'
  | 'threads'
  | 'instagram'
  | 'facebook'
  | 'linkedin'
  | 'x'

export interface Capabilities {
  schedule: boolean
  threads: boolean          // thread/reply chains
  media: boolean
  mediaVideo: boolean
  inbox: boolean            // mentions/comments/DMs
  listening: boolean        // keyword search
  analytics: boolean        // likes/reposts/replies
  impressions: boolean      // reach/impression data
  characterLimit: number | null
}

export interface Account {
  id: string
  workspaceId: string
  platform: Platform
  handle: string
  displayName?: string
  avatarUrl?: string
  capabilities: Capabilities
  status: 'active' | 'expired' | 'error'
  createdAt: number
}

export interface MediaAttachment {
  id: string
  url?: string
  filePath?: string
  mimeType: string
  width?: number
  height?: number
  altText?: string
}

export interface PostContent {
  text: string
  media?: MediaAttachment[]
  thread?: string[]          // additional posts in thread
  replyTo?: string           // platform post ID
  platformOverrides?: Partial<Record<Platform, { text?: string }>>
}

export interface Post {
  id: string
  workspaceId: string
  content: PostContent
  status: 'draft' | 'scheduled' | 'publishing' | 'published' | 'failed'
  scheduledAt?: number
  createdAt: number
  updatedAt: number
  targets?: PostTarget[]
}

export interface PostTarget {
  id: string
  postId: string
  accountId: string
  platformPostId?: string
  status: 'pending' | 'publishing' | 'published' | 'failed'
  error?: string
  publishedAt?: number
}

export interface EngagementSnapshot {
  id: string
  postTargetId: string
  likes: number
  reposts: number
  replies: number
  impressions?: number
  capturedAt: number
}

export interface InboxItem {
  id: string
  accountId: string
  platformItemId: string
  type: 'mention' | 'comment' | 'dm' | 'reply'
  authorHandle: string
  authorName?: string
  authorAvatar?: string
  content: string
  url?: string
  inReplyTo?: string
  readAt?: number
  assignedTo?: string
  repliedAt?: number
  createdAt: number
}

export interface ListeningQuery {
  id: string
  workspaceId: string
  query: string
  platforms: Platform[]
  active: boolean
  lastCheckedAt?: number
  createdAt: number
}

export interface ListeningHit {
  id: string
  queryId: string
  accountId: string
  platformItemId: string
  authorHandle?: string
  authorName?: string
  content: string
  url?: string
  actioned: boolean
  createdAt: number
}

export interface WorkerStatus {
  version: string
  paired: boolean
  accountCount: number
  pendingJobCount: number
  uptimeSeconds: number
}

export interface PairingInfo {
  apiKey: string
  workerUrl?: string
}

export interface ConnectWizardStep {
  platform: Platform
  label: string
  instructions: string[]
  fields: Array<{
    key: string
    label: string
    placeholder?: string
    secret?: boolean
  }>
}
