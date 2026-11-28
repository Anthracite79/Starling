import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import { getDb } from '../db'

const analytics: FastifyPluginAsync = async (app: FastifyInstance) => {
  app.addHook('onRequest', async (request, reply) => {
    const auth = request.headers['authorization'] ?? ''
    if (auth !== `Bearer ${process.env.API_KEY}`) {
      reply.code(401).send({ error: 'Unauthorized' })
    }
  })

  // GET /analytics/posts
  app.get('/analytics/posts', async (request, reply) => {
    const { accountId, days } = request.query as {
      accountId?: string
      days?: string
    }

    const db = getDb()
    const numDays = parseInt(days ?? '30', 10)
    const cutoff = Math.floor(Date.now() / 1000) - numDays * 86400

    const conditions: string[] = ['p.created_at >= ?']
    const params: unknown[] = [cutoff]

    if (accountId) {
      conditions.push('pt.account_id = ?')
      params.push(accountId)
    }

    const where = `WHERE ${conditions.join(' AND ')}`

    // For each post_target, get the latest engagement snapshot
    const rows = db
      .prepare(
        `
        SELECT
          p.id              AS post_id,
          p.content,
          p.status          AS post_status,
          p.scheduled_at,
          p.created_at      AS post_created_at,
          pt.id             AS target_id,
          pt.account_id,
          pt.platform_post_id,
          pt.status         AS target_status,
          pt.published_at,
          es.id             AS snapshot_id,
          es.likes,
          es.reposts,
          es.replies,
          es.impressions,
          es.snapshotted_at
        FROM posts p
        JOIN post_targets pt ON pt.post_id = p.id
        LEFT JOIN engagement_snapshots es ON es.id = (
          SELECT id FROM engagement_snapshots
          WHERE post_target_id = pt.id
          ORDER BY snapshotted_at DESC
          LIMIT 1
        )
        ${where}
        ORDER BY p.created_at DESC
      `,
      )
      .all(...params) as Record<string, unknown>[]

    const result = rows.map((row) => ({
      post: {
        id: row.post_id,
        content: row.content,
        status: row.post_status,
        scheduledAt: row.scheduled_at,
        createdAt: row.post_created_at,
      },
      target: {
        id: row.target_id,
        accountId: row.account_id,
        platformPostId: row.platform_post_id,
        status: row.target_status,
        publishedAt: row.published_at,
      },
      latestEngagement: row.snapshot_id
        ? {
            id: row.snapshot_id,
            likes: row.likes,
            reposts: row.reposts,
            replies: row.replies,
            impressions: row.impressions,
            snapshottedAt: row.snapshotted_at,
          }
        : null,
    }))

    return reply.send(result)
  })

  // GET /analytics/accounts/:id/summary
  app.get('/analytics/accounts/:id/summary', async (request, reply) => {
    const { id } = request.params as { id: string }
    const { days } = request.query as { days?: string }

    const db = getDb()
    const numDays = parseInt(days ?? '30', 10)
    const cutoff = Math.floor(Date.now() / 1000) - numDays * 86400

    // Aggregate the latest snapshot per post_target, summed for the account
    const summary = db
      .prepare(
        `
        SELECT
          COUNT(DISTINCT pt.id)   AS total_posts,
          SUM(es.likes)           AS total_likes,
          SUM(es.reposts)         AS total_reposts,
          SUM(es.replies)         AS total_replies,
          SUM(es.impressions)     AS total_impressions
        FROM post_targets pt
        JOIN posts p ON p.id = pt.post_id
        JOIN engagement_snapshots es ON es.id = (
          SELECT id FROM engagement_snapshots
          WHERE post_target_id = pt.id
          ORDER BY snapshotted_at DESC
          LIMIT 1
        )
        WHERE pt.account_id = ?
          AND p.created_at >= ?
      `,
      )
      .get(id, cutoff) as Record<string, number | null>

    return reply.send({
      accountId: id,
      days: numDays,
      totalPosts: summary.total_posts ?? 0,
      totalLikes: summary.total_likes ?? 0,
      totalReposts: summary.total_reposts ?? 0,
      totalReplies: summary.total_replies ?? 0,
      totalImpressions: summary.total_impressions ?? 0,
    })
  })
}

export default analytics
