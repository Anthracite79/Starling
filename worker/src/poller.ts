import cron from 'node-cron'
import { getDb } from './db'
import { ensureFreshTokens, listAccounts } from './accounts'
import { getConnector } from '@starling/connectors'
import type { Platform } from '@starling/shared'
import { nanoid } from 'nanoid'

// Engagement: every 15 minutes for published posts < 7 days old
export function startEngagementPoller(): void {
  cron.schedule('*/15 * * * *', async () => {
    const db = getDb()
    const cutoff = Math.floor(Date.now() / 1000) - 7 * 24 * 3600

    const targets = db.prepare(`
      SELECT pt.id, pt.account_id, pt.platform_post_id, a.platform
      FROM post_targets pt
      JOIN accounts a ON a.id = pt.account_id
      WHERE pt.status = 'published'
        AND pt.published_at > ?
        AND pt.platform_post_id IS NOT NULL
    `).all(cutoff) as Array<{ id: string; account_id: string; platform_post_id: string; platform: Platform }>

    for (const t of targets) {
      try {
        const creds = await ensureFreshTokens(t.account_id)
        if (!creds) continue
        const connector = getConnector(t.platform)
        const metrics = await connector.fetchEngagement(creds.cfg, creds.tokens, t.platform_post_id)
        db.prepare(`
          INSERT INTO engagement_snapshots (id, post_target_id, likes, reposts, replies, impressions, captured_at)
          VALUES (?, ?, ?, ?, ?, ?, unixepoch())
        `).run(nanoid(), t.id, metrics.likes, metrics.reposts, metrics.replies, metrics.impressions ?? null)
      } catch { /* skip failed accounts silently */ }
    }
  })

  console.log('[poller] engagement started — every 15m')
}

// Inbox: every 5 minutes per active account
export function startInboxPoller(): void {
  cron.schedule('*/5 * * * *', async () => {
    const db = getDb()
    const accounts = listAccounts()
    const fiveMinutesAgo = Date.now() - 5 * 60 * 1000

    for (const account of accounts) {
      if (!getConnector(account.platform).capabilities.inbox) continue
      try {
        const creds = await ensureFreshTokens(account.id)
        if (!creds) continue
        const connector = getConnector(account.platform)
        const items = await connector.fetchInbox(creds.cfg, creds.tokens, fiveMinutesAgo)
        for (const item of items) {
          db.prepare(`
            INSERT OR IGNORE INTO inbox_items
              (id, account_id, platform_item_id, type, author_handle, author_name, author_avatar, content, url, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            nanoid(), account.id, item.platformItemId, item.type,
            item.authorHandle ?? null, item.authorName ?? null, item.authorAvatar ?? null,
            item.content, item.url ?? null, Math.floor(item.createdAt / 1000)
          )
        }
      } catch { /* skip */ }
    }
  })

  console.log('[poller] inbox started — every 5m')
}

// Listening: every 10 minutes per active query
export function startListeningPoller(): void {
  cron.schedule('*/10 * * * *', async () => {
    const db = getDb()
    const queries = db.prepare(`SELECT * FROM listening_queries WHERE active = 1`).all() as Array<{
      id: string; query: string; platforms: string; last_checked_at: number | null
    }>

    for (const q of queries) {
      const platforms: Platform[] = JSON.parse(q.platforms)
      const since = q.last_checked_at ? q.last_checked_at * 1000 : Date.now() - 60 * 60 * 1000

      for (const platform of platforms) {
        const accounts = listAccounts().filter(a => a.platform === platform)
        for (const account of accounts) {
          if (!getConnector(platform).capabilities.listening) continue
          try {
            const creds = await ensureFreshTokens(account.id)
            if (!creds) continue
            const connector = getConnector(platform)
            const hits = await connector.search(creds.cfg, creds.tokens, q.query, since)
            for (const hit of hits) {
              db.prepare(`
                INSERT OR IGNORE INTO listening_hits
                  (id, query_id, account_id, platform_item_id, author_handle, author_name, content, url, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
              `).run(
                nanoid(), q.id, account.id, hit.platformItemId,
                hit.authorHandle ?? null, hit.authorName ?? null,
                hit.content, hit.url ?? null, Math.floor(hit.createdAt / 1000)
              )
            }
          } catch { /* skip */ }
        }
      }

      db.prepare(`UPDATE listening_queries SET last_checked_at = unixepoch() WHERE id = ?`).run(q.id)
    }
  })

  console.log('[poller] listening started — every 10m')
}
