export type { Connector, ConnectorConfig, Tokens, PublishResult, Metrics } from './types'
export { BlueskyConnector } from './bluesky'
export { MastodonConnector } from './mastodon'
export { FacebookConnector } from './facebook'

import type { Platform } from '@starling/shared'
import type { Connector } from './types'
import { BlueskyConnector } from './bluesky'
import { MastodonConnector } from './mastodon'
import { FacebookConnector } from './facebook'

const registry: Partial<Record<Platform, Connector>> = {
  bluesky: BlueskyConnector,
  mastodon: MastodonConnector,
  facebook: FacebookConnector,
}

export function getConnector(platform: Platform): Connector {
  const c = registry[platform]
  if (!c) throw new Error(`No connector registered for platform: ${platform}`)
  return c
}

export function listConnectors(): Connector[] {
  return Object.values(registry) as Connector[]
}
