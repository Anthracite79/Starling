import cron from 'node-cron'
import { getDb } from './db'
import { ensureFreshTokens } from './accounts'
import { getConnector } from '@starling/connectors'
import type { Platform, PostContent } from '@starling/shared'
import { nanoid } from 'nanoid'

interface PostTargetRow {
  id: string
  post_id: string
  account_id: string
  status: string
}

interface PostRow {
  id: string
  content: string
  scheduled_at: number | null
}

// Runs every minute — picks up posts due to publish
export function startScheduler(): void {
  cron.schedule('* * * * *', async () => {
    const db = getDb()
    const now = Math.floor(Date.now() / 1000)

    // Find posts due to publish
    const duePosts = db.prepare(`
      SELECT p.id, p.content FROM posts p
      WHERE p.status = 'scheduled'
        AND p.scheduled_at <= ?
    `).all(now) as PostRow[]

    for (const post of duePosts) {
      const targets = db.prepare(`
        SELECT * FROM post_targets WHERE post_id = ? AND status = 'pending'
      `).all(post.id) as PostTargetRow[]

      // Mark publishing
      db.prepare(`UPDATE posts SET status = 'publishing' WHERE id = ?`).run(post.id)
      for (const t of targets) {
        db.prepare(`UPDATE post_targets SET status = 'publishing' WHERE id = ?`).run(t.id)
      }

      // Fire each target
      for (const target of targets) {
        await publishTarget(post, target)
      }

      // If all targets published, mark post published
      const pending = db.prepare(`
        SELECT count(*) as n FROM post_targets WHERE post_id = ? AND status NOT IN ('published','failed')
      `).get(post.id) as { n: number }
      if (pending.n === 0) {
        db.prepare(`UPDATE posts SET status = 'published' WHERE id = ?`).run(post.id)
      }
    }
  })

  console.log('[scheduler] started — checking every minute')
}

async function publishTarget(post: PostRow, target: PostTargetRow): Promise<void> {
  const db = getDb()
  try {
    const creds = await ensureFreshTokens(target.account_id)
    if (!creds) throw new Error('No credentials for account')

    const account = db.prepare('SELECT platform FROM accounts WHERE id = ?').get(target.account_id) as { platform: Platform } | undefined
    if (!account) throw new Error('Account not found')

    const connector = getConnector(account.platform)
    const content: PostContent = JSON.parse(post.content)
    const result = await connector.publish(creds.cfg, creds.tokens, content)

    db.prepare(`
      UPDATE post_targets SET status = 'published', platform_post_id = ?, published_at = unixepoch() WHERE id = ?
    `).run(result.platformPostId, target.id)
  } catch (err: any) {
    db.prepare(`
      UPDATE post_targets SET status = 'failed', error = ? WHERE id = ?
    `).run(err.message, target.id)

    const allFailed = db.prepare(`
      SELECT count(*) as n FROM post_targets WHERE post_id = ? AND status != 'failed'
    `).get(post.id) as { n: number }
    if (allFailed.n === 0) {
      db.prepare(`UPDATE posts SET status = 'failed' WHERE id = ?`).run(post.id)
    }
  }
}
